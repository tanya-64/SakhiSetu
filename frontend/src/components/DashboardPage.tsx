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
    <div className="min-h-screen w-full cloth-surface text-stone-900 flex flex-col">
      <TopNavBar
        language={language}
        onSelectLanguage={onSelectLanguage}
        orders={orders}
        activeOrderId={activeOrder?.order_id || 'ORD-014'}
        onSelectOrder={onSelectOrder}
        onLogoClick={() => onNavigate('/')}
        fullWidth
        rightAction={
          <a
            href="/whatsapp"
            target="_blank"
            rel="noreferrer"
            className="stitch-btn inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-semibold whitespace-nowrap transition"
          >
            <span className="hidden sm:inline">{t.openVoiceHelper}</span>
            <span className="sm:hidden">Voice</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        }
        secondaryAction={
          <div className="hidden sm:flex items-center gap-3 whitespace-nowrap pl-1">
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="text-xs font-semibold text-stone-600 hover:text-stone-900 transition"
            >
              {t.adminConsole}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="text-xs font-semibold text-stone-400 hover:text-stone-800 transition"
            >
              {t.signOut}
            </button>
          </div>
        }
      />

      <main className="w-full flex-1 flex flex-col">
        {/* Mobile Quick Links */}
        <div className="flex sm:hidden items-center justify-between px-5 py-2.5 bg-[#F3EDE2] text-xs">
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
            className="font-semibold text-stone-600"
          >
            {t.signOut}
          </button>
        </div>

        {!activeOrder || !costSheet ? (
          <div className="w-full px-5 sm:px-8 lg:px-14 xl:px-20 py-24 text-center text-sm text-stone-500">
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
