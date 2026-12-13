import type {
  AllocationRecord,
  CheckerRoster,
  CostSheet,
  DeliveryRecord,
  DisputeLog,
  GovernanceLog,
  HealthStatus,
  MemberProfile,
  OrderRecord,
  PayoutSummaryEntry,
  PrivatePayoutReadback,
  QualityTier,
  SkillTrustRecord,
  TierDefinitionSet,
} from './types';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const data = await res.json();
      if (typeof data.detail === 'string') {
        detail = data.detail;
      } else if (data.detail && typeof data.detail === 'object') {
        throw data.detail;
      }
    } catch (e) {
      if (e && typeof e === 'object' && 'floor_breach' in e) {
        throw e;
      }
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

let activeAudio: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;

export function stopSpeech(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function fallbackSpeechSynthesis(text: string, lang: string, onEnd?: () => void): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang;
  utter.rate = 0.95;
  const voices = window.speechSynthesis.getVoices();
  const exact = voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase());
  const prefix = voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
  if (exact) utter.voice = exact;
  else if (prefix) utter.voice = prefix;
  utter.onend = () => onEnd?.();
  utter.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utter);
}

export async function speakText(
  text: string,
  lang = 'en-IN',
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> {
  if (!text.trim()) return;
  stopSpeech();
  onStart?.();

  try {
    const shortLang = lang.split('-')[0].toLowerCase();
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, lang: shortLang }),
    });
    if (!res.ok) throw new Error('TTS request failed');

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    activeAudio = audio;
    activeAudioUrl = url;
    audio.onended = () => {
      stopSpeech();
      onEnd?.();
    };
    audio.onerror = () => {
      stopSpeech();
      fallbackSpeechSynthesis(text, lang, onEnd);
    };
    await audio.play();
  } catch {
    fallbackSpeechSynthesis(text, lang, onEnd);
  }
}

export interface AuthSession {
  token: string;
  email: string;
  name: string;
  role: 'admin' | 'leader' | 'member';
}

