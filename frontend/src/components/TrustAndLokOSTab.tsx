import React, { useState } from 'react';
import { Download, FileSpreadsheet, History, Shield, TrendingUp } from 'lucide-react';
import { api } from '../api';
import type { GovernanceLog, MemberProfile, SkillTrustRecord } from '../types';

interface Props {
  orderId: string;
  members: MemberProfile[];
  trustRecords: SkillTrustRecord[];
  governanceLogs: GovernanceLog[];
  onRefresh: () => void;
}

export const TrustAndLokOSTab: React.FC<Props> = ({
  orderId,
  members,
  trustRecords,
  governanceLogs,
  onRefresh,
}) => {
  const [csvPreview, setCsvPreview] = useState('');

  const handleToggleAvailability = async (m: MemberProfile) => {
    await api.updateAvailability(m.member_id, !m.available);
    onRefresh();
  };

  const handleExportLokos = async () => {
    const res = await api.getLokosExport(orderId);
    setCsvPreview(res.csv);
  };

  const handleDownloadCsv = () => {
    if (!csvPreview) return;
    const blob = new Blob([csvPreview], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SakhiSetu_LokOS_${orderId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getScore = (memberId: string, skill: string) => {
    const rec = trustRecords.find((t) => t.member_id === memberId && t.skill === skill);
    return rec ? rec.current_score.toFixed(2) : '—';
  };

  return (
    <div className="space-y-6">
      {/* Contextual Skill-Trust Matrix + Availability Firewall */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <TrendingUp className="w-5 h-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Contextual Skill-Trust Matrix (§5.1–5.4)
              </h2>
              <p className="text-xs text-slate-500">
                Cold start = 0.60. Exponential recency update (α=0.30). Marking unavailable or filing disputes NEVER lowers trust.
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-medium">Member</th>
                <th className="py-2 px-2 font-medium">Cutting</th>
                <th className="py-2 px-2 font-medium">Stitching</th>
                <th className="py-2 px-2 font-medium">Finishing</th>
                <th className="py-2 px-2 font-medium">Rotation Credit</th>
                <th className="py-2 pl-2 font-medium">Availability (§5.4)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {members.map((m) => (
                <tr key={m.member_id} className="hover:bg-slate-50">
                  <td className="py-2 pr-3 font-semibold text-slate-900">
                    {m.name}
                    {m.shared_phone_flagged && (
                      <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                        Shared Phone
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-2 font-mono">{getScore(m.member_id, 'cutting')}</td>
                  <td className="py-2 px-2 font-mono font-bold text-indigo-700">
                    {getScore(m.member_id, 'stitching')}
                  </td>
                  <td className="py-2 px-2 font-mono">{getScore(m.member_id, 'finishing')}</td>
                  <td className="py-2 px-2 font-mono">{m.rotation_credit}</td>
                  <td className="py-2 pl-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleAvailability(m)}
                      className={`px-2.5 py-1 rounded-full font-semibold transition ${
                        m.available
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      }`}
                    >
                      {m.available ? 'Available' : 'Unavailable (Trust Untouched)'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* LokOS Reconciliation Export */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                LokOS Bookkeeping Reconciliation Export (§2, §11)
              </h2>
              <p className="text-xs text-slate-500">
                Complementary to NRLM&apos;s LokOS: exports member-confirmed payout ledgers for federation books.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void handleExportLokos()}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
            >
              Generate LokOS CSV
            </button>
            {csvPreview && (
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Download CSV
              </button>
            )}
          </div>
        </div>

        {csvPreview && (
          <pre className="text-[11px] bg-slate-900 text-emerald-300 p-3 rounded-xl overflow-x-auto">
            {csvPreview}
          </pre>
        )}
      </section>

      {/* Governance & Federation Audit Trail */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-amber-600" />
          <h2 className="text-base font-bold text-slate-900">
            Federation Governance &amp; Audit Trail (§9)
          </h2>
        </div>
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {governanceLogs.map((log) => (
            <div
              key={log.log_id}
              className="flex items-start gap-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5"
            >
              <Shield className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{log.event}</span>
                  <span className="text-[10px] text-slate-400">{log.timestamp}</span>
                </div>
                <p className="text-slate-700 mt-0.5">{log.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
