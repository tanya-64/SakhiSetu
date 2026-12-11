"""Pytest suite verifying all worked examples and governance rules from SakhiSetu v2.0."""

import pytest

from backend.engine import (
    COLD_START_TRUST,
    ConfirmedTaskEntry,
    EligibleMember,
    allocate_work,
    assign_checker_for_member,
    calculate_cost_sheet,
    calculate_payouts,
    requires_second_confirmation,
    update_trust_score,
    validate_manual_allocation,
)


def test_cost_sheet_worked_examples_section_4_2_and_4_7():
    # §4.2: 150 kurtas @ ₹150 -> labour ₹37.50/piece < ₹60 floor -> warning
    low_offer = calculate_cost_sheet(
        quantity=150,
        material_cost_per_piece=95.0,
        overhead_total=1500.0,
        buyer_offer_per_piece=150.0,
        group_reserve_pct=0.05,
        min_labour_floor_per_piece=60.0,
        target_margin_pct=0.15,
    )
    assert low_offer.projected_labour_per_piece == 37.50
    assert low_offer.below_floor_warning is True
    assert low_offer.recommended_quote_per_piece == 189.75  # ~₹190 in doc

    # §4.7: 150 kurtas @ ₹200 -> ₹30,000 total, ₹12,750 distributable, ₹85/piece labour
    fair_offer = calculate_cost_sheet(
        quantity=150,
        material_cost_per_piece=95.0,
        overhead_total=1500.0,
        buyer_offer_per_piece=200.0,
        group_reserve_pct=0.05,
        min_labour_floor_per_piece=60.0,
        target_margin_pct=0.15,
    )
    assert fair_offer.total_buyer_payment == 30000.0
    assert fair_offer.material_cost_total == 14250.0
    assert fair_offer.group_reserve_total == 1500.0
    assert fair_offer.distributable_labour_pool == 12750.0
    assert fair_offer.projected_labour_per_piece == 85.0
    assert fair_offer.below_floor_warning is False


def test_trust_update_worked_example_and_recovery_section_5_3():
    assert COLD_START_TRUST == 0.60

    # Meena: trust 0.82, 18/20 confirmed, 2 days late, Tier B -> 0.81
    res = update_trust_score(
        trust_old=0.82,
        assigned_qty=20,
        confirmed_qty=18,
        days_late=2,
        tier="B",
    )
    assert round(res.timeliness, 2) == 0.71
    assert res.quantity_accuracy == 0.90
    assert res.quality_consistency == 0.70
    assert round(res.trust_new, 2) == 0.81

    # No-cliff test: worst outcome o=0 from 0.82 -> 0.57
    cliff = update_trust_score(0.82, assigned_qty=20, confirmed_qty=0, days_late=10, tier="Rejected")
    assert round(cliff.trust_new, 2) == 0.57

    # Fast recovery: three clean outcomes o=1.0 -> 0.70 -> 0.79 -> 0.85
    t1 = update_trust_score(cliff.trust_new, 20, 20, 0, "A").trust_new
    t2 = update_trust_score(t1, 20, 20, 0, "A").trust_new
    t3 = update_trust_score(t2, 20, 20, 0, "A").trust_new
    assert round(t1, 2) == 0.70
    assert round(t2, 2) == 0.79
    assert round(t3, 2) == 0.85


def test_allocation_worked_example_section_5_5():
    # 150 kurtas, 12 stitchers, equal capacities, trust scores summing to 8.4 (avg 0.70)
    trusts = [0.90, 0.70, 0.60, 0.45, 0.70, 0.70, 0.70, 0.70, 0.75, 0.75, 0.70, 0.75]
    assert round(sum(trusts), 2) == 8.40

    members = [
        EligibleMember(member_id=f"m{i}", name=f"Member {i}", trust=t, capacity=30)
        for i, t in enumerate(trusts)
    ]
    result = allocate_work("stitching", 150, members, phi=0.50)

    by_id = {a.member_id: a for a in result.allocations}
    assert sum(a.allocated_pieces for a in result.allocations) == 150
    assert by_id["m0"].allocated_pieces == 14  # Highest-trust 0.90 -> 14
    assert by_id["m1"].raw_share == 12.5
    assert by_id["m1"].allocated_pieces in (12, 13)  # Typical 0.70 -> 12.5 (12 or 13 via largest remainder)
    assert by_id["m2"].allocated_pieces == 12  # Cold start 0.60 -> 12
    assert by_id["m3"].allocated_pieces == 10  # Lowest-trust 0.45 -> 10
    assert result.guaranteed_floor_per_member == 6


def test_allocation_water_filling_and_floor_guardrail():
    members = [
        EligibleMember("m1", "Meena", 0.90, capacity=10),
        EligibleMember("m2", "Asha", 0.60, capacity=25),
        EligibleMember("m3", "Lakshmi", 0.50, capacity=25),
    ]
    res = allocate_work("cutting", 40, members, phi=0.50)
    by_id = {a.member_id: a.allocated_pieces for a in res.allocations}
    assert sum(by_id.values()) == 40
    assert by_id["m1"] <= 10

    # Floor breach guardrail
    bad_manual = {"m1": 10, "m2": 26, "m3": 4}  # floor is floor(0.5*40/3) = 6
    check = validate_manual_allocation(bad_manual, members, 40, phi=0.50)
    assert check.valid is False
    assert check.floor_breach is True
    assert "m3" in check.breached_member_ids

    # Allowed with explicit group exception
    allowed = validate_manual_allocation(
        bad_manual, members, 40, phi=0.50, group_exception_reason="Lakshmi requested fewer pieces"
    )
    assert allowed.valid is True


def test_payout_worked_example_section_4_7():
    # 150 kurtas @ ₹200 = ₹30,000; approved costs = ₹17,250 -> distributable ₹12,750
    # Meena cut 30 (12 pts) and stitched 20 at Tier A (20 pts) -> 32 pts -> ₹1,600
    entries = [
        ConfirmedTaskEntry("meena", "Meena", "cutting", 30, "A"),
        ConfirmedTaskEntry("meena", "Meena", "stitching", 20, "A"),
        ConfirmedTaskEntry("others", "Others", "cutting", 120, "A"),
        ConfirmedTaskEntry("others", "Others", "stitching", 130, "A"),
        ConfirmedTaskEntry("others", "Others", "finishing", 150, "A"),
    ]
    payout = calculate_payouts(entries, total_buyer_payment=30000.0, approved_costs_total=17250.0)
    assert payout.total_points == 255.0
    assert payout.rate_per_point_rupees == 50.0
    meena_pay = next(p for p in payout.member_payouts if p.member_id == "meena")
    assert meena_pay.points == 32.0
    assert meena_pay.payout_rupees == 1600.0


def test_quality_governance_rules_section_5_6():
    roster = ["m1", "m2", "m3"]
    assert assign_checker_for_member("m1", roster, primary_checker_id="m2") == "m2"
    # Checker cannot grade her own pieces -> next on roster
    assert assign_checker_for_member("m2", roster, primary_checker_id="m2") == "m3"
    assert assign_checker_for_member("m3", roster, primary_checker_id="m3") == "m1"

    assert requires_second_confirmation("A") is False
    assert requires_second_confirmation("B") is False
    assert requires_second_confirmation("C") is True
    assert requires_second_confirmation("Rejected") is True