export const api = {
  login: (email: string, password: string) =>
    request<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  health: () => request<HealthStatus>('/api/health'),
  getState: () => request<{ latest_active_order_id: string; db_mode: string }>('/api/state'),
  resetDemo: () => request<{ status: string; db_mode: string }>('/api/demo/reset', { method: 'POST' }),
  getMembers: () => request<MemberProfile[]>('/api/members'),
  updateAvailability: (memberId: string, available: boolean) =>
    request<MemberProfile>(`/api/members/${memberId}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ available }),
    }),
  getTrust: () => request<SkillTrustRecord[]>('/api/trust'),
  getGovernanceLogs: (orderId = 'ORD-014') =>
    request<GovernanceLog[]>(`/api/governance-logs?order_id=${encodeURIComponent(orderId)}`),
  getOrders: () => request<OrderRecord[]>('/api/orders'),
  getOrderBundle: (orderId = 'ORD-014') =>
    request<{
      order: OrderRecord;
      cost_sheet: CostSheet;
      checker_roster: CheckerRoster;
      tier_definitions: TierDefinitionSet[];
    }>(`/api/orders/${orderId}`),

  calculateCostSheet: (
    orderId: string,
    payload: {
      quantity: number;
      material_cost_per_piece: number;
      overhead_total: number;
      buyer_offer_per_piece: number;
      group_reserve_pct: number;
      min_labour_floor_per_piece: number;
      target_margin_pct: number;
    }
  ) =>
    request<{ cost_sheet: CostSheet; spoken_summary: string }>(
      `/api/orders/${orderId}/cost-sheet/calculate`,
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  approveCostSheet: (orderId: string, below_floor_accepted: boolean, below_floor_reason?: string) =>
    request<CostSheet>(`/api/orders/${orderId}/cost-sheet/approve`, {
      method: 'POST',
      body: JSON.stringify({ below_floor_accepted, below_floor_reason }),
    }),

  getAllocations: (orderId = 'ORD-014', taskType?: string) =>
    request<AllocationRecord[]>(
      `/api/orders/${orderId}/allocations${taskType ? `?task_type=${taskType}` : ''}`
    ),

  generateAllocations: (orderId: string, task_type: string, phi = 0.5) =>
    request<{
      task_type: string;
      total_pieces: number;
      guaranteed_floor_per_member: number;
      capacity_shortfall: boolean;
      allocations: AllocationRecord[];
    }>(`/api/orders/${orderId}/allocations/generate`, {
      method: 'POST',
      body: JSON.stringify({ task_type, phi }),
    }),

  editAllocations: (
    orderId: string,
    task_type: string,
    proposed_pieces: Record<string, number>,
    group_exception_reason?: string,
    language = 'en-IN'
  ) =>
    request<{ status: string; floor_breach_logged: boolean; allocations: AllocationRecord[] }>(
      `/api/orders/${orderId}/allocations/edit`,
      {
        method: 'POST',
        body: JSON.stringify({ task_type, proposed_pieces, group_exception_reason, language }),
      }
    ),

  getDeliveries: (orderId = 'ORD-014') =>
    request<DeliveryRecord[]>(`/api/orders/${orderId}/deliveries`),

  declareDelivery: (
    orderId: string,
    allocation_id: string,
    declared_qty: number,
    voice_note_transcript?: string
  ) =>
    request<DeliveryRecord>(`/api/orders/${orderId}/deliveries/declare`, {
      method: 'POST',
      body: JSON.stringify({ allocation_id, declared_qty, voice_note_transcript }),
    }),

  verifyDelivery: (
    deliveryId: string,
    checker_id: string,
    confirmed_qty: number,
    days_late: number,
    tier: QualityTier
  ) =>
    request<{ delivery: DeliveryRecord; trust_updated: SkillTrustRecord | null }>(
      `/api/deliveries/${deliveryId}/verify`,
      {
        method: 'POST',
        body: JSON.stringify({ checker_id, confirmed_qty, days_late, tier }),
      }
    ),

  secondConfirmDowngrade: (deliveryId: string, second_confirmer_id: string, accept_downgrade: boolean) =>
    request<{ delivery: DeliveryRecord; trust_updated: SkillTrustRecord | null }>(
      `/api/deliveries/${deliveryId}/second-confirm`,
      {
        method: 'POST',
        body: JSON.stringify({ second_confirmer_id, accept_downgrade }),
      }
    ),

  getPayouts: (orderId = 'ORD-014') =>
    request<{
      order_id: string;
      cost_sheet: CostSheet;
      payouts: PayoutSummaryEntry[];
      confirmed_count: number;
      total_members: number;
    }>(`/api/orders/${orderId}/payouts`),

  calculatePayouts: (orderId = 'ORD-014') =>
    request<{
      total_points: number;
      rate_per_point_rupees: number;
      distributable_pool_rupees: number;
      group_reserve_residual_rupees: number;
      member_count: number;
    }>(`/api/orders/${orderId}/payouts/calculate`, { method: 'POST' }),

  privatePayoutReadback: (orderId: string, member_id: string, pin: string, language?: string) =>
    request<PrivatePayoutReadback>(`/api/orders/${orderId}/payouts/private-readback`, {
      method: 'POST',
      body: JSON.stringify({ member_id, pin, language }),
    }),

  confirmPayout: (orderId: string, member_id: string, pin: string) =>
    request<PayoutSummaryEntry>(`/api/orders/${orderId}/payouts/confirm`, {
      method: 'POST',
      body: JSON.stringify({ member_id, pin }),
    }),

  getDisputes: (orderId = 'ORD-014') =>
    request<DisputeLog[]>(`/api/orders/${orderId}/disputes`),

  raiseDispute: (
    orderId: string,
    payload: {
      member_id: string;
      contested_item: 'allocation' | 'delivery' | 'tier' | 'payout';
      reference_id: string;
      reason: string;
      leader_involved: boolean;
    }
  ) =>
    request<{ dispute: DisputeLog; firewall_notice: string }>(`/api/orders/${orderId}/disputes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resolveDispute: (
    disputeId: string,
    arbiter_role: 'GROUP_MEETING' | 'FEDERATION_STAFF',
    resolution_note: string,
    escalate_to_federation = false
  ) =>
    request<DisputeLog>(`/api/disputes/${disputeId}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ arbiter_role, resolution_note, escalate_to_federation }),
    }),

  getLokosExport: (orderId = 'ORD-014') =>
    request<{ order_id: string; format: string; csv: string; records: unknown[] }>(
      `/api/orders/${orderId}/lokos-export`
    ),

  parseVoiceIntent: (text: string, language: string, member_id?: string, order_id = 'ORD-014') =>
    request<{
      parsed: {
        intent: string;
        quantity?: number | null;
        offer_price_per_piece?: number | null;
        product?: string | null;
        deadline_weeks?: number | null;
        task_type?: string | null;
        needs_number_readback_confirmation: boolean;
        readback_prompt: string;
        parser_mode?: string;
      };
      spoken_reply: string;
      order_id: string;
      new_order_id?: string | null;
      card_type?: 'COST_SHEET_CARD' | 'PAYOUT_PIN_PROMPT' | 'DISPUTE_FIREWALL_CARD' | null;
      card_data?: Record<string, unknown> | null;
    }>('/api/voice/intent', {
      method: 'POST',
      body: JSON.stringify({ text, language, member_id, order_id }),
    }),

  testTwilioWebhook: async (body: string, from = 'whatsapp:+919840011001') => {
    const form = new URLSearchParams();
    form.set('Body', body);
    form.set('From', from);
    const res = await fetch('/api/twilio/whatsapp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
    return res.text();
  },
};
