import React, { useState } from 'react';
import { Award, CheckCircle2, ClipboardCheck, ShieldAlert, UserCheck } from 'lucide-react';
import { api } from '../api';
import type {
  AllocationRecord,
  CheckerRoster,
  DeliveryRecord,
  MemberProfile,
  QualityTier,
  TierDefinitionSet,
} from '../types';

interface Props {
  orderId: string;
  activeMemberId: string;
  members: MemberProfile[];
  allocations: AllocationRecord[];
  deliveries: DeliveryRecord[];
  roster: CheckerRoster | null;
  tierDefs: TierDefinitionSet[];
  onRefresh: () => void;
}

export const QualityGovernanceTab: React.FC<Props> = ({
  orderId,
  activeMemberId,
  members,
  allocations,
  deliveries,
  roster,
  tierDefs,
  onRefresh,
}) => {
  const [selectedAllocId, setSelectedAllocId] = useState(
    allocations[0]?.allocation_id || ''
  );
  const [declaredQty, setDeclaredQty] = useState(12);
  const [voiceTranscript, setVoiceTranscript] = useState('Finished my batch on time.');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [verifyInputs, setVerifyInputs] = useState<
    Record<string, { qty: number; late: number; tier: QualityTier }>
  >({});

  const memberName = (id: string) => members.find((m) => m.member_id === id)?.name || id;

  const handleDeclare = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (!selectedAllocId) return;
    try {
      await api.declareDelivery(orderId, selectedAllocId, declaredQty, voiceTranscript);
      setMsg('Delivery declared! Assigned to rotating quality checker.');
      onRefresh();
    } catch (error: unknown) {
      setErr(error instanceof Error ? error.message : 'Failed to declare delivery');
    }
  };

  const handleVerify = async (d: DeliveryRecord) => {
    setErr('');
    setMsg('');
    const inp = verifyInputs[d.delivery_id] || {
      qty: d.declared_qty,
      late: 0,
      tier: 'A' as QualityTier,
    };
    try {
      const res = await api.verifyDelivery(
        d.delivery_id,
        activeMemberId,
        inp.qty,
        inp.late,
        inp.tier
      );
      if (res.delivery.status === 'PENDING_SECOND_CONFIRMATION') {
        setMsg(
          `Tier ${inp.tier} downgrade logged as PENDING_SECOND_CONFIRMATION. A distinct second member must confirm before pay/trust is affected (§5.6).`
        );
      } else {
        setMsg(
          `Verified ${d.member_name}'s delivery (${inp.qty} pcs, Tier ${inp.tier}). Trust updated deterministically.`
        );
      }
      onRefresh();
    } catch (error: unknown) {
      setErr(error instanceof Error ? error.message : 'Verification blocked');
    }
  };

  const handleSecondConfirm = async (d: DeliveryRecord, accept: boolean) => {
    setErr('');
    setMsg('');
    try {
      await api.secondConfirmDowngrade(d.delivery_id, activeMemberId, accept);
      setMsg(
        accept
          ? `Second confirmation recorded for ${d.member_name} (Tier ${d.tier}).`
          : `Downgrade overruled by ${memberName(activeMemberId)}; revised to Tier B.`
      );
      onRefresh();
    } catch (error: unknown) {
      setErr(error instanceof Error ? error.message : 'Second confirmation blocked');
    }
  };

  return (
    <div className="space-y-6">
      {/* Written Tier Definitions & Rotating Checker Bias Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Written Tier Definitions (§5.6)
            </h2>
          </div>
          <div className="space-y-2">
            {tierDefs[0]?.tiers.map((t) => (
              <div
                key={t.tier}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              >
                <div className="flex items-center justify-between font-semibold text-slate-900">
                  <span>Tier {t.tier}</span>
                  <span className="font-mono text-indigo-700">{t.multiplier}× multiplier</span>
                </div>
                <p className="text-slate-600 mt-0.5">{t.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Rotating Checker Roster &amp; Bias Audit (§5.6)
            </h2>
          </div>
          {roster && (
            <>
              <div className="text-xs text-slate-600">
                Primary Checker: <strong>{memberName(roster.primary_checker_id)}</strong> ·
                Roster: {roster.roster_order.map(memberName).join(' → ')}
              </div>
              <p className="text-[11px] text-slate-500">
                No one grades her own output — checker&apos;s pieces auto-route to the next member.
              </p>
              <div className="space-y-1.5 pt-1">
                {Object.entries(roster.tier_distribution_by_checker).map(([cid, dist]) => (
                  <div
                    key={cid}
                    className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                  >
                    <span className="font-semibold text-slate-800">{memberName(cid)}</span>
                    <div className="flex gap-2 font-mono text-[11px]">
                      <span className="text-emerald-700">A:{dist.A || 0}</span>
                      <span className="text-amber-700">B:{dist.B || 0}</span>
                      <span className="text-orange-700">C:{dist.C || 0}</span>
                      <span className="text-rose-700">Rej:{dist.Rejected || 0}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Member Delivery Declaration */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-emerald-600" />
          <h2 className="text-sm font-bold text-slate-900">
            Log Member Delivery Declaration (§4.5)
          </h2>
        </div>
        <form onSubmit={handleDeclare} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <label className="block sm:col-span-2">
            <span className="text-xs font-medium text-slate-600">Member Allocation</span>
            <select
              value={selectedAllocId}
              onChange={(e) => setSelectedAllocId(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
            >
              {allocations.map((a) => (
                <option key={a.allocation_id} value={a.allocation_id}>
                  {a.member_name} — {a.task_type} ({a.allocated_pieces} pcs assigned)
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Declared Qty</span>
            <input
              type="number"
              min={0}
              value={declaredQty}
              onChange={(e) => setDeclaredQty(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
            />
          </label>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            Submit Declaration
          </button>
        </form>
        <input
          type="text"
          value={voiceTranscript}
          onChange={(e) => setVoiceTranscript(e.target.value)}
          placeholder="Voice note transcript..."
          className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
        />
      </section>

      {msg && (
        <div className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5">
          {msg}
        </div>
      )}
      {err && (
        <div className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">
          {err}
        </div>
      )}

      {/* Delivery Verification & Second-Confirmation Queue */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Consolidation Verification Queue (Acting as: {memberName(activeMemberId)})
          </h2>
        </div>

        <div className="space-y-3">
          {deliveries.map((d) => {
            const isSelf = activeMemberId === d.member_id;
            const inp = verifyInputs[d.delivery_id] || {
              qty: d.declared_qty,
              late: 0,
              tier: 'A' as QualityTier,
            };
            const canSecondConfirm =
              d.status === 'PENDING_SECOND_CONFIRMATION' &&
              activeMemberId !== d.member_id &&
              activeMemberId !== d.actual_checker_id;

            return (
              <div
                key={d.delivery_id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-bold text-slate-900">{d.member_name}</span>
                    <span className="ml-2 text-xs capitalize px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                      {d.task_type}
                    </span>
                    <span className="ml-2 text-xs text-slate-500">
                      Assigned: {d.assigned_qty} · Declared: <strong>{d.declared_qty}</strong>
                    </span>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      d.status === 'CONFIRMED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : d.status === 'PENDING_SECOND_CONFIRMATION'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-sky-100 text-sky-800'
                    }`}
                  >
                    {d.status}
                  </span>
                </div>

                {d.status === 'DECLARED' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs text-slate-600">
                      Assigned Checker: <strong>{memberName(d.assigned_checker_id)}</strong>
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={inp.qty}
                      onChange={(e) =>
                        setVerifyInputs((p) => ({
                          ...p,
                          [d.delivery_id]: { ...inp, qty: Number(e.target.value) },
                        }))
                      }
                      className="w-20 px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                      title="Confirmed Quantity"
                    />
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={inp.late}
                      onChange={(e) =>
                        setVerifyInputs((p) => ({
                          ...p,
                          [d.delivery_id]: { ...inp, late: Number(e.target.value) },
                        }))
                      }
                      className="w-20 px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                      title="Days Late"
                    />
                    <select
                      value={inp.tier}
                      onChange={(e) =>
                        setVerifyInputs((p) => ({
                          ...p,
                          [d.delivery_id]: { ...inp, tier: e.target.value as QualityTier },
                        }))
                      }
                      className="px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="A">Tier A (1.0×)</option>
                      <option value="B">Tier B (0.7×)</option>
                      <option value="C">Tier C (0.4× — 2nd Confirm)</option>
                      <option value="Rejected">Rejected (0× — 2nd Confirm)</option>
                    </select>
                    <button
                      type="button"
                      disabled={isSelf}
                      onClick={() => void handleVerify(d)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-40"
                    >
                      {isSelf ? 'Cannot Grade Own Output' : 'Confirm Count & Tier'}
                    </button>
                  </div>
                )}

                {d.status === 'PENDING_SECOND_CONFIRMATION' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-xs">
                    <div className="flex items-center gap-1.5 text-amber-900">
                      <ShieldAlert className="w-4 h-4 text-amber-600" />
                      <span>
                        Graded <strong>Tier {d.tier}</strong> ({d.confirmed_qty} pcs) by{' '}
                        {memberName(d.actual_checker_id || d.assigned_checker_id)}. Needs 2nd
                        distinct member confirmation.
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={!canSecondConfirm}
                        onClick={() => void handleSecondConfirm(d, true)}
                        className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold disabled:opacity-40"
                      >
                        Confirm Downgrade
                      </button>
                      <button
                        type="button"
                        disabled={!canSecondConfirm}
                        onClick={() => void handleSecondConfirm(d, false)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-40"
                      >
                        Revise to Tier B
                      </button>
                    </div>
                  </div>
                )}

                {d.status === 'CONFIRMED' && (
                  <div className="flex items-center gap-2 text-xs text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Confirmed: <strong>{d.confirmed_qty}</strong> pcs · Tier{' '}
                    <strong>{d.tier}</strong> · Checker:{' '}
                    {memberName(d.actual_checker_id || d.assigned_checker_id)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
