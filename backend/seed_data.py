"""Seed data for SakhiSetu: Kaveri Pengal SHG & Order #014 (150 Kurtas)."""

from __future__ import annotations

import hashlib
from typing import Any, Dict, List

from backend.engine import allocate_work, calculate_cost_sheet, EligibleMember


def hash_pin(pin: str) -> str:
    return hashlib.sha256(pin.encode("utf-8")).hexdigest()


def build_seed_state() -> Dict[str, Any]:
    """Return initial Firestore/JSON state matching SakhiSetu v2.0 slides & docs."""
    pin_1234 = hash_pin("1234")

    # 12 members of Kaveri Pengal SHG using exact presentation personas:
    # Sunita Devi (Leader), Meena (0.92/0.82), Asha (0.45/0.78, shared phone),
    # Lakshmi (0.70), Priya (0.60, Rotating Checker) + 7 group members.
    members_raw = [
        ("m_sunita", "Sunita Devi (Leader)", "leader", "+919840011002", False, "ta-IN", ["cutting", "stitching", "finishing"], 0.78, 0.80, 0.76, 0),
        ("m_meena", "Meena", "member", "+919840011001", False, "ta-IN", ["cutting", "stitching", "finishing"], 0.92, 0.82, 0.80, 0),
        ("m_asha", "Asha", "member", "+919840011003", True, "ta-IN", ["cutting", "stitching", "finishing"], 0.45, 0.78, 0.60, 0),
        ("m_lakshmi", "Lakshmi", "member", "+919840011005", True, "ta-IN", ["stitching", "finishing"], 0.70, 0.60, 0.68, 1),
        ("m_priya", "Priya", "member", "+919840011006", False, "ta-IN", ["cutting", "stitching", "finishing"], 0.60, 0.72, 0.75, 0),
        ("m_kavitha", "Kavitha", "member", "+919840011004", False, "ta-IN", ["cutting", "stitching"], 0.72, 0.74, 0.60, 0),
        ("m_devi", "Devi", "member", "+919840011007", False, "ta-IN", ["cutting", "stitching"], 0.74, 0.68, 0.60, 0),
        ("m_radha", "Radha", "member", "+919840011008", False, "ta-IN", ["stitching", "finishing"], 0.75, 0.60, 0.74, 0),
        ("m_geetha", "Geetha", "member", "+919840011009", False, "ta-IN", ["cutting", "stitching"], 0.76, 0.70, 0.60, 0),
        ("m_anitha", "Anitha", "member", "+919840011010", False, "ta-IN", ["stitching", "finishing"], 0.72, 0.60, 0.72, 0),
        ("m_malathi", "Malathi", "member", "+919840011011", False, "ta-IN", ["cutting", "stitching"], 0.74, 0.75, 0.60, 0),
        ("m_valli", "Valli", "member", "+919840011012", False, "ta-IN", ["stitching", "finishing"], 0.76, 0.60, 0.70, 0),
    ]

    members: Dict[str, Any] = {}
    consents: Dict[str, Any] = {}
    skill_trusts: Dict[str, Any] = {}

    for mid, name, role, phone, shared, lang, skills, t_stitch, t_cut, t_fin, rot in members_raw:
        members[mid] = {
            "member_id": mid,
            "name": name,
            "role": role,
            "phone": phone,
            "shared_phone_flagged": shared,
            "language": lang,
            "declared_skills": skills,
            "available": True,
            "capacity_by_skill": {"cutting": 35, "stitching": 30, "finishing": 35},
            "rotation_credit": rot,
            "voice_pin_hash": pin_1234,
            "alternate_contact": "Erode Federation Sakhi Desk (+91-424-2219000)",
            "consent_recorded": True,
        }
        consents[f"c_{mid}"] = {
            "consent_id": f"c_{mid}",
            "member_id": mid,
            "language": lang,
            "purpose": "SHG bulk order allocation, confirmed delivery logging, and private payout read-back (DPDP-aligned).",
            "retention_years": 3,
            "recorded_at": "2026-11-15T09:00:00Z",
            "withdrawn": False,
        }
        skill_scores = {"stitching": t_stitch, "cutting": t_cut, "finishing": t_fin}
        for sk in skills:
            key = f"{mid}__{sk}"
            skill_trusts[key] = {
                "member_id": mid,
                "member_name": name,
                "skill": sk,
                "current_score": skill_scores[sk],
                "outcome_count": 0 if skill_scores[sk] == 0.60 else 4,
                "rolling_history": [],
            }

    order_id = "ORD-014"
    orders = {
        order_id: {
            "order_id": order_id,
            "group_id": "SHG-KAVERI-01",
            "group_name": "Kaveri Pengal SHG",
            "product": "Standard Cotton Kurtas (No Embroidery)",
            "quantity": 150,
            "task_breakdown": {"cutting": 150, "stitching": 150, "finishing": 150},
            "deadline_days": 21,
            "buyer_name": "Co-optex Regional Wholesale",
            "buyer_offer_per_piece": 200.0,
            "feasibility_ok": True,
            "feasibility_note": "12 active members; historical capacity 220 kurtas/3 weeks — feasible.",
            "status": "IN_DELIVERY",
            "created_at": "2026-11-28T10:00:00Z",
        }
    }

    cs = calculate_cost_sheet(
        quantity=150,
        material_cost_per_piece=95.0,
        overhead_total=1500.0,
        buyer_offer_per_piece=200.0,
        group_reserve_pct=0.05,
        min_labour_floor_per_piece=60.0,
        target_margin_pct=0.15,
    )
    cost_sheets = {
        order_id: {
            "order_id": order_id,
            "quantity": cs.quantity,
            "material_cost_per_piece": cs.material_cost_per_piece,
            "material_cost_total": cs.material_cost_total,
            "overhead_total": cs.overhead_total,
            "group_reserve_pct": cs.group_reserve_pct,
            "group_reserve_total": cs.group_reserve_total,
            "approved_costs_total": cs.approved_costs_total,
            "buyer_offer_per_piece": cs.buyer_offer_per_piece,
            "total_buyer_payment": cs.total_buyer_payment,
            "distributable_labour_pool": cs.distributable_labour_pool,
            "projected_labour_per_piece": cs.projected_labour_per_piece,
            "min_labour_floor_per_piece": cs.min_labour_floor_per_piece,
            "target_margin_pct": cs.target_margin_pct,
            "price_floor_per_piece": cs.price_floor_per_piece,
            "recommended_quote_per_piece": cs.recommended_quote_per_piece,
            "below_floor_warning": cs.below_floor_warning,
            "group_approved": True,
            "below_floor_accepted": False,
            "below_floor_reason": None,
            "approved_at": "2026-11-28T11:30:00Z",
        }
    }

    tier_definitions = {
        "SHG-KAVERI-01__kurta": {
            "group_id": "SHG-KAVERI-01",
            "product_type": "Standard Cotton Kurtas",
            "approved_by_group": True,
            "tiers": [
                {
                    "tier": "A",
                    "description": "Even seams, accurate collar alignment, no loose threads, clean press.",
                    "reference_photo_note": "Ref-Kurta-A: 12 stitches/inch, zero puckering.",
                    "multiplier": 1.0,
                },
                {
                    "tier": "B",
                    "description": "Minor fixable defect (loose thread or slight hem variance < 3mm).",
                    "reference_photo_note": "Ref-Kurta-B: minor trim needed at consolidation.",
                    "multiplier": 0.7,
                },
                {
                    "tier": "C",
                    "description": "Rework needed (uneven sleeve seam or buttonhole misalignment). Requires 2nd confirmation.",
                    "reference_photo_note": "Ref-Kurta-C: seam restitch required.",
                    "multiplier": 0.4,
                },
                {
                    "tier": "Rejected",
                    "description": "Fabric tear or irreparable cut. Rework window offered before final rejection; requires 2nd confirmation.",
                    "reference_photo_note": "Ref-Kurta-Rej: damaged front panel.",
                    "multiplier": 0.0,
                },
            ],
        }
    }

    checker_rosters = {
        order_id: {
            "order_id": order_id,
            "roster_order": ["m_priya", "m_meena", "m_sunita", "m_lakshmi", "m_geetha"],
            "primary_checker_id": "m_priya",
            "tier_distribution_by_checker": {
                "m_priya": {"A": 4, "B": 1, "C": 1, "Rejected": 0},
                "m_meena": {"A": 1, "B": 0, "C": 0, "Rejected": 0},
            },
        }
    }

    allocations: Dict[str, Any] = {}
    for task_type in ("cutting", "stitching", "finishing"):
        eligible: List[EligibleMember] = []
        for mid, m in members.items():
            if task_type in m["declared_skills"] and m["available"]:
                trust_val = skill_trusts[f"{mid}__{task_type}"]["current_score"]
                eligible.append(
                    EligibleMember(
                        member_id=mid,
                        name=m["name"],
                        trust=trust_val,
                        capacity=m["capacity_by_skill"].get(task_type, 25),
                        rotation_credit=m["rotation_credit"],
                    )
                )
        res = allocate_work(task_type, 150, eligible, phi=0.50)
        for a in res.allocations:
            alloc_id = f"alloc_{order_id}_{task_type}_{a.member_id}"
            allocations[alloc_id] = {
                "allocation_id": alloc_id,
                "order_id": order_id,
                "member_id": a.member_id,
                "member_name": a.name,
                "task_type": task_type,
                "trust_used": a.trust,
                "capacity_cap": a.capacity,
                "floor_share": a.floor_share,
                "trust_share": a.trust_share,
                "allocated_pieces": a.allocated_pieces,
                "rotation_credit_used": 0,
                "skipped_with_rotation_credit": a.skipped_with_rotation_credit,
                "approval_status": "APPROVED",
                "override_logged": False,
                "floor_exception_flag": False,
                "override_reason": None,
            }

    # Exact §4.7 worked example for Meena: 30 cutting (12 pts) + 20 stitching Tier A (20 pts) = 32 pts = ₹1,600
    deliveries: Dict[str, Any] = {
        "del_001": {
            "delivery_id": "del_001",
            "order_id": order_id,
            "allocation_id": f"alloc_{order_id}_stitching_m_meena",
            "member_id": "m_meena",
            "member_name": "Meena",
            "task_type": "stitching",
            "assigned_qty": 20,
            "declared_qty": 20,
            "confirmed_qty": 20,
            "days_late": 0.0,
            "tier": "A",
            "assigned_checker_id": "m_priya",
            "actual_checker_id": "m_priya",
            "second_confirmer_id": None,
            "status": "CONFIRMED",
            "photo_url": "garment_bundle_meena",
            "voice_note_transcript": "Finished my 20 pieces",
            "declared_at": "2026-12-01T14:20:00Z",
            "verified_at": "2026-12-01T17:10:00Z",
        },
        "del_002": {
            "delivery_id": "del_002",
            "order_id": order_id,
            "allocation_id": f"alloc_{order_id}_cutting_m_meena",
            "member_id": "m_meena",
            "member_name": "Meena",
            "task_type": "cutting",
            "assigned_qty": 30,
            "declared_qty": 30,
            "confirmed_qty": 30,
            "days_late": 0.0,
            "tier": "A",
            "assigned_checker_id": "m_priya",
            "actual_checker_id": "m_priya",
            "second_confirmer_id": None,
            "status": "CONFIRMED",
            "photo_url": None,
            "voice_note_transcript": "30 kurta panels cut.",
            "declared_at": "2026-12-01T11:00:00Z",
            "verified_at": "2026-12-01T17:12:00Z",
        },
        "del_003": {
            "delivery_id": "del_003",
            "order_id": order_id,
            "allocation_id": f"alloc_{order_id}_stitching_m_asha",
            "member_id": "m_asha",
            "member_name": "Asha",
            "task_type": "stitching",
            "assigned_qty": 20,
            "declared_qty": 22,
            "confirmed_qty": 20,
            "days_late": 0.0,
            "tier": "A",
            "assigned_checker_id": "m_priya",
            "actual_checker_id": "m_priya",
            "second_confirmer_id": None,
            "status": "CONFIRMED",
            "photo_url": None,
            "voice_note_transcript": "22 pieces finished on time.",
            "declared_at": "2026-12-02T09:15:00Z",
            "verified_at": "2026-12-02T12:00:00Z",
        },
        "del_004": {
            "delivery_id": "del_004",
            "order_id": order_id,
            "allocation_id": f"alloc_{order_id}_stitching_m_lakshmi",
            "member_id": "m_lakshmi",
            "member_name": "Lakshmi",
            "task_type": "stitching",
            "assigned_qty": 12,
            "declared_qty": 12,
            "confirmed_qty": 11,
            "days_late": 1.0,
            "tier": "C",
            "assigned_checker_id": "m_priya",
            "actual_checker_id": "m_priya",
            "second_confirmer_id": None,
            "status": "PENDING_SECOND_CONFIRMATION",
            "photo_url": None,
            "voice_note_transcript": "12 pieces submitted.",
            "declared_at": "2026-12-02T15:00:00Z",
            "verified_at": "2026-12-02T17:45:00Z",
        },
        "del_005": {
            "delivery_id": "del_005",
            "order_id": order_id,
            "allocation_id": f"alloc_{order_id}_stitching_m_priya",
            "member_id": "m_priya",
            "member_name": "Priya",
            "task_type": "stitching",
            "assigned_qty": 12,
            "declared_qty": 12,
            "confirmed_qty": None,
            "days_late": 0.0,
            "tier": None,
            "assigned_checker_id": "m_meena",  # Priya cannot grade herself; next on roster is Meena
            "actual_checker_id": None,
            "second_confirmer_id": None,
            "status": "DECLARED",
            "photo_url": None,
            "voice_note_transcript": "12 kurtas stitched, ready for check.",
            "declared_at": "2026-12-03T10:30:00Z",
            "verified_at": None,
        },
        "del_rest": {
            "delivery_id": "del_rest",
            "order_id": order_id,
            "allocation_id": f"alloc_{order_id}_finishing_m_sunita",
            "member_id": "m_sunita",
            "member_name": "Sunita Devi (Leader)",
            "task_type": "finishing",
            "assigned_qty": 150,
            "declared_qty": 150,
            "confirmed_qty": 150,
            "days_late": 0.0,
            "tier": "A",
            "assigned_checker_id": "m_priya",
            "actual_checker_id": "m_priya",
            "second_confirmer_id": None,
            "status": "CONFIRMED",
            "photo_url": None,
            "voice_note_transcript": "Group finishing batch consolidated.",
            "declared_at": "2026-12-03T11:00:00Z",
            "verified_at": "2026-12-03T15:00:00Z",
        },
    }

    # Additional active demo orders (ORD-015, ORD-016, ORD-017) for rich multi-order walkthroughs
    extra_specs = [
        {
            "order_id": "ORD-015",
            "product": "Handloom Cotton Tote Bags",
            "quantity": 120,
            "deadline_days": 14,
            "buyer_name": "EcoWeave Chennai Collective",
            "buyer_offer_per_piece": 140.0,
            "material_cost_per_piece": 58.0,
            "overhead_total": 1200.0,
            "feasibility_note": "12 active members; tote bag batch fits cleanly within 2-week capacity.",
            "status": "IN_DELIVERY",
            "created_at": "2026-12-02T09:00:00Z",
            "group_approved": True,
            "below_floor_accepted": False,
        },
        {
            "order_id": "ORD-016",
            "product": "Block-Printed School Uniform Shirts",
            "quantity": 200,
            "deadline_days": 28,
            "buyer_name": "Bharathi Vidyalaya Trust",
            "buyer_offer_per_piece": 150.0,
            "material_cost_per_piece": 95.0,
            "overhead_total": 1800.0,
            "feasibility_note": "Underpriced offer — labour falls below ₹60/pc floor. Needs counter-quote review.",
            "status": "PRICING_REVIEW",
            "created_at": "2026-12-05T11:15:00Z",
            "group_approved": False,
            "below_floor_accepted": False,
        },
        {
            "order_id": "ORD-017",
            "product": "Embroidered Linen Cushion Covers",
            "quantity": 90,
            "deadline_days": 18,
            "buyer_name": "FabCraft Bengaluru Studio",
            "buyer_offer_per_piece": 240.0,
            "material_cost_per_piece": 110.0,
            "overhead_total": 900.0,
            "feasibility_note": "High-margin craft order; finishing team scheduled for final trim & press.",
            "status": "ALLOCATED",
            "created_at": "2026-12-08T14:30:00Z",
            "group_approved": True,
            "below_floor_accepted": False,
        },
    ]

    governance_logs = [
        {
            "log_id": "gov_001",
            "order_id": order_id,
            "event": "COST_SHEET_APPROVED",
            "detail": "Sunita Devi & Kaveri Pengal SHG approved Cost Sheet for 150 kurtas @ ₹200/pc (projected labour ₹85/pc, above ₹60 floor).",
            "timestamp": "2026-11-28T11:30:00Z",
        }
    ]

    for idx, spec in enumerate(extra_specs, start=2):
        oid = spec["order_id"]
        qty = spec["quantity"]
        orders[oid] = {
            "order_id": oid,
            "group_id": "SHG-KAVERI-01",
            "group_name": "Kaveri Pengal SHG",
            "product": spec["product"],
            "quantity": qty,
            "task_breakdown": {"cutting": qty, "stitching": qty, "finishing": qty},
            "deadline_days": spec["deadline_days"],
            "buyer_name": spec["buyer_name"],
            "buyer_offer_per_piece": spec["buyer_offer_per_piece"],
            "feasibility_ok": spec["status"] != "PRICING_REVIEW",
            "feasibility_note": spec["feasibility_note"],
            "status": spec["status"],
            "created_at": spec["created_at"],
        }

        extra_cs = calculate_cost_sheet(
            quantity=qty,
            material_cost_per_piece=spec["material_cost_per_piece"],
            overhead_total=spec["overhead_total"],
            buyer_offer_per_piece=spec["buyer_offer_per_piece"],
            group_reserve_pct=0.05,
            min_labour_floor_per_piece=60.0,
            target_margin_pct=0.15,
        )
        cost_sheets[oid] = {
            "order_id": oid,
            "quantity": extra_cs.quantity,
            "material_cost_per_piece": extra_cs.material_cost_per_piece,
            "material_cost_total": extra_cs.material_cost_total,
            "overhead_total": extra_cs.overhead_total,
            "group_reserve_pct": extra_cs.group_reserve_pct,
            "group_reserve_total": extra_cs.group_reserve_total,
            "approved_costs_total": extra_cs.approved_costs_total,
            "buyer_offer_per_piece": extra_cs.buyer_offer_per_piece,
            "total_buyer_payment": extra_cs.total_buyer_payment,
            "distributable_labour_pool": extra_cs.distributable_labour_pool,
            "projected_labour_per_piece": extra_cs.projected_labour_per_piece,
            "min_labour_floor_per_piece": extra_cs.min_labour_floor_per_piece,
            "target_margin_pct": extra_cs.target_margin_pct,
            "price_floor_per_piece": extra_cs.price_floor_per_piece,
            "recommended_quote_per_piece": extra_cs.recommended_quote_per_piece,
            "below_floor_warning": extra_cs.below_floor_warning,
            "group_approved": spec["group_approved"],
            "below_floor_accepted": spec["below_floor_accepted"],
            "below_floor_reason": None,
            "approved_at": spec["created_at"] if spec["group_approved"] else None,
        }

        checker_rosters[oid] = {
            "order_id": oid,
            "roster_order": ["m_priya", "m_meena", "m_sunita", "m_lakshmi", "m_geetha"],
            "primary_checker_id": "m_priya",
            "tier_distribution_by_checker": {"m_priya": {"A": 2, "B": 0, "C": 0, "Rejected": 0}},
        }

        for task_type in ("cutting", "stitching", "finishing"):
            eligible_extra: List[EligibleMember] = []
            for mid, m in members.items():
                if task_type in m["declared_skills"] and m["available"]:
                    trust_val = skill_trusts[f"{mid}__{task_type}"]["current_score"]
                    eligible_extra.append(
                        EligibleMember(
                            member_id=mid,
                            name=m["name"],
                            trust=trust_val,
                            capacity=m["capacity_by_skill"].get(task_type, 25),
                            rotation_credit=m["rotation_credit"],
                        )
                    )
            extra_res = allocate_work(task_type, qty, eligible_extra, phi=0.50)
            for a in extra_res.allocations:
                aid = f"alloc_{oid}_{task_type}_{a.member_id}"
                allocations[aid] = {
                    "allocation_id": aid,
                    "order_id": oid,
                    "member_id": a.member_id,
                    "member_name": a.name,
                    "task_type": task_type,
                    "trust_used": a.trust,
                    "capacity_cap": a.capacity,
                    "floor_share": a.floor_share,
                    "trust_share": a.trust_share,
                    "allocated_pieces": a.allocated_pieces,
                    "rotation_credit_used": 0,
                    "skipped_with_rotation_credit": a.skipped_with_rotation_credit,
                    "approval_status": "APPROVED",
                    "override_logged": False,
                    "floor_exception_flag": False,
                    "override_reason": None,
                }

        governance_logs.append(
            {
                "log_id": f"gov_{idx:03d}",
                "order_id": oid,
                "event": "PRICE_FLOOR_WARNING" if extra_cs.below_floor_warning else "COST_SHEET_APPROVED",
                "detail": (
                    f"{spec['buyer_name']} offered ₹{spec['buyer_offer_per_piece']}/pc for {qty} {spec['product']} "
                    f"(projected labour ₹{extra_cs.projected_labour_per_piece}/pc vs ₹60 floor)."
                ),
                "timestamp": spec["created_at"],
            }
        )

    # Sample deliveries for ORD-015 (tote bags)
    deliveries["del_015_1"] = {
        "delivery_id": "del_015_1",
        "order_id": "ORD-015",
        "allocation_id": "alloc_ORD-015_stitching_m_meena",
        "member_id": "m_meena",
        "member_name": "Meena",
        "task_type": "stitching",
        "assigned_qty": allocations["alloc_ORD-015_stitching_m_meena"]["allocated_pieces"],
        "declared_qty": allocations["alloc_ORD-015_stitching_m_meena"]["allocated_pieces"],
        "confirmed_qty": allocations["alloc_ORD-015_stitching_m_meena"]["allocated_pieces"],
        "days_late": 0.0,
        "tier": "A",
        "assigned_checker_id": "m_priya",
        "actual_checker_id": "m_priya",
        "second_confirmer_id": None,
        "status": "CONFIRMED",
        "photo_url": None,
        "voice_note_transcript": "Completed my cotton tote bag batch with double-stitched handles.",
        "declared_at": "2026-12-06T10:10:00Z",
        "verified_at": "2026-12-06T13:20:00Z",
    }
    deliveries["del_015_2"] = {
        "delivery_id": "del_015_2",
        "order_id": "ORD-015",
        "allocation_id": "alloc_ORD-015_stitching_m_kavitha",
        "member_id": "m_kavitha",
        "member_name": "Kavitha",
        "task_type": "stitching",
        "assigned_qty": allocations["alloc_ORD-015_stitching_m_kavitha"]["allocated_pieces"],
        "declared_qty": allocations["alloc_ORD-015_stitching_m_kavitha"]["allocated_pieces"],
        "confirmed_qty": None,
        "days_late": 0.0,
        "tier": None,
        "assigned_checker_id": "m_priya",
        "actual_checker_id": None,
        "second_confirmer_id": None,
        "status": "DECLARED",
        "photo_url": None,
        "voice_note_transcript": "Tote bags stitched and bundled for inspection.",
        "declared_at": "2026-12-07T09:45:00Z",
        "verified_at": None,
    }
    deliveries["del_015_3"] = {
        "delivery_id": "del_015_3",
        "order_id": "ORD-015",
        "allocation_id": "alloc_ORD-015_stitching_m_anitha",
        "member_id": "m_anitha",
        "member_name": "Anitha",
        "task_type": "stitching",
        "assigned_qty": allocations["alloc_ORD-015_stitching_m_anitha"]["allocated_pieces"],
        "declared_qty": allocations["alloc_ORD-015_stitching_m_anitha"]["allocated_pieces"],
        "confirmed_qty": max(1, allocations["alloc_ORD-015_stitching_m_anitha"]["allocated_pieces"] - 1),
        "days_late": 0.0,
        "tier": "C",
        "assigned_checker_id": "m_priya",
        "actual_checker_id": "m_priya",
        "second_confirmer_id": None,
        "status": "PENDING_SECOND_CONFIRMATION",
        "photo_url": None,
        "voice_note_transcript": "One handle seam needs restitching.",
        "declared_at": "2026-12-07T14:00:00Z",
        "verified_at": "2026-12-07T16:30:00Z",
    }

    # Sample deliveries for ORD-017 (cushion covers)
    deliveries["del_017_1"] = {
        "delivery_id": "del_017_1",
        "order_id": "ORD-017",
        "allocation_id": "alloc_ORD-017_stitching_m_valli",
        "member_id": "m_valli",
        "member_name": "Valli",
        "task_type": "stitching",
        "assigned_qty": allocations["alloc_ORD-017_stitching_m_valli"]["allocated_pieces"],
        "declared_qty": allocations["alloc_ORD-017_stitching_m_valli"]["allocated_pieces"],
        "confirmed_qty": allocations["alloc_ORD-017_stitching_m_valli"]["allocated_pieces"],
        "days_late": 0.0,
        "tier": "A",
        "assigned_checker_id": "m_priya",
        "actual_checker_id": "m_priya",
        "second_confirmer_id": None,
        "status": "CONFIRMED",
        "photo_url": None,
        "voice_note_transcript": "Finished embroidered cushion covers on time.",
        "declared_at": "2026-12-10T11:30:00Z",
        "verified_at": "2026-12-10T14:15:00Z",
    }
    deliveries["del_017_2"] = {
        "delivery_id": "del_017_2",
        "order_id": "ORD-017",
        "allocation_id": "alloc_ORD-017_stitching_m_geetha",
        "member_id": "m_geetha",
        "member_name": "Geetha",
        "task_type": "stitching",
        "assigned_qty": allocations["alloc_ORD-017_stitching_m_geetha"]["allocated_pieces"],
        "declared_qty": allocations["alloc_ORD-017_stitching_m_geetha"]["allocated_pieces"],
        "confirmed_qty": None,
        "days_late": 0.0,
        "tier": None,
        "assigned_checker_id": "m_priya",
        "actual_checker_id": None,
        "second_confirmer_id": None,
        "status": "DECLARED",
        "photo_url": None,
        "voice_note_transcript": "Cushion cover zippers attached and ready for check.",
        "declared_at": "2026-12-11T10:00:00Z",
        "verified_at": None,
    }

    return {
        "seed_version": "2.2",
        "members": members,
        "consents": consents,
        "skill_trusts": skill_trusts,
        "orders": orders,
        "cost_sheets": cost_sheets,
        "tier_definitions": tier_definitions,
        "checker_rosters": checker_rosters,
        "allocations": allocations,
        "deliveries": deliveries,
        "payouts": {},
        "disputes": {},
        "governance_logs": governance_logs,
    }
