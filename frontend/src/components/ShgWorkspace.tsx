import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Minus,
  Plus,
  RotateCcw,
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
  'bg-[#DCEBE1] text-[#1B4332]',
  'bg-[#F5E1BE] text-[#92400E]',
  'bg-[#DCE8F2] text-[#1E4B6E]',
  'bg-[#F0D7C9] text-[#8C4223]',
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
  const [splitError, setSplitError] = useState('');
  const [isUpdatingSplit, setIsUpdatingSplit] = useState(false);
  const [payoutMsg, setPayoutMsg] = useState('');
  const [csvText, setCsvText] = useState('');

  const taskAllocs = allocations.filter((a) => a.task_type === taskType);
  const activeAllocs = taskAllocs.filter((a) => !a.skipped_with_rotation_credit);
  const totalTaskPieces = activeAllocs.reduce((sum, a) => sum + a.allocated_pieces, 0);
  const memberName = (id: string) => members.find((m) => m.member_id === id)?.name || id;
  const guaranteedFloor =
    activeAllocs.length > 0 ? Math.floor((0.5 * totalTaskPieces) / activeAllocs.length) : 0;
  const equalPoolTotal = Math.round(totalTaskPieces * 0.5);
  const reliabilityPoolTotal = totalTaskPieces - equalPoolTotal;
  const targetTaskTotal =
    activeOrder.task_breakdown?.[taskType] ?? activeOrder.quantity ?? totalTaskPieces;

  const taskLabel = (tk: TaskType) =>
    tk === 'cutting' ? t.cutting : tk === 'stitching' ? t.stitching : t.finishing;

  const steps = [
    { id: 1, num: '01', title: t.step1Title, sub: t.step1Sub, anchor: '#price-check' },
    { id: 2, num: '02', title: t.step2Title, sub: t.step2Sub, anchor: '#work-share' },
    { id: 3, num: '03', title: t.step3Title, sub: t.step3Sub, anchor: '#quality-payout' },
    { id: 4, num: '04', title: t.step4Title, sub: t.step4Sub, anchor: '#quality-payout' },
  ];

  const handleGenerateFairSplit = async () => {
    setFloorWarning(null);
    setPendingProposed(null);
    setExceptionReason('');
    setSplitError('');
    setSplitMsg('');
    setIsUpdatingSplit(true);
    try {
      const res = await api.generateAllocations(activeOrder.order_id, taskType, 0.5);
      setSplitMsg(
        `Fair 50:50 split calculated for ${taskLabel(taskType)}: ${res.total_pieces} pcs across active sisters (min floor ${res.guaranteed_floor_per_member} pcs each).`
      );
      onRefresh();
    } catch (e: unknown) {
      setSplitError(e instanceof Error ? e.message : 'Could not calculate fair split.');
    } finally {
      setIsUpdatingSplit(false);
    }
  };

  const handleAdjustPieces = async (memberId: string, delta: number) => {
    setFloorWarning(null);
    setPendingProposed(null);
    setSplitMsg('');
    setSplitError('');

    const target = activeAllocs.find((a) => a.member_id === memberId);
    if (!target) return;

    const current = target.allocated_pieces;
    const nextVal = current + delta;
    if (nextVal < 0) return;
    if (nextVal > target.capacity_cap) {
      setSplitError(
        `${target.member_name} is already at her max capacity of ${target.capacity_cap} pcs.`
      );
      return;
    }

    // Choose a smart rebalance partner so the total piece count stays exact.
    const candidates = activeAllocs.filter((a) => a.member_id !== memberId);
    const partner =
      delta > 0
        ? [...candidates]
            .filter((a) => a.allocated_pieces >= delta)
            .sort((a, b) => b.allocated_pieces - a.allocated_pieces)[0]
        : [...candidates]
            .filter((a) => a.allocated_pieces + Math.abs(delta) <= a.capacity_cap)
            .sort((a, b) => a.allocated_pieces - b.allocated_pieces)[0];

    if (!partner) {
      setSplitError(
        delta > 0
          ? 'No other sister has available pieces to shift.'
          : 'No other sister has remaining capacity to receive this piece.'
      );
      return;
    }

    const proposed: Record<string, number> = {};
    taskAllocs.forEach((a) => {
      proposed[a.member_id] = a.allocated_pieces;
    });
    proposed[memberId] = nextVal;
    proposed[partner.member_id] = partner.allocated_pieces - delta;

    setIsUpdatingSplit(true);
    try {
      await api.editAllocations(activeOrder.order_id, taskType, proposed, undefined, language);
      setSplitMsg(
        delta > 0
          ? `Moved ${delta} pc from ${partner.member_name} (${proposed[partner.member_id]} pcs) to ${target.member_name} (${nextVal} pcs). Total stays ${totalTaskPieces} pcs.`
          : `Moved ${Math.abs(delta)} pc from ${target.member_name} (${nextVal} pcs) to ${partner.member_name} (${proposed[partner.member_id]} pcs). Total stays ${totalTaskPieces} pcs.`
      );
      onRefresh();
    } catch (e: unknown) {
      if (e && typeof e === 'object' && 'floor_breach' in e) {
        const msg =
          (e as { warning_message?: string }).warning_message ||
          `Cannot reduce ${memberName(memberId)} below ${guaranteedFloor} pieces without group approval.`;
        setFloorWarning(msg);
        setPendingProposed(proposed);
        void speakText(msg, language);
      } else {
        setSplitError(e instanceof Error ? e.message : 'Failed to update work split.');
      }
    } finally {
      setIsUpdatingSplit(false);
    }
  };

  const handleApproveException = async () => {
    if (!pendingProposed || !exceptionReason.trim()) return;
    setSplitError('');
    setIsUpdatingSplit(true);
    try {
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
      setSplitMsg('Saved allocation with logged group exception reason.');
      onRefresh();
    } catch (e: unknown) {
      setSplitError(e instanceof Error ? e.message : 'Could not save exception override.');
    } finally {
      setIsUpdatingSplit(false);
    }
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

  const confirmedPayoutsCount = payouts.filter((p) => p.confirmation_status === 'CONFIRMED').length;
  const padX = 'px-5 sm:px-8 lg:px-14 xl:px-20 2xl:px-28';

  return (
    <div className="w-full flex-1 flex flex-col">
      {/* Band 1: Order Overview & Clean 4-Step Flow (Open Typography, No Boxes) */}
      <section className={`w-full cloth-surface ${padX} pt-8 sm:pt-12 pb-10 sm:pb-14 space-y-10`}>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C4223]">
              <span className="w-8 h-[2px] bg-[#C26D4A]" aria-hidden="true" />
              <span>
                Order #{activeOrder.order_id.replace('ORD-', '')} · {activeOrder.group_name}
              </span>
            </div>
            <h1
              className="font-serif font-bold text-stone-900 tracking-tight leading-[1.12]"
              style={{ fontSize: 'clamp(1.9rem, 3.4vw, 3.1rem)' }}
            >
              {activeOrder.quantity} {activeOrder.product}
            </h1>
          </div>

          <div className="space-y-1 lg:text-right">
            <div
              className={`inline-flex items-center gap-2 text-sm sm:text-base font-bold ${
                costSheet.below_floor_warning ? 'text-rose-700' : 'text-[#1B4332]'
              }`}
            >
              {costSheet.below_floor_warning ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>
                {costSheet.below_floor_warning ? t.underpriced : t.fairPriceApprovedBadge}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-stone-600">
              {t.labourPerPiece}: <strong className="text-stone-900">₹{costSheet.projected_labour_per_piece}/pc</strong>
              {' · '}Min Floor: <strong className="text-stone-900">₹{costSheet.min_labour_floor_per_piece}/pc</strong>
            </p>
          </div>
        </div>

        {/* 4-Step Progress Strip (Underline Tabs — Zero Heavy Step Boxes) */}
        <nav aria-label="Order workflow steps" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {steps.map((st) => {
            const isCurrent = activeStep === st.id;
            return (
              <a
                key={st.id}
                href={st.anchor}
                onClick={() => setActiveStep(st.id)}
                className={`group block pb-4 border-b-[3px] transition-colors ${
                  isCurrent
                    ? 'border-[#1B4332]'
                    : 'border-[#E0D6C7] hover:border-[#C26D4A]/60'
                }`}
              >
                <div className="flex items-baseline gap-2.5">
                  <span
                    className={`font-serif text-lg font-bold ${
                      isCurrent ? 'text-[#1B4332]' : 'text-stone-400 group-hover:text-[#8C4223]'
                    }`}
                  >
                    {st.num}
                  </span>
                  <span
                    className={`text-sm font-bold leading-snug ${
                      isCurrent ? 'text-stone-900' : 'text-stone-600 group-hover:text-stone-900'
                    }`}
                  >
                    {st.title.replace(/^\d+\.\s*/, '')}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-stone-500 mt-1.5 leading-relaxed">
                  {st.sub}
                </p>
              </a>
            );
          })}
        </nav>

        {/* Open 4-Column Price Breakdown */}
        <div
          id="price-check"
          className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12 pt-2"
        >
          <div className="space-y-1">
            <div className="w-7 h-1 bg-[#D97706]" />
            <div className="text-[11px] font-semibold uppercase tracking-widest text-stone-500 pt-1">
              {t.buyerOffer}
            </div>
            <div className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
              ₹{costSheet.buyer_offer_per_piece}
              <span className="text-sm font-sans font-medium text-stone-500">/pc</span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="w-7 h-1 bg-[#C26D4A]" />
            <div className="text-[11px] font-semibold uppercase tracking-widest text-stone-500 pt-1">
              {t.materials}
            </div>
            <div className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
              ₹{costSheet.material_cost_per_piece}
              <span className="text-sm font-sans font-medium text-stone-500">/pc</span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="w-7 h-1 bg-stone-500" />
            <div className="text-[11px] font-semibold uppercase tracking-widest text-stone-500 pt-1">
              {t.expensesSavings}
            </div>
            <div className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
              ₹{overheadAndReservePerPc}
              <span className="text-sm font-sans font-medium text-stone-500">/pc</span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="w-7 h-1 bg-[#1B4332]" />
            <div className="text-[11px] font-semibold uppercase tracking-widest text-stone-500 pt-1">
              {t.totalWagePool}
            </div>
            <div className="font-serif text-2xl sm:text-3xl font-bold text-[#1B4332]">
              ₹{costSheet.distributable_labour_pool.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      </section>

      <div className="saree-border-bar w-full" aria-hidden="true" />

      {/* Band 2: Fair Work Sharing (Full-Bleed Khadi Band, Open Spacious Table) */}
      <section id="work-share" className={`w-full khadi-band ${padX} py-12 sm:py-16 space-y-8`}>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.14em] text-[#1B4332]">
              <span className="w-8 h-[2px] bg-[#1B4332]" aria-hidden="true" />
              <span>{t.sec2Title}</span>
            </div>
            <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
              Half of every order is shared equally among available sisters and half by reliability.{' '}
              {t.guaranteedMinPrefix}{' '}
              <strong className="text-stone-900">
                {guaranteedFloor} {t.piecesUnit}
              </strong>
              . {t.nobodyLeftOutNote}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 self-start lg:self-auto">
            {/* Clean Underline Task Selector */}
            <div className="flex items-center gap-6 border-b border-[#DDD2C2]">
              {(['cutting', 'stitching', 'finishing'] as TaskType[]).map((tk) => (
                <button
                  key={tk}
                  type="button"
                  onClick={() => {
                    setTaskType(tk);
                    setFloorWarning(null);
                    setPendingProposed(null);
                    setSplitMsg('');
                    setSplitError('');
                  }}
                  className={`pb-2.5 text-sm font-bold transition -mb-[1px] border-b-2 whitespace-nowrap ${
                    taskType === tk
                      ? 'border-[#1B4332] text-[#1B4332]'
                      : 'border-transparent text-stone-500 hover:text-stone-900'
                  }`}
                >
                  {taskLabel(tk)}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={isUpdatingSplit}
              onClick={() => void handleGenerateFairSplit()}
              className="stitch-btn inline-flex items-center gap-2 px-4 py-2 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-semibold transition disabled:opacity-50 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Fair 50:50
            </button>
          </div>
        </div>

        {/* Open 4-Stat Summary Row for Active Task */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-10 py-2">
          <div className="space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-stone-500">
              Task Total
            </div>
            <div className="font-serif text-2xl font-bold text-stone-900">
              {totalTaskPieces} <span className="text-sm font-sans font-medium text-stone-500">pcs</span>
            </div>
            {targetTaskTotal !== totalTaskPieces && (
              <div className="text-xs text-amber-800 font-medium">
                Target: {targetTaskTotal} pcs
              </div>
            )}
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-stone-500">
              Active Sisters
            </div>
            <div className="font-serif text-2xl font-bold text-stone-900">{activeAllocs.length}</div>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-stone-500">
              Equal 50% Pool
            </div>
            <div className="font-serif text-2xl font-bold text-[#1B4332]">
              {equalPoolTotal} <span className="text-sm font-sans font-medium text-stone-500">pcs</span>
            </div>
            <div className="text-xs text-stone-500">Min {guaranteedFloor} pcs guaranteed each</div>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-stone-500">
              Reliability 50% Pool
            </div>
            <div className="font-serif text-2xl font-bold text-[#8C4223]">
              {reliabilityPoolTotal} <span className="text-sm font-sans font-medium text-stone-500">pcs</span>
            </div>
            <div className="text-xs text-stone-500">Weighted by past on-time quality</div>
          </div>
        </div>

        {floorWarning && (
          <div className="bg-[#FDF2F2]/90 border-l-4 border-l-rose-600 px-5 py-4 space-y-3">
            <div className="flex items-start gap-2.5 text-sm text-rose-900 font-semibold">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{floorWarning}</span>
            </div>
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                value={exceptionReason}
                onChange={(e) => setExceptionReason(e.target.value)}
                placeholder={t.groupApprovalPrompt}
                className="flex-1 min-w-[220px] px-3.5 py-2 text-sm bg-white border-b-2 border-rose-300 focus:border-rose-600 focus:outline-none"
              />
              <button
                type="button"
                disabled={!exceptionReason.trim() || isUpdatingSplit}
                onClick={() => void handleApproveException()}
                className="stitch-btn px-5 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold disabled:opacity-50"
              >
                {t.saveGroupApproval}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFloorWarning(null);
                  setPendingProposed(null);
                  setExceptionReason('');
                }}
                className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-900"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {splitError && (
          <div className="text-sm font-semibold text-rose-800 border-l-4 border-l-rose-600 pl-4 py-1">
            {splitError}
          </div>
        )}

        {splitMsg && (
          <div className="text-sm font-semibold text-[#1B4332] border-l-4 border-l-[#1B4332] pl-4 py-1">
            {splitMsg}
          </div>
        )}

        {taskAllocs.length === 0 ? (
          <div className="py-10 space-y-4">
            <p className="text-sm text-stone-600">
              No allocation generated yet for {taskLabel(taskType)}.
            </p>
            <button
              type="button"
              onClick={() => void handleGenerateFairSplit()}
              className="stitch-btn inline-flex items-center gap-2 px-5 py-2.5 bg-[#1B4332] text-white text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Generate Fair 50:50 Split
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm sm:text-base">
              <thead>
                <tr className="border-b border-[#D8CCBA] text-[11px] font-bold text-stone-500 uppercase tracking-[0.12em]">
                  <th className="py-3.5 pr-4">{t.colMember}</th>
                  <th className="py-3.5 px-4">{t.colTrackRecord}</th>
                  <th className="py-3.5 px-4">How It Adds Up</th>
                  <th className="py-3.5 px-4">{t.colAssignedPieces}</th>
                  <th className="py-3.5 pl-4 text-right">{t.colStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DACB]/80">
                {taskAllocs.map((a, idx) => {
                  const trustPct = Math.round(a.trust_used * 100);
                  const isSkipped = a.skipped_with_rotation_credit;
                  const belowFloor =
                    !isSkipped && a.allocated_pieces < Math.min(guaranteedFloor, a.capacity_cap);
                  const initials = a.member_name
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <tr key={a.allocation_id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                      <td className="py-4 pr-4">
                        <div className="flex items-center gap-3.5">
                          <span
                            className={`w-9 h-9 rounded-[14px_4px_14px_4px] text-xs font-bold flex items-center justify-center shrink-0 ${
                              AVATAR_BG[idx % AVATAR_BG.length]
                            }`}
                          >
                            {initials}
                          </span>
                          <div>
                            <div className="font-semibold text-stone-900">{a.member_name}</div>
                            <div className="text-[11px] text-stone-500">
                              Capacity: {a.capacity_cap} pcs
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3 min-w-[130px]">
                          <div className="h-2 w-24 sm:w-32 bg-[#E4DACB] overflow-hidden">
                            <div
                              className={`h-full ${
                                trustPct >= 80 ? 'bg-[#1B4332]' : 'bg-[#C26D4A]'
                              }`}
                              style={{ width: `${trustPct}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-stone-700">{trustPct}%</span>
                        </div>
                      </td>

                      <td className="py-4 px-4 text-xs sm:text-sm text-stone-600 whitespace-nowrap">
                        {isSkipped ? (
                          <span className="text-stone-500">Saved for next order</span>
                        ) : (
                          <span>
                            <strong className="text-[#1B4332]">{a.floor_share.toFixed(1)}</strong>{' '}
                            equal +{' '}
                            <strong className="text-[#8C4223]">{a.trust_share.toFixed(1)}</strong>{' '}
                            trust
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <div className="inline-flex items-center gap-2.5">
                          <button
                            type="button"
                            disabled={isSkipped || isUpdatingSplit || a.allocated_pieces <= 0}
                            aria-label={`Decrease pieces for ${a.member_name}`}
                            onClick={() => void handleAdjustPieces(a.member_id, -1)}
                            className="w-8 h-8 rounded-[10px_3px_10px_3px] bg-[#FAF8F5] hover:bg-[#E7DEC9] flex items-center justify-center text-stone-700 transition disabled:opacity-40"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-16 text-center font-bold text-stone-900 text-sm sm:text-base">
                            {a.allocated_pieces} pcs
                          </span>
                          <button
                            type="button"
                            disabled={
                              isSkipped ||
                              isUpdatingSplit ||
                              a.allocated_pieces >= a.capacity_cap
                            }
                            aria-label={`Increase pieces for ${a.member_name}`}
                            onClick={() => void handleAdjustPieces(a.member_id, 1)}
                            className="w-8 h-8 rounded-[10px_3px_10px_3px] bg-[#FAF8F5] hover:bg-[#E7DEC9] flex items-center justify-center text-stone-700 transition disabled:opacity-40"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      <td className="py-4 pl-4 text-right whitespace-nowrap">
                        {isSkipped ? (
                          <span className="text-xs font-semibold text-stone-500">
                            Rotation Credit +1
                          </span>
                        ) : belowFloor ? (
                          <span
                            title={a.override_reason || undefined}
                            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-rose-700"
                          >
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            Below Floor ({a.allocated_pieces} &lt; {guaranteedFloor})
                          </span>
                        ) : a.override_logged ? (
                          <span
                            title={a.override_reason || undefined}
                            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1B4332]"
                          >
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            {t.floorProtected} (Edited)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1B4332]">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            {t.floorProtected}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Band 3: Quality Checks & Payout Confirmation (Open 2-Column Flow) */}
      <section id="quality-payout" className={`w-full cloth-surface ${padX} py-12 sm:py-16 space-y-10`}>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C4223]">
              <span className="w-8 h-[2px] bg-[#C26D4A]" aria-hidden="true" />
              <span>{t.sec3Title}</span>
            </div>
            <p className="text-sm sm:text-base text-stone-600">
              Review submitted pieces with a rotating peer checker, then calculate and confirm each sister’s payout.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCalculatePayouts()}
            className="stitch-btn inline-flex items-center gap-2 px-6 py-3 bg-[#1B4332] hover:bg-[#143326] text-white text-sm font-semibold transition self-start sm:self-auto"
          >
            {t.calculatePay}
          </button>
        </div>

        {payoutMsg && (
          <div className="text-sm font-semibold text-[#1B4332] border-l-4 border-l-[#1B4332] pl-4 py-1">
            {payoutMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">
          {/* Left: Quality Checks */}
          <div className="space-y-5">
            <div className="flex items-baseline justify-between border-b border-[#DED3C4] pb-3">
              <h3 className="font-serif text-xl font-bold text-stone-900">{t.qualityCheckCol}</h3>
              <span className="text-xs font-semibold text-stone-500">
                {t.rotatingCheckerLabel}: Priya
              </span>
            </div>

            {deliveries.length === 0 ? (
              <p className="text-sm text-stone-500 leading-relaxed py-2">
                {t.noDeliveriesYet}
              </p>
            ) : (
              <ul className="divide-y divide-[#EAE2D6]">
                {deliveries.map((d) => (
                  <li
                    key={d.delivery_id}
                    className="py-4 flex flex-wrap items-center justify-between gap-3 text-sm sm:text-base"
                  >
                    <div>
                      <span className="font-bold text-stone-900">{d.member_name}</span>
                      <span className="text-stone-600">
                        {' '}
                        · {d.confirmed_qty ?? d.declared_qty} pcs —{' '}
                        {d.status === 'CONFIRMED'
                          ? `${t.checkedLabel} (Tier ${d.tier})`
                          : d.status === 'PENDING_SECOND_CONFIRMATION'
                          ? t.waitingSecondSister
                          : t.statusSubmitted}
                      </span>
                    </div>

                    {d.status === 'DECLARED' && activeMemberId !== d.member_id && (
                      <button
                        type="button"
                        onClick={() => void handleVerify(d, 'A')}
                        className="stitch-btn px-4 py-1.5 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-semibold"
                      >
                        {t.verifyBtn}
                      </button>
                    )}

                    {d.status === 'PENDING_SECOND_CONFIRMATION' && (
                      <button
                        type="button"
                        onClick={() => void handleSecondConfirm(d, false)}
                        className="stitch-btn px-4 py-1.5 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold"
                      >
                        {t.secondCheckBtn}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Right: Payout & Confirmation */}
          <div className="space-y-5">
            <div className="flex items-baseline justify-between border-b border-[#DED3C4] pb-3">
              <h3 className="font-serif text-xl font-bold text-stone-900">{t.payoutConfirmCol}</h3>
              <span className="text-xs font-semibold text-stone-500">
                {confirmedPayoutsCount} / {payouts.length} {t.confirmedCheck}
              </span>
            </div>

            {payouts.length === 0 ? (
              <p className="text-sm text-stone-500 leading-relaxed py-2">
                {t.calculatePay} → {t.waitingVoicePin}
              </p>
            ) : (
              <ul className="divide-y divide-[#EAE2D6]">
                {payouts.map((p) => {
                  const estRupees = Math.round(
                    (p.points / Math.max(1, p.total_order_points)) * p.distributable_pool
                  );
                  const isConfirmed = p.confirmation_status === 'CONFIRMED';
                  return (
                    <li
                      key={p.payout_id}
                      className="py-4 flex items-center justify-between gap-3 text-sm sm:text-base"
                    >
                      <span className="font-bold text-stone-900">
                        {p.member_name}{' '}
                        <span className="font-serif text-[#1B4332] ml-2">
                          ₹{estRupees.toLocaleString('en-IN')}
                        </span>
                      </span>
                      <span
                        className={`text-xs font-bold ${
                          isConfirmed ? 'text-[#1B4332]' : 'text-[#9A4B2B]'
                        }`}
                      >
                        {isConfirmed ? t.confirmedCheck : t.waitingVoicePin}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Open Dispute Safety Note (No Box) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E6DDD0] text-sm">
          <span className="inline-flex items-center gap-2.5 text-stone-700">
            <ShieldCheck className="w-5 h-5 text-[#D97706] shrink-0" />
            <span>
              <strong className="text-stone-900">
                {t.disputesCountLabel}: {disputes.length}.
              </strong>{' '}
              {t.questionsSafeNote}
            </span>
          </span>
          {disputes[0] && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#1B4332] font-semibold">
              <CheckCircle2 className="w-4 h-4" /> {disputes[0].raised_by_name}:{' '}
              {disputes[0].status}
            </span>
          )}
        </div>
      </section>

      <div className="saree-border-bar w-full mt-auto" aria-hidden="true" />

      {/* Band 4: Full-Bleed Cooperative Footer with LokOS Export */}
      <footer className={`w-full bg-[#152E23] text-emerald-50/90 ${padX} py-10 space-y-6`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1">
            <div className="font-serif text-lg font-bold text-white">
              Order #{activeOrder.order_id.replace('ORD-', '')} · {activeOrder.quantity}{' '}
              {activeOrder.product}
            </div>
            <div className="text-xs text-emerald-200/80">
              {t.brandName} · {activeOrder.group_name}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleExportLokos()}
              className="stitch-btn-light inline-flex items-center gap-2 px-5 py-2.5 bg-[#FAF8F5] hover:bg-white text-[#1B4332] text-xs font-bold transition"
            >
              <FileSpreadsheet className="w-4 h-4" />
              {t.exportLokos}
            </button>
            {csvText && (
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="stitch-btn inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-bold transition"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
            )}
          </div>
        </div>

        {csvText && (
          <pre className="text-xs bg-black/30 text-emerald-200 p-4 rounded-xl overflow-x-auto max-h-40">
            {csvText}
          </pre>
        )}
      </footer>
    </div>
  );
};
