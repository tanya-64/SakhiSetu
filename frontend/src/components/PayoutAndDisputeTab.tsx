import React, { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Gavel,
  Lock,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { api, speakText } from '../api';
import type {
  CostSheet,
  DeliveryRecord,
  DisputeLog,
  MemberProfile,
  PayoutSummaryEntry,
} from '../types';
import { VoicePinModal } from './VoicePinModal';

interface Props {
  orderId: string;
  activeMemberId: string;
  members: MemberProfile[];
  costSheet: CostSheet;
  payouts: PayoutSummaryEntry[];
  confirmedCount: number;
  deliveries: DeliveryRecord[];
  disputes: DisputeLog[];
  onRefresh: () => void;
}

export const PayoutAndDisputeTab: React.FC<Props> = ({
  orderId,
  activeMemberId,
  members,
  costSheet,
  payouts,
  confirmedCount,
  deliveries,
  disputes,
  onRefresh,
}) => {
  const [calcMsg, setCalcMsg] = useState('');
  const [calcErr, setCalcErr] = useState('');
  const [pinModalMember, setPinModalMember] = useState<{ id: string; name: string } | null>(null);

  const [contestedItem, setContestedItem] = useState<'allocation' | 'delivery' | 'tier' | 'payout'>(
    'delivery'
  );
  const [refId, setRefId] = useState(deliveries[0]?.delivery_id || 'del_001');
  const [reason, setReason] = useState('I delivered 2 more pieces than recorded at consolidation.');
  const [leaderInvolved, setLeaderInvolved] = useState(false);
  const [disputeNotice, setDisputeNotice] = useState('');

  const activeMember = members.find((m) => m.member_id === activeMemberId);

  const handleCalculatePayouts = async () => {
    setCalcErr('');
    setCalcMsg('');
    try {
      const res = await api.calculatePayouts(orderId);
      const msg = `Calculated provisional payouts for ${res.member_count} members at ₹${res.rate_per_point_rupees}/point (Pool ₹${res.distributable_pool_rupees.toLocaleString('en-IN')}). Each member must now confirm via her 4-digit Voice PIN.`;
      setCalcMsg(msg);
      speakText(msg, 'en-IN');
      onRefresh();
    } catch (err: unknown) {
      setCalcErr(err instanceof Error ? err.message : 'Calculation failed');
    }
  };

  const handleRaiseDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember) return;
    const res = await api.raiseDispute(orderId, {
      member_id: activeMember.member_id,
      contested_item: contestedItem,
      reference_id: refId,
      reason,
      leader_involved: leaderInvolved,
    });
    setDisputeNotice(res.firewall_notice);
    speakText(res.firewall_notice, 'en-IN');
    onRefresh();
  };

  const handleResolve = async (disputeId: string, escalate: boolean) => {
    await api.resolveDispute(
      disputeId,
      escalate ? 'FEDERATION_STAFF' : 'GROUP_MEETING',
      escalate
        ? 'Escalated to Erode Federation Livelihoods Staff for neutral arbitration.'
        : 'Resolved transparently at group meeting; underlying record corrected.',
      escalate
    );
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Piece-Rate Payout Calculator & Distributed Member Confirmation */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Coins className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Transparent Piece-Rate Payouts (§4.7, §4.8)
              </h2>
              <p className="text-xs text-slate-500">
                Individual earnings are private by default (4-digit Voice PIN) and provisional until each member confirms.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleCalculatePayouts()}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
          >
            Calculate Provisional Payouts
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
          <div>
            <span className="text-slate-500">Materials</span>
            <div className="font-bold text-slate-900">
              ₹{costSheet.material_cost_total.toLocaleString('en-IN')}
            </div>
          </div>
          <div>
            <span className="text-slate-500">Overhead</span>
            <div className="font-bold text-slate-900">
              ₹{costSheet.overhead_total.toLocaleString('en-IN')}
            </div>
          </div>
          <div>
            <span className="text-slate-500">Group Reserve (5%)</span>
            <div className="font-bold text-slate-900">
              ₹{costSheet.group_reserve_total.toLocaleString('en-IN')}
            </div>
          </div>
          <div>
            <span className="text-slate-500">Member Confirmations</span>
            <div className="font-bold text-indigo-700">
              {confirmedCount} / {payouts.length} Confirmed
            </div>
          </div>
        </div>

        {calcMsg && (
          <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-xs text-emerald-900">
            <span>{calcMsg}</span>
            <button
              type="button"
              onClick={() => speakText(calcMsg, 'en-IN')}
              className="inline-flex items-center gap-1 font-semibold ml-2 shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5" /> Speak
            </button>
          </div>
        )}
        {calcErr && <div className="text-xs text-rose-700">{calcErr}</div>}

        {payouts.length === 0 ? (
          <div className="text-xs text-slate-500 py-4 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
            Click &ldquo;Calculate Provisional Payouts&rdquo; to compute shares from confirmed deliveries.
          </div>
        ) : (
          <div className="space-y-2">
            {payouts.map((p) => (
              <div
                key={p.payout_id}
                className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900">{p.member_name}</span>
                  <span className="ml-2 text-slate-500">
                    {p.points} / {p.total_order_points} pts
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1 text-slate-500 bg-white border border-slate-200 px-2 py-1 rounded-lg">
                    <Lock className="w-3 h-3 text-amber-600" />
                    ₹••••• (PIN-Protected)
                  </span>

                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      p.confirmation_status === 'CONFIRMED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {p.confirmation_status}
                  </span>

                  <button
                    type="button"
                    onClick={() => setPinModalMember({ id: p.member_id, name: p.member_name })}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold transition"
                  >
                    Hear &amp; Confirm (PIN)
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Dispute-Trust Firewall */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Gavel className="w-5 h-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Dispute Resolution &amp; Trust Firewall (§4.8, §5.7)
              </h2>
              <p className="text-xs text-slate-500">
                Filing or losing a dispute NEVER affects trust scores. Leader-involved disputes escalate automatically to Federation Staff.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200">
            <ShieldCheck className="w-3.5 h-3.5" />
            Trust Firewall Active
          </span>
        </div>

        <form onSubmit={handleRaiseDispute} className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Contested Item</span>
            <select
              value={contestedItem}
              onChange={(e) =>
                setContestedItem(e.target.value as 'allocation' | 'delivery' | 'tier' | 'payout')
              }
              className="mt-1 w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="delivery">Delivery Count</option>
              <option value="tier">Quality Tier</option>
              <option value="allocation">Work Allocation</option>
              <option value="payout">Payout Share</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Record Reference</span>
            <input
              type="text"
              value={refId}
              onChange={(e) => setRefId(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            />
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 pt-5">
            <input
              type="checkbox"
              checked={leaderInvolved}
              onChange={(e) => setLeaderInvolved(e.target.checked)}
              className="rounded accent-indigo-600"
            />
            Leader is party to dispute (Escalate to Federation)
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Describe the discrepancy..."
            className="sm:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
          >
            File Dispute as {activeMember?.name}
          </button>
        </form>

        {disputeNotice && (
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900 bg-indigo-50 border border-indigo-200 rounded-xl px-3.5 py-2.5">
            <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
            {disputeNotice}
          </div>
        )}

        <div className="space-y-2">
          {disputes.map((d) => (
            <div
              key={d.dispute_id}
              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900">{d.raised_by_name}</span> contested{' '}
                  <span className="font-semibold">{d.contested_item}</span> ({d.reference_id})
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full font-semibold ${
                    d.status === 'RESOLVED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : d.status === 'ESCALATED'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {d.status} · {d.arbiter}
                </span>
              </div>
              <p className="text-slate-700">{d.reason}</p>
              {d.resolution_note && (
                <p className="text-emerald-800 font-medium">Resolution: {d.resolution_note}</p>
              )}
              {d.status !== 'RESOLVED' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleResolve(d.dispute_id, false)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                  >
                    Resolve in Group Meeting
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleResolve(d.dispute_id, true)}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                  >
                    Escalate to Federation Staff
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {pinModalMember && (
        <VoicePinModal
          open={Boolean(pinModalMember)}
          orderId={orderId}
          memberId={pinModalMember.id}
          memberName={pinModalMember.name}
          onClose={() => setPinModalMember(null)}
          onConfirmed={onRefresh}
        />
      )}
    </div>
  );
};
