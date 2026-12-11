import React from 'react';
import { ChevronDown } from 'lucide-react';
import type { OrderRecord } from '../types';
import { getStrings, type LangCode } from '../translations';
import { LanguageToggle } from './LanguageToggle';

interface Props {
  language: string;
  onSelectLanguage: (lang: LangCode) => void;
  orders?: OrderRecord[];
  activeOrderId?: string;
  onSelectOrder?: (orderId: string) => void;
  rightAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  onLogoClick?: () => void;
}

export const TopNavBar: React.FC<Props> = ({
  language,
  onSelectLanguage,
  orders,
  activeOrderId,
  onSelectOrder,
  rightAction,
  secondaryAction,
  onLogoClick,
}) => {
  const t = getStrings(language);

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#E6E0D6]">
      <div className="flex items-center justify-between max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 gap-2 sm:gap-4">
        {/* Left: SakhiSetu Brand Logo + Muted SHG Tag */}
        <button
          type="button"
          onClick={onLogoClick}
          className="flex items-center gap-2 sm:gap-3 text-left shrink-0 focus:outline-none"
        >
          <div className="h-9 w-24 sm:h-10 sm:w-32 overflow-hidden flex items-center justify-center shrink-0">
            <img
              src="/sakhisetu-logo.png"
              alt={t.brandName}
              className="w-28 h-28 sm:w-36 sm:h-36 object-cover object-center mix-blend-multiply"
            />
          </div>
          <span className="hidden md:inline text-xs text-stone-500 font-medium whitespace-nowrap border-l border-[#E6E0D6] pl-3">
            {t.groupName}
          </span>
        </button>

        {/* Right: Clean Controls, Strictly Single-Row */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 whitespace-nowrap shrink-0">
          <LanguageToggle language={language} onSelectLanguage={onSelectLanguage} />

          {orders && orders.length > 0 && activeOrderId && onSelectOrder && (
            <div className="relative inline-flex items-center shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse absolute left-2 sm:left-2.5 pointer-events-none" />
              <select
                aria-label={t.activeOrder}
                value={activeOrderId}
                onChange={(e) => onSelectOrder(e.target.value)}
                className="appearance-none bg-white border border-[#E6E0D6] hover:border-stone-400 rounded-xl pl-5 sm:pl-6 pr-6 sm:pr-7 py-1.5 text-[11px] sm:text-xs font-semibold text-stone-800 cursor-pointer focus:outline-none max-w-[115px] sm:max-w-[190px] truncate"
              >
                {orders.map((o) => (
                  <option key={o.order_id} value={o.order_id}>
                    #{o.order_id.replace('ORD-', '')} · {o.quantity} {o.product}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-stone-500 absolute right-1.5 sm:right-2 pointer-events-none" />
            </div>
          )}

          {rightAction}
          {secondaryAction}
        </div>
      </div>
    </header>
  );
};
