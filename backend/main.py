"""FastAPI application for SakhiSetu: REST API, Twilio WhatsApp webhook, and SPA hosting."""

from __future__ import annotations

import asyncio
import csv
import io
import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Set

from fastapi import FastAPI, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from backend.ai_agent import format_spoken_explanation, parse_voice_intent
from backend.db import db
from backend.engine import (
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
from backend.models import (
    ConfirmPayoutRequest,
    CostSheetApproveRequest,
    CostSheetCalculateRequest,
    DeclareDeliveryRequest,
    GenerateAllocationRequest,
    ManualAllocationEditRequest,
    RaiseDisputeRequest,
    ResolveDisputeRequest,
    SecondConfirmDowngradeRequest,
    TtsRequest,
    UpdateMemberAvailabilityRequest,
    VerifyDeliveryRequest,
    VerifyPinRequest,
    VoiceIntentRequest,
)
from backend.seed_data import hash_pin


def _now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


_sse_queues: Set[asyncio.Queue] = set()
_event_loop: Optional[asyncio.AbstractEventLoop] = None


def _get_latest_active_order_id() -> str:
    state_doc = db.get_doc("system_state", "global")
    if state_doc and state_doc.get("latest_active_order_id"):
        return str(state_doc["latest_active_order_id"])
    return "ORD-014"


def _set_latest_active_order_id(order_id: str) -> None:
    db.set_doc("system_state", "global", {"latest_active_order_id": order_id, "updated_at": _now_iso()})


def _notify_sync(event_type: str = "state_updated", order_id: str = "ORD-014") -> None:
    latest_id = _get_latest_active_order_id()
    payload = json.dumps(
        {
            "type": event_type,
            "order_id": order_id,
            "latest_active_order_id": latest_id,
            "ts": _now_iso(),
        }
    )
    if _event_loop is not None and _sse_queues:
        for q in list(_sse_queues):
            _event_loop.call_soon_threadsafe(q.put_nowait, payload)


def _log_gov(order_id: str, event: str, detail: str) -> None:
    db.append_governance_log(
        {
            "log_id": f"gov_{uuid.uuid4().hex[:8]}",
            "order_id": order_id,
            "event": event,
            "detail": detail,
            "timestamp": _now_iso(),
        }
    )
    _notify_sync(event, order_id)


app = FastAPI(title="SakhiSetu API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> Dict[str, Any]:
    import os

    return {
        "status": "ok",
        "db_mode": db.mode,
        "gemini_configured": bool(os.getenv("GEMINI_API_KEY", "").strip()),
        "version": "2.0.0",
    }


@app.get("/api/state")
def get_global_state() -> Dict[str, Any]:
    return {
        "latest_active_order_id": _get_latest_active_order_id(),
        "db_mode": db.mode,
    }


@app.get("/api/events")
async def sse_events() -> StreamingResponse:
    """Server-Sent Events stream for real-time sync between /whatsapp and /dashboard."""
    global _event_loop
    _event_loop = asyncio.get_running_loop()
    q: asyncio.Queue = asyncio.Queue()
    _sse_queues.add(q)

    async def event_generator():
        try:
            yield f"data: {json.dumps({'type': 'connected', 'ts': _now_iso()})}\n\n"
            while True:
                try:
                    msg = await asyncio.wait_for(q.get(), timeout=20.0)
                    yield f"data: {msg}\n\n"
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        finally:
            _sse_queues.discard(q)

    return StreamingResponse(event_generator(), media_type="text/event-stream")


class LoginRequest(BaseModel):
    email: str
    password: str


@app.post("/api/auth/login")
def login(req: LoginRequest) -> Dict[str, Any]:
    """Authenticate Leader, Federation Admin, or Member for /admin & /dashboard."""
    email = req.email.strip().lower()
    pw = req.password.strip()
    accounts = {
        "admin@sakhisetu.org": {"name": "Federation Admin", "role": "admin", "password": "sakhi2026"},
        "leader@kaverishg.org": {"name": "Sunita Devi (Leader)", "role": "leader", "password": "sakhi2026"},
        "meena@kaverishg.org": {"name": "Meena", "role": "member", "password": "sakhi2026"},
    }
    acc = accounts.get(email)
    if not acc or acc["password"] != pw:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return {
        "token": f"sakhi_{acc['role']}_{uuid.uuid4().hex[:10]}",
        "email": email,
        "name": acc["name"],
        "role": acc["role"],
    }


@app.post("/api/demo/reset")
def reset_demo() -> Dict[str, Any]:
    db.reset_seed()
    _set_latest_active_order_id("ORD-014")
    _notify_sync("demo_reset", "ORD-014")
    return {"status": "reset_complete", "db_mode": db.mode, "latest_active_order_id": "ORD-014"}


# --- Members & Trust ---


@app.get("/api/members")
def list_members() -> List[Dict[str, Any]]:
    members = db.get_all("members")
    # Never leak voice_pin_hash to frontend
    sanitized = []
    for m in members:
        copy = dict(m)
        copy.pop("voice_pin_hash", None)
        sanitized.append(copy)
    return sorted(sanitized, key=lambda x: x["name"])


@app.patch("/api/members/{member_id}/availability")
def update_availability(member_id: str, req: UpdateMemberAvailabilityRequest) -> Dict[str, Any]:
    member = db.get_doc("members", member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    member["available"] = req.available
    if req.capacity_by_skill is not None:
        member["capacity_by_skill"] = req.capacity_by_skill
    db.set_doc("members", member_id, member)
    _log_gov(
        "ORD-014",
        "AVAILABILITY_UPDATED",
        f"{member['name']} marked {'available' if req.available else 'unavailable'}. Trust score untouched (§5.4).",
    )
    copy = dict(member)
    copy.pop("voice_pin_hash", None)
    return copy


@app.get("/api/trust")
def list_trust_records() -> List[Dict[str, Any]]:
    records = db.get_all("skill_trusts")
    return sorted(records, key=lambda x: (x["member_name"], x["skill"]))


@app.get("/api/governance-logs")
def list_governance_logs(order_id: Optional[str] = None) -> List[Dict[str, Any]]:
    return db.get_governance_logs(order_id=order_id)


# --- Orders & Costing ---


@app.get("/api/orders")
def list_orders() -> List[Dict[str, Any]]:
    return db.get_all("orders")


@app.get("/api/orders/{order_id}")
def get_order_bundle(order_id: str) -> Dict[str, Any]:
    order = db.get_doc("orders", order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    cost_sheet = db.get_doc("cost_sheets", order_id)
    roster = db.get_doc("checker_rosters", order_id)
    tier_defs = db.get_all("tier_definitions")
    return {
        "order": order,
        "cost_sheet": cost_sheet,
        "checker_roster": roster,
        "tier_definitions": tier_defs,
    }


@app.post("/api/orders/{order_id}/cost-sheet/calculate")
def calculate_order_cost_sheet(order_id: str, req: CostSheetCalculateRequest) -> Dict[str, Any]:
    order = db.get_doc("orders", order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    cs = calculate_cost_sheet(
        quantity=req.quantity,
        material_cost_per_piece=req.material_cost_per_piece,
        overhead_total=req.overhead_total,
        buyer_offer_per_piece=req.buyer_offer_per_piece,
        group_reserve_pct=req.group_reserve_pct,
        min_labour_floor_per_piece=req.min_labour_floor_per_piece,
        target_margin_pct=req.target_margin_pct,
    )
    existing = db.get_doc("cost_sheets", order_id) or {}
    payload = {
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
        "group_approved": False,
        "below_floor_accepted": existing.get("below_floor_accepted", False),
        "below_floor_reason": existing.get("below_floor_reason"),
        "approved_at": None,
    }
    db.set_doc("cost_sheets", order_id, payload)
    order["buyer_offer_per_piece"] = cs.buyer_offer_per_piece
    order["quantity"] = cs.quantity
    db.set_doc("orders", order_id, order)
    _set_latest_active_order_id(order_id)
    _notify_sync("COST_SHEET_UPDATED", order_id)
    spoken = format_spoken_explanation("cost_sheet", payload)
    return {"cost_sheet": payload, "spoken_summary": spoken}


@app.post("/api/orders/{order_id}/cost-sheet/approve")
def approve_cost_sheet(order_id: str, req: CostSheetApproveRequest) -> Dict[str, Any]:
    cs = db.get_doc("cost_sheets", order_id)
    if not cs:
        raise HTTPException(status_code=404, detail="Cost sheet not found")
    if cs["below_floor_warning"] and not req.below_floor_accepted:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Buyer offer ₹{cs['buyer_offer_per_piece']} is below the price floor "
                f"₹{cs['price_floor_per_piece']}. Explicit below-floor group acceptance is required (§4.2)."
            ),
        )
    if cs["below_floor_warning"] and not (req.below_floor_reason and req.below_floor_reason.strip()):
        raise HTTPException(
            status_code=400,
            detail="A logged group reason is required to accept a below-floor offer.",
        )
    cs["group_approved"] = True
    cs["below_floor_accepted"] = req.below_floor_accepted
    cs["below_floor_reason"] = req.below_floor_reason
    cs["approved_at"] = _now_iso()
    db.set_doc("cost_sheets", order_id, cs)
    _set_latest_active_order_id(order_id)
    _log_gov(
        order_id,
        "COST_SHEET_APPROVED",
        (
            f"Approved at ₹{cs['buyer_offer_per_piece']}/pc (below-floor override: {req.below_floor_reason})"
            if cs["below_floor_warning"]
            else f"Approved at ₹{cs['buyer_offer_per_piece']}/pc (labour ₹{cs['projected_labour_per_piece']}/pc)."
        ),
    )
    return cs


# --- Allocations ---


@app.get("/api/orders/{order_id}/allocations")
def list_allocations(order_id: str, task_type: Optional[str] = None) -> List[Dict[str, Any]]:
    rows = [a for a in db.get_all("allocations") if a["order_id"] == order_id]
    if task_type:
        rows = [a for a in rows if a["task_type"] == task_type]
    return sorted(rows, key=lambda x: (-x["allocated_pieces"], x["member_name"]))


@app.post("/api/orders/{order_id}/allocations/generate")
def generate_allocations(order_id: str, req: GenerateAllocationRequest) -> Dict[str, Any]:
    order = db.get_doc("orders", order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    total_pieces = order["task_breakdown"].get(req.task_type, order["quantity"])
    members = db.get_all("members")
    eligible: List[EligibleMember] = []
    for m in members:
        if m.get("available", True) and req.task_type in m.get("declared_skills", []):
            trust_rec = db.get_doc("skill_trusts", f"{m['member_id']}__{req.task_type}")
            trust_val = trust_rec["current_score"] if trust_rec else 0.60
            cap = m.get("capacity_by_skill", {}).get(req.task_type, 25)
            if cap > 0:
                eligible.append(
                    EligibleMember(
                        member_id=m["member_id"],
                        name=m["name"],
                        trust=trust_val,
                        capacity=cap,
                        rotation_credit=m.get("rotation_credit", 0),
                    )
                )

    res = allocate_work(req.task_type, total_pieces, eligible, phi=req.phi)
    saved: List[Dict[str, Any]] = []
    for a in res.allocations:
        alloc_id = f"alloc_{order_id}_{req.task_type}_{a.member_id}"
        rec = {
            "allocation_id": alloc_id,
            "order_id": order_id,
            "member_id": a.member_id,
            "member_name": a.name,
            "task_type": req.task_type,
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
        db.set_doc("allocations", alloc_id, rec)
        saved.append(rec)

        if a.skipped_with_rotation_credit:
            m_doc = db.get_doc("members", a.member_id)
            if m_doc:
                m_doc["rotation_credit"] = m_doc.get("rotation_credit", 0) + 1
                db.set_doc("members", a.member_id, m_doc)

    _log_gov(
        order_id,
        "ALLOCATION_GENERATED",
        f"Generated {req.task_type} allocation for {res.total_pieces} pcs (φ={req.phi}, floor={res.guaranteed_floor_per_member} pcs).",
    )
    return {
        "task_type": req.task_type,
        "total_pieces": res.total_pieces,
        "guaranteed_floor_per_member": res.guaranteed_floor_per_member,
        "capacity_shortfall": res.capacity_shortfall,
        "allocations": saved,
    }


@app.post("/api/orders/{order_id}/allocations/edit")
def edit_allocations(order_id: str, req: ManualAllocationEditRequest) -> Dict[str, Any]:
    existing = [
        a
        for a in db.get_all("allocations")
        if a["order_id"] == order_id and a["task_type"] == req.task_type
    ]
    if not existing:
        raise HTTPException(status_code=404, detail="No allocations found for task")

    total_pieces = sum(a["allocated_pieces"] for a in existing)
    eligible = [
        EligibleMember(
            member_id=a["member_id"],
            name=a["member_name"],
            trust=a["trust_used"],
            capacity=a["capacity_cap"],
        )
        for a in existing
        if not a.get("skipped_with_rotation_credit")
    ]
    check = validate_manual_allocation(
        req.proposed_pieces,
        eligible,
        total_pieces,
        phi=0.50,
        group_exception_reason=req.group_exception_reason,
    )
    if not check.valid:
        breached_names = ", ".join(
            m.name for m in eligible if m.member_id in check.breached_member_ids
        )
        localized_warn = format_spoken_explanation(
            "floor_breach",
            {"member_names": breached_names, "guaranteed_floor": check.guaranteed_floor},
            language=req.language,
        )
        raise HTTPException(
            status_code=409,
            detail={
                "floor_breach": True,
                "guaranteed_floor": check.guaranteed_floor,
                "breached_member_ids": check.breached_member_ids,
                "warning_message": localized_warn,
            },
        )

    updated = []
    for a in existing:
        new_qty = req.proposed_pieces.get(a["member_id"], a["allocated_pieces"])
        if new_qty != a["allocated_pieces"]:
            a["allocated_pieces"] = new_qty
            a["override_logged"] = True
            a["floor_exception_flag"] = a["member_id"] in check.breached_member_ids
            a["override_reason"] = req.group_exception_reason or "Leader reallocation within floor"
            db.set_doc("allocations", a["allocation_id"], a)
        updated.append(a)

    if check.floor_breach:
        _log_gov(
            order_id,
            "FLOOR_EXCEPTION_OVERRIDE",
            f"Leader overrode floor for {req.task_type} ({check.breached_member_ids}). Reason: {req.group_exception_reason}",
        )
    else:
        _log_gov(order_id, "ALLOCATION_EDITED", f"Leader edited {req.task_type} within fairness floor.")

    return {"status": "updated", "floor_breach_logged": check.floor_breach, "allocations": updated}


# --- Delivery & Quality Governance ---


@app.get("/api/orders/{order_id}/deliveries")
def list_deliveries(order_id: str) -> List[Dict[str, Any]]:
    rows = [d for d in db.get_all("deliveries") if d["order_id"] == order_id]
    return sorted(rows, key=lambda x: x["declared_at"], reverse=True)


@app.post("/api/orders/{order_id}/deliveries/declare")
def declare_delivery(order_id: str, req: DeclareDeliveryRequest) -> Dict[str, Any]:
    alloc = db.get_doc("allocations", req.allocation_id)
    if not alloc or alloc["order_id"] != order_id:
        raise HTTPException(status_code=404, detail="Allocation not found")
    roster = db.get_doc("checker_rosters", order_id)
    if not roster:
        raise HTTPException(status_code=404, detail="Checker roster not found")

    assigned_checker = assign_checker_for_member(
        alloc["member_id"],
        roster["roster_order"],
        roster["primary_checker_id"],
    )
    delivery_id = f"del_{uuid.uuid4().hex[:6]}"
    rec = {
        "delivery_id": delivery_id,
        "order_id": order_id,
        "allocation_id": alloc["allocation_id"],
        "member_id": alloc["member_id"],
        "member_name": alloc["member_name"],
        "task_type": alloc["task_type"],
        "assigned_qty": alloc["allocated_pieces"],
        "declared_qty": req.declared_qty,
        "confirmed_qty": None,
        "days_late": 0.0,
        "tier": None,
        "assigned_checker_id": assigned_checker,
        "actual_checker_id": None,
        "second_confirmer_id": None,
        "status": "DECLARED",
        "photo_url": req.photo_url,
        "voice_note_transcript": req.voice_note_transcript or f"Submitted {req.declared_qty} pieces.",
        "declared_at": _now_iso(),
        "verified_at": None,
    }
    db.set_doc("deliveries", delivery_id, rec)
    _notify_sync("DELIVERY_DECLARED", order_id)
    return rec


def _apply_trust_and_checker_stats(delivery: Dict[str, Any]) -> Dict[str, Any]:
    """Update contextual skill-trust and checker bias audit log on CONFIRMED delivery."""
    trust_key = f"{delivery['member_id']}__{delivery['task_type']}"
    trust_rec = db.get_doc("skill_trusts", trust_key) or {
        "member_id": delivery["member_id"],
        "member_name": delivery["member_name"],
        "skill": delivery["task_type"],
        "current_score": 0.60,
        "outcome_count": 0,
        "rolling_history": [],
    }
    upd = update_trust_score(
        trust_old=trust_rec["current_score"],
        assigned_qty=max(1, delivery["assigned_qty"]),
        confirmed_qty=delivery["confirmed_qty"],
        days_late=delivery["days_late"],
        tier=delivery["tier"],
    )
    trust_rec["current_score"] = round(upd.trust_new, 2)
    trust_rec["outcome_count"] = trust_rec.get("outcome_count", 0) + 1
    trust_rec.setdefault("rolling_history", []).append(
        {
            "delivery_id": delivery["delivery_id"],
            "T": upd.timeliness,
            "Q": upd.quantity_accuracy,
            "K": upd.quality_consistency,
            "o": upd.outcome_score,
            "trust_new": trust_rec["current_score"],
            "timestamp": _now_iso(),
        }
    )
    db.set_doc("skill_trusts", trust_key, trust_rec)

    roster = db.get_doc("checker_rosters", delivery["order_id"])
    if roster and delivery.get("actual_checker_id"):
        cid = delivery["actual_checker_id"]
        dist = roster.setdefault("tier_distribution_by_checker", {}).setdefault(
            cid, {"A": 0, "B": 0, "C": 0, "Rejected": 0}
        )
        dist[delivery["tier"]] = dist.get(delivery["tier"], 0) + 1
        db.set_doc("checker_rosters", delivery["order_id"], roster)

    return trust_rec


@app.post("/api/deliveries/{delivery_id}/verify")
def verify_delivery(delivery_id: str, req: VerifyDeliveryRequest) -> Dict[str, Any]:
    delivery = db.get_doc("deliveries", delivery_id)
    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found")
    if req.checker_id == delivery["member_id"]:
        raise HTTPException(
            status_code=403,
            detail="Governance violation: a member cannot grade her own output (§5.6).",
        )

    delivery["confirmed_qty"] = req.confirmed_qty
    delivery["days_late"] = req.days_late
    delivery["tier"] = req.tier
    delivery["actual_checker_id"] = req.checker_id
    delivery["verified_at"] = _now_iso()

    trust_rec = None
    if requires_second_confirmation(req.tier):
        delivery["status"] = "PENDING_SECOND_CONFIRMATION"
        _log_gov(
            delivery["order_id"],
            "DOWNGRADE_PENDING_CONFIRMATION",
            f"{delivery['member_name']} graded Tier {req.tier} by {req.checker_id}. Awaiting 2nd member confirmation (§5.6).",
        )
    else:
        delivery["status"] = "CONFIRMED"
        trust_rec = _apply_trust_and_checker_stats(delivery)

    db.set_doc("deliveries", delivery_id, delivery)
    _notify_sync("DELIVERY_VERIFIED", delivery["order_id"])
    return {"delivery": delivery, "trust_updated": trust_rec}


@app.post("/api/deliveries/{delivery_id}/second-confirm")
def second_confirm_downgrade(delivery_id: str, req: SecondConfirmDowngradeRequest) -> Dict[str, Any]:
    delivery = db.get_doc("deliveries", delivery_id)
    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found")
    if delivery["status"] != "PENDING_SECOND_CONFIRMATION":
        raise HTTPException(status_code=400, detail="Delivery is not pending second confirmation")
    if req.second_confirmer_id in (delivery["actual_checker_id"], delivery["member_id"]):
        raise HTTPException(
            status_code=403,
            detail="Second confirmation must come from a distinct third member (§5.6).",
        )

    delivery["second_confirmer_id"] = req.second_confirmer_id
    if req.accept_downgrade:
        delivery["status"] = "CONFIRMED_REJECTED" if delivery["tier"] == "Rejected" else "CONFIRMED"
        trust_rec = _apply_trust_and_checker_stats(delivery)
        _log_gov(
            delivery["order_id"],
            "DOWNGRADE_SECOND_CONFIRMED",
            f"Second member {req.second_confirmer_id} confirmed Tier {delivery['tier']} for {delivery['member_name']}.",
        )
    else:
        delivery["tier"] = "B"
        delivery["status"] = "CONFIRMED"
        trust_rec = _apply_trust_and_checker_stats(delivery)
        _log_gov(
            delivery["order_id"],
            "DOWNGRADE_REVISED_TO_B",
            f"Second member {req.second_confirmer_id} overruled downgrade; revised to Tier B for {delivery['member_name']}.",
        )

    db.set_doc("deliveries", delivery_id, delivery)
    _notify_sync("DELIVERY_VERIFIED", delivery["order_id"])
    return {"delivery": delivery, "trust_updated": trust_rec}


# --- Payouts & Voice PIN Privacy ---


@app.get("/api/orders/{order_id}/payouts")
def list_payouts(order_id: str) -> Dict[str, Any]:
    payouts = [p for p in db.get_all("payouts") if p["order_id"] == order_id]
    cs = db.get_doc("cost_sheets", order_id)
    # Public group summary does not expose private earnings unless unlocked via PIN,
    # while showing confirmation status & group totals per §8.
    summary_rows = []
    for p in sorted(payouts, key=lambda x: x["member_name"]):
        summary_rows.append(
            {
                "payout_id": p["payout_id"],
                "order_id": p["order_id"],
                "member_id": p["member_id"],
                "member_name": p["member_name"],
                "confirmation_status": p["confirmation_status"],
                "confirmed_at": p.get("confirmed_at"),
                "disbursement_status": p["disbursement_status"],
                "points": p["points"],
                "total_order_points": p["total_order_points"],
                "distributable_pool": p["distributable_pool"],
            }
        )
    return {
        "order_id": order_id,
        "cost_sheet": cs,
        "payouts": summary_rows,
        "confirmed_count": sum(1 for p in payouts if p["confirmation_status"] == "CONFIRMED"),
        "total_members": len(payouts),
    }


@app.post("/api/orders/{order_id}/payouts/calculate")
def calculate_order_payouts(order_id: str) -> Dict[str, Any]:
    cs = db.get_doc("cost_sheets", order_id)
    if not cs:
        raise HTTPException(status_code=404, detail="Cost sheet not found")

    deliveries = [
        d
        for d in db.get_all("deliveries")
        if d["order_id"] == order_id and d["status"] in ("CONFIRMED", "CONFIRMED_REJECTED")
    ]
    if not deliveries:
        raise HTTPException(status_code=400, detail="No confirmed deliveries yet to compute payouts.")

    entries = [
        ConfirmedTaskEntry(
            member_id=d["member_id"],
            member_name=d["member_name"],
            task_type=d["task_type"],
            confirmed_qty=d["confirmed_qty"] or 0,
            tier=d["tier"] or "A",
        )
        for d in deliveries
    ]
    res = calculate_payouts(
        entries=entries,
        total_buyer_payment=cs["total_buyer_payment"],
        approved_costs_total=cs["approved_costs_total"],
    )

    saved = []
    for mp in res.member_payouts:
        pid = f"pay_{order_id}_{mp.member_id}"
        existing = db.get_doc("payouts", pid)
        rec = {
            "payout_id": pid,
            "order_id": order_id,
            "member_id": mp.member_id,
            "member_name": mp.member_name,
            "points": mp.points,
            "total_order_points": res.total_points,
            "distributable_pool": res.distributable_pool_rupees,
            "calculated_share_rupees": mp.payout_rupees,
            "confirmation_status": existing["confirmation_status"] if existing else "PROVISIONAL",
            "confirmed_at": existing.get("confirmed_at") if existing else None,
            "disbursement_status": existing.get("disbursement_status", "PENDING") if existing else "PENDING",
        }
        db.set_doc("payouts", pid, rec)
        saved.append(rec)

    _log_gov(
        order_id,
        "PAYOUTS_CALCULATED",
        f"Calculated provisional payouts for {len(saved)} members (₹{res.rate_per_point_rupees}/pt, reserve residual ₹{res.group_reserve_residual_rupees}).",
    )
    return {
        "total_points": res.total_points,
        "rate_per_point_rupees": res.rate_per_point_rupees,
        "distributable_pool_rupees": res.distributable_pool_rupees,
        "group_reserve_residual_rupees": res.group_reserve_residual_rupees,
        "member_count": len(saved),
    }


def _verify_member_pin(member_id: str, pin: str) -> Dict[str, Any]:
    member = db.get_doc("members", member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    if member["voice_pin_hash"] != hash_pin(pin.strip()):
        raise HTTPException(status_code=401, detail="Invalid 4-digit Voice PIN")
    return member


@app.post("/api/orders/{order_id}/payouts/private-readback")
def private_payout_readback(order_id: str, req: VerifyPinRequest) -> Dict[str, Any]:
    member = _verify_member_pin(req.member_id, req.pin)
    pid = f"pay_{order_id}_{req.member_id}"
    payout = db.get_doc("payouts", pid)
    if not payout:
        raise HTTPException(status_code=404, detail="No payout record found for this member yet. Run payout calculation first.")

    deliveries = [
        d
        for d in db.get_all("deliveries")
        if d["order_id"] == order_id and d["member_id"] == req.member_id
    ]
    spoken = format_spoken_explanation(
        "payout",
        {
            "order_id": order_id,
            "member_name": member["name"],
            "points": payout["points"],
            "total_points": payout["total_order_points"],
            "payout_rupees": payout["calculated_share_rupees"],
        },
        language=req.language or member.get("language", "ta-IN"),
    )
    return {
        "payout": payout,
        "deliveries": deliveries,
        "spoken_readback": spoken,
        "shared_phone_flagged": member.get("shared_phone_flagged", False),
    }


@app.post("/api/orders/{order_id}/payouts/confirm")
def confirm_member_payout(order_id: str, req: ConfirmPayoutRequest) -> Dict[str, Any]:
    member = _verify_member_pin(req.member_id, req.pin)
    pid = f"pay_{order_id}_{req.member_id}"
    payout = db.get_doc("payouts", pid)
    if not payout:
        raise HTTPException(status_code=404, detail="Payout record not found")

    payout["confirmation_status"] = "CONFIRMED"
    payout["confirmed_at"] = _now_iso()
    db.set_doc("payouts", pid, payout)
    _log_gov(
        order_id,
        "PAYOUT_MEMBER_CONFIRMED",
        f"{member['name']} voice-confirmed her payout of ₹{payout['calculated_share_rupees']} via Voice PIN (§4.8).",
    )
    return payout


# --- Disputes (Firewalled from Trust) ---


@app.get("/api/orders/{order_id}/disputes")
def list_disputes(order_id: str) -> List[Dict[str, Any]]:
    rows = [d for d in db.get_all("disputes") if d["order_id"] == order_id]
    return sorted(rows, key=lambda x: x["created_at"], reverse=True)


@app.post("/api/orders/{order_id}/disputes")
def raise_dispute(order_id: str, req: RaiseDisputeRequest) -> Dict[str, Any]:
    member = db.get_doc("members", req.member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    audit_trail: Dict[str, Any] = {"reference_id": req.reference_id, "contested_item": req.contested_item}
    if req.contested_item in ("delivery", "tier"):
        deliv = db.get_doc("deliveries", req.reference_id)
        if deliv:
            audit_trail.update(
                {
                    "assigned_qty": deliv["assigned_qty"],
                    "declared_qty": deliv["declared_qty"],
                    "confirmed_qty": deliv["confirmed_qty"],
                    "tier": deliv["tier"],
                    "checker_id": deliv.get("actual_checker_id") or deliv["assigned_checker_id"],
                    "second_confirmer_id": deliv.get("second_confirmer_id"),
                }
            )

    arbiter = "FEDERATION_STAFF" if req.leader_involved else "GROUP_MEETING"
    dispute_id = f"disp_{uuid.uuid4().hex[:6]}"
    rec = {
        "dispute_id": dispute_id,
        "order_id": order_id,
        "raised_by_member_id": member["member_id"],
        "raised_by_name": member["name"],
        "contested_item": req.contested_item,
        "reference_id": req.reference_id,
        "reason": req.reason,
        "audit_trail_surfaced": audit_trail,
        "arbiter": arbiter,
        "escalated_to_federation": req.leader_involved,
        "status": "ESCALATED" if req.leader_involved else "OPEN",
        "resolution_note": None,
        "created_at": _now_iso(),
    }
    db.set_doc("disputes", dispute_id, rec)
    _log_gov(
        order_id,
        "DISPUTE_FILED",
        f"{member['name']} filed dispute on {req.contested_item} ({req.reference_id}). Trust score UNTOUCHED (§5.7).",
    )
    return {
        "dispute": rec,
        "firewall_notice": "Your trust score is completely untouched by filing this dispute (§5.7).",
    }


@app.post("/api/disputes/{dispute_id}/resolve")
def resolve_dispute(dispute_id: str, req: ResolveDisputeRequest) -> Dict[str, Any]:
    dispute = db.get_doc("disputes", dispute_id)
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")
    dispute["arbiter"] = req.arbiter_role
    dispute["resolution_note"] = req.resolution_note
    dispute["escalated_to_federation"] = req.escalate_to_federation or req.arbiter_role == "FEDERATION_STAFF"
    dispute["status"] = "ESCALATED" if req.escalate_to_federation else "RESOLVED"
    db.set_doc("disputes", dispute_id, dispute)
    _log_gov(
        dispute["order_id"],
        "DISPUTE_RESOLVED",
        f"Dispute {dispute_id} handled by {req.arbiter_role}: {req.resolution_note}. Trust untouched by dispute itself.",
    )
    return dispute


# --- LokOS Export ---


@app.get("/api/orders/{order_id}/lokos-export")
def export_lokos(order_id: str) -> Dict[str, Any]:
    order = db.get_doc("orders", order_id)
    cs = db.get_doc("cost_sheets", order_id)
    payouts = [p for p in db.get_all("payouts") if p["order_id"] == order_id]

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "SHG_Group_ID",
            "Order_ID",
            "Member_ID",
            "Member_Name",
            "Points",
            "Total_Points",
            "Distributable_Pool_INR",
            "Payout_INR",
            "Member_Voice_Confirmation",
            "Disbursement_Status",
        ]
    )
    for p in sorted(payouts, key=lambda x: x["member_name"]):
        writer.writerow(
            [
                order["group_id"] if order else "SHG-KAVERI-01",
                order_id,
                p["member_id"],
                p["member_name"],
                p["points"],
                p["total_order_points"],
                p["distributable_pool"],
                p["calculated_share_rupees"],
                p["confirmation_status"],
                p["disbursement_status"],
            ]
        )
    return {
        "order_id": order_id,
        "format": "LokOS-Reconciliation-v1",
        "cost_sheet_summary": cs,
        "csv": buf.getvalue(),
        "records": payouts,
    }


# --- Voice & WhatsApp Intent Pipeline + Twilio Webhook ---


def _next_order_id() -> str:
    orders = db.get_all("orders")
    max_num = 14
    for o in orders:
        oid = o.get("order_id", "")
        if oid.startswith("ORD-"):
            try:
                max_num = max(max_num, int(oid.split("-")[1]))
            except ValueError:
                pass
    return f"ORD-{max_num + 1:03d}"


def _create_dynamic_order(
    product: str,
    qty: int,
    offer: float,
    days: int,
    duration_label: str,
) -> tuple[str, Dict[str, Any]]:
    new_oid = _next_order_id()
    cs = calculate_cost_sheet(
        quantity=qty,
        material_cost_per_piece=95.0,
        overhead_total=round(10.0 * qty, 2),
        buyer_offer_per_piece=offer,
        group_reserve_pct=0.05,
        min_labour_floor_per_piece=60.0,
        target_margin_pct=0.15,
    )
    order_doc = {
        "order_id": new_oid,
        "group_id": "SHG-KAVERI-01",
        "group_name": "Kaveri Pengal SHG",
        "product": product.title(),
        "quantity": qty,
        "task_breakdown": {"cutting": qty, "stitching": qty, "finishing": qty},
        "deadline_days": days,
        "duration_label": duration_label,
        "buyer_name": "Regional Bulk Buyer",
        "buyer_offer_per_piece": offer,
        "feasibility_ok": True,
        "feasibility_note": f"12 active members · {duration_label} timeline feasible.",
        "status": "COSTED",
        "created_at": _now_iso(),
    }
    db.set_doc("orders", new_oid, order_doc)

    cost_doc = {
        "order_id": new_oid,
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
        "group_approved": not cs.below_floor_warning,
        "below_floor_accepted": False,
        "below_floor_reason": None,
        "approved_at": _now_iso() if not cs.below_floor_warning else None,
    }
    db.set_doc("cost_sheets", new_oid, cost_doc)

    db.set_doc(
        "checker_rosters",
        new_oid,
        {
            "order_id": new_oid,
            "roster_order": ["m_priya", "m_meena", "m_sunita", "m_lakshmi", "m_geetha"],
            "primary_checker_id": "m_priya",
            "tier_distribution_by_checker": {},
        },
    )

    members = db.get_all("members")
    min_cap_for_order = max(35, (qty // max(1, len(members))) + 15)
    for task_type in ("cutting", "stitching", "finishing"):
        eligible: List[EligibleMember] = []
        for m in members:
            if m.get("available", True) and task_type in m.get("declared_skills", []):
                trust_rec = db.get_doc("skill_trusts", f"{m['member_id']}__{task_type}")
                trust_val = trust_rec["current_score"] if trust_rec else 0.60
                cap = max(min_cap_for_order, m.get("capacity_by_skill", {}).get(task_type, 35))
                eligible.append(
                    EligibleMember(
                        member_id=m["member_id"],
                        name=m["name"],
                        trust=trust_val,
                        capacity=cap,
                        rotation_credit=m.get("rotation_credit", 0),
                    )
                )
        res = allocate_work(task_type, qty, eligible, phi=0.50)
        for a in res.allocations:
            alloc_id = f"alloc_{new_oid}_{task_type}_{a.member_id}"
            db.set_doc(
                "allocations",
                alloc_id,
                {
                    "allocation_id": alloc_id,
                    "order_id": new_oid,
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
                },
            )

    _set_latest_active_order_id(new_oid)
    _log_gov(
        new_oid,
        "ORDER_CREATED",
        f"New order {new_oid}: {qty} {product} ({duration_label}) @ ₹{offer}/pc. 50:50 fair allocation generated.",
    )
    return new_oid, {
        "order_id": new_oid,
        "product": product,
        "deadline_weeks": max(1, round(days / 7)),
        "duration_label": duration_label,
        "quantity": cs.quantity,
        "material_cost_per_piece": cs.material_cost_per_piece,
        "overhead_per_piece": round(cs.overhead_total / cs.quantity, 2),
        "overhead_total": cs.overhead_total,
        "group_reserve_pct": cs.group_reserve_pct,
        "group_reserve_total": cs.group_reserve_total,
        "buyer_offer_per_piece": cs.buyer_offer_per_piece,
        "total_buyer_payment": cs.total_buyer_payment,
        "distributable_labour_pool": cs.distributable_labour_pool,
        "projected_labour_per_piece": cs.projected_labour_per_piece,
        "min_labour_floor_per_piece": cs.min_labour_floor_per_piece,
        "price_floor_per_piece": cs.price_floor_per_piece,
        "recommended_quote_per_piece": round(cs.recommended_quote_per_piece),
        "below_floor_warning": cs.below_floor_warning,
    }


@app.post("/api/voice/intent")
def handle_voice_intent(req: VoiceIntentRequest) -> Dict[str, Any]:
    parsed = parse_voice_intent(req.text, language=req.language)
    intent = parsed.get("intent", "GENERAL_HELP")
    card_type: Optional[str] = None
    card_data: Optional[Dict[str, Any]] = None
    spoken_reply = parsed.get("readback_prompt", "")
    active_order_id = req.order_id
    new_order_id: Optional[str] = None

    if intent == "PRICE_UPDATE":
        target_oid = req.order_id or _get_latest_active_order_id()
        existing_order = db.get_doc("orders", target_oid)
        if not existing_order:
            target_oid = _get_latest_active_order_id()
            existing_order = db.get_doc("orders", target_oid)
        if existing_order:
            new_offer = float(parsed.get("offer_price_per_piece") or existing_order.get("buyer_offer_per_piece", 200.0))
            qty = int(existing_order["quantity"])
            existing_cs = db.get_doc("cost_sheets", target_oid) or {}
            mat_cost = float(existing_cs.get("material_cost_per_piece", 95.0))
            overhead_total = float(existing_cs.get("overhead_total", round(10.0 * qty, 2)))
            reserve_pct = float(existing_cs.get("group_reserve_pct", 0.05))
            floor_pc = float(existing_cs.get("min_labour_floor_per_piece", 60.0))
            margin_pct = float(existing_cs.get("target_margin_pct", 0.15))

            cs = calculate_cost_sheet(
                quantity=qty,
                material_cost_per_piece=mat_cost,
                overhead_total=overhead_total,
                buyer_offer_per_piece=new_offer,
                group_reserve_pct=reserve_pct,
                min_labour_floor_per_piece=floor_pc,
                target_margin_pct=margin_pct,
            )
            cost_doc = {
                "order_id": target_oid,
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
                "group_approved": not cs.below_floor_warning,
                "below_floor_accepted": False,
                "below_floor_reason": None,
                "approved_at": _now_iso() if not cs.below_floor_warning else None,
            }
            db.set_doc("cost_sheets", target_oid, cost_doc)
            existing_order["buyer_offer_per_piece"] = cs.buyer_offer_per_piece
            db.set_doc("orders", target_oid, existing_order)
            _set_latest_active_order_id(target_oid)
            _log_gov(
                target_oid,
                "OFFER_UPDATED",
                f"Updated buyer offer on {target_oid} ({existing_order['product']}) to ₹{new_offer}/pc.",
            )

            dur_label = existing_order.get("duration_label") or f"{max(1, round(existing_order['deadline_days'] / 7))} weeks"
            cost_payload = {
                "order_id": target_oid,
                "product": existing_order["product"],
                "deadline_weeks": max(1, round(existing_order["deadline_days"] / 7)),
                "duration_label": dur_label,
                "quantity": cs.quantity,
                "material_cost_per_piece": cs.material_cost_per_piece,
                "overhead_per_piece": round(cs.overhead_total / cs.quantity, 2),
                "overhead_total": cs.overhead_total,
                "group_reserve_pct": cs.group_reserve_pct,
                "group_reserve_total": cs.group_reserve_total,
                "buyer_offer_per_piece": cs.buyer_offer_per_piece,
                "total_buyer_payment": cs.total_buyer_payment,
                "distributable_labour_pool": cs.distributable_labour_pool,
                "projected_labour_per_piece": cs.projected_labour_per_piece,
                "min_labour_floor_per_piece": cs.min_labour_floor_per_piece,
                "price_floor_per_piece": cs.price_floor_per_piece,
                "recommended_quote_per_piece": round(cs.recommended_quote_per_piece),
                "below_floor_warning": cs.below_floor_warning,
            }
            active_order_id = target_oid
            spoken_reply = format_spoken_explanation("cost_sheet", cost_payload, language=req.language)
            card_type = "COST_SHEET_CARD"
            card_data = cost_payload

    elif intent in ("ORDER_INTAKE", "COST_CHECK"):
        qty = int(parsed.get("quantity") or 150)
        offer = float(parsed.get("offer_price_per_piece") or 200.0)
        product = parsed.get("product") or "garment pieces"
        days = int(parsed.get("deadline_days") or 21)
        duration_label = parsed.get("duration_label") or f"{parsed.get('deadline_weeks') or 3} weeks"

        new_order_id, cost_payload = _create_dynamic_order(
            product=product,
            qty=qty,
            offer=offer,
            days=days,
            duration_label=duration_label,
        )
        active_order_id = new_order_id
        spoken_reply = format_spoken_explanation("cost_sheet", cost_payload, language=req.language)
        card_type = "COST_SHEET_CARD"
        card_data = cost_payload

    elif intent == "DELIVERY_LOG" and req.member_id:
        qty = int(parsed.get("quantity") or 10)
        task_type = parsed.get("task_type") or "stitching"
        allocs = [
            a
            for a in db.get_all("allocations")
            if a["order_id"] == req.order_id and a["member_id"] == req.member_id
        ]
        target_alloc = next((a for a in allocs if a["task_type"] == task_type), allocs[0] if allocs else None)
        if target_alloc:
            roster = db.get_doc("checker_rosters", req.order_id) or {
                "roster_order": ["m_priya", "m_meena", "m_sunita"],
                "primary_checker_id": "m_priya",
            }
            assigned_checker = assign_checker_for_member(
                req.member_id, roster["roster_order"], roster["primary_checker_id"]
            )
            did = f"del_{uuid.uuid4().hex[:6]}"
            db.set_doc(
                "deliveries",
                did,
                {
                    "delivery_id": did,
                    "order_id": req.order_id,
                    "allocation_id": target_alloc["allocation_id"],
                    "member_id": req.member_id,
                    "member_name": target_alloc["member_name"],
                    "task_type": target_alloc["task_type"],
                    "assigned_qty": target_alloc["allocated_pieces"],
                    "declared_qty": qty,
                    "confirmed_qty": None,
                    "days_late": 0.0,
                    "tier": None,
                    "assigned_checker_id": assigned_checker,
                    "actual_checker_id": None,
                    "second_confirmer_id": None,
                    "status": "DECLARED",
                    "photo_url": None,
                    "voice_note_transcript": req.text,
                    "declared_at": _now_iso(),
                    "verified_at": None,
                },
            )
            _notify_sync("DELIVERY_LOG", req.order_id)

    elif intent == "PAYOUT_INQUIRY":
        card_type = "PAYOUT_PIN_PROMPT"
        card_data = {"order_id": req.order_id, "member_id": req.member_id or "m_meena"}

    elif intent == "DISPUTE" and req.member_id:
        card_type = "DISPUTE_FIREWALL_CARD"
        card_data = {
            "member_id": req.member_id,
            "trust_score_change": "0.00",
            "reason": req.text,
        }

    return {
        "parsed": parsed,
        "spoken_reply": spoken_reply,
        "card_type": card_type,
        "card_data": card_data,
        "order_id": active_order_id,
        "new_order_id": new_order_id,
        "member_id": req.member_id,
    }


@app.post("/api/tts")
def text_to_speech(req: TtsRequest) -> Response:
    """Generate clean MP3 audio via gTTS for English, Tamil, Kannada, or Hindi."""
    clean_text = (req.text or "").strip()
    if not clean_text:
        raise HTTPException(status_code=400, detail="Text is required for TTS")

    raw_lang = (req.lang or "en").lower().split("-")[0]
    gtts_lang = raw_lang if raw_lang in ("en", "ta", "kn", "hi") else "en"

    try:
        from gtts import gTTS

        buf = io.BytesIO()
        tts = gTTS(text=clean_text, lang=gtts_lang, slow=False)
        tts.write_to_fp(buf)
        buf.seek(0)
        return StreamingResponse(buf, media_type="audio/mpeg")
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"TTS unavailable: {exc}")


@app.post("/api/twilio/whatsapp")
def twilio_whatsapp_webhook(
    Body: str = Form(default=""),
    From: str = Form(default=""),
    MediaUrl0: Optional[str] = Form(default=None),
) -> Response:
    """Twilio WhatsApp Sandbox webhook returning valid TwiML."""
    parsed = parse_voice_intent(Body or "help", language="ta-IN")
    reply = parsed.get("readback_prompt", "SakhiSetu received your message.")
    if MediaUrl0:
        reply += " Photo attachment logged for checker consolidation."
    safe_reply = (
        reply.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )
    twiml = f'<?xml version="1.0" encoding="UTF-8"?><Response><Message>{safe_reply}</Message></Response>'
    return PlainTextResponse(content=twiml, media_type="application/xml")


# --- Single-Service SPA Static Hosting ---

FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str) -> Response:
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API route not found")
        target = FRONTEND_DIST / full_path
        if full_path and target.exists() and target.is_file():
            return Response(content=target.read_bytes())
        index_file = FRONTEND_DIST / "index.html"
        return Response(content=index_file.read_text(encoding="utf-8"), media_type="text/html")
