import React, { useState } from 'react';
import { MessageSquare, Mic, MicOff, Send, Volume2, PhoneCall } from 'lucide-react';
import { api, speakText } from '../api';

interface Props {
  activeMemberId: string;
  activeMemberName: string;
  orderId: string;
}

interface ChatMsg {
  id: string;
  sender: 'member' | 'sakhisetu';
  text: string;
  meta?: string;
}

const QUICK_PROMPTS = [
  'Order for 150 kurtas, 3 weeks, buyer offer 200',
  'Finished 14 stitching pieces today',
  'How much did I earn?',
  'I made 22, not 20 — dispute!',
  'I am unavailable due to family event',
];

export const WhatsAppSimulator: React.FC<Props> = ({
  activeMemberId,
  activeMemberName,
  orderId,
}) => {
  const [language, setLanguage] = useState('ta-IN');
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [sending, setSending] = useState(false);
  const [twimlPreview, setTwimlPreview] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome',
      sender: 'sakhisetu',
      text: 'Vanakkam! Speak or type a WhatsApp voice note in Tamil, Hindi, or English. Every parsed number is read back for confirmation before affecting money.',
      meta: 'Voice-First Interface (§4.9, §8)',
    },
  ]);

  const sendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;
    const userMsg: ChatMsg = {
      id: `u_${Date.now()}`,
      sender: 'member',
      text: textToSend,
      meta: activeMemberName,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    try {
      const res = await api.parseVoiceIntent(textToSend, language, activeMemberId, orderId);
      const replyText = res.parsed.readback_prompt;
      const botMsg: ChatMsg = {
        id: `b_${Date.now()}`,
        sender: 'sakhisetu',
        text: replyText,
        meta: `Intent: ${res.parsed.intent} · ${res.parsed.parser_mode || 'parser'}${
          res.parsed.needs_number_readback_confirmation ? ' · Read-back required' : ''
        }`,
      };
      setMessages((prev) => [...prev, botMsg]);
      speakText(replyText, language);
    } catch (err: unknown) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          sender: 'sakhisetu',
          text: err instanceof Error ? err.message : 'Failed to parse voice message',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleMic = () => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRec) {
      setMessages((prev) => [
        ...prev,
        {
          id: `nomic_${Date.now()}`,
          sender: 'sakhisetu',
          text: 'Web SpeechRecognition is not supported in this browser; type below or use a quick voice chip.',
        },
      ]);
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recognition = new (SpeechRec as any)();
    recognition.lang = language;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setListening(true);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setListening(false);
      if (transcript) {
        void sendMessage(transcript);
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const testTwilio = async () => {
    const sample = input.trim() || 'Finished 14 stitching pieces';
    const xml = await api.testTwilioWebhook(sample);
    setTwimlPreview(xml);
  };

  return (
    <aside className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[calc(100vh-7.5rem)] sticky top-20 overflow-hidden">
      <div className="bg-emerald-900 text-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-emerald-300" />
          <div>
            <h2 className="text-sm font-semibold">WhatsApp &amp; Voice Simulator</h2>
            <p className="text-[11px] text-emerald-200">
              Web Speech API + Twilio Webhook Ready
            </p>
          </div>
        </div>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="text-xs bg-emerald-800 border border-emerald-700 rounded-lg px-2 py-1 text-white focus:outline-none"
        >
          <option value="ta-IN">Tamil (ta-IN)</option>
          <option value="hi-IN">Hindi (hi-IN)</option>
          <option value="en-IN">English (en-IN)</option>
        </select>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-slate-50">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[90%] rounded-xl px-3 py-2 text-xs shadow-sm ${
              m.sender === 'member'
                ? 'ml-auto bg-emerald-600 text-white'
                : 'mr-auto bg-white border border-slate-200 text-slate-800'
            }`}
          >
            {m.meta && (
              <div
                className={`text-[10px] mb-0.5 font-medium ${
                  m.sender === 'member' ? 'text-emerald-100' : 'text-slate-400'
                }`}
              >
                {m.meta}
              </div>
            )}
            <p className="leading-relaxed">{m.text}</p>
            {m.sender === 'sakhisetu' && (
              <button
                type="button"
                onClick={() => speakText(m.text, language)}
                className="mt-1 inline-flex items-center gap-1 text-[10px] text-emerald-700 hover:text-emerald-900 font-medium"
              >
                <Volume2 className="w-3 h-3" /> Speak
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="px-3 py-2 border-t border-slate-200 bg-white space-y-2">
        <div className="flex flex-wrap gap-1">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void sendMessage(q)}
              className="text-[11px] px-2 py-1 rounded-full bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 transition truncate max-w-full"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="flex items-center gap-1.5"
        >
          <button
            type="button"
            onClick={handleMic}
            title="Speak using Web Speech API"
            className={`p-2 rounded-xl border transition ${
              listening
                ? 'bg-rose-600 border-rose-600 text-white animate-pulse'
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Speak or type voice note..."
            className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        <div className="flex items-center justify-between pt-1 border-t border-slate-100">
          <button
            type="button"
            onClick={() => void testTwilio()}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900"
          >
            <PhoneCall className="w-3 h-3" />
            Test Twilio TwiML Webhook
          </button>
          {twimlPreview && (
            <button
              type="button"
              onClick={() => setTwimlPreview(null)}
              className="text-[10px] text-slate-400 hover:text-slate-700"
            >
              Hide TwiML
            </button>
          )}
        </div>
        {twimlPreview && (
          <pre className="text-[10px] bg-slate-900 text-emerald-300 p-2 rounded-lg overflow-x-auto">
            {twimlPreview}
          </pre>
        )}
      </div>
    </aside>
  );
};
