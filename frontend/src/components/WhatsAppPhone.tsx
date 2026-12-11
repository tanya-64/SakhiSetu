import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCheck,
  Lightbulb,
  Lock,
  Mic,
  MicOff,
  Pause,
  Play,
  Send,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { api, speakText, stopSpeech } from '../api';
import type { MemberProfile, OrderRecord } from '../types';
import { getStrings } from '../translations';

export interface WaCostCard {
  order_id: string;
  product: string;
  duration_label: string;
  quantity: number;
  material_cost_per_piece: number;
  overhead_per_piece: number;
  buyer_offer_per_piece: number;
  projected_labour_per_piece: number;
  min_labour_floor_per_piece: number;
  recommended_quote_per_piece: number;
  below_floor_warning: boolean;
  confirmed?: boolean;
}

export interface WaPayoutCard {
  order_id: string;
  member_id: string;
  member_name: string;
  unlocked: boolean;
  confirmed: boolean;
  pieces_summary: string;
  points?: number;
  rate_per_point?: number;
  total_rupees?: number;
  spoken_readback?: string;
}

export interface WaDisputeCard {
  member_name: string;
  reason: string;
  assigned_qty: number;
  declared_qty: number;
  confirmed_qty: number;
  checker_name: string;
}

export interface WaMessage {
  id: string;
  sender: 'member' | 'sakhisetu';
  senderLabel?: string;
  time: string;
  text: string;
  lang?: string;
  isVoiceNote?: boolean;
  duration?: string;
  hasPhoto?: boolean;
  costCard?: WaCostCard;
  payoutCard?: WaPayoutCard;
  disputeCard?: WaDisputeCard;
}

interface Props {
  order: OrderRecord | null;
  members: MemberProfile[];
  activeMemberId: string;
  onSelectMember: (memberId: string) => void;
  language: string;
  onSelectLanguage?: (lang: string) => void;
  onOrderCreated: (newOrderId: string) => void;
  onDataChanged: () => void;
  emptyStart?: boolean;
  hidePromptIdeas?: boolean;
}

const PERSONA_PILLS = [
  { id: 'm_sunita', label: 'Leader: Sunita Devi' },
  { id: 'm_meena', label: 'Meena' },
  { id: 'm_asha', label: 'Asha' },
  { id: 'm_priya', label: 'Checker: Priya' },
];

const PROMPT_IDEAS = [
  'Order for 250 jute bags, 10 days, buyer offer ₹120',
  '80 silk sarees, 2 weeks, buyer offer ₹600',
  'Finished my 20 pieces',
  'How much did I earn?',
  'I made 22, not 20 — dispute!',
  'Houdu',
];

const WAVEFORM_BARS = [35, 65, 90, 50, 80, 100, 60, 40, 85, 70, 95, 50, 75, 45, 85, 60, 40];

