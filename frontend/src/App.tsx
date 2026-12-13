import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api, type AuthSession } from './api';
import type {
  AllocationRecord,
  CostSheet,
  DeliveryRecord,
  DisputeLog,
  GovernanceLog,
  MemberProfile,
  OrderRecord,
  PayoutSummaryEntry,
  SkillTrustRecord,
} from './types';
import type { LangCode } from './translations';
import { IntroPage } from './components/IntroPage';
import { LoginPage } from './components/LoginPage';
import { AdminPage } from './components/AdminPage';
import { DashboardPage } from './components/DashboardPage';
import { WhatsAppSimPage } from './components/WhatsAppSimPage';

const AUTH_KEY = 'sakhisetu_auth_session';
const LANG_KEY = 'sakhisetu_language';

function readSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(AUTH_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

function readLang(): LangCode {
  try {
    const raw = localStorage.getItem(LANG_KEY);
    if (raw === 'ta-IN' || raw === 'kn-IN' || raw === 'hi-IN' || raw === 'en-IN') {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'en-IN';
}

export const App: React.FC = () => {
  const [path, setPath] = useState<string>(() => window.location.pathname || '/');
  const [session, setSession] = useState<AuthSession | null>(() => readSession());
  const [language, setLanguage] = useState<LangCode>(() => readLang());

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [activeOrderId, setActiveOrderId] = useState('ORD-014');
  const [members, setMembers] = useState<MemberProfile[]>([]);
  const [activeMemberId, setActiveMemberId] = useState('m_sunita');
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);
  const [costSheet, setCostSheet] = useState<CostSheet | null>(null);
  const [allocations, setAllocations] = useState<AllocationRecord[]>([]);
  const [deliveries, setDeliveries] = useState<DeliveryRecord[]>([]);
  const [payouts, setPayouts] = useState<PayoutSummaryEntry[]>([]);
  const [disputes, setDisputes] = useState<DisputeLog[]>([]);
  const [trustRecords, setTrustRecords] = useState<SkillTrustRecord[]>([]);
  const [governanceLogs, setGovernanceLogs] = useState<GovernanceLog[]>([]);
  const [lastSyncTime, setLastSyncTime] = useState('');

  const bcRef = useRef<BroadcastChannel | null>(null);

  const handleSelectLanguage = (nextLang: LangCode) => {
    setLanguage(nextLang);
    try {
      localStorage.setItem(LANG_KEY, nextLang);
    } catch {
      // ignore
    }
    bcRef.current?.postMessage({ language: nextLang, ts: Date.now() });
  };

  const navigate = useCallback((nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPath(nextPath);
  }, []);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const loadAll = useCallback(
    async (targetOrderId = activeOrderId) => {
      const [allOrders, m, bundle, allocs, delivs, pay, disp, trust, logs] = await Promise.all([
        api.getOrders(),
        api.getMembers(),
        api.getOrderBundle(targetOrderId),
        api.getAllocations(targetOrderId),
        api.getDeliveries(targetOrderId),
        api.getPayouts(targetOrderId),
        api.getDisputes(targetOrderId),
        api.getTrust(),
        api.getGovernanceLogs(targetOrderId),
      ]);
      setOrders(allOrders);
      setMembers(m);
      setActiveOrder(bundle.order);
      setCostSheet(bundle.cost_sheet);
      setAllocations(allocs);
      setDeliveries(delivs);
      setPayouts(pay.payouts);
      setDisputes(disp);
      setTrustRecords(trust);
      setGovernanceLogs(logs);
      setLastSyncTime(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    },
    [activeOrderId]
  );

  useEffect(() => {
    let cancelled = false;
    void api.getState().then((st) => {
      if (!cancelled && st.latest_active_order_id) {
        setActiveOrderId(st.latest_active_order_id);
        void loadAll(st.latest_active_order_id);
      } else if (!cancelled) {
        void loadAll(activeOrderId);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadAll(activeOrderId);
  }, [activeOrderId, loadAll]);

  useEffect(() => {
    if ('BroadcastChannel' in window) {
      const bc = new BroadcastChannel('sakhisetu_sync');
      bcRef.current = bc;
      bc.onmessage = (ev) => {
        const data = ev.data as { orderId?: string; language?: LangCode };
        if (data?.language) {
          setLanguage(data.language);
        }
        if (data?.orderId && data.orderId !== activeOrderId) {
          setActiveOrderId(data.orderId);
        } else if (data?.orderId) {
          void loadAll(activeOrderId);
        }
      };
    }

    const es = new EventSource('/api/events');
    es.onmessage = (ev) => {
      try {
        const payload = JSON.parse(ev.data) as {
          type?: string;
          order_id?: string;
          latest_active_order_id?: string;
        };
        if (payload.type === 'connected') return;
        const targetId = payload.latest_active_order_id || payload.order_id;
        if (targetId && targetId !== activeOrderId) {
          setActiveOrderId(targetId);
        } else {
          void loadAll(targetId || activeOrderId);
        }
      } catch {
        // ignore keepalive
      }
    };

    return () => {
      es.close();
      bcRef.current?.close();
    };
  }, [activeOrderId, loadAll]);

  const broadcastSync = (orderId?: string) => {
    bcRef.current?.postMessage({ orderId: orderId || activeOrderId, ts: Date.now() });
  };

  const handleOrderCreated = (newOrderId: string) => {
    setActiveOrderId(newOrderId);
    void loadAll(newOrderId);
    broadcastSync(newOrderId);
  };

  const handleDataChanged = () => {
    void loadAll(activeOrderId);
    broadcastSync(activeOrderId);
  };

  const handleLoginSuccess = (auth: AuthSession) => {
    sessionStorage.setItem(AUTH_KEY, JSON.stringify(auth));
    setSession(auth);
    navigate(auth.role === 'admin' ? '/admin' : '/dashboard');
  };

  const handleLogout = () => {
    sessionStorage.removeItem(AUTH_KEY);
    setSession(null);
    navigate('/login');
  };

  if (path === '/whatsapp') {
    return (
      <WhatsAppSimPage
        orders={orders}
        activeOrder={activeOrder}
        onSelectOrder={setActiveOrderId}
        members={members}
        activeMemberId={activeMemberId}
        onSelectMember={setActiveMemberId}
        language={language}
        onSelectLanguage={handleSelectLanguage}
        onOrderCreated={handleOrderCreated}
        onDataChanged={handleDataChanged}
      />
    );
  }

  if (path === '/') {
    return (
      <IntroPage
        language={language}
        onSelectLanguage={handleSelectLanguage}
        onNavigate={navigate}
      />
    );
  }

  if (path === '/login' || !session) {
    return (
      <LoginPage
        language={language}
        onSelectLanguage={handleSelectLanguage}
        onLoginSuccess={handleLoginSuccess}
        onNavigate={navigate}
      />
    );
  }

  if (path === '/admin') {
    return (
      <AdminPage
        session={session}
        language={language}
        onSelectLanguage={handleSelectLanguage}
        members={members}
        governanceLogs={governanceLogs}
        onRefresh={handleDataChanged}
        onNavigate={navigate}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <DashboardPage
      session={session}
      orders={orders}
      activeOrder={activeOrder}
      onSelectOrder={setActiveOrderId}
      costSheet={costSheet}
      members={members}
      activeMemberId={activeMemberId}
      allocations={allocations}
      deliveries={deliveries}
      payouts={payouts}
      disputes={disputes}
      trustRecords={trustRecords}
      language={language}
      onSelectLanguage={handleSelectLanguage}
      lastSyncTime={lastSyncTime}
      onRefresh={handleDataChanged}
      onNavigate={navigate}
      onLogout={handleLogout}
    />
  );
};

export default App;
