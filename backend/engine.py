"""Deterministic calculation engine for SakhiSetu.

All financial, costing, trust-scoring, work-allocation, quality-governance,
and piece-rate payout math lives here. Zero LLM calls are permitted in this module.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple


DEFAULT_TASK_PIECE_WEIGHTS: Dict[str, float] = {
    "cutting": 0.4,
    "stitching": 1.0,
    "finishing": 0.3,
}

TIER_MULTIPLIERS: Dict[str, float] = {
    "A": 1.0,
    "B": 0.7,
    "C": 0.4,
    "Rejected": 0.0,
}

COLD_START_TRUST: float = 0.60
DEFAULT_ALPHA: float = 0.30
DEFAULT_PHI: float = 0.50
MIN_BATCH_PIECES: int = 5


@dataclass(frozen=True)
class CostSheetResult:
    quantity: int
    material_cost_per_piece: float
    material_cost_total: float
    overhead_total: float
    group_reserve_pct: float
    group_reserve_total: float
    approved_costs_total: float
    buyer_offer_per_piece: float
    total_buyer_payment: float
    distributable_labour_pool: float
    projected_labour_per_piece: float
    min_labour_floor_per_piece: float
    target_margin_pct: float
    price_floor_per_piece: float
    recommended_quote_per_piece: float
    below_floor_warning: bool


def calculate_cost_sheet(
    quantity: int,
    material_cost_per_piece: float,
    overhead_total: float,
    buyer_offer_per_piece: float,
    group_reserve_pct: float = 0.05,
    min_labour_floor_per_piece: float = 60.0,
    target_margin_pct: float = 0.15,
) -> CostSheetResult:
    """Compute transparent cost sheet, price floor, and below-floor warning (§4.2)."""
    if quantity <= 0:
        raise ValueError("quantity must be positive")
    if not (0.0 <= group_reserve_pct < 1.0):
        raise ValueError("group_reserve_pct must be in [0, 1)")

    total_buyer_payment = round(quantity * buyer_offer_per_piece, 2)
    material_cost_total = round(quantity * material_cost_per_piece, 2)
    group_reserve_total = round(total_buyer_payment * group_reserve_pct, 2)
    approved_costs_total = round(material_cost_total + overhead_total + group_reserve_total, 2)

    distributable_labour_pool = round(total_buyer_payment - approved_costs_total, 2)
    projected_labour_per_piece = round(distributable_labour_pool / quantity, 2)

    overhead_per_piece = overhead_total / quantity
    base_cost_with_floor = material_cost_per_piece + overhead_per_piece + min_labour_floor_per_piece

    # Minimum buyer price per piece so (1 - reserve_pct) * price >= material + overhead/N + labour_floor
    price_floor_per_piece = round(base_cost_with_floor / (1.0 - group_reserve_pct), 2)
    recommended_quote_per_piece = round(base_cost_with_floor * (1.0 + target_margin_pct), 2)

    below_floor_warning = buyer_offer_per_piece < price_floor_per_piece

    return CostSheetResult(
        quantity=quantity,
        material_cost_per_piece=round(material_cost_per_piece, 2),
        material_cost_total=material_cost_total,
        overhead_total=round(overhead_total, 2),
        group_reserve_pct=group_reserve_pct,
        group_reserve_total=group_reserve_total,
        approved_costs_total=approved_costs_total,
        buyer_offer_per_piece=round(buyer_offer_per_piece, 2),
        total_buyer_payment=total_buyer_payment,
        distributable_labour_pool=distributable_labour_pool,
        projected_labour_per_piece=projected_labour_per_piece,
        min_labour_floor_per_piece=round(min_labour_floor_per_piece, 2),
        target_margin_pct=target_margin_pct,
        price_floor_per_piece=price_floor_per_piece,
        recommended_quote_per_piece=recommended_quote_per_piece,
        below_floor_warning=below_floor_warning,
    )


@dataclass(frozen=True)
class TrustUpdateResult:
    trust_old: float
    timeliness: float
    quantity_accuracy: float
    quality_consistency: float
    outcome_score: float
    trust_new: float


def update_trust_score(
    trust_old: float,
    assigned_qty: int,
    confirmed_qty: int,
    days_late: float,
    tier: str,
    alpha: float = DEFAULT_ALPHA,
) -> TrustUpdateResult:
    """Recency-weighted contextual trust update from confirmed delivery only (§5.2-5.3)."""
    if assigned_qty <= 0:
        raise ValueError("assigned_qty must be positive")
    if confirmed_qty < 0:
        raise ValueError("confirmed_qty cannot be negative")
    if tier not in TIER_MULTIPLIERS:
        raise ValueError(f"Unknown quality tier: {tier}")

    timeliness = 1.0 if days_late <= 0 else max(0.0, 1.0 - (days_late / 7.0))
    quantity_accuracy = min(1.0, confirmed_qty / assigned_qty)
    quality_consistency = TIER_MULTIPLIERS[tier]

    outcome_score = 0.35 * timeliness + 0.35 * quantity_accuracy + 0.30 * quality_consistency
    trust_new = (1.0 - alpha) * trust_old + alpha * outcome_score
    trust_new = max(0.0, min(1.0, trust_new))

    return TrustUpdateResult(
        trust_old=round(trust_old, 4),
        timeliness=round(timeliness, 4),
        quantity_accuracy=round(quantity_accuracy, 4),
        quality_consistency=round(quality_consistency, 4),
        outcome_score=round(outcome_score, 4),
        trust_new=round(trust_new, 4),
    )


@dataclass
class EligibleMember:
    member_id: str
    name: str
    trust: float
    capacity: int
    rotation_credit: int = 0


@dataclass
class MemberAllocation:
    member_id: str
    name: str
    trust: float
    capacity: int
    floor_share: float
    trust_share: float
    raw_share: float
    allocated_pieces: int
    skipped_with_rotation_credit: bool = False


@dataclass
class AllocationResult:
    task_type: str
    total_pieces: int
    requested_pieces: int
    phi: float
    guaranteed_floor_per_member: int
    capacity_shortfall: bool
    allocations: List[MemberAllocation] = field(default_factory=list)
    skipped_member_ids: List[str] = field(default_factory=list)


def _largest_remainder_round(
    raw_shares: Dict[str, float],
    target_total: int,
    capacities: Dict[str, int],
    tie_breakers: Dict[str, Tuple[int, float, str]],
) -> Dict[str, int]:
    """Round float shares to integer pieces summing to target_total without exceeding capacity."""
    floored = {mid: min(capacities[mid], int(math.floor(val))) for mid, val in raw_shares.items()}
    remainder = target_total - sum(floored.values())
    if remainder <= 0:
        return floored

    ranked = sorted(
        raw_shares.keys(),
        key=lambda mid: (
            raw_shares[mid] - floored[mid],
            tie_breakers[mid][0],
            tie_breakers[mid][1],
            tie_breakers[mid][2],
        ),
        reverse=True,
    )
    for mid in ranked:
        if remainder == 0:
            break
        if floored[mid] < capacities[mid]:
            floored[mid] += 1
            remainder -= 1
    return floored


def allocate_work(
    task_type: str,
    total_pieces: int,
    eligible_members: List[EligibleMember],
    phi: float = DEFAULT_PHI,
    min_batch: int = MIN_BATCH_PIECES,
) -> AllocationResult:
    """Allocate pieces using fairness floor + contextual trust + iterative water-filling (§5.5)."""
    if total_pieces < 0:
        raise ValueError("total_pieces cannot be negative")

    active = [m for m in eligible_members if m.capacity > 0]
    if not active or total_pieces == 0:
        return AllocationResult(
            task_type=task_type,
            total_pieces=0,
            requested_pieces=total_pieces,
            phi=phi,
            guaranteed_floor_per_member=0,
            capacity_shortfall=total_pieces > 0,
        )

    total_capacity = sum(m.capacity for m in active)
    capacity_shortfall = total_capacity < total_pieces
    effective_total = min(total_pieces, total_capacity)

    # If too many eligible members for minimum sensible batch, prioritize rotation credit
    skipped_ids: List[str] = []
    if min_batch > 1 and effective_total > 0:
        max_members = max(1, effective_total // min_batch)
        if len(active) > max_members:
            prioritized = sorted(
                active,
                key=lambda m: (m.rotation_credit, m.trust, m.capacity, m.member_id),
                reverse=True,
            )
            skipped_ids = [m.member_id for m in prioritized[max_members:]]
            active = prioritized[:max_members]
            effective_total = min(effective_total, sum(m.capacity for m in active))

    # Iterative water-filling respecting per-member capacity caps
    uncapped = list(active)
    capped_alloc: Dict[str, float] = {}
    remaining = float(effective_total)

    floor_parts: Dict[str, float] = {m.member_id: 0.0 for m in active}
    trust_parts: Dict[str, float] = {m.member_id: 0.0 for m in active}

    while uncapped:
        n_uncapped = len(uncapped)
        weights = {m.member_id: max(0.0, m.trust) * m.capacity for m in uncapped}
        weight_sum = sum(weights.values())

        iteration_shares: Dict[str, float] = {}
        for m in uncapped:
            f_part = phi * (remaining / n_uncapped)
            if weight_sum > 0:
                t_part = (1.0 - phi) * remaining * (weights[m.member_id] / weight_sum)
            else:
                t_part = (1.0 - phi) * (remaining / n_uncapped)
            floor_parts[m.member_id] = f_part
            trust_parts[m.member_id] = t_part
            iteration_shares[m.member_id] = f_part + t_part

        newly_capped = [m for m in uncapped if iteration_shares[m.member_id] > m.capacity + 1e-9]
        if not newly_capped:
            for m in uncapped:
                capped_alloc[m.member_id] = iteration_shares[m.member_id]
            break

        for m in newly_capped:
            capped_alloc[m.member_id] = float(m.capacity)
            remaining -= float(m.capacity)
        uncapped = [m for m in uncapped if m not in newly_capped]
        remaining = max(0.0, remaining)

    capacities = {m.member_id: m.capacity for m in active}
    tie_breakers = {m.member_id: (m.rotation_credit, m.trust, m.member_id) for m in active}
    rounded = _largest_remainder_round(capped_alloc, effective_total, capacities, tie_breakers)

    guaranteed_floor = int(math.floor(phi * effective_total / len(active))) if active else 0

    allocations = [
        MemberAllocation(
            member_id=m.member_id,
            name=m.name,
            trust=round(m.trust, 4),
            capacity=m.capacity,
            floor_share=round(floor_parts[m.member_id], 2),
            trust_share=round(trust_parts[m.member_id], 2),
            raw_share=round(capped_alloc[m.member_id], 2),
            allocated_pieces=rounded[m.member_id],
        )
        for m in active
    ]

    for m in eligible_members:
        if m.member_id in skipped_ids:
            allocations.append(
                MemberAllocation(
                    member_id=m.member_id,
                    name=m.name,
                    trust=round(m.trust, 4),
                    capacity=m.capacity,
                    floor_share=0.0,
                    trust_share=0.0,
                    raw_share=0.0,
                    allocated_pieces=0,
                    skipped_with_rotation_credit=True,
                )
            )

    return AllocationResult(
        task_type=task_type,
        total_pieces=effective_total,
        requested_pieces=total_pieces,
        phi=phi,
        guaranteed_floor_per_member=guaranteed_floor,
        capacity_shortfall=capacity_shortfall,
        allocations=allocations,
        skipped_member_ids=skipped_ids,
    )


@dataclass(frozen=True)
class FloorValidationResult:
    valid: bool
    floor_breach: bool
    guaranteed_floor: int
    breached_member_ids: List[str]
    warning_message: str


def validate_manual_allocation(
    proposed_pieces: Dict[str, int],
    eligible_members: List[EligibleMember],
    total_pieces: int,
    phi: float = DEFAULT_PHI,
    group_exception_reason: Optional[str] = None,
) -> FloorValidationResult:
    """Prevent silent floor breaches when a leader manually edits an allocation (§4.4, §5.5)."""
    active = [m for m in eligible_members if m.capacity > 0]
    if not active:
        return FloorValidationResult(True, False, 0, [], "")

    guaranteed_floor = int(math.floor(phi * total_pieces / len(active)))
    breached: List[str] = []
    for m in active:
        member_floor = min(guaranteed_floor, m.capacity)
        if proposed_pieces.get(m.member_id, 0) < member_floor:
            breached.append(m.member_id)

    if breached and not (group_exception_reason and group_exception_reason.strip()):
        names = ", ".join(m.name for m in active if m.member_id in breached)
        return FloorValidationResult(
            valid=False,
            floor_breach=True,
            guaranteed_floor=guaranteed_floor,
            breached_member_ids=breached,
            warning_message=(
                f"This change takes {names} below the guaranteed fairness floor of "
                f"{guaranteed_floor} pieces. Keep the floor or provide an explicit logged group exception."
            ),
        )

    return FloorValidationResult(
        valid=True,
        floor_breach=bool(breached),
        guaranteed_floor=guaranteed_floor,
        breached_member_ids=breached,
        warning_message="",
    )


def assign_checker_for_member(
    member_id: str,
    roster_order: List[str],
    primary_checker_id: str,
) -> str:
    """Enforce rotating checker governance: no one grades her own output (§5.6)."""
    if member_id != primary_checker_id:
        return primary_checker_id
    if not roster_order or len(roster_order) == 1:
        raise ValueError("Rotating checker roster requires at least two members so no one grades herself.")
    if primary_checker_id in roster_order:
        idx = roster_order.index(primary_checker_id)
        return roster_order[(idx + 1) % len(roster_order)]
    return next(mid for mid in roster_order if mid != member_id)


def requires_second_confirmation(tier: str) -> bool:
    """Tier C or Rejected downgrades require a second member's confirmation (§5.6)."""
    return tier in ("C", "Rejected")


