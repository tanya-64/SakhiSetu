import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  History,
  RotateCcw,
  Search,
  Shield,
  Smartphone,
} from 'lucide-react';
import { api, type AuthSession } from '../api';
import type { GovernanceLog, MemberProfile } from '../types';
import { getStrings, type LangCode } from '../translations';
import { TopNavBar } from './TopNavBar';

interface Props {
  session: AuthSession;
  language: string;
  onSelectLanguage: (lang: LangCode) => void;
  members: MemberProfile[];
  governanceLogs: GovernanceLog[];
  onRefresh: () => void;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}

type MemberFilter = 'all' | 'available' | 'leave' | 'shared';

const AVATAR_BG = [
  'bg-[#DCEBE1] text-[#1B4332]',
  'bg-[#F5E1BE] text-[#92400E]',
  'bg-[#DCE8F2] text-[#1E4B6E]',
  'bg-[#F0D7C9] text-[#8C4223]',
];

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const AdminPage: React.FC<Props> = ({
  session,
  language,
  onSelectLanguage,
  members,
  governanceLogs,
  onRefresh,
  onNavigate,
  onLogout,
}) => {
  const t = getStrings(language);
  const [resetting, setResetting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [memberFilter, setMemberFilter] = useState<MemberFilter>('all');
  const [logFilter, setLogFilter] = useState<string>('ALL');

  const availableCount = useMemo(() => members.filter((m) => m.available).length, [members]);
  const leaveCount = members.length - availableCount;
  const sharedPhoneCount = useMemo(
    () => members.filter((m) => m.shared_phone_flagged).length,
    [members]
  );

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (memberFilter === 'available' && !m.available) return false;
      if (memberFilter === 'leave' && m.available) return false;
      if (memberFilter === 'shared' && !m.shared_phone_flagged) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.declared_skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [members, memberFilter, searchQuery]);

  const eventTypes = useMemo(() => {
    const uniq = Array.from(new Set(governanceLogs.map((l) => l.event)));
    return ['ALL', ...uniq];
  }, [governanceLogs]);

  const filteredLogs = useMemo(() => {
    const list =
      logFilter === 'ALL'
        ? governanceLogs
        : governanceLogs.filter((l) => l.event === logFilter);
    return [...list].reverse();
  }, [governanceLogs, logFilter]);

  const handleToggleAvailability = async (m: MemberProfile) => {
    setErrorMsg('');
    setStatusMsg('');
    setTogglingId(m.member_id);
    try {
      await api.updateAvailability(m.member_id, !m.available);
      setStatusMsg(
        !m.available
          ? `${m.name} marked as ${t.available}.`
          : `${m.name} marked as ${t.unavailableUntouched}.`
      );
      onRefresh();
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : 'Could not update availability.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleReset = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setResetting(true);
    try {
      await api.resetDemo();
      setStatusMsg('Demo data reset to 4 active orders and 12 sisters.');
      onRefresh();
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : 'Could not reset demo data.');
    } finally {
      setResetting(false);
    }
  };

  const padX = 'px-5 sm:px-8 lg:px-14 xl:px-20 2xl:px-28';

  const rules = [
    { label: t.ruleWorkSharedTitle, value: t.ruleWorkSharedValue, accent: 'bg-[#1B4332]' },
    { label: t.ruleFreshStartTitle, value: t.ruleFreshStartValue, accent: 'bg-[#D97706]' },
    { label: t.ruleMinWageTitle, value: t.ruleMinWageValue, accent: 'bg-[#C26D4A]' },
    { label: t.ruleGroupSavingsTitle, value: t.ruleGroupSavingsValue, accent: 'bg-[#0F766E]' },
  ];

  const filterTabs: Array<{ id: MemberFilter; label: string; count: number }> = [
    { id: 'all', label: 'All Sisters', count: members.length },
    { id: 'available', label: t.available, count: availableCount },
    { id: 'leave', label: 'On Leave', count: leaveCount },
    { id: 'shared', label: 'Shared Phone', count: sharedPhoneCount },
  ];

  return (
    <div className="min-h-screen w-full cloth-surface text-stone-900 flex flex-col">
      <TopNavBar
        language={language}
        onSelectLanguage={onSelectLanguage}
        onLogoClick={() => onNavigate('/')}
        fullWidth
        rightAction={
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="stitch-btn inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-semibold whitespace-nowrap transition"
          >
            {t.liveDashboard}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        }
        secondaryAction={
          <button
            type="button"
            onClick={onLogout}
            className="text-xs font-semibold text-stone-500 hover:text-stone-900 px-1.5 whitespace-nowrap transition"
          >
            {t.signOut}
          </button>
        }
      />

      <main className="w-full flex-1 flex flex-col">
        {/* Band 1: Group Rules & Live Overview (Open, Full-Bleed) */}
        <section className={`w-full cloth-surface ${padX} pt-8 sm:pt-12 pb-12 sm:pb-16 space-y-10`}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C4223]">
                <span className="w-8 h-[2px] bg-[#C26D4A]" aria-hidden="true" />
                <span>
                  {t.groupName} · {t.signedInAs} {session.name}
                </span>
              </div>
              <h1
                className="font-serif font-bold text-stone-900 tracking-tight leading-[1.12]"
                style={{ fontSize: 'clamp(1.9rem, 3.4vw, 3.1rem)' }}
              >
                {t.groupRulesTitle}
              </h1>
              <p className="text-sm sm:text-base text-stone-600 max-w-2xl">
                {t.groupRulesSubtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleReset()}
              disabled={resetting}
              className="stitch-btn-light inline-flex items-center gap-2 px-5 py-2.5 bg-[#F7ECDA] hover:bg-[#F0E1C6] text-[#5C3419] text-xs font-bold transition self-start lg:self-auto disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
              {resetting ? 'Resetting...' : t.resetDemoData}
            </button>
          </div>

          {statusMsg && (
            <div className="text-sm font-semibold text-[#1B4332] border-l-4 border-l-[#1B4332] pl-4 py-1">
              {statusMsg}
            </div>
          )}

          {errorMsg && (
            <div className="text-sm font-semibold text-rose-800 border-l-4 border-l-rose-600 pl-4 py-1">
              {errorMsg}
            </div>
          )}

          {/* Open 4-Column Rules Row (No Boxes) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12 pt-2">
            {rules.map((r) => (
              <div key={r.label} className="space-y-1.5">
                <div className={`w-7 h-1 ${r.accent}`} />
                <div className="text-[11px] font-semibold uppercase tracking-widest text-stone-500 pt-1">
                  {r.label}
                </div>
                <div className="font-serif text-lg sm:text-xl font-bold text-stone-900 leading-snug">
                  {r.value}
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="saree-border-bar w-full" aria-hidden="true" />

        {/* Band 2: Dynamic Group Members Roster (Khadi Band, Search + Filter + Live Toggle) */}
        <section className={`w-full khadi-band ${padX} py-12 sm:py-16 space-y-8`}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.14em] text-[#1B4332]">
                <span className="w-8 h-[2px] bg-[#1B4332]" aria-hidden="true" />
                <span>{t.ourGroupMembers}</span>
              </div>
              <p className="text-sm text-stone-600">
                Toggle availability directly — sisters on leave keep their trust score protected.
              </p>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-stone-500 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sister or skill..."
                className="w-full bg-[#FAF8F5] border-b-2 border-[#D4C7B3] focus:border-[#1B4332] pl-9 pr-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none transition"
              />
            </div>
          </div>

          {/* Dynamic Filter Underline Tabs */}
          <div className="flex flex-wrap items-center gap-6 border-b border-[#DDD2C2]">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMemberFilter(tab.id)}
                className={`pb-2.5 text-sm font-bold transition -mb-[1px] border-b-2 whitespace-nowrap ${
                  memberFilter === tab.id
                    ? 'border-[#1B4332] text-[#1B4332]'
                    : 'border-transparent text-stone-500 hover:text-stone-900'
                }`}
              >
                {tab.label}{' '}
                <span className="text-xs font-medium opacity-75">({tab.count})</span>
              </button>
            ))}
          </div>

          {filteredMembers.length === 0 ? (
            <p className="text-sm text-stone-600 py-8">
              No sisters match the current search or filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm sm:text-base text-left">
                <thead>
                  <tr className="border-b border-[#D8CCBA] text-[11px] font-bold text-stone-500 uppercase tracking-[0.12em]">
                    <th className="py-3.5 pr-4">{t.colMember}</th>
                    <th className="py-3.5 px-4">{t.colRole}</th>
                    <th className="py-3.5 px-4">{t.colSkills}</th>
                    <th className="py-3.5 px-4">{t.colPhonePrivacy}</th>
                    <th className="py-3.5 pl-4 text-right">{t.colAvailability}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DACB]/80">
                  {filteredMembers.map((m, idx) => {
                    const initials = m.name
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();
                    const isBusy = togglingId === m.member_id;
                    return (
                      <tr key={m.member_id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-3.5">
                            <span
                              className={`w-9 h-9 rounded-[14px_4px_14px_4px] text-xs font-bold flex items-center justify-center shrink-0 ${
                                AVATAR_BG[idx % AVATAR_BG.length]
                              }`}
                            >
                              {initials}
                            </span>
                            <span className="font-semibold text-stone-900">{m.name}</span>
                          </div>
                        </td>
                        <td className="py-4 px-4 capitalize text-stone-600">{m.role}</td>
                        <td className="py-4 px-4 text-stone-700 capitalize">
                          {m.declared_skills.join(', ')}
                        </td>
                        <td className="py-4 px-4 text-xs sm:text-sm">
                          {m.shared_phone_flagged ? (
                            <span className="inline-flex items-center gap-1.5 text-[#8C4223] font-semibold">
                              <Smartphone className="w-4 h-4 shrink-0" />
                              {t.sharedFamilyPhone}
                            </span>
                          ) : (
                            <span className="text-stone-500">{t.personalPhone}</span>
                          )}
                        </td>
                        <td className="py-4 pl-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleAvailability(m)}
                            className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold transition disabled:opacity-50 ${
                              m.available
                                ? 'text-[#1B4332] hover:text-[#143326]'
                                : 'text-stone-500 hover:text-stone-900'
                            }`}
                          >
                            {m.available ? (
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                            ) : (
                              <Clock className="w-4 h-4 shrink-0" />
                            )}
                            <span>
                              {isBusy
                                ? 'Updating...'
                                : m.available
                                ? t.available
                                : t.unavailableUntouched}
                            </span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Band 3: Dynamic Governance Activity Log */}
        <section className={`w-full cloth-surface ${padX} py-12 sm:py-16 space-y-8`}>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8C4223]">
                <span className="w-8 h-[2px] bg-[#C26D4A]" aria-hidden="true" />
                <span>{t.groupActivityLog}</span>
              </div>
              <p className="text-sm text-stone-600 flex items-center gap-2">
                <History className="w-4 h-4 text-[#D97706]" />
                Showing {filteredLogs.length} of {governanceLogs.length} recorded group events
              </p>
            </div>

            {eventTypes.length > 2 && (
              <select
                aria-label="Filter activity log"
                value={logFilter}
                onChange={(e) => setLogFilter(e.target.value)}
                className="bg-[#FAF8F5] border-b-2 border-[#D4C7B3] focus:border-[#1B4332] py-1.5 pr-4 text-xs font-bold text-stone-800 focus:outline-none cursor-pointer"
              >
                {eventTypes.map((ev) => (
                  <option key={ev} value={ev}>
                    {ev === 'ALL' ? 'All Events' : ev.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            )}
          </div>

          {filteredLogs.length === 0 ? (
            <p className="text-sm text-stone-500 py-4">No group activity recorded yet.</p>
          ) : (
            <ul className="divide-y divide-[#EAE2D6]">
              {filteredLogs.map((log) => (
                <li key={log.log_id} className="py-4 flex items-start gap-3.5 text-sm">
                  <Shield className="w-4 h-4 text-[#D97706] shrink-0 mt-1" />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-stone-900">
                        {log.event.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs text-stone-500 whitespace-nowrap">
                        {formatTime(log.timestamp)}
                      </span>
                    </div>
                    <p className="text-stone-700 leading-relaxed">{log.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <div className="saree-border-bar w-full mt-auto" aria-hidden="true" />

      <footer className={`w-full bg-[#152E23] text-emerald-50/90 ${padX} py-8`}>
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-emerald-100/80">
          <div className="font-serif text-base font-bold text-white">
            {t.brandName} · {t.groupName}
          </div>
          <div>
            {availableCount} / {members.length} {t.available} · {sharedPhoneCount} PIN-protected
          </div>
        </div>
      </footer>
    </div>
  );
};
