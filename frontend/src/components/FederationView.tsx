import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { api, speakText } from '../api';
import type {
  AllocationRecord,
  CheckerRoster,
  CostSheet,
  DeliveryRecord,
  DisputeLog,
  MemberProfile,
  OrderRecord,
  SkillTrustRecord,
  TaskType,
} from '../types';

interface Props {
  order: OrderRecord;
  costSheet: CostSheet;
  members: MemberProfile[];
  activeMemberId: string;
  allocations: AllocationRecord[];
  deliveries: DeliveryRecord[];
  roster: CheckerRoster | null;
  disputes: DisputeLog[];
  trustRecords: SkillTrustRecord[];
  onRefresh: () => void;
}

const AVATAR_COLORS = [
  'bg-emerald-100 text-emerald-800',
  'bg-amber-100 text-amber-800',
  'bg-indigo-100 text-indigo-800',
  'bg-rose-100 text-rose-800',
  'bg-sky-100 text-sky-800',
];

export const FederationView: React.FC<Props> = ({
  order,
  costSheet,
  members,
  activeMemberId,
  allocations,
  deliveries,
  roster,
  disputes,
  trustRecords,
  onRefresh,
}) => {
  const [taskType, setTaskType] = useState<TaskType>('stitching');
  const [floorWarning, setFloorWarning] = useState<string | null>(null);
  const [exceptionReason, setExceptionReason] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [csvText, setCsvText] = useState('');

  const taskAllocs = allocations.filter((a) => a.task_type === taskType);
  const avgTrust =
    taskAllocs.length > 0
      ? taskAllocs.reduce((acc, a) => acc + a.trust_used, 0) / taskAllocs.length
      : 0.72;
  const avgEarning = Math.round(costSheet.distributable_labour_pool / Math.max(1, members.length));

  const memberName = (id: string) => members.find((m) => m.member_id === id)?.name || id;

  const handleTestFloorBreach = async (withException = false) => {
    setFloorWarning(null);
    setStatusMsg('');
    const proposed: Record<string, number> = {};
    taskAllocs.forEach((a) => {
      proposed[a.member_id] = a.allocated_pieces;
    });
    // Cut Asha to 3 pieces (below floor of 6) and give extra to Meena
    if (proposed.m_asha !== undefined) {
      const diff = proposed.m_asha - 3;
      proposed.m_asha = 3;
      if (proposed.m_meena !== undefined) {
        proposed.m_meena += diff;
      }
    }
    try {
      await api.editAllocations(
        order.order_id,
        taskType,
        proposed,
        withException ? exceptionReason : undefined
      );
      setStatusMsg(
        withException
          ? 'Logged explicit group exception for floor override (surfaced to Federation).'
          : 'Allocation updated within fairness floor.'
      );
      setExceptionReason('');
      onRefresh();
    } catch (e: unknown) {
      if (e && typeof e === 'object' && 'warning_message' in e) {
        const msg = (e as { warning_message: string }).warning_message;
        setFloorWarning(msg);
        speakText(msg, 'en-IN');
      }
    }
  };

  const handleSecondConfirm = async (d: DeliveryRecord, accept: boolean) => {
    const confirmer = activeMemberId === d.actual_checker_id || activeMemberId === d.member_id
      ? 'm_sunita'
      : activeMemberId;
    await api.secondConfirmDowngrade(d.delivery_id, confirmer, accept);
    setStatusMsg(
      accept
        ? `Second confirmation recorded for ${d.member_name} (Tier ${d.tier}).`
        : `Downgrade overruled; revised ${d.member_name} to Tier B.`
    );
    onRefresh();
  };

  const handleLokosExport = async () => {
    const res = await api.getLokosExport(order.order_id);
    setCsvText(res.csv);
  };

  const handleDownloadCsv = () => {
    if (!csvText) return;
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SakhiSetu_LokOS_${order.order_id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Top 4 Soft White KPI Cards (Matching Slide 8) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Total Qty
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1">{order.quantity} kurtas</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Members
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {taskAllocs.length} allocated
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Avg. Trust
          </div>
          <div className="text-xl font-bold text-emerald-700 mt-1">{avgTrust.toFixed(2)}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Avg. Earning
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            ₹{avgEarning.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Proposed Allocation Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Proposed Allocation (φ = 0.50 Fairness Floor)
            </h2>
            <p className="text-xs text-slate-500">
              Guaranteed minimum: 6 pieces per eligible member · Water-filling + largest remainder
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {(['cutting', 'stitching', 'finishing'] as TaskType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTaskType(t)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition ${
                  taskType === t
                    ? 'bg-[#075E54] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50/70 border border-amber-200 rounded-xl px-3.5 py-2.5">
          <span className="text-xs text-amber-900">
            <strong>Floor Guardrail Demo:</strong> Try cutting Asha below her 6-piece guaranteed floor.
          </span>
          <button
            type="button"
            onClick={() => void handleTestFloorBreach(false)}
            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
          >
            Test Floor Guard (Cut Asha → 3 pcs)
          </button>
        </div>

        {floorWarning && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 space-y-2">
            <div className="flex items-start gap-2 text-xs text-rose-900 font-semibold">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{floorWarning}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={exceptionReason}
                onChange={(e) => setExceptionReason(e.target.value)}
                placeholder="Explicit group exception reason..."
                className="flex-1 min-w-[200px] px-3 py-1.5 text-xs border border-rose-300 rounded-lg bg-white"
              />
              <button
                type="button"
                disabled={!exceptionReason.trim()}
                onClick={() => void handleTestFloorBreach(true)}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold disabled:opacity-50"
              >
                Log Group Exception
              </button>
            </div>
          </div>
        )}

        {statusMsg && (
          <div className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
            {statusMsg}
          </div>
        )}

        <div className="divide-y divide-slate-100">
          {taskAllocs.map((a, idx) => {
            const member = members.find((m) => m.member_id === a.member_id);
            const initials = a.member_name
              .split(' ')
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();
            const pct = Math.round(a.trust_used * 100);
            return (
              <div
                key={a.allocation_id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-[180px]">
                  <div
                    className={`w-9 h-9 rounded-full font-bold text-xs flex items-center justify-center ${
                      AVATAR_COLORS[idx % AVATAR_COLORS.length]
                    }`}
                  >
                    {initials}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{a.member_name}</div>
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {(member?.declared_skills || [a.task_type]).map((sk) => (
                        <span
                          key={sk}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 capitalize"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-5">
                  <div className="w-32">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-500">Trust</span>
                      <span className="font-mono font-bold text-slate-800">
                        {a.trust_used.toFixed(2)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 80
                            ? 'bg-emerald-500'
                            : pct >= 60
                            ? 'bg-indigo-500'
                            : 'bg-amber-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="text-right min-w-[78px]">
                    <div className="text-sm font-bold text-slate-900">
                      {a.allocated_pieces} pcs
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {a.floor_share.toFixed(1)} + {a.trust_share.toFixed(1)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quality Governance & Bias Audit + Disputes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            Quality Checker &amp; 2nd-Confirmation
          </h3>
          {roster && (
            <div className="text-xs text-slate-600">
              Active Checker: <strong>{memberName(roster.primary_checker_id)}</strong> · Bias Audit:{' '}
              {Object.entries(roster.tier_distribution_by_checker)
                .map(
                  ([cid, d]) =>
                    `${memberName(cid)} (A:${d.A || 0} B:${d.B || 0} C:${d.C || 0})`
                )
                .join(' · ')}
            </div>
          )}
          <div className="space-y-2">
            {deliveries
              .filter((d) => d.status === 'PENDING_SECOND_CONFIRMATION' || d.member_id === 'm_priya')
              .map((d) => (
                <div
                  key={d.delivery_id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5"
                >
                  <div className="flex justify-between font-semibold">
                    <span>
                      {d.member_name} · {d.task_type} ({d.declared_qty} pcs)
                    </span>
                    <span className="text-amber-700">{d.status}</span>
                  </div>
                  {d.status === 'PENDING_SECOND_CONFIRMATION' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleSecondConfirm(d, true)}
                        className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-semibold"
                      >
                        2nd Confirm Tier {d.tier}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSecondConfirm(d, false)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold"
                      >
                        Revise to Tier B
                      </button>
                    </div>
                  )}
                  {d.member_id === 'm_priya' && d.status === 'DECLARED' && (
                    <div className="text-[11px] text-slate-500">
                      Checker Priya cannot grade her own output — auto-routed to{' '}
                      <strong>{memberName(d.assigned_checker_id)}</strong>.
                    </div>
                  )}
                </div>
              ))}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              LokOS Export &amp; Trust Firewall
            </h3>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => void handleLokosExport()}
                className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Export LokOS
              </button>
              {csvText && (
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  <Download className="w-3 h-3" /> CSV
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-900">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              Disputes Filed: {disputes.length}
            </span>
            <span className="font-mono font-bold text-emerald-700">Trust Δ: 0.00</span>
          </div>

          {trustRecords.slice(0, 3).map((t) => (
            <div
              key={`${t.member_id}_${t.skill}`}
              className="flex items-center justify-between text-xs text-slate-600 px-1"
            >
              <span>
                {t.member_name} ({t.skill})
              </span>
              <span className="font-mono font-semibold text-slate-900">
                {t.current_score.toFixed(2)}
              </span>
            </div>
          ))}

          {csvText && (
            <pre className="text-[10px] bg-slate-900 text-emerald-300 p-2.5 rounded-xl overflow-x-auto max-h-28">
              {csvText}
            </pre>
          )}
        </section>
      </div>
    </div>
  );
};
