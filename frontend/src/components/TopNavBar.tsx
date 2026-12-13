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
  fullWidth?: boolean;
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
  fullWidth = false,
}) => {
  const t = getStrings(language);

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#E6E0D6]">
      <div
        className={`flex items-center justify-between mx-auto h-14 sm:h-16 gap-2 sm:gap-4 ${
          fullWidth
            ? 'w-full px-5 sm:px-8 lg:px-14 xl:px-20 2xl:px-28'
            : 'max-w-7xl px-3 sm:px-6'
        }`}
      >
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

          {rightAction}
          {secondaryAction}
        </div>
      </div>

      {/* Dedicated Active Order Bar */}
      {orders && orders.length > 0 && activeOrderId && onSelectOrder && (
        <div className="border-t border-[#E6E0D6]/80 bg-[#F5F1EA]/90">
          <div
            className={`flex items-center gap-3 mx-auto py-2 ${
              fullWidth
                ? 'w-full px-5 sm:px-8 lg:px-14 xl:px-20 2xl:px-28'
                : 'max-w-7xl px-3 sm:px-6'
            }`}
          >
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-stone-500 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{t.activeOrder}</span>
            </div>
            <div className="relative inline-flex items-center flex-1 min-w-0 max-w-md">
              <select
                aria-label={t.activeOrder}
                value={activeOrderId}
                onChange={(e) => onSelectOrder(e.target.value)}
                className="appearance-none w-full bg-white border border-[#DDD4C6] hover:border-[#1B4332] rounded-xl pl-3.5 pr-8 py-1.5 text-xs sm:text-sm font-semibold text-stone-900 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1B4332]/15 truncate transition"
              >
                {orders.map((o) => (
                  <option key={o.order_id} value={o.order_id}>
                    #{o.order_id.replace('ORD-', '')} · {o.quantity} {o.product}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-stone-500 absolute right-2.5 pointer-events-none" />
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
