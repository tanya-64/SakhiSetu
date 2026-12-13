import React from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import type { LangCode } from '../translations';

interface Props {
  language: string;
  onSelectLanguage: (lang: LangCode) => void;
}

const LANGUAGES: Array<{ code: LangCode; label: string }> = [
  { code: 'en-IN', label: 'English' },
  { code: 'ta-IN', label: 'தமிழ்' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ' },
  { code: 'hi-IN', label: 'हिन्दी' },
];

export const LanguageToggle: React.FC<Props> = ({ language, onSelectLanguage }) => {
  return (
    <div className="relative inline-flex items-center shrink-0">
      <Globe className="w-3.5 h-3.5 text-[#1B4332] absolute left-2.5 pointer-events-none" />
      <select
        aria-label="Language selector"
        value={language}
        onChange={(e) => onSelectLanguage(e.target.value as LangCode)}
        className="appearance-none bg-white border border-[#E6E0D6] hover:border-stone-400 rounded-xl pl-7 pr-7 py-1.5 text-xs font-semibold text-stone-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 whitespace-nowrap"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>
      <ChevronDown className="w-3.5 h-3.5 text-stone-500 absolute right-2 pointer-events-none" />
    </div>
  );
};