function nowTime(): string {
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function playLabelForLanguage(lang: string): string {
  if (lang.startsWith('kn')) return 'Play in Kannada';
  if (lang.startsWith('ta')) return 'Play in Tamil';
  if (lang.startsWith('hi')) return 'Play in Hindi';
  return 'Play Read-Back';
}

export const WhatsAppPhone: React.FC<Props> = ({
  order,
  members,
  activeMemberId,
  onSelectMember,
  language,
  onSelectLanguage,
  onOrderCreated,
  onDataChanged,
  emptyStart = false,
  hidePromptIdeas = false,
}) => {
  const t = getStrings(language);
  const orderId = order?.order_id || 'ORD-014';
  const orderNum = orderId.replace('ORD-', '');
  const durationText =
    order?.duration_label ||
    (order ? `${Math.max(1, Math.round(order.deadline_days / 7))} weeks` : '3 weeks');

  const [messages, setMessages] = useState<WaMessage[]>(
    emptyStart
      ? []
      : [
          {
            id: 'init_1',
            sender: 'member',
            senderLabel: 'Sunita Devi (Leader)',
            time: '9:38 AM',
            isVoiceNote: true,
            duration: '0:14',
            lang: 'en-IN',
            text: 'Order for 150 kurtas, 3 weeks, standard cotton, buyer offer ₹200.',
          },
          {
            id: 'init_2',
            sender: 'sakhisetu',
            time: '9:38 AM',
            lang: 'en-IN',
            text: 'I parsed 150 kurtas, 3 weeks, buyer offer ₹200/piece. Here is your cost sheet:',
            costCard: {
              order_id: 'ORD-014',
              product: 'kurtas',
              duration_label: '3 weeks',
              quantity: 150,
              material_cost_per_piece: 95,
              overhead_per_piece: 10,
              buyer_offer_per_piece: 200,
              projected_labour_per_piece: 85,
              min_labour_floor_per_piece: 60,
              recommended_quote_per_piece: 190,
              below_floor_warning: false,
              confirmed: true,
            },
          },
        ]
  );

  const [input, setInput] = useState('');
  const [interimText, setInterimText] = useState('');
  const [showIdeas, setShowIdeas] = useState(false);
  const [listening, setListening] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [sending, setSending] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [pinEntry, setPinEntry] = useState('1234');
  const [pinError, setPinError] = useState('');

  const endRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const recTimerRef = useRef<number | null>(null);
  const latestTranscriptRef = useRef('');

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    return () => {
      stopSpeech();
      if (recTimerRef.current) window.clearInterval(recTimerRef.current);
    };
  }, []);

  const activeMember = members.find((m) => m.member_id === activeMemberId);

  const playBubbleAudio = (id: string, text: string, msgLang?: string) => {
    const targetLang = msgLang || language;
    if (playingId === id) {
      stopSpeech();
      setPlayingId(null);
      return;
    }
    void speakText(
      text,
      targetLang,
      () => setPlayingId(id),
      () => setPlayingId((cur) => (cur === id ? null : cur))
    );
  };

  const sendVoiceOrText = async (
    textToSend: string,
    asVoiceNote = true,
    durationStr = '0:12'
  ) => {
    if (!textToSend.trim()) return;
    setShowIdeas(false);
    const outMsg: WaMessage = {
      id: `m_${Date.now()}`,
      sender: 'member',
      senderLabel: activeMember?.name || 'Member',
      time: nowTime(),
      isVoiceNote: asVoiceNote,
      duration: durationStr,
      lang: language,
      text: textToSend,
    };
    setMessages((prev) => [...prev, outMsg]);
    setInput('');
    setInterimText('');
    setSending(true);

    try {
      const res = await api.parseVoiceIntent(textToSend, language, activeMemberId, orderId);
      if (res.new_order_id) {
        onOrderCreated(res.new_order_id);
      } else {
        onDataChanged();
      }

      // If member spoke "Yes / Haan / Aamam / Houdu", also confirm latest unlocked payout card
      if (res.parsed.intent === 'PAYOUT_CONFIRM') {
        const unlockedMsg = [...messages]
          .reverse()
          .find((m) => m.payoutCard && m.payoutCard.unlocked && !m.payoutCard.confirmed);
        if (unlockedMsg?.payoutCard) {
          await api.confirmPayout(
            unlockedMsg.payoutCard.order_id,
            unlockedMsg.payoutCard.member_id,
            pinEntry
          );
          onDataChanged();
          setMessages((prev) =>
            prev.map((m) =>
              m.id === unlockedMsg.id && m.payoutCard
                ? { ...m, payoutCard: { ...m.payoutCard, confirmed: true } }
                : m
            )
          );
        }
      }

      const botMsgId = `b_${Date.now()}`;
      const botMsg: WaMessage = {
        id: botMsgId,
        sender: 'sakhisetu',
        time: nowTime(),
        lang: language,
        text: res.spoken_reply,
      };

      if (res.card_type === 'COST_SHEET_CARD' && res.card_data) {
        const d = res.card_data;
        botMsg.costCard = {
          order_id: String(d.order_id || res.order_id),
          product: String(d.product || 'garments'),
          duration_label: String(d.duration_label || `${d.deadline_weeks || 3} weeks`),
          quantity: Number(d.quantity || 150),
          material_cost_per_piece: Number(d.material_cost_per_piece || 95),
          overhead_per_piece: Number(d.overhead_per_piece || 10),
          buyer_offer_per_piece: Number(d.buyer_offer_per_piece || 200),
          projected_labour_per_piece: Number(d.projected_labour_per_piece || 85),
          min_labour_floor_per_piece: Number(d.min_labour_floor_per_piece || 60),
          recommended_quote_per_piece: Number(d.recommended_quote_per_piece || 190),
          below_floor_warning: Boolean(d.below_floor_warning),
        };
      } else if (res.card_type === 'PAYOUT_PIN_PROMPT') {
        botMsg.payoutCard = {
          order_id: res.order_id,
          member_id: activeMemberId === 'm_sunita' ? 'm_meena' : activeMemberId,
          member_name:
            activeMemberId === 'm_sunita' ? 'Meena' : activeMember?.name || 'Meena',
          unlocked: false,
          confirmed: false,
          pieces_summary: `${order?.product || 'Order'} verified output`,
        };
      } else if (res.card_type === 'DISPUTE_FIREWALL_CARD') {
        await api.raiseDispute(res.order_id, {
          member_id: activeMemberId,
          contested_item: 'delivery',
          reference_id: 'del_003',
          reason: textToSend,
          leader_involved: false,
        });
        onDataChanged();
        botMsg.disputeCard = {
          member_name: activeMember?.name || 'Asha',
          reason: textToSend,
          assigned_qty: 20,
          declared_qty: 22,
          confirmed_qty: 20,
          checker_name: 'Priya',
        };
      }

      setMessages((prev) => [...prev, botMsg]);
      playBubbleAudio(botMsgId, res.spoken_reply, language);
    } catch (err: unknown) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          sender: 'sakhisetu',
          time: nowTime(),
          lang: language,
          text: err instanceof Error ? err.message : 'Unable to process message.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleConfirmCostCard = async (msgId: string, card: WaCostCard, overrideQuote?: number) => {
    const offer = overrideQuote ?? card.buyer_offer_per_piece;
    await api.calculateCostSheet(card.order_id, {
      quantity: card.quantity,
      material_cost_per_piece: card.material_cost_per_piece,
      overhead_total: card.overhead_per_piece * card.quantity,
      buyer_offer_per_piece: offer,
      group_reserve_pct: 0.05,
      min_labour_floor_per_piece: card.min_labour_floor_per_piece,
      target_margin_pct: 0.15,
    });
    await api.approveCostSheet(
      card.order_id,
      card.below_floor_warning && !overrideQuote,
      overrideQuote ? undefined : 'Group accepted below-floor offer via WhatsApp'
    );
    onDataChanged();
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.costCard
          ? {
              ...m,
              costCard: {
                ...m.costCard,
                buyer_offer_per_piece: offer,
                below_floor_warning: overrideQuote ? false : m.costCard.below_floor_warning,
                confirmed: true,
              },
            }
          : m
      )
    );
  };

  const handleUnlockPayout = async (msgId: string, card: WaPayoutCard) => {
    setPinError('');
    try {
      await api.calculatePayouts(card.order_id);
    } catch {
      // already calculated or ok
    }
    try {
      const data = await api.privatePayoutReadback(card.order_id, card.member_id, pinEntry, language);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId && m.payoutCard
            ? {
                ...m,
                payoutCard: {
                  ...m.payoutCard,
                  unlocked: true,
                  confirmed: data.payout.confirmation_status === 'CONFIRMED',
                  points: data.payout.points,
                  rate_per_point: Math.round(
                    data.payout.distributable_pool / Math.max(1, data.payout.total_order_points)
                  ),
                  total_rupees: data.payout.calculated_share_rupees,
                  spoken_readback: data.spoken_readback,
                },
              }
            : m
        )
      );
      // Automatically play spoken read-back on PIN unlock
      playBubbleAudio(msgId, data.spoken_readback, language);
    } catch (e: unknown) {
      setPinError(e instanceof Error ? e.message : 'Verify deliveries first or check PIN (1234).');
    }
  };

  const handleConfirmPayout = async (msgId: string, card: WaPayoutCard) => {
    await api.confirmPayout(card.order_id, card.member_id, pinEntry);
    onDataChanged();
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.payoutCard
          ? { ...m, payoutCard: { ...m.payoutCard, confirmed: true } }
          : m
      )
    );
    const haanMsg = language.startsWith('ta')
      ? `ஆமாம்! ₹${card.total_rupees} சம்பளம் உறுதிப்படுத்தப்பட்டது.`
      : language.startsWith('kn')
      ? `ಹೌದು! ₹${card.total_rupees} ಸಂಬಳ ದೃಢಪಡಿಸಲಾಗಿದೆ.`
      : language.startsWith('hi')
      ? `हाँ! ₹${card.total_rupees} भुगतान पक्का हो गया।`
      : `Haan! Payout of ₹${card.total_rupees} is confirmed.`;
    playBubbleAudio(msgId, haanMsg, language);
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
  };

  const handleMic = () => {
    if (listening) {
      stopRecording();
      return;
    }

    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRec) {
      setMessages((prev) => [
        ...prev,
        {
          id: `nomic_${Date.now()}`,
          sender: 'sakhisetu',
          time: nowTime(),
          lang: language,
          text: 'Microphone speech recognition is not supported in this browser; please type your message below.',
        },
      ]);
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rec = new (SpeechRec as any)();
    rec.lang = language;
    rec.interimResults = true;
    rec.continuous = false;
    recognitionRef.current = rec;
    latestTranscriptRef.current = '';

    setListening(true);
    setRecSeconds(0);
    setInterimText('');
    const startTime = Date.now();
    if (recTimerRef.current) window.clearInterval(recTimerRef.current);
    recTimerRef.current = window.setInterval(() => {
      setRecSeconds(Math.max(1, Math.round((Date.now() - startTime) / 1000)));
    }, 500);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (event: any) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
      }
      latestTranscriptRef.current = combined.trim();
      setInterimText(combined.trim());
    };

    rec.onerror = () => {
      setListening(false);
      if (recTimerRef.current) window.clearInterval(recTimerRef.current);
    };

    rec.onend = () => {
      setListening(false);
      if (recTimerRef.current) window.clearInterval(recTimerRef.current);
      const elapsed = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      const dur = `0:${elapsed < 10 ? `0${elapsed}` : elapsed}`;
      const spoken = latestTranscriptRef.current;
      latestTranscriptRef.current = '';
      setInterimText('');
      setRecSeconds(0);
      if (spoken) {
        void sendVoiceOrText(spoken, true, dur);
      }
    };

    rec.start();
  };

  const activePlayLabel = playLabelForLanguage(language);

  return (
    <div className="flex flex-col items-center w-full">
      {/* Persona Switcher */}
      <div className="w-full max-w-[440px] mb-2 flex items-center sm:justify-center gap-1 overflow-x-auto bg-white border border-[#E7E2DA] rounded-2xl p-1.5 shadow-sm">
        {PERSONA_PILLS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelectMember(p.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
              activeMemberId === p.id
                ? 'bg-[#1B4332] text-white'
                : 'bg-[#FAF8F5] text-stone-700 hover:bg-[#EFEAE2]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Authentic WhatsApp Frame (Edge-to-edge native on phone, framed on desktop) */}
      <div className="w-full max-w-[440px] rounded-2xl sm:rounded-[2rem] border-2 sm:border-[6px] border-stone-900 bg-[#EFEAE2] shadow-lg sm:shadow-2xl overflow-hidden flex flex-col h-[calc(100dvh-14.5rem)] min-h-[460px] sm:h-[700px] relative">
        {/* WhatsApp Dark Teal Header */}
        <div className="bg-[#075E54] text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-[#FAF8F5] border border-white/40 shrink-0 shadow-sm">
              <img
                src="/sakhisetu-avatar.jpg"
                alt="SakhiSetu Agent"
                className="w-full h-full object-cover object-[50%_34%] scale-[1.45]"
              />
            </div>
            <div>
              <div className="text-sm font-bold leading-tight">{t.brandName}</div>
              <div className="text-[11px] text-emerald-200 leading-tight">{t.waOnline}</div>
            </div>
          </div>
          <div className="text-[11px] bg-white/15 px-2.5 py-1 rounded-full font-medium">
            {activeMember?.name.split(' ')[0] || 'Member'}
          </div>
        </div>

        {/* Dynamic Pinned Order Context Banner */}
        <div className="bg-[#FFF9E6] border-b border-amber-200/80 px-3 py-1.5 text-[11px] text-amber-950 font-medium flex items-center justify-between">
          <span>
            📌 #{orderNum} · {order ? `${order.quantity} ${order.product}` : '150 Kurtas'} ·{' '}
            {durationText}
          </span>
          <span className="text-[10px] text-amber-800">{t.groupName}</span>
        </div>

        {/* Chat Canvas (#EFEAE2) */}
        <div
          className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5"
          style={{
            backgroundImage: 'radial-gradient(rgba(7, 94, 84, 0.06) 1px, transparent 0)',
            backgroundSize: '18px 18px',
          }}
        >
          <div className="flex justify-center">
            <div className="bg-[#FFEECD] text-[#54656F] text-[11px] px-3 py-1 rounded-lg shadow-sm text-center max-w-[90%]">
              🔒 {t.waE2E}
            </div>
          </div>

          {messages.map((m) => {
            const isPlaying = playingId === m.id;
            const bubbleLang = m.lang || language;
            const bubblePlayLabel = playLabelForLanguage(bubbleLang);
            const audioScript =
              m.payoutCard?.unlocked && m.payoutCard.spoken_readback
                ? m.payoutCard.spoken_readback
                : m.text;

            return (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'member' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3 py-2 shadow-sm text-xs relative ${
                    m.sender === 'member'
                      ? 'bg-[#D9FDD3] text-slate-900 rounded-tr-none'
                      : 'bg-white text-slate-900 rounded-tl-none'
                  }`}
                >
                  {m.senderLabel && (
                    <div className="text-[10px] font-bold text-[#075E54] mb-0.5">
                      {m.senderLabel}
                    </div>
                  )}

                  {m.hasPhoto && (
                    <div className="mb-1.5 rounded-lg overflow-hidden border border-emerald-200 bg-amber-50">
                      <div className="h-24 bg-gradient-to-br from-amber-100 via-orange-50 to-emerald-100 flex flex-col items-center justify-center text-amber-900 p-2">
                        <Camera className="w-6 h-6 text-amber-700 mb-1" />
                        <span className="text-[11px] font-semibold">Batch Photo Attached</span>
                      </div>
                    </div>
                  )}

                  {m.isVoiceNote ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 min-w-[200px]">
                        <button
                          type="button"
                          onClick={() => playBubbleAudio(m.id, m.text, bubbleLang)}
                          className="w-8 h-8 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-sm"
                        >
                          {isPlaying ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5 ml-0.5" />
                          )}
                        </button>
                        <div className="flex items-end gap-[2px] h-5 flex-1">
                          {WAVEFORM_BARS.map((h, i) => (
                            <span
                              key={i}
                              style={{ height: `${h}%` }}
                              className={`w-1 rounded-full ${
                                isPlaying ? 'bg-[#075E54] animate-pulse' : 'bg-emerald-600/50'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] text-slate-600 font-mono">
                          {m.duration || '0:14'}
                        </span>
                      </div>
                      <p className="italic text-[11px] text-slate-700 leading-snug">
                        &ldquo;{m.text}&rdquo;
                      </p>
                    </div>
                  ) : (
                    <p className="leading-relaxed text-slate-800">{m.text}</p>
                  )}

                  {/* Cost Sheet Card */}
                  {m.costCard && (
                    <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-800 border-b border-slate-200 pb-1">
                        <span>
                          Cost Sheet · {m.costCard.quantity} {m.costCard.product}
                        </span>
                        <span className="text-slate-500">{m.costCard.duration_label}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-y-1 text-[11px]">
                        <span className="text-slate-500">Materials:</span>
                        <span className="text-right font-semibold">
                          ₹{m.costCard.material_cost_per_piece} / piece
                        </span>
                        <span className="text-slate-500">Overhead:</span>
                        <span className="text-right font-semibold">
                          ₹{m.costCard.overhead_per_piece} / piece
                        </span>
                        <span className="text-slate-500">Buyer offer:</span>
                        <span className="text-right font-semibold">
                          ₹{m.costCard.buyer_offer_per_piece} / piece
                        </span>
                        <span className="text-slate-500">Labour / piece:</span>
                        <span
                          className={`text-right font-bold px-1.5 rounded ${
                            m.costCard.below_floor_warning
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          ₹{m.costCard.projected_labour_per_piece}
                        </span>
                        <span className="text-slate-500">Your min. floor:</span>
                        <span className="text-right font-semibold">
                          ₹{m.costCard.min_labour_floor_per_piece}
                        </span>
                      </div>

                      {m.costCard.below_floor_warning && !m.costCard.confirmed && (
                        <div className="bg-rose-50 border border-rose-200 rounded-lg p-2 text-[11px] text-rose-900 space-y-1.5">
                          <div className="flex items-center gap-1 font-bold">
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                            Underpriced — Quote at least ₹{m.costCard.recommended_quote_per_piece}/pc
                          </div>
                          <div className="flex flex-col gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                void handleConfirmCostCard(
                                  m.id,
                                  m.costCard!,
                                  m.costCard!.recommended_quote_per_piece
                                )
                              }
                              className="w-full py-1.5 rounded-lg bg-[#075E54] text-white font-semibold"
                            >
                              ✎ Update Offer to ₹{m.costCard.recommended_quote_per_piece}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleConfirmCostCard(m.id, m.costCard!)}
                              className="w-full py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
                            >
                              ✓ Confirm &amp; Accept Anyway
                            </button>
                          </div>
                        </div>
                      )}

                      {!m.costCard.below_floor_warning && !m.costCard.confirmed && (
                        <button
                          type="button"
                          onClick={() => void handleConfirmCostCard(m.id, m.costCard!)}
                          className="w-full mt-1 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-[11px] flex items-center justify-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Yes, confirm
                        </button>
                      )}

                      {m.costCard.confirmed && (
                        <div className="text-[10px] font-semibold text-emerald-700 text-center pt-0.5">
                          ✓ Approved &amp; Allocated to 12 Members
                        </div>
                      )}
                    </div>
                  )}

                  {/* PIN-Protected Payout Card */}
                  {m.payoutCard && (
                    <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-2">
                      {!m.payoutCard.unlocked ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800">
                            <Lock className="w-3.5 h-3.5 text-amber-600" />
                            Enter {m.payoutCard.member_name}&apos;s 4-digit Voice PIN (1234)
                          </div>
                          <div className="flex gap-1.5">
                            <input
                              type="password"
                              maxLength={4}
                              value={pinEntry}
                              onChange={(e) => setPinEntry(e.target.value)}
                              className="w-24 px-2 py-1 border border-slate-300 rounded-lg font-mono text-center tracking-widest bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => void handleUnlockPayout(m.id, m.payoutCard!)}
                              className="flex-1 py-1 rounded-lg bg-[#075E54] text-white font-semibold text-[11px]"
                            >
                              Unlock Payout
                            </button>
                          </div>
                          {pinError && <div className="text-[10px] text-rose-600">{pinError}</div>}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-y-1 text-[11px]">
                            <span className="text-slate-500">Order:</span>
                            <span className="text-right font-semibold">{m.payoutCard.order_id}</span>
                            <span className="text-slate-500">Points earned:</span>
                            <span className="text-right font-semibold">{m.payoutCard.points}</span>
                            <span className="text-slate-500">Rate:</span>
                            <span className="text-right font-semibold">
                              ₹{m.payoutCard.rate_per_point} / point
                            </span>
                            <span className="text-slate-500 font-bold">Total:</span>
                            <span className="text-right font-extrabold text-sm text-emerald-800">
                              ₹{m.payoutCard.total_rupees?.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                playBubbleAudio(
                                  m.id,
                                  m.payoutCard?.spoken_readback ||
                                    `₹${m.payoutCard?.total_rupees}`,
                                  language
                                )
                              }
                              className={`py-1.5 px-2 rounded-lg font-semibold text-[11px] flex items-center justify-center gap-1 transition ${
                                isPlaying
                                  ? 'bg-violet-600 text-white animate-pulse'
                                  : 'bg-violet-100 hover:bg-violet-200 text-violet-900'
                              }`}
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              {isPlaying ? 'Playing...' : activePlayLabel}
                            </button>
                            <button
                              type="button"
                              disabled={m.payoutCard.confirmed}
                              onClick={() => void handleConfirmPayout(m.id, m.payoutCard!)}
                              className="py-1.5 px-2 rounded-lg bg-[#075E54] hover:bg-[#064c44] text-white font-semibold text-[11px] disabled:opacity-60"
                            >
                              {m.payoutCard.confirmed ? '✓ Confirmed (Haan)' : '✓ Confirm payout'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Safe Dispute Audit Card */}
                  {m.disputeCard && (
                    <div className="mt-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-2.5 space-y-1 text-[11px]">
                      <div className="flex items-center justify-between font-bold text-indigo-950">
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                          Dispute Logged Safely
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          Trust Untouched
                        </span>
                      </div>
                      <div className="text-slate-700">
                        Assigned {m.disputeCard.assigned_qty} · Declared {m.disputeCard.declared_qty}{' '}
                        · Verified {m.disputeCard.confirmed_qty} · Checker:{' '}
                        {m.disputeCard.checker_name}
                      </div>
                    </div>
                  )}

                  {/* Visible Spoken Read-Back Audio Button on Every SakhiSetu Reply */}
                  {m.sender === 'sakhisetu' && (
                    <div className="mt-1.5 flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => playBubbleAudio(m.id, audioScript, bubbleLang)}
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-lg transition ${
                          isPlaying
                            ? 'bg-violet-600 text-white animate-pulse'
                            : 'bg-violet-50 hover:bg-violet-100 text-violet-800'
                        }`}
                      >
                        <Volume2 className="w-3 h-3" />
                        {isPlaying ? 'Playing...' : bubblePlayLabel}
                      </button>
                      <span className="text-[10px] text-slate-400">{m.time}</span>
                    </div>
                  )}

                  {m.sender === 'member' && (
                    <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-slate-500">
                      <span>{m.time}</span>
                      <CheckCheck className="w-3 h-3 text-sky-500" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>

        {/* Subtle Prompt Idea Popover */}
        {showIdeas && (
          <div className="absolute bottom-14 left-3 right-3 bg-white rounded-2xl border border-slate-200 shadow-xl p-2.5 space-y-1.5 z-20">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-bold text-slate-700">Try a voice message:</span>
              <button
                type="button"
                onClick={() => setShowIdeas(false)}
                className="text-[11px] text-slate-400 hover:text-slate-700"
              >
                Close
              </button>
            </div>
            <div className="flex flex-col gap-1">
              {PROMPT_IDEAS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendVoiceOrText(q, true)}
                  className="text-left text-xs px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-[#075E54] transition"
                >
                  &ldquo;{q}&rdquo;
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Live Recording Banner */}
        {listening && (
          <div className="bg-rose-50 border-t border-rose-200 px-3 py-1.5 flex items-center justify-between text-xs text-rose-800">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
              <div className="flex items-end gap-[2px] h-4">
                {[50, 90, 60, 100, 70, 85, 45].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h}%` }}
                    className="w-1 rounded-full bg-rose-500 animate-pulse"
                  />
                ))}
              </div>
              <span className="font-semibold">
                {t.waListening} · 0:{recSeconds < 10 ? `0${recSeconds}` : recSeconds}
              </span>
            </div>
            <button
              type="button"
              onClick={stopRecording}
              className="text-[11px] font-bold text-rose-700 hover:text-rose-950"
            >
              {t.waStopSend}
            </button>
          </div>
        )}

        {/* Clean WhatsApp Bottom Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendVoiceOrText(input, false);
          }}
          className="bg-[#F0F2F5] px-2.5 py-2 flex items-center gap-1.5"
        >
          {!hidePromptIdeas && (
            <button
              type="button"
              onClick={() => setShowIdeas((v) => !v)}
              title="Need a prompt idea?"
              className={`px-2.5 py-2 rounded-full text-[11px] font-medium flex items-center gap-1 shrink-0 transition ${
                showIdeas
                  ? 'bg-amber-100 text-amber-900'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
              <span className="hidden sm:inline">Ideas</span>
            </button>
          )}
          <input
            type="text"
            value={listening ? interimText || `${t.waListening}...` : input}
            readOnly={listening}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.waPlaceholder}
            className={`flex-1 bg-white rounded-full px-3.5 py-2 text-xs border focus:outline-none ${
              listening ? 'border-rose-400 text-rose-800 italic' : 'border-slate-200'
            }`}
          />
          {input.trim() && !listening ? (
            <button
              type="submit"
              disabled={sending}
              className="w-9 h-9 rounded-full bg-[#075E54] text-white flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleMic}
              className={`w-9 h-9 rounded-full text-white flex items-center justify-center shrink-0 transition ${
                listening ? 'bg-rose-600 animate-pulse' : 'bg-[#075E54]'
              }`}
              title={`Speak in ${language}`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
