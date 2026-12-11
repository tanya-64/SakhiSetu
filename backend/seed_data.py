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

    return {
        "seed_version": "2.1",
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
        "governance_logs": [
            {
                "log_id": "gov_001",
                "order_id": order_id,
                "event": "COST_SHEET_APPROVED",
                "detail": "Sunita Devi & Kaveri Pengal SHG approved Cost Sheet for 150 kurtas @ ₹200/pc (projected labour ₹85/pc, above ₹60 floor).",
                "timestamp": "2026-11-28T11:30:00Z",
            }
        ],
    }
