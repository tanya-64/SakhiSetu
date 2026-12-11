import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Scale,
  Sliders,
  Volume2,
} from 'lucide-react';
import { api, speakText } from '../api';
import type { AllocationRecord, CostSheet, OrderRecord, TaskType } from '../types';

interface Props {
  order: OrderRecord;
  costSheet: CostSheet;
  allocations: AllocationRecord[];
  onRefresh: () => void;
}

export const CostAndAllocationTab: React.FC<Props> = ({
  order,
  costSheet,
  allocations,
  onRefresh,
}) => {
  const [buyerOffer, setBuyerOffer] = useState(costSheet.buyer_offer_per_piece);
  const [materialCost, setMaterialCost] = useState(costSheet.material_cost_per_piece);
  const [overhead, setOverhead] = useState(costSheet.overhead_total);
  const [labourFloor, setLabourFloor] = useState(costSheet.min_labour_floor_per_piece);
  const [belowFloorReason, setBelowFloorReason] = useState('');
  const [costMsg, setCostMsg] = useState('');
  const [costErr, setCostErr] = useState('');

  const [activeTask, setActiveTask] = useState<TaskType>('stitching');
  const [phi, setPhi] = useState(0.5);
  const [editMap, setEditMap] = useState<Record<string, number>>({});
  const [floorBreachWarning, setFloorBreachWarning] = useState<string | null>(null);
  const [exceptionReason, setExceptionReason] = useState('');
  const [allocMsg, setAllocMsg] = useState('');

  useEffect(() => {
    setBuyerOffer(costSheet.buyer_offer_per_piece);
    setMaterialCost(costSheet.material_cost_per_piece);
    setOverhead(costSheet.overhead_total);
    setLabourFloor(costSheet.min_labour_floor_per_piece);
  }, [costSheet]);

  const taskAllocations = allocations.filter((a) => a.task_type === activeTask);

  useEffect(() => {
    const next: Record<string, number> = {};
    taskAllocations.forEach((a) => {
      next[a.member_id] = a.allocated_pieces;
    });
    setEditMap(next);
    setFloorBreachWarning(null);
  }, [activeTask, allocations]);

  const handleRecalculateCost = async () => {
    setCostErr('');
    setCostMsg('');
    try {
      const res = await api.calculateCostSheet(order.order_id, {
        quantity: order.quantity,
        material_cost_per_piece: materialCost,
        overhead_total: overhead,
        buyer_offer_per_piece: buyerOffer,
        group_reserve_pct: costSheet.group_reserve_pct,
        min_labour_floor_per_piece: labourFloor,
        target_margin_pct: costSheet.target_margin_pct,
      });
      setCostMsg(res.spoken_summary);
      speakText(res.spoken_summary, 'en-IN');
      onRefresh();
    } catch (e: unknown) {
      setCostErr(e instanceof Error ? e.message : 'Failed to calculate cost sheet');
    }
  };

  const handleApproveCost = async () => {
    setCostErr('');
    try {
      await api.approveCostSheet(
        order.order_id,
        costSheet.below_floor_warning,
        costSheet.below_floor_warning ? belowFloorReason : undefined
      );
      setCostMsg('Cost sheet approved and logged by the group.');
      onRefresh();
    } catch (e: unknown) {
      setCostErr(e instanceof Error ? e.message : 'Approval blocked');
    }
  };

  const handleGenerateAllocation = async () => {
    setAllocMsg('');
    setFloorBreachWarning(null);
    const res = await api.generateAllocations(order.order_id, activeTask, phi);
    setAllocMsg(
      `Generated ${res.task_type} split for ${res.total_pieces} pcs (guaranteed floor: ${res.guaranteed_floor_per_member} pcs/member).`
    );
    onRefresh();
  };

  const handleSaveManualEdit = async (withException = false) => {
    setFloorBreachWarning(null);
    setAllocMsg('');
    try {
      const res = await api.editAllocations(
        order.order_id,
        activeTask,
        editMap,
        withException ? exceptionReason : undefined
      );
      setAllocMsg(
        res.floor_breach_logged
          ? 'Saved with explicit logged group exception (surfaced to Federation).'
          : 'Allocation updated within fairness floor.'
      );
      setExceptionReason('');
      onRefresh();
    } catch (e: unknown) {
      if (e && typeof e === 'object' && 'warning_message' in e) {
        const warn = (e as { warning_message: string }).warning_message;
        setFloorBreachWarning(warn);
        speakText(warn, 'en-IN');
      } else {
        setAllocMsg(e instanceof Error ? e.message : 'Update failed');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Section 4.2 Costing & Pricing Advisor */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Calculator className="w-5 h-5 text-amber-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                1. Costing &amp; Pricing Advisor (§4.2)
              </h2>
              <p className="text-xs text-slate-500">
                Prevents the 30–40% underpricing failure before accepting any bulk order.
              </p>
            </div>
          </div>
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
              costSheet.group_approved
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {costSheet.group_approved ? 'Group Approved' : 'Pending Group Approval'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Buyer Offer (₹/pc)</span>
            <input
              type="number"
              value={buyerOffer}
              onChange={(e) => setBuyerOffer(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-xl font-semibold"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Material Cost (₹/pc)</span>
            <input
              type="number"
              value={materialCost}
              onChange={(e) => setMaterialCost(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Overhead Total (₹)</span>
            <input
              type="number"
              value={overhead}
              onChange={(e) => setOverhead(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Min Labour Floor (₹/pc)</span>
            <input
              type="number"
              value={labourFloor}
              onChange={(e) => setLabourFloor(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleRecalculateCost()}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
          >
            Calculate &amp; Read Back Cost Sheet
          </button>
          <button
            type="button"
            onClick={() => {
              setBuyerOffer(150);
            }}
            className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-medium transition"
          >
            Simulate Underpriced ₹150 Offer
          </button>
          <button
            type="button"
            onClick={() => {
              setBuyerOffer(200);
            }}
            className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-medium transition"
          >
            Restore Fair ₹200 Offer
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
          <div>
            <div className="text-[11px] text-slate-500">Total Payment ({order.quantity} pcs)</div>
            <div className="text-base font-bold text-slate-900">
              ₹{costSheet.total_buyer_payment.toLocaleString('en-IN')}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Distributable Labour Pool</div>
            <div className="text-base font-bold text-emerald-700">
              ₹{costSheet.distributable_labour_pool.toLocaleString('en-IN')}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Projected Labour / Piece</div>
            <div
              className={`text-base font-bold ${
                costSheet.below_floor_warning ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              ₹{costSheet.projected_labour_per_piece} / pc
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Price Floor / 15% Quote</div>
            <div className="text-base font-bold text-slate-900">
              ₹{costSheet.price_floor_per_piece} / ₹{Math.round(costSheet.recommended_quote_per_piece)}
            </div>
          </div>
        </div>

        {costSheet.below_floor_warning && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 space-y-2">
            <div className="flex items-start gap-2 text-xs text-rose-900 font-medium">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>
                Below-Floor Alert: At ₹{costSheet.buyer_offer_per_piece}/pc, labour is only ₹
                {costSheet.projected_labour_per_piece}/pc (below your ₹
                {costSheet.min_labour_floor_per_piece} floor). Quote at least ₹
                {Math.round(costSheet.recommended_quote_per_piece)} for a 15% margin.
              </span>
            </div>
            {!costSheet.group_approved && (
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="text"
                  value={belowFloorReason}
                  onChange={(e) => setBelowFloorReason(e.target.value)}
                  placeholder="Explicit logged group reason to accept below-floor offer..."
                  className="flex-1 min-w-[220px] px-3 py-1.5 text-xs border border-rose-300 rounded-lg bg-white"
                />
                <button
                  type="button"
                  onClick={() => void handleApproveCost()}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                >
                  Log Below-Floor Group Exception
                </button>
              </div>
            )}
          </div>
        )}

        {!costSheet.below_floor_warning && !costSheet.group_approved && (
          <button
            type="button"
            onClick={() => void handleApproveCost()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            <CheckCircle2 className="w-4 h-4" />
            Approve Cost Sheet
          </button>
        )}

        {costMsg && (
          <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs text-amber-900">
            <span>{costMsg}</span>
            <button
              type="button"
              onClick={() => speakText(costMsg, 'en-IN')}
              className="inline-flex items-center gap-1 font-semibold text-amber-800 ml-2 shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5" /> Replay
            </button>
          </div>
        )}
        {costErr && <div className="text-xs text-rose-700 font-medium">{costErr}</div>}
      </section>

      {/* Section 4.4 & 5.5 Trust-Weighted Allocator */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Scale className="w-5 h-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                2. Fairness-Floor &amp; Trust-Weighted Allocator (§4.4, §5.5)
              </h2>
              <p className="text-xs text-slate-500">
                φ = {phi.toFixed(2)} ({Math.round(phi * 100)}% equal floor /{' '}
                {Math.round((1 - phi) * 100)}% contextual trust × capacity) with iterative water-filling.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(['cutting', 'stitching', 'finishing'] as TaskType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveTask(t)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition ${
                  activeTask === t
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
          <div className="flex items-center gap-3">
            <Sliders className="w-4 h-4 text-slate-500" />
            <label className="text-xs font-medium text-slate-700">
              Fairness Floor φ: <strong>{phi.toFixed(2)}</strong>
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={phi}
              onChange={(e) => setPhi(Number(e.target.value))}
              className="w-32 accent-indigo-600"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void handleGenerateAllocation()}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
            >
              Re-run Deterministic Allocator
            </button>
            <button
              type="button"
              onClick={() => void handleSaveManualEdit(false)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
            >
              Save Manual Leader Edit
            </button>
          </div>
        </div>

        {floorBreachWarning && (
          <div className="bg-rose-50 border border-rose-300 rounded-xl p-3.5 space-y-2">
            <div className="flex items-start gap-2 text-xs text-rose-900 font-semibold">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{floorBreachWarning}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={exceptionReason}
                onChange={(e) => setExceptionReason(e.target.value)}
                placeholder="Enter explicit group exception reason (logged for Federation)..."
                className="flex-1 min-w-[220px] px-3 py-1.5 text-xs border border-rose-300 rounded-lg bg-white"
              />
              <button
                type="button"
                disabled={!exceptionReason.trim()}
                onClick={() => void handleSaveManualEdit(true)}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                Override with Group Exception
              </button>
            </div>
          </div>
        )}

        {allocMsg && (
          <div className="text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-2">
            {allocMsg}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-medium">Member</th>
                <th className="py-2 px-2 font-medium">Skill Trust</th>
                <th className="py-2 px-2 font-medium">Cap</th>
                <th className="py-2 px-2 font-medium">Floor Pool</th>
                <th className="py-2 px-2 font-medium">Trust Pool</th>
                <th className="py-2 px-2 font-medium">Allocated (Edit to test Floor)</th>
                <th className="py-2 pl-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {taskAllocations.map((a) => (
                <tr key={a.allocation_id} className="hover:bg-slate-50">
                  <td className="py-2 pr-3 font-semibold text-slate-900">{a.member_name}</td>
                  <td className="py-2 px-2 font-mono">{a.trust_used.toFixed(2)}</td>
                  <td className="py-2 px-2 text-slate-500">{a.capacity_cap}</td>
                  <td className="py-2 px-2 text-slate-600">{a.floor_share.toFixed(2)}</td>
                  <td className="py-2 px-2 text-slate-600">{a.trust_share.toFixed(2)}</td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      min={0}
                      max={a.capacity_cap}
                      value={editMap[a.member_id] ?? a.allocated_pieces}
                      onChange={(e) =>
                        setEditMap((prev) => ({
                          ...prev,
                          [a.member_id]: Number(e.target.value),
                        }))
                      }
                      className="w-16 px-2 py-1 border border-slate-300 rounded-lg font-bold text-center"
                    />
                  </td>
                  <td className="py-2 pl-2">
                    {a.floor_exception_flag ? (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-medium">
                        Floor Exception
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-medium">
                        {a.approval_status}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
