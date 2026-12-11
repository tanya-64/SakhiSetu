"""Pydantic v2 schemas matching SakhiSetu v2.0 §6 Data Model and API contracts."""

from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


TaskType = Literal["cutting", "stitching", "finishing"]
QualityTier = Literal["A", "B", "C", "Rejected"]
DeliveryStatus = Literal[
    "DECLARED",
    "CONFIRMED",
    "PENDING_SECOND_CONFIRMATION",
    "REWORK_REQUIRED",
    "CONFIRMED_REJECTED",
]


class MemberProfile(BaseModel):
    member_id: str
    name: str
    role: Literal["leader", "member", "federation_staff"] = "member"
    phone: str
    shared_phone_flagged: bool = False
    language: str = "ta-IN"  # Tamil default for Kaveri Pengal SHG, supports en-IN, hi-IN, etc.
    declared_skills: List[str] = Field(default_factory=list)
    available: bool = True
    capacity_by_skill: Dict[str, int] = Field(default_factory=dict)
    rotation_credit: int = 0
    voice_pin_hash: str  # SHA-256 hex of 4-digit PIN
    alternate_contact: str = "Federation Sakhi Desk (+91-422-2401100)"
    consent_recorded: bool = True


class ConsentRecord(BaseModel):
    consent_id: str
    member_id: str
    language: str
    purpose: str
    retention_years: int = 3
    recorded_at: str
    withdrawn: bool = False


class SkillTrustRecord(BaseModel):
    """Per (member, skill) trust record. Dispute events are structurally absent (§5.7, §6)."""
    member_id: str
    member_name: str
    skill: str
    current_score: float = 0.60
    outcome_count: int = 0
    rolling_history: List[Dict[str, Any]] = Field(default_factory=list)


class CostSheet(BaseModel):
    order_id: str
    quantity: int
    material_cost_per_piece: float
    material_cost_total: float
    overhead_total: float
    group_reserve_pct: float = 0.05
    group_reserve_total: float
    approved_costs_total: float
    buyer_offer_per_piece: float
    total_buyer_payment: float
    distributable_labour_pool: float
    projected_labour_per_piece: float
    min_labour_floor_per_piece: float = 60.0
    target_margin_pct: float = 0.15
    price_floor_per_piece: float
    recommended_quote_per_piece: float
    below_floor_warning: bool
    group_approved: bool = False
    below_floor_accepted: bool = False
    below_floor_reason: Optional[str] = None
    approved_at: Optional[str] = None


class TierDefinition(BaseModel):
    tier: QualityTier
    description: str
    reference_photo_note: str
    multiplier: float


class TierDefinitionSet(BaseModel):
    group_id: str
    product_type: str
    tiers: List[TierDefinition]
    approved_by_group: bool = True


class CheckerRoster(BaseModel):
    order_id: str
    roster_order: List[str]
    primary_checker_id: str
    tier_distribution_by_checker: Dict[str, Dict[str, int]] = Field(default_factory=dict)


class OrderRecord(BaseModel):
    order_id: str
    group_id: str
    group_name: str
    product: str
    quantity: int
    task_breakdown: Dict[str, int]
    deadline_days: int
    buyer_name: str
    buyer_offer_per_piece: float
    feasibility_ok: bool = True
    feasibility_note: str = ""
    status: Literal[
        "INTAKE",
        "COSTED",
        "ALLOCATED",
        "IN_DELIVERY",
        "PAYOUT_PROVISIONAL",
        "COMPLETED",
    ] = "COSTED"
    created_at: str


class AllocationRecord(BaseModel):
    allocation_id: str
    order_id: str
    member_id: str
    member_name: str
    task_type: str
    trust_used: float
    capacity_cap: int
    floor_share: float
    trust_share: float
    allocated_pieces: int
    rotation_credit_used: int = 0
    skipped_with_rotation_credit: bool = False
    approval_status: Literal["PROPOSED", "APPROVED"] = "PROPOSED"
    override_logged: bool = False
    floor_exception_flag: bool = False
    override_reason: Optional[str] = None


