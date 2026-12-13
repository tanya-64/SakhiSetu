import React, { useState } from 'react';
import { ArrowLeft, Lock, LogIn } from 'lucide-react';
import { api, type AuthSession } from '../api';
import { getStrings, type LangCode } from '../translations';
import { TopNavBar } from './TopNavBar';

interface Props {
  language: string;
  onSelectLanguage: (lang: LangCode) => void;
  onLoginSuccess: (session: AuthSession) => void;
  onNavigate: (path: string) => void;
}

export const LoginPage: React.FC<Props> = ({
  language,
  onSelectLanguage,
  onLoginSuccess,
  onNavigate,
}) => {
  const t = getStrings(language);
  const [email, setEmail] = useState('admin@sakhisetu.org');
  const [password, setPassword] = useState('sakhi2026');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const demoAccounts = [
    { label: t.roleAdmin, email: 'admin@sakhisetu.org' },
    { label: t.roleLeader, email: 'leader@kaverishg.org' },
    { label: t.roleMember, email: 'meena@kaverishg.org' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await api.login(email, password);
      onLoginSuccess(session);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
      <TopNavBar
        language={language}
        onSelectLanguage={onSelectLanguage}
        onLogoClick={() => onNavigate('/')}
        rightAction={
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t.backToHome}
          </button>
        }
      />

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#E7E2DA] shadow-lg p-7 sm:p-8 space-y-6">
          <div className="space-y-1">
            <div className="h-10 w-36 overflow-hidden flex items-center">
              <img
                src="/sakhisetu-logo.png"
                alt={t.brandName}
                className="w-40 h-40 object-cover object-center"
              />
            </div>
            <div>
              <h1 className="text-xl font-bold text-stone-900">{t.loginTitle}</h1>
              <p className="text-sm text-stone-500">{t.loginSubtitle}</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-stone-500">{t.quickFillRole}</div>
            <div className="flex flex-wrap gap-1.5">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('sakhi2026');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    email === acc.email
                      ? 'bg-[#1B4332] text-white border-[#1B4332]'
                      : 'bg-[#FAF8F5] text-stone-700 border-[#E7E2DA] hover:bg-[#EFEAE2]'
                  }`}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="text-xs font-semibold text-stone-700">{t.emailLabel}</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] bg-[#FAF8F5] rounded-xl focus:ring-2 focus:ring-[#1B4332] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-stone-700">{t.passwordLabel}</span>
              <div className="relative mt-1">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-[#E7E2DA] bg-[#FAF8F5] rounded-xl focus:ring-2 focus:ring-[#1B4332] focus:outline-none"
                />
              </div>
            </label>

            {error && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              {loading ? t.signingIn : t.continueBtn}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
