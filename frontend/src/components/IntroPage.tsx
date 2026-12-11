import React from 'react';
import {
  ArrowRight,
  Calculator,
  ExternalLink,
  Lock,
  MessageCircle,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { getStrings, type LangCode } from '../translations';
import { TopNavBar } from './TopNavBar';

interface Props {
  language: string;
  onSelectLanguage: (lang: LangCode) => void;
  onNavigate: (path: string) => void;
}

export const IntroPage: React.FC<Props> = ({ language, onSelectLanguage, onNavigate }) => {
  const t = getStrings(language);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900 flex flex-col">
      <TopNavBar
        language={language}
        onSelectLanguage={onSelectLanguage}
        onLogoClick={() => onNavigate('/')}
        rightAction={
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-semibold shadow-sm transition whitespace-nowrap"
          >
            {t.openGroupPortal}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        }
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-12 flex-1 space-y-8 sm:space-y-10">
        <section className="bg-white rounded-3xl border border-[#E7E2DA] shadow-sm p-6 sm:p-12 space-y-5 sm:space-y-6">
          <div className="inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-1.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
            {t.heroBadge}
          </div>
          <h1 className="text-2xl sm:text-5xl font-extrabold text-stone-900 tracking-tight leading-tight max-w-3xl">
            {t.heroTitle}
          </h1>
          <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-2xl">
            {t.heroSubtitle}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-sm font-semibold shadow-sm transition"
            >
              {t.openGroupPortal}
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="/whatsapp"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200 text-sm font-semibold transition"
            >
              <MessageCircle className="w-4 h-4 text-[#D97706]" />
              {t.openVoiceChat}
              <ExternalLink className="w-4 h-4 text-amber-700" />
            </a>
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white rounded-2xl border border-[#E7E2DA] p-6 space-y-2.5 shadow-sm">
            <Calculator className="w-6 h-6 text-[#D97706]" />
            <h3 className="text-base font-bold text-stone-900">{t.card1Title}</h3>
            <p className="text-sm text-stone-600 leading-relaxed">{t.card1Desc}</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E7E2DA] p-6 space-y-2.5 shadow-sm">
            <Scale className="w-6 h-6 text-[#1B4332]" />
            <h3 className="text-base font-bold text-stone-900">{t.card2Title}</h3>
            <p className="text-sm text-stone-600 leading-relaxed">{t.card2Desc}</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E7E2DA] p-6 space-y-2.5 shadow-sm">
            <Lock className="w-6 h-6 text-[#C26D4A]" />
            <h3 className="text-base font-bold text-stone-900">{t.card3Title}</h3>
            <p className="text-sm text-stone-600 leading-relaxed">{t.card3Desc}</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E7E2DA] p-6 space-y-2.5 shadow-sm">
            <ShieldCheck className="w-6 h-6 text-emerald-700" />
            <h3 className="text-base font-bold text-stone-900">{t.card4Title}</h3>
            <p className="text-sm text-stone-600 leading-relaxed">{t.card4Desc}</p>
          </div>
        </section>
      </main>
    </div>
  );
};