@dataclass(frozen=True)
class ConfirmedTaskEntry:
    member_id: str
    member_name: str
    task_type: str
    confirmed_qty: int
    tier: str


@dataclass(frozen=True)
class MemberPayout:
    member_id: str
    member_name: str
    points: float
    raw_payout_rupees: float
    payout_rupees: float


@dataclass(frozen=True)
class PayoutCalculationResult:
    total_points: float
    distributable_pool_rupees: float
    rate_per_point_rupees: float
    group_reserve_residual_rupees: float
    member_payouts: List[MemberPayout]


def calculate_payouts(
    entries: List[ConfirmedTaskEntry],
    total_buyer_payment: float,
    approved_costs_total: float,
    task_piece_weights: Optional[Dict[str, float]] = None,
) -> PayoutCalculationResult:
    """Compute transparent piece-rate payouts using largest-remainder rounding (§4.7)."""
    weights = task_piece_weights or DEFAULT_TASK_PIECE_WEIGHTS
    distributable_pool = round(max(0.0, total_buyer_payment - approved_costs_total), 2)

    points_by_member: Dict[str, float] = {}
    names_by_member: Dict[str, str] = {}

    for entry in entries:
        if entry.confirmed_qty < 0:
            raise ValueError("confirmed_qty cannot be negative")
        task_w = weights.get(entry.task_type, 1.0)
        tier_m = TIER_MULTIPLIERS[entry.tier]
        pts = entry.confirmed_qty * task_w * tier_m
        points_by_member[entry.member_id] = points_by_member.get(entry.member_id, 0.0) + pts
        names_by_member[entry.member_id] = entry.member_name

    total_points = round(sum(points_by_member.values()), 6)
    if total_points <= 0 or not points_by_member:
        return PayoutCalculationResult(
            total_points=0.0,
            distributable_pool_rupees=distributable_pool,
            rate_per_point_rupees=0.0,
            group_reserve_residual_rupees=distributable_pool,
            member_payouts=[],
        )

    rate_per_point = distributable_pool / total_points

    # Largest-remainder rounding to whole rupees so residual paise go to group reserve (§4.7)
    raw_rupees: Dict[str, float] = {
        mid: (pts / total_points) * distributable_pool for mid, pts in points_by_member.items()
    }
    floored_rupees: Dict[str, int] = {mid: int(math.floor(val)) for mid, val in raw_rupees.items()}
    total_whole_rupees = int(math.floor(distributable_pool))
    remainder_rupees = total_whole_rupees - sum(floored_rupees.values())

    ranked = sorted(
        raw_rupees.keys(),
        key=lambda mid: (raw_rupees[mid] - floored_rupees[mid], points_by_member[mid], mid),
        reverse=True,
    )
    for mid in ranked:
        if remainder_rupees <= 0:
            break
        floored_rupees[mid] += 1
        remainder_rupees -= 1

    distributed_total = sum(floored_rupees.values())
    residual = round(distributable_pool - distributed_total, 2)

    payouts = [
        MemberPayout(
            member_id=mid,
            member_name=names_by_member[mid],
            points=round(points_by_member[mid], 2),
            raw_payout_rupees=round(raw_rupees[mid], 2),
            payout_rupees=float(floored_rupees[mid]),
        )
        for mid in sorted(points_by_member.keys())
    ]

    return PayoutCalculationResult(
        total_points=round(total_points, 2),
        distributable_pool_rupees=distributable_pool,
        rate_per_point_rupees=round(rate_per_point, 2),
        group_reserve_residual_rupees=residual,
        member_payouts=payouts,
    )
