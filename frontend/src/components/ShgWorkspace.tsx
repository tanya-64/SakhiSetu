import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Minus,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { api, speakText } from '../api';
import type {
  AllocationRecord,
  CostSheet,
  DeliveryRecord,
  DisputeLog,
  MemberProfile,
  OrderRecord,
  PayoutSummaryEntry,
  QualityTier,
  TaskType,
} from '../types';
import { getStrings } from '../translations';

interface Props {
  orders: OrderRecord[];
  activeOrder: OrderRecord;
  onSelectOrder: (orderId: string) => void;
  costSheet: CostSheet;
  members: MemberProfile[];
  activeMemberId: string;
  allocations: AllocationRecord[];
  deliveries: DeliveryRecord[];
  payouts: PayoutSummaryEntry[];
  disputes: DisputeLog[];
  language: string;
  onRefresh: () => void;
}

const AVATAR_BG = [
  'bg-emerald-100 text-[#1B4332]',
  'bg-amber-100 text-amber-900',
  'bg-sky-100 text-sky-900',
  'bg-rose-100 text-rose-900',
];

export const ShgWorkspace: React.FC<Props> = ({
  activeOrder,
  costSheet,
  members,
  activeMemberId,
  allocations,
  deliveries,
  payouts,
  disputes,
  language,
  onRefresh,
}) => {
  const t = getStrings(language);
  const [taskType, setTaskType] = useState<TaskType>('stitching');
  const [activeStep, setActiveStep] = useState<number>(2);
  const [floorWarning, setFloorWarning] = useState<string | null>(null);
  const [pendingProposed, setPendingProposed] = useState<Record<string, number> | null>(null);
  const [exceptionReason, setExceptionReason] = useState('');
  const [splitMsg, setSplitMsg] = useState('');
  const [payoutMsg, setPayoutMsg] = useState('');
  const [csvText, setCsvText] = useState('');

  const taskAllocs = allocations.filter((a) => a.task_type === taskType);
  const memberName = (id: string) => members.find((m) => m.member_id === id)?.name || id;
  const guaranteedFloor =
    taskAllocs.length > 0 ? Math.floor((0.5 * activeOrder.quantity) / taskAllocs.length) : 6;

  const taskLabel = (tk: TaskType) =>
    tk === 'cutting' ? t.cutting : tk === 'stitching' ? t.stitching : t.finishing;

  const steps = [
    { id: 1, title: t.step1Title, sub: t.step1Sub },
    { id: 2, title: t.step2Title, sub: t.step2Sub },
    { id: 3, title: t.step3Title, sub: t.step3Sub },
    { id: 4, title: t.step4Title, sub: t.step4Sub },
  ];

  const handleAdjustPieces = async (memberId: string, delta: number) => {
    setFloorWarning(null);
    setSplitMsg('');
    const proposed: Record<string, number> = {};
    taskAllocs.forEach((a) => {
      proposed[a.member_id] = a.allocated_pieces;
    });
    const current = proposed[memberId] ?? 0;
    const nextVal = Math.max(0, current + delta);
    proposed[memberId] = nextVal;

    const other = taskAllocs.find((a) => a.member_id !== memberId);
    if (other) {
      proposed[other.member_id] = Math.max(0, (proposed[other.member_id] ?? 0) - (nextVal - current));
    }

    try {
      await api.editAllocations(activeOrder.order_id, taskType, proposed, undefined, language);
      setSplitMsg(`${memberName(memberId)}: ${nextVal} ${t.piecesUnit}`);
      onRefresh();
    } catch (e: unknown) {
      if (e && typeof e === 'object' && 'floor_breach' in e) {
        const msg =
          (e as { warning_message?: string }).warning_message ||
          `Cannot reduce ${memberName(memberId)} below ${guaranteedFloor} pieces without group approval.`;
        setFloorWarning(msg);
        setPendingProposed(proposed);
        void speakText(msg, language);
      }
    }
  };

  const handleApproveException = async () => {
    if (!pendingProposed || !exceptionReason.trim()) return;
    await api.editAllocations(
      activeOrder.order_id,
      taskType,
      pendingProposed,
      exceptionReason,
      language
    );
    setFloorWarning(null);
    setPendingProposed(null);
    setExceptionReason('');
    onRefresh();
  };

  const handleVerify = async (d: DeliveryRecord, tier: QualityTier) => {
    const checker = activeMemberId === d.member_id ? 'm_priya' : activeMemberId;
    await api.verifyDelivery(d.delivery_id, checker, d.declared_qty, 0, tier);
    setActiveStep(3);
    onRefresh();
  };

  const handleSecondConfirm = async (d: DeliveryRecord, accept: boolean) => {
    const confirmer =
      activeMemberId === d.actual_checker_id || activeMemberId === d.member_id
        ? 'm_sunita'
        : activeMemberId;
    await api.secondConfirmDowngrade(d.delivery_id, confirmer, accept);
    setActiveStep(3);
    onRefresh();
  };

  const handleCalculatePayouts = async () => {
    setPayoutMsg('');
    try {
      const res = await api.calculatePayouts(activeOrder.order_id);
      setPayoutMsg(
        `₹${res.distributable_pool_rupees.toLocaleString('en-IN')} (${res.member_count} sisters)`
      );
      setActiveStep(4);
      onRefresh();
    } catch (e: unknown) {
      setPayoutMsg(e instanceof Error ? e.message : t.noDeliveriesYet);
    }
  };

  const handleExportLokos = async () => {
    const res = await api.getLokosExport(activeOrder.order_id);
    setCsvText(res.csv);
  };

  const handleDownloadCsv = () => {
    if (!csvText) return;
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SakhiSetu_LokOS_${activeOrder.order_id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const overheadAndReservePerPc = Math.round(
    (costSheet.overhead_total + costSheet.group_reserve_total) / Math.max(1, costSheet.quantity)
  );

  return (
    <div className="space-y-6">
      {/* 1. Unified Process Flow Header (Stages 1 -> 2 -> 3 -> 4) */}
      <section className="bg-white rounded-2xl border border-[#E7E2DA] shadow-sm p-3 sm:p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {steps.map((st) => {
            const isCurrent = activeStep === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setActiveStep(st.id)}
                className={`text-left rounded-xl p-3.5 border transition ${
                  isCurrent
                    ? 'bg-[#1B4332] text-white border-[#1B4332] shadow-sm'
                    : 'bg-[#FAF8F5] text-stone-600 border-[#E7E2DA] opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold leading-snug">{st.title}</span>
                  {isCurrent && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/20 text-white shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                      {t.activeStepBadge}
                    </span>
                  )}
                </div>
                <p
                  className={`text-xs mt-1 leading-relaxed ${
                    isCurrent ? 'text-emerald-100' : 'text-stone-500'
                  }`}
                >
                  {st.sub}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 1: Compact Order Price Check */}
      <section className="bg-white rounded-2xl border border-[#E7E2DA] shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-base sm:text-lg font-bold text-stone-900">
            {t.activeOrder}: {activeOrder.quantity} {activeOrder.product} · {t.buyerOffer}: ₹
            {costSheet.buyer_offer_per_piece}/pc
          </div>
          <span
            className={`text-xs sm:text-sm font-semibold px-3.5 py-1.5 rounded-full ${
              costSheet.below_floor_warning
                ? 'bg-rose-100 text-rose-800'
                : 'bg-emerald-100 text-[#1B4332]'
            }`}
          >
            {costSheet.below_floor_warning ? t.underpriced : t.fairPriceApprovedBadge} (
            {t.labourPerPiece} ₹{costSheet.projected_labour_per_piece}/pc • Min ₹
            {costSheet.min_labour_floor_per_piece}/pc)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div className="bg-[#FAF8F5] rounded-xl px-4 py-3 border border-[#E7E2DA] flex items-center justify-between sm:block">
            <span className="text-xs text-stone-500">{t.materials}</span>
            <div className="font-bold text-stone-900 sm:mt-0.5">
              ₹{costSheet.material_cost_per_piece}/pc
            </div>
          </div>
          <div className="bg-[#FAF8F5] rounded-xl px-4 py-3 border border-[#E7E2DA] flex items-center justify-between sm:block">
            <span className="text-xs text-stone-500">{t.expensesSavings}</span>
            <div className="font-bold text-stone-900 sm:mt-0.5">₹{overheadAndReservePerPc}/pc</div>
          </div>
          <div className="bg-[#FAF8F5] rounded-xl px-4 py-3 border border-[#E7E2DA] flex items-center justify-between sm:block">
            <span className="text-xs text-stone-500">{t.totalWagePool}</span>
            <div className="font-bold text-[#1B4332] sm:mt-0.5">
              ₹{costSheet.distributable_labour_pool.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Work Sharing (12 Sisters) */}
      <section className="bg-white rounded-2xl border border-[#E7E2DA] shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-bold text-stone-900">{t.sec2Title}</h2>
          <div className="flex gap-1.5">
            {(['cutting', 'stitching', 'finishing'] as TaskType[]).map((tk) => (
              <button
                key={tk}
                type="button"
                onClick={() => setTaskType(tk)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                  taskType === tk
                    ? 'bg-[#1B4332] text-white'
                    : 'bg-[#FAF8F5] border border-[#E7E2DA] text-stone-700 hover:bg-[#EFEAE2]'
                }`}
              >
                {taskLabel(tk)}
              </button>
            ))}
          </div>
        </div>

        {floorWarning && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-start gap-2 text-sm text-rose-900 font-semibold">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-1" />
              <span>{floorWarning}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={exceptionReason}
                onChange={(e) => setExceptionReason(e.target.value)}
                placeholder={t.groupApprovalPrompt}
                className="flex-1 min-w-[200px] px-3 py-2 text-sm border border-rose-300 rounded-xl bg-white"
              />
              <button
                type="button"
                disabled={!exceptionReason.trim()}
                onClick={() => void handleApproveException()}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold disabled:opacity-50"
              >
                {t.saveGroupApproval}
              </button>
            </div>
          </div>
        )}

        {splitMsg && (
          <div className="text-sm font-semibold text-[#1B4332] bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2">
            {splitMsg}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm sm:text-base">
            <thead>
              <tr className="border-b border-[#E7E2DA] text-xs font-semibold text-stone-500 uppercase tracking-wide">
                <th className="py-3 pr-3">{t.colMember}</th>
                <th className="py-3 px-3">{t.colTrackRecord}</th>
                <th className="py-3 px-3">{t.colAssignedPieces}</th>
                <th className="py-3 pl-3 text-right">{t.colStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE2]">
              {taskAllocs.map((a, idx) => {
                const trustPct = Math.round(a.trust_used * 100);
                const initials = a.member_name
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <tr key={a.allocation_id} className="hover:bg-[#FAF8F5]">
                    <td className="py-3.5 pr-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                            AVATAR_BG[idx % AVATAR_BG.length]
                          }`}
                        >
                          {initials}
                        </span>
                        <span className="font-semibold text-stone-900">{a.member_name}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2.5 min-w-[120px]">
                        <div className="h-2.5 w-24 rounded-full bg-[#EFEAE2] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              trustPct >= 80 ? 'bg-[#1B4332]' : 'bg-sky-600'
                            }`}
                            style={{ width: `${trustPct}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-stone-700">{trustPct}%</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleAdjustPieces(a.member_id, -1)}
                          className="w-7 h-7 rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] hover:bg-[#EFEAE2] flex items-center justify-center text-stone-700"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-16 text-center font-bold text-stone-900 text-sm">
                          {a.allocated_pieces} pcs
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleAdjustPieces(a.member_id, 1)}
                          className="w-7 h-7 rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] hover:bg-[#EFEAE2] flex items-center justify-center text-stone-700"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    <td className="py-3.5 pl-3 text-right">
                      <span className="inline-flex items-center text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-[#1B4332] border border-emerald-200 font-semibold whitespace-nowrap">
                        {t.floorProtected} ✓
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="text-sm text-stone-600 bg-[#FAF8F5] border border-[#E7E2DA] rounded-xl px-4 py-2.5">
          {t.guaranteedMinPrefix}{' '}
          <strong>
            {guaranteedFloor} {t.piecesUnit}
          </strong>
          . {t.nobodyLeftOutNote}
        </p>
      </section>

      {/* Section 3: Quality & Payout Progress (2 Spacious Columns) */}
      <section className="bg-white rounded-2xl border border-[#E7E2DA] shadow-sm p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-bold text-stone-900">{t.sec3Title}</h2>
          <button
            type="button"
            onClick={() => void handleCalculatePayouts()}
            className="px-4 py-2 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-semibold"
          >
            {t.calculatePay}
          </button>
        </div>

        {payoutMsg && (
          <div className="text-sm font-medium text-[#1B4332] bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5">
            {payoutMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Column: Quality Check */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#E7E2DA] pb-2">
              <h3 className="text-sm font-bold text-stone-900">{t.qualityCheckCol}</h3>
              <span className="text-xs text-stone-500">{t.rotatingCheckerLabel}: Priya</span>
            </div>

            {deliveries.length === 0 ? (
              <div className="text-sm text-stone-500 bg-[#FAF8F5] rounded-xl p-4 border border-[#E7E2DA]">
                {t.noDeliveriesYet}
              </div>
            ) : (
              <div className="space-y-2.5">
                {deliveries.map((d) => (
                  <div
                    key={d.delivery_id}
                    className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA] flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <span className="font-bold text-stone-900">{d.member_name}:</span>{' '}
                      <span className="text-stone-700">
                        {d.confirmed_qty ?? d.declared_qty} pcs{' '}
                        {d.status === 'CONFIRMED'
                          ? `${t.checkedLabel} (Tier ${d.tier})`
                          : d.status === 'PENDING_SECOND_CONFIRMATION'
                          ? `· ${t.waitingSecondSister}`
                          : `· ${t.statusSubmitted}`}
                      </span>
                    </div>

                    {d.status === 'DECLARED' && activeMemberId !== d.member_id && (
                      <button
                        type="button"
                        onClick={() => void handleVerify(d, 'A')}
                        className="px-3 py-1 rounded-lg bg-[#1B4332] text-white text-xs font-semibold"
                      >
                        {t.verifyBtn}
                      </button>
                    )}

                    {d.status === 'PENDING_SECOND_CONFIRMATION' && (
                      <button
                        type="button"
                        onClick={() => void handleSecondConfirm(d, false)}
                        className="px-3 py-1 rounded-lg bg-[#D97706] text-white text-xs font-semibold"
                      >
                        {t.secondCheckBtn}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Payout & Confirmation */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#E7E2DA] pb-2">
              <h3 className="text-sm font-bold text-stone-900">{t.payoutConfirmCol}</h3>
              <span className="text-xs text-stone-500">
                {payouts.filter((p) => p.confirmation_status === 'CONFIRMED').length} /{' '}
                {payouts.length} {t.confirmedCheck}
              </span>
            </div>

            {payouts.length === 0 ? (
              <div className="text-sm text-stone-500 bg-[#FAF8F5] rounded-xl p-4 border border-[#E7E2DA]">
                {t.calculatePay} → {t.waitingVoicePin}
              </div>
            ) : (
              <div className="space-y-2.5">
                {payouts.map((p) => {
                  const estRupees = Math.round(
                    (p.points / Math.max(1, p.total_order_points)) * p.distributable_pool
                  );
                  const isConfirmed = p.confirmation_status === 'CONFIRMED';
                  return (
                    <div
                      key={p.payout_id}
                      className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA] flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="font-bold text-stone-900">
                        {p.member_name}: ₹{estRupees.toLocaleString('en-IN')}
                      </span>
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                          isConfirmed
                            ? 'bg-emerald-100 text-[#1B4332]'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {isConfirmed ? t.confirmedCheck : t.waitingVoicePin}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Simple Reassuring Dispute Notice */}
        <div className="rounded-xl bg-amber-50/80 border border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="inline-flex items-center gap-2 font-semibold text-amber-950">
            <ShieldCheck className="w-4 h-4 text-[#D97706]" />
            {t.disputesCountLabel}: {disputes.length}. {t.questionsSafeNote}
          </span>
          {disputes[0] && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-800 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" /> {disputes[0].raised_by_name}:{' '}
              {disputes[0].status}
            </span>
          )}
        </div>
      </section>

      {/* Section 4: Clean Footer & Single LokOS Export */}
      <footer className="bg-white rounded-2xl border border-[#E7E2DA] shadow-sm px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-stone-600">
          <strong className="text-stone-900">Order #{activeOrder.order_id.replace('ORD-', '')}</strong>{' '}
          · {activeOrder.quantity} {activeOrder.product} · {activeOrder.group_name}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExportLokos()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-semibold transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {t.exportLokos}
          </button>
          {csvText && (
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D97706] text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          )}
        </div>
      </footer>

      {csvText && (
        <pre className="text-xs bg-stone-900 text-emerald-300 p-4 rounded-2xl overflow-x-auto max-h-36">
          {csvText}
        </pre>
      )}
    </div>
  );
};