class DeliveryRecord(BaseModel):
    delivery_id: str
    order_id: str
    allocation_id: str
    member_id: str
    member_name: str
    task_type: str
    assigned_qty: int
    declared_qty: int
    confirmed_qty: Optional[int] = None
    days_late: float = 0.0
    tier: Optional[QualityTier] = None
    assigned_checker_id: str
    actual_checker_id: Optional[str] = None
    second_confirmer_id: Optional[str] = None
    status: DeliveryStatus = "DECLARED"
    photo_url: Optional[str] = None
    voice_note_transcript: Optional[str] = None
    declared_at: str
    verified_at: Optional[str] = None


class PayoutLedgerEntry(BaseModel):
    payout_id: str
    order_id: str
    member_id: str
    member_name: str
    points: float
    total_order_points: float
    distributable_pool: float
    calculated_share_rupees: float
    confirmation_status: Literal["PROVISIONAL", "CONFIRMED"] = "PROVISIONAL"
    confirmed_at: Optional[str] = None
    disbursement_status: Literal["PENDING", "DISBURSED"] = "PENDING"


class DisputeLog(BaseModel):
    dispute_id: str
    order_id: str
    raised_by_member_id: str
    raised_by_name: str
    contested_item: Literal["allocation", "delivery", "tier", "payout"]
    reference_id: str
    reason: str
    audit_trail_surfaced: Dict[str, Any] = Field(default_factory=dict)
    arbiter: Literal["GROUP_MEETING", "FEDERATION_STAFF"] = "GROUP_MEETING"
    escalated_to_federation: bool = False
    status: Literal["OPEN", "RESOLVED", "ESCALATED"] = "OPEN"
    resolution_note: Optional[str] = None
    created_at: str


# --- API Request Models ---

class CostSheetCalculateRequest(BaseModel):
    quantity: int
    material_cost_per_piece: float
    overhead_total: float
    buyer_offer_per_piece: float
    group_reserve_pct: float = 0.05
    min_labour_floor_per_piece: float = 60.0
    target_margin_pct: float = 0.15


class CostSheetApproveRequest(BaseModel):
    below_floor_accepted: bool = False
    below_floor_reason: Optional[str] = None


class GenerateAllocationRequest(BaseModel):
    task_type: str
    phi: float = 0.50


class ManualAllocationEditRequest(BaseModel):
    task_type: str
    proposed_pieces: Dict[str, int]
    group_exception_reason: Optional[str] = None
    language: str = "en-IN"


class TtsRequest(BaseModel):
    text: str
    lang: str = "en"


class DeclareDeliveryRequest(BaseModel):
    allocation_id: str
    declared_qty: int
    voice_note_transcript: Optional[str] = None
    photo_url: Optional[str] = None


class VerifyDeliveryRequest(BaseModel):
    checker_id: str
    confirmed_qty: int
    days_late: float = 0.0
    tier: QualityTier


class SecondConfirmDowngradeRequest(BaseModel):
    second_confirmer_id: str
    accept_downgrade: bool = True


class VerifyPinRequest(BaseModel):
    member_id: str
    pin: str
    language: Optional[str] = None


class ConfirmPayoutRequest(BaseModel):
    member_id: str
    pin: str


class RaiseDisputeRequest(BaseModel):
    member_id: str
    contested_item: Literal["allocation", "delivery", "tier", "payout"]
    reference_id: str
    reason: str
    leader_involved: bool = False


class ResolveDisputeRequest(BaseModel):
    arbiter_role: Literal["GROUP_MEETING", "FEDERATION_STAFF"]
    resolution_note: str
    escalate_to_federation: bool = False


class VoiceIntentRequest(BaseModel):
    text: str
    language: str = "ta-IN"
    member_id: Optional[str] = None
    order_id: str = "ORD-014"


class UpdateMemberAvailabilityRequest(BaseModel):
    available: bool
    capacity_by_skill: Optional[Dict[str, int]] = None
