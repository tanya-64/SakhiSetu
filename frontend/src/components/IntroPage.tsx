import React from 'react';
import {
  ArrowRight,
  Calculator,
  Check,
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

  const workflowItems = [
    {
      tag: t.card1Tag,
      title: t.card1Title,
      desc: t.card1Desc,
      Icon: Calculator,
      tagTone: 'text-[#9A4B2B]',
      swatchBg: 'bg-[#F5E1BE]',
      iconColor: 'text-[#92400E]',
    },
    {
      tag: t.card2Tag,
      title: t.card2Title,
      desc: t.card2Desc,
      Icon: Scale,
      tagTone: 'text-[#1B4332]',
      swatchBg: 'bg-[#D6E6DC]',
      iconColor: 'text-[#1B4332]',
    },
    {
      tag: t.card3Tag,
      title: t.card3Title,
      desc: t.card3Desc,
      Icon: Lock,
      tagTone: 'text-[#8C4223]',
      swatchBg: 'bg-[#F0D7C9]',
      iconColor: 'text-[#8C4223]',
    },
    {
      tag: t.card4Tag,
      title: t.card4Title,
      desc: t.card4Desc,
      Icon: ShieldCheck,
      tagTone: 'text-[#115E59]',
      swatchBg: 'bg-[#CBE5E0]',
      iconColor: 'text-[#0F766E]',
    },
  ];

  const heroStats = [
    { label: t.heroStat1Label, value: t.heroStat1Value, swatch: 'bg-[#D97706]' },
    { label: t.heroStat2Label, value: t.heroStat2Value, swatch: 'bg-[#1B4332]' },
    { label: t.heroStat3Label, value: t.heroStat3Value, swatch: 'bg-[#C26D4A]' },
  ];

  const padX = 'px-5 sm:px-8 lg:px-14 xl:px-20 2xl:px-28';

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
            onClick={() => onNavigate('/login')}
            className="stitch-btn inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-semibold transition whitespace-nowrap"
          >
            {t.openGroupPortal}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        }
      />

      <main className="w-full flex-1">
        {/* Adaptive Full-Bleed Hero */}
        <section className={`w-full ${padX} min-h-[calc(100svh-4rem)] flex items-center py-12 sm:py-16 lg:py-20`}>
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 xl:gap-20 items-center">
            <div className="lg:col-span-6 space-y-8">
              <div className="inline-flex items-center gap-3 text-[#8C4223] text-xs font-bold uppercase tracking-[0.14em]">
                <span className="w-8 h-[2px] bg-[#C26D4A] shrink-0" aria-hidden="true" />
                <span>{t.heroBadge}</span>
              </div>

              <h1
                className="font-serif font-bold text-stone-900 tracking-tight leading-[1.1]"
                style={{ fontSize: 'clamp(2.25rem, 4.6vw, 4.25rem)' }}
              >
                {t.heroTitle}
              </h1>

              <p className="text-base sm:text-lg xl:text-xl text-stone-600 leading-relaxed max-w-2xl">
                {t.heroSubtitle}
              </p>

              <div className="flex flex-wrap gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="stitch-btn inline-flex items-center gap-2.5 px-7 py-4 bg-[#1B4332] hover:bg-[#143326] text-white text-sm font-semibold shadow-[0_8px_20px_-8px_rgba(27,67,50,0.45)] transition-all"
                >
                  {t.openGroupPortal}
                  <ArrowRight className="w-4 h-4" />
                </button>

                <a
                  href="/whatsapp"
                  target="_blank"
                  rel="noreferrer"
                  className="stitch-btn-light inline-flex items-center gap-2.5 px-7 py-4 bg-[#F7ECDA] hover:bg-[#F0E1C6] text-[#5C3419] text-sm font-semibold transition-all"
                >
                  <MessageCircle className="w-4 h-4 text-[#B45309]" />
                  {t.openVoiceChat}
                  <ExternalLink className="w-3.5 h-3.5 text-[#9A4B2B]" />
                </a>
              </div>

              {/* Open Space-Separated Key Facts (No Boxes) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 pt-6">
                {heroStats.map((stat) => (
                  <div key={stat.label} className="space-y-1.5">
                    <div className={`w-8 h-1 ${stat.swatch}`} />
                    <div className="text-[11px] font-semibold uppercase tracking-widest text-stone-500 pt-1">
                      {stat.label}
                    </div>
                    <div className="text-sm sm:text-base font-bold text-stone-900">
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Saree-Drape Framed Real Photograph */}
            <div className="lg:col-span-6 relative flex flex-col items-center lg:items-end">
              <div className="relative w-full max-w-2xl">
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute -inset-4 translate-x-3 translate-y-4 bg-[#E6DAC7]/75 drape-photo"
                />
                <div className="relative aspect-[4/3] w-full overflow-hidden drape-photo shadow-[0_24px_60px_-24px_rgba(28,25,23,0.35)] bg-[#EAE2D6]">
                  <img
                    src="/hero-workshop.jpg"
                    alt={t.heroPhotoCaption}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Emblem Woven Patch */}
                <div className="absolute -bottom-5 -left-2 sm:left-6 bg-[#FAF8F5] p-1.5 shadow-lg rounded-[20px_6px_20px_6px]">
                  <img
                    src="/sakhisetu-avatar.jpg"
                    alt={t.brandName}
                    className="w-14 h-14 sm:w-16 sm:h-16 object-cover rounded-[15px_4px_15px_4px]"
                  />
                </div>
              </div>

              <p className="text-xs sm:text-sm text-stone-500 mt-10 sm:mt-8 max-w-xl text-left lg:text-right leading-relaxed">
                {t.heroPhotoCaption} · <span className="font-semibold text-stone-700">{t.groupName}</span>
              </p>
            </div>
          </div>
        </section>

        {/* Subtle Woven Saree-Border Strip */}
        <div className="saree-border-bar w-full" aria-hidden="true" />

        {/* Band 2: What SakhiSetu Does — Open Space-Based Layout (Zero Card Boxes) */}
        <section id="safeguards" className={`w-full khadi-band ${padX} py-20 sm:py-28`}>
          <div className="w-full space-y-16 lg:space-y-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-end">
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-3 text-[#1B4332] text-xs font-bold uppercase tracking-[0.16em]">
                  <span className="w-8 h-[2px] bg-[#1B4332] shrink-0" aria-hidden="true" />
                  <span>{t.workflowEyebrow}</span>
                </div>
                <h2
                  className="font-serif font-bold text-stone-900 leading-[1.15]"
                  style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.85rem)' }}
                >
                  {t.workflowHeading}
                </h2>
              </div>
              <p className="lg:col-span-5 text-base sm:text-lg text-stone-600 leading-relaxed">
                {t.workflowIntro}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-x-10 lg:gap-x-12 gap-y-14">
              {workflowItems.map(({ tag, title, desc, Icon, tagTone, swatchBg, iconColor }) => (
                <article key={title} className="flex flex-col space-y-5">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-12 h-12 ${swatchBg} rounded-[18px_6px_18px_6px] flex items-center justify-center shrink-0`}
                    >
                      <Icon className={`w-5 h-5 ${iconColor}`} />
                    </div>
                    <span
                      className={`text-xs font-bold uppercase tracking-[0.12em] ${tagTone}`}
                    >
                      {tag}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="font-serif text-xl font-bold text-stone-900 leading-snug">
                      {title}
                    </h3>
                    <p className="text-sm sm:text-[15px] text-stone-600 leading-relaxed">
                      {desc}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Band 3: Group Portal Walkthrough — Open Asymmetric Flow */}
        <section id="portal" className={`w-full cloth-surface ${padX} py-20 sm:py-28`}>
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-center">
            <div className="lg:col-span-6">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute -inset-3 -translate-x-2 translate-y-3 bg-[#DFE7DF]/80 drape-photo-alt"
                />
                <div className="relative aspect-[4/3] w-full overflow-hidden drape-photo-alt shadow-[0_24px_54px_-22px_rgba(27,67,50,0.3)] bg-[#EAE2D6]">
                  <img
                    src="/quality-check.jpg"
                    alt={t.portalPhotoCaption}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <p className="text-xs sm:text-sm text-stone-500 mt-5 leading-relaxed">
                {t.portalPhotoCaption}
              </p>
            </div>

            <div className="lg:col-span-6 space-y-7">
              <div className="inline-flex items-center gap-3 text-[#1B4332] text-xs font-bold uppercase tracking-[0.14em]">
                <span className="w-8 h-[2px] bg-[#1B4332] shrink-0" aria-hidden="true" />
                <span>{t.portalShowcaseTag}</span>
              </div>

              <h2
                className="font-serif font-bold text-stone-900 leading-[1.16]"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.75rem)' }}
              >
                {t.portalShowcaseTitle}
              </h2>

              <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-2xl">
                {t.portalShowcaseDesc}
              </p>

              <ul className="space-y-4 pt-1">
                {[t.portalPoint1, t.portalPoint2, t.portalPoint3].map((point) => (
                  <li key={point} className="flex items-start gap-3.5 text-sm sm:text-base text-stone-800">
                    <span className="mt-0.5 w-6 h-6 bg-[#DCEBE1] text-[#1B4332] rounded-[10px_3px_10px_3px] flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="stitch-btn inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#1B4332] hover:bg-[#143326] text-white text-sm font-semibold transition"
                >
                  {t.openGroupPortal}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Band 4: Voice Helper Walkthrough — Reversed Open Asymmetric Flow */}
        <section id="voice" className={`w-full khadi-band ${padX} py-20 sm:py-28`}>
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-center">
            <div className="lg:col-span-6 space-y-7 order-2 lg:order-1">
              <div className="inline-flex items-center gap-3 text-[#8C4223] text-xs font-bold uppercase tracking-[0.14em]">
                <span className="w-8 h-[2px] bg-[#C26D4A] shrink-0" aria-hidden="true" />
                <span>{t.voiceShowcaseTag}</span>
              </div>

              <h2
                className="font-serif font-bold text-stone-900 leading-[1.16]"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.75rem)' }}
              >
                {t.voiceShowcaseTitle}
              </h2>

              <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-2xl">
                {t.voiceShowcaseDesc}
              </p>

              <ul className="space-y-4 pt-1">
                {[t.voicePoint1, t.voicePoint2, t.voicePoint3].map((point) => (
                  <li key={point} className="flex items-start gap-3.5 text-sm sm:text-base text-stone-800">
                    <span className="mt-0.5 w-6 h-6 bg-[#F2D9CB] text-[#8C4223] rounded-[10px_3px_10px_3px] flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <a
                  href="/whatsapp"
                  target="_blank"
                  rel="noreferrer"
                  className="stitch-btn inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#C26D4A] hover:bg-[#A95B3A] text-white text-sm font-semibold transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  {t.openVoiceChat}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute -inset-3 translate-x-2 translate-y-3 bg-[#EED9CB]/85 drape-photo"
                />
                <div className="relative aspect-[4/3] w-full overflow-hidden drape-photo shadow-[0_24px_54px_-22px_rgba(140,66,35,0.28)] bg-[#EAE2D6]">
                  <img
                    src="/voice-access.jpg"
                    alt={t.voicePhotoCaption}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <p className="text-xs sm:text-sm text-stone-500 mt-5 leading-relaxed text-left lg:text-right">
                {t.voicePhotoCaption}
              </p>
            </div>
          </div>
        </section>

        <div className="saree-border-bar w-full" aria-hidden="true" />

        {/* Band 5: Full-Bleed Forest Cooperative Call-to-Action */}
        <section className={`w-full bg-[#1B4332] text-white ${padX} py-16 sm:py-24`}>
          <div className="w-full flex flex-col lg:flex-row items-start lg:items-center justify-between gap-10">
            <div className="flex items-start sm:items-center gap-5 max-w-3xl">
              <div className="w-16 h-16 bg-[#FAF8F5] p-1 rounded-[20px_6px_20px_6px] shrink-0 hidden sm:block">
                <img
                  src="/sakhisetu-avatar.jpg"
                  alt={t.brandName}
                  className="w-full h-full object-cover rounded-[15px_4px_15px_4px]"
                />
              </div>
              <div className="space-y-2.5">
                <h2
                  className="font-serif font-bold text-white leading-tight"
                  style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.4rem)' }}
                >
                  {t.ctaBannerTitle}
                </h2>
                <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed max-w-2xl">
                  {t.ctaBannerDesc}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="stitch-btn-light inline-flex items-center gap-2 px-6 py-3.5 bg-[#FAF8F5] hover:bg-white text-[#1B4332] text-sm font-bold transition"
              >
                {t.openGroupPortal}
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="/whatsapp"
                target="_blank"
                rel="noreferrer"
                className="stitch-btn inline-flex items-center gap-2 px-6 py-3.5 bg-[#D97706] hover:bg-[#B45309] text-white text-sm font-bold transition"
              >
                <MessageCircle className="w-4 h-4" />
                {t.openVoiceChat}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className={`w-full bg-[#152E23] text-emerald-50/90 ${padX} pt-14 pb-10`}>
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12 pb-12">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-[#FAF8F5] p-1 rounded-[14px_4px_14px_4px] shrink-0">
                <img
                  src="/sakhisetu-avatar.jpg"
                  alt={t.brandName}
                  className="w-full h-full object-cover rounded-[10px_3px_10px_3px]"
                />
              </div>
              <div>
                <div className="font-serif text-xl font-bold text-white leading-tight">
                  {t.brandName}
                </div>
                <div className="text-xs text-emerald-200/80">{t.groupName}</div>
              </div>
            </div>
            <p className="text-sm text-emerald-100/75 leading-relaxed max-w-sm">
              {t.heroSubtitle}
            </p>
          </div>

          {/* Explore Links */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-amber-300">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm text-emerald-100/85">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="hover:text-white transition"
                >
                  {t.openGroupPortal}
                </button>
              </li>
              <li>
                <a
                  href="/whatsapp"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition"
                >
                  {t.openVoiceChat}
                </a>
              </li>
              <li>
                <a href="#safeguards" className="hover:text-white transition">
                  {t.workflowEyebrow}
                </a>
              </li>
              <li>
                <a href="#portal" className="hover:text-white transition">
                  {t.liveDashboard}
                </a>
              </li>
            </ul>
          </div>

          {/* Collective Rules */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-amber-300">
              Group Safeguards
            </h3>
            <ul className="space-y-2.5 text-sm text-emerald-100/80">
              <li>{t.heroStat1Value}</li>
              <li>{t.heroStat2Value}</li>
              <li>4-Digit Voice PIN Privacy</li>
              <li>LokOS CSV / JSON Ledger Export</li>
            </ul>
          </div>

          {/* Languages */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-amber-300">
              Languages
            </h3>
            <ul className="space-y-2 text-sm text-emerald-100/85">
              {(
                [
                  { code: 'en-IN', label: 'English' },
                  { code: 'ta-IN', label: 'தமிழ்' },
                  { code: 'kn-IN', label: 'ಕನ್ನಡ' },
                  { code: 'hi-IN', label: 'हिन्दी' },
                ] as const
              ).map((item) => (
                <li key={item.code}>
                  <button
                    type="button"
                    onClick={() => onSelectLanguage(item.code)}
                    className={`transition ${
                      language === item.code
                        ? 'text-white font-semibold underline underline-offset-4 decoration-amber-400'
                        : 'hover:text-white text-emerald-100/75'
                    }`}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Attribution Bar */}
        <div className="border-t border-emerald-800/70 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-emerald-200/70">
          <div>
            © {new Date().getFullYear()} {t.brandName} · {t.groupName}
          </div>
          <div className="text-center sm:text-right">
            Photography via Wikimedia Commons (Ajeeshkumar4u, Drashokk, Deepraj · CC BY / CC BY-SA)
          </div>
        </div>
      </footer>
    </div>
  );
};
