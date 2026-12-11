import React, { useState } from 'react';
import {
  ArrowRight,
  History,
  RotateCcw,
  Settings,
  Shield,
  Users,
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

  const handleToggleAvailability = async (m: MemberProfile) => {
    await api.updateAvailability(m.member_id, !m.available);
    onRefresh();
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await api.resetDemo();
      onRefresh();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900 flex flex-col">
      <TopNavBar
        language={language}
        onSelectLanguage={onSelectLanguage}
        onLogoClick={() => onNavigate('/')}
        rightAction={
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-semibold whitespace-nowrap"
          >
            {t.liveDashboard}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        }
        secondaryAction={
          <button
            type="button"
            onClick={onLogout}
            className="text-xs font-semibold text-stone-500 hover:text-stone-900 px-1.5 whitespace-nowrap"
          >
            {t.signOut}
          </button>
        }
      />

      <main className="max-w-6xl w-full mx-auto px-6 py-6 space-y-6 flex-1">
        {/* Our Group Rules */}
        <section className="bg-white rounded-2xl border border-[#E7E2DA] shadow-sm p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Settings className="w-5 h-5 text-[#1B4332]" />
              <div>
                <h2 className="text-base font-bold text-stone-900">{t.groupRulesTitle}</h2>
                <p className="text-sm text-stone-500">{t.groupRulesSubtitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleReset()}
              disabled={resetting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF8F5] border border-[#E7E2DA] hover:bg-[#EFEAE2] text-xs font-semibold text-stone-700"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
              {t.resetDemoData}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div className="bg-[#FAF8F5] rounded-xl p-4 border border-[#E7E2DA]">
              <div className="text-xs text-stone-500">{t.ruleWorkSharedTitle}</div>
              <div className="font-bold text-stone-900 mt-1">{t.ruleWorkSharedValue}</div>
            </div>
            <div className="bg-[#FAF8F5] rounded-xl p-4 border border-[#E7E2DA]">
              <div className="text-xs text-stone-500">{t.ruleFreshStartTitle}</div>
              <div className="font-bold text-stone-900 mt-1">{t.ruleFreshStartValue}</div>
            </div>
            <div className="bg-[#FAF8F5] rounded-xl p-4 border border-[#E7E2DA]">
              <div className="text-xs text-stone-500">{t.ruleMinWageTitle}</div>
              <div className="font-bold text-[#1B4332] mt-1">{t.ruleMinWageValue}</div>
            </div>
            <div className="bg-[#FAF8F5] rounded-xl p-4 border border-[#E7E2DA]">
              <div className="text-xs text-stone-500">{t.ruleGroupSavingsTitle}</div>
              <div className="font-bold text-stone-900 mt-1">{t.ruleGroupSavingsValue}</div>
            </div>
          </div>
        </section>

        {/* Our Group Members (12 Sisters) */}
        <section className="bg-white rounded-2xl border border-[#E7E2DA] shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#1B4332]" />
            <h2 className="text-base font-bold text-stone-900">{t.ourGroupMembers}</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#E7E2DA] text-stone-500 text-xs">
                  <th className="py-2.5 pr-3 font-medium">{t.colMember}</th>
                  <th className="py-2.5 px-2 font-medium">{t.colRole}</th>
                  <th className="py-2.5 px-2 font-medium">{t.colSkills}</th>
                  <th className="py-2.5 px-2 font-medium">{t.colPhonePrivacy}</th>
                  <th className="py-2.5 pl-2 font-medium">{t.colAvailability}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE2]">
                {members.map((m) => (
                  <tr key={m.member_id} className="hover:bg-[#FAF8F5]">
                    <td className="py-3 pr-3 font-semibold text-stone-900">{m.name}</td>
                    <td className="py-3 px-2 capitalize text-stone-600">{m.role}</td>
                    <td className="py-3 px-2 text-stone-600 capitalize">
                      {m.declared_skills.join(', ')}
                    </td>
                    <td className="py-3 px-2 text-xs">
                      {m.shared_phone_flagged ? (
                        <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 font-medium">
                          {t.sharedFamilyPhone}
                        </span>
                      ) : (
                        <span className="text-stone-500">{t.personalPhone}</span>
                      )}
                    </td>
                    <td className="py-3 pl-2 text-xs">
                      <button
                        type="button"
                        onClick={() => void handleToggleAvailability(m)}
                        className={`px-3 py-1 rounded-full font-semibold transition ${
                          m.available
                            ? 'bg-emerald-100 text-[#1B4332] hover:bg-emerald-200'
                            : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                        }`}
                      >
                        {m.available ? t.available : t.unavailableUntouched}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent Group Activity */}
        <section className="bg-white rounded-2xl border border-[#E7E2DA] shadow-sm p-6 space-y-3">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-[#D97706]" />
            <h2 className="text-base font-bold text-stone-900">{t.groupActivityLog}</h2>
          </div>
          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {governanceLogs.map((log) => (
              <div
                key={log.log_id}
                className="flex items-start gap-2.5 text-sm bg-[#FAF8F5] border border-[#E7E2DA] rounded-xl p-3"
              >
                <Shield className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-900 text-xs">{log.event}</span>
                    <span className="text-[11px] text-stone-400">{log.timestamp}</span>
                  </div>
                  <p className="text-stone-700 mt-0.5 text-xs sm:text-sm">{log.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
