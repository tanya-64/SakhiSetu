import React, { useState } from 'react';
import { CheckCircle2, Lock, Volume2, X, ShieldAlert } from 'lucide-react';
import { api, speakText } from '../api';
import type { PrivatePayoutReadback } from '../types';

interface Props {
  open: boolean;
  orderId: string;
  memberId: string;
  memberName: string;
  onClose: () => void;
  onConfirmed: () => void;
}

export const VoicePinModal: React.FC<Props> = ({
  open,
  orderId,
  memberId,
  memberName,
  onClose,
  onConfirmed,
}) => {
  const [pin, setPin] = useState('1234');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [readback, setReadback] = useState<PrivatePayoutReadback | null>(null);
  const [confirmedMsg, setConfirmedMsg] = useState('');

  if (!open) return null;

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await api.privatePayoutReadback(orderId, memberId, pin);
      setReadback(data);
      speakText(data.spoken_readback, 'en-IN');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid Voice PIN');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    setLoading(true);
    setError('');
    try {
      await api.confirmPayout(orderId, memberId, pin);
      const msg = `Haan! ${memberName}'s payout of ₹${readback?.payout.calculated_share_rupees} is now confirmed.`;
      setConfirmedMsg(msg);
      speakText(msg, 'en-IN');
      onConfirmed();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Confirmation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Lock className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-semibold text-sm">Private Voice PIN Read-Back</h3>
              <p className="text-xs text-slate-400">
                Member: {memberName} · Shared-phone safe (§4.9, §8)
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {!readback ? (
            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
                Individual earnings are private by default. Enter <strong>{memberName}</strong>&apos;s
                4-digit Voice PIN to hear and verify her piece-rate payout. (Demo PIN:{' '}
                <code className="font-mono font-bold">1234</code>)
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  4-Digit Voice PIN
                </label>
                <input
                  type="password"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-xl font-mono text-lg tracking-widest focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  placeholder="••••"
                />
              </div>

              {error && (
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || pin.length !== 4}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium disabled:opacity-50 transition"
              >
                {loading ? 'Verifying PIN...' : 'Unlock & Read Aloud'}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {readback.shared_phone_flagged && (
                <div className="flex items-center gap-2 text-xs bg-rose-50 text-rose-800 border border-rose-200 rounded-xl p-2.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  Shared phone detected in profile — private callback mode available via Federation handset.
                </div>
              )}

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-emerald-800 uppercase tracking-wider">
                    Verified Piece-Rate Payout
                  </span>
                  <button
                    type="button"
                    onClick={() => speakText(readback.spoken_readback, 'en-IN')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:text-emerald-950 bg-emerald-100 px-2.5 py-1 rounded-lg"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Replay Voice
                  </button>
                </div>
                <div className="text-3xl font-bold text-emerald-950 mt-1">
                  ₹{readback.payout.calculated_share_rupees.toLocaleString('en-IN')}
                </div>
                <p className="text-xs text-emerald-800 mt-1">
                  {readback.payout.points} pts / {readback.payout.total_order_points} total pts · Pool ₹
                  {readback.payout.distributable_pool.toLocaleString('en-IN')}
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 italic">
                &ldquo;{readback.spoken_readback}&rdquo;
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-1.5">
                  Confirmed Deliveries Behind This Payout
                </h4>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {readback.deliveries.map((d) => (
                    <div
                      key={d.delivery_id}
                      className="flex items-center justify-between text-xs bg-white border border-slate-200 rounded-lg px-3 py-1.5"
                    >
                      <span className="capitalize font-medium">{d.task_type}</span>
                      <span>
                        Confirmed: <strong>{d.confirmed_qty ?? '—'}</strong> / {d.assigned_qty} · Tier{' '}
                        <strong>{d.tier ?? '—'}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {confirmedMsg ? (
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {confirmedMsg}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={loading || readback.payout.confirmation_status === 'CONFIRMED'}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-50 transition"
                >
                  {readback.payout.confirmation_status === 'CONFIRMED'
                    ? 'Already Confirmed by Member'
                    : 'Say "Haan" / Confirm My Payout'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
