import React from 'react';
import { ExternalLink } from 'lucide-react';
import type { AuthSession } from '../api';
import type {
  AllocationRecord,
  CostSheet,
  DeliveryRecord,
  DisputeLog,
  MemberProfile,
  OrderRecord,
  PayoutSummaryEntry,
  SkillTrustRecord,
} from '../types';
import { getStrings, type LangCode } from '../translations';
import { TopNavBar } from './TopNavBar';
import { ShgWorkspace } from './ShgWorkspace';

interface Props {
  session: AuthSession;
  orders: OrderRecord[];
  activeOrder: OrderRecord | null;
  onSelectOrder: (orderId: string) => void;
  costSheet: CostSheet | null;
  members: MemberProfile[];
  activeMemberId: string;
  allocations: AllocationRecord[];
  deliveries: DeliveryRecord[];
  payouts: PayoutSummaryEntry[];
  disputes: DisputeLog[];
  trustRecords: SkillTrustRecord[];
  language: string;
  onSelectLanguage: (lang: LangCode) => void;
  lastSyncTime: string;
  onRefresh: () => void;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}

export const DashboardPage: React.FC<Props> = ({
  orders,
  activeOrder,
  onSelectOrder,
  costSheet,
  members,
  activeMemberId,
  allocations,
  deliveries,
  payouts,
  disputes,
  language,
  onSelectLanguage,
  onRefresh,
  onNavigate,
  onLogout,
}) => {
  const t = getStrings(language);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900 flex flex-col">
      <TopNavBar
        language={language}
        onSelectLanguage={onSelectLanguage}
        orders={orders}
        activeOrderId={activeOrder?.order_id || 'ORD-014'}
        onSelectOrder={onSelectOrder}
        onLogoClick={() => onNavigate('/')}
        rightAction={
          <a
            href="/whatsapp"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-semibold whitespace-nowrap"
          >
            <span className="hidden sm:inline">{t.openVoiceHelper}</span>
            <span className="sm:hidden">Voice</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        }
        secondaryAction={
          <div className="hidden sm:flex items-center gap-2 whitespace-nowrap">
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="text-xs font-semibold text-stone-600 hover:text-stone-900"
            >
              {t.adminConsole}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="text-xs font-semibold text-stone-400 hover:text-stone-800"
            >
              {t.signOut}
            </button>
          </div>
        }
      />

      <main className="max-w-5xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-7 space-y-5 flex-1">
        {/* Mobile Quick Links for Admin & Sign Out */}
        <div className="flex sm:hidden items-center justify-between bg-white rounded-xl border border-[#E7E2DA] px-3.5 py-2 text-xs">
          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className="font-semibold text-[#1B4332]"
          >
            {t.adminConsole}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="font-semibold text-stone-500"
          >
            {t.signOut}
          </button>
        </div>

        {!activeOrder || !costSheet ? (
          <div className="bg-white rounded-2xl border border-[#E7E2DA] p-10 text-center text-sm text-stone-500">
            Loading {t.groupName}...
          </div>
        ) : (
          <ShgWorkspace
            orders={orders}
            activeOrder={activeOrder}
            onSelectOrder={onSelectOrder}
            costSheet={costSheet}
            members={members}
            activeMemberId={activeMemberId}
            allocations={allocations}
            deliveries={deliveries}
            payouts={payouts}
            disputes={disputes}
            language={language}
            onRefresh={onRefresh}
          />
        )}
      </main>
    </div>
  );
};
