import React from 'react';
import { RotateCcw, ShieldCheck, Users, Database, Sparkles } from 'lucide-react';
import type { HealthStatus, MemberProfile, OrderRecord } from '../types';

interface Props {
  order: OrderRecord | null;
  members: MemberProfile[];
  activeMemberId: string;
  onSelectMember: (memberId: string) => void;
  health: HealthStatus | null;
  onResetDemo: () => void;
  resetting: boolean;
}

export const HeaderBar: React.FC<Props> = ({
  order,
  members,
  activeMemberId,
  onSelectMember,
  health,
  onResetDemo,
  resetting,
}) => {
  const activeMember = members.find((m) => m.member_id === activeMemberId);

  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 font-bold flex items-center justify-center shadow-sm">
            SS
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight">SakhiSetu</h1>
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium">
                {order ? `${order.group_name} · ${order.order_id}` : 'Loading...'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {order
                ? `${order.quantity} ${order.product} · Buyer: ${order.buyer_name}`
                : 'Trust-weighted allocation, fair pricing & transparent payout'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs bg-slate-800 border border-slate-700 px-2.5 py-1.5 rounded-lg">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-300">
              {health?.db_mode === 'firestore' ? 'Firestore Live' : 'Local JSON'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs bg-slate-800 border border-slate-700 px-2.5 py-1.5 rounded-lg">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-slate-300">
              {health?.gemini_configured ? 'Gemini 2.5 Flash' : 'Deterministic Parser'}
            </span>
          </div>

          <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 px-2.5 py-1 rounded-lg">
            <Users className="w-3.5 h-3.5 text-amber-400" />
            <label htmlFor="member-switcher" className="text-xs text-slate-400">
              Acting as:
            </label>
            <select
              id="member-switcher"
              value={activeMemberId}
              onChange={(e) => onSelectMember(e.target.value)}
              className="bg-transparent text-xs font-medium text-white focus:outline-none cursor-pointer"
            >
              {members.map((m) => (
                <option key={m.member_id} value={m.member_id} className="bg-slate-900 text-white">
                  {m.name} {m.shared_phone_flagged ? '(Shared Phone)' : ''}
                </option>
              ))}
            </select>
            {activeMember?.shared_phone_flagged && (
              <span
                title="Shared household phone flagged — private earnings gated by 4-digit Voice PIN"
                className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30"
              >
                <ShieldCheck className="w-3 h-3" />
                Shared Phone
              </span>
            )}
          </div>

          <button
            onClick={onResetDemo}
            disabled={resetting}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition disabled:opacity-50"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
            Reset Demo
          </button>
        </div>
      </div>
    </header>
  );
};
