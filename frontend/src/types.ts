export type TaskType = 'cutting' | 'stitching' | 'finishing';
export type QualityTier = 'A' | 'B' | 'C' | 'Rejected';

export interface MemberProfile {
  member_id: string;
  name: string;
  role: 'leader' | 'member' | 'federation_staff';
  phone: string;
  shared_phone_flagged: boolean;
  language: string;
  declared_skills: string[];
  available: boolean;
  capacity_by_skill: Record<string, number>;
  rotation_credit: number;
  alternate_contact: string;
  consent_recorded: boolean;
}

export interface SkillTrustRecord {
  member_id: string;
  member_name: string;
  skill: string;
  current_score: number;
  outcome_count: number;
  rolling_history: Array<{
    delivery_id: string;
    T: number;
    Q: number;
    K: number;
    o: number;
    trust_new: number;
    timestamp: string;
  }>;
}

export interface CostSheet {
  order_id: string;
  quantity: number;
  material_cost_per_piece: number;
  material_cost_total: number;
  overhead_total: number;
  group_reserve_pct: number;
  group_reserve_total: number;
  approved_costs_total: number;
  buyer_offer_per_piece: number;
  total_buyer_payment: number;
  distributable_labour_pool: number;
  projected_labour_per_piece: number;
  min_labour_floor_per_piece: number;
  target_margin_pct: number;
  price_floor_per_piece: number;
  recommended_quote_per_piece: number;
  below_floor_warning: boolean;
  group_approved: boolean;
  below_floor_accepted: boolean;
  below_floor_reason?: string | null;
  approved_at?: string | null;
}

export interface OrderRecord {
  order_id: string;
  group_id: string;
  group_name: string;
  product: string;
  quantity: number;
  task_breakdown: Record<string, number>;
  deadline_days: number;
  duration_label?: string;
  buyer_name: string;
  buyer_offer_per_piece: number;
  feasibility_ok: boolean;
  feasibility_note: string;
  status: string;
  created_at: string;
}

export interface TierDefinitionSet {
  group_id: string;
  product_type: string;
  approved_by_group: boolean;
  tiers: Array<{
    tier: QualityTier;
    description: string;
    reference_photo_note: string;
    multiplier: number;
  }>;
}

export interface CheckerRoster {
  order_id: string;
  roster_order: string[];
  primary_checker_id: string;
  tier_distribution_by_checker: Record<string, Record<string, number>>;
}

export interface AllocationRecord {
  allocation_id: string;
  order_id: string;
  member_id: string;
  member_name: string;
  task_type: string;
  trust_used: number;
  capacity_cap: number;
  floor_share: number;
  trust_share: number;
  allocated_pieces: number;
  rotation_credit_used: number;
  skipped_with_rotation_credit: boolean;
  approval_status: string;
  override_logged: boolean;
  floor_exception_flag: boolean;
  override_reason?: string | null;
}

export interface DeliveryRecord {
  delivery_id: string;
  order_id: string;
  allocation_id: string;
  member_id: string;
  member_name: string;
  task_type: string;
  assigned_qty: number;
  declared_qty: number;
  confirmed_qty?: number | null;
  days_late: number;
  tier?: QualityTier | null;
  assigned_checker_id: string;
  actual_checker_id?: string | null;
  second_confirmer_id?: string | null;
  status: 'DECLARED' | 'CONFIRMED' | 'PENDING_SECOND_CONFIRMATION' | 'REWORK_REQUIRED' | 'CONFIRMED_REJECTED';
  photo_url?: string | null;
  voice_note_transcript?: string | null;
  declared_at: string;
  verified_at?: string | null;
}

export interface PayoutSummaryEntry {
  payout_id: string;
  order_id: string;
  member_id: string;
  member_name: string;
  confirmation_status: 'PROVISIONAL' | 'CONFIRMED';
  confirmed_at?: string | null;
  disbursement_status: string;
  points: number;
  total_order_points: number;
  distributable_pool: number;
}

export interface PrivatePayoutReadback {
  payout: PayoutSummaryEntry & { calculated_share_rupees: number };
  deliveries: DeliveryRecord[];
  spoken_readback: string;
  shared_phone_flagged: boolean;
}

export interface DisputeLog {
  dispute_id: string;
  order_id: string;
  raised_by_member_id: string;
  raised_by_name: string;
  contested_item: 'allocation' | 'delivery' | 'tier' | 'payout';
  reference_id: string;
  reason: string;
  audit_trail_surfaced: Record<string, unknown>;
  arbiter: 'GROUP_MEETING' | 'FEDERATION_STAFF';
  escalated_to_federation: boolean;
  status: 'OPEN' | 'RESOLVED' | 'ESCALATED';
  resolution_note?: string | null;
  created_at: string;
}

export interface GovernanceLog {
  log_id: string;
  order_id: string;
  event: string;
  detail: string;
  timestamp: string;
}

export interface HealthStatus {
  status: string;
  db_mode: string;
  gemini_configured: boolean;
  version: string;
}
