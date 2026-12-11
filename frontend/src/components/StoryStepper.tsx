import React from 'react';
import { CheckCircle2, ChevronRight } from 'lucide-react';

export interface StoryStep {
  id: number;
  title: string;
  subtitle: string;
}

export const STORY_STEPS: StoryStep[] = [
  { id: 1, title: '1. Leader Intake', subtitle: 'Sunita Devi · 150 kurtas' },
  { id: 2, title: '2. Fair Split & Floor', subtitle: 'φ=0.50 · Asha ≥ 6 pcs' },
  { id: 3, title: '3. Delivery + Photo', subtitle: 'Meena 20 pcs · Checker Priya' },
  { id: 4, title: '4. Voice PIN & Haan', subtitle: 'Meena ₹1,600 · Tamil audio' },
  { id: 5, title: '5. Safe Dispute', subtitle: 'Asha · Trust Δ = 0.00' },
];

interface Props {
  activeStep: number;
  onSelectStep: (stepId: number) => void;
}

export const StoryStepper: React.FC<Props> = ({ activeStep, onSelectStep }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm px-3 py-2.5">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {STORY_STEPS.map((step, idx) => {
          const isActive = activeStep === step.id;
          const isDone = activeStep > step.id;
          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => onSelectStep(step.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-left transition shrink-0 ${
                  isActive
                    ? 'bg-[#075E54] text-white shadow-sm'
                    : isDone
                    ? 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {step.id}
                  </span>
                )}
                <div>
                  <div className="text-xs font-semibold leading-tight">{step.title}</div>
                  <div
                    className={`text-[10px] leading-tight ${
                      isActive ? 'text-emerald-100' : 'text-slate-500'
                    }`}
                  >
                    {step.subtitle}
                  </div>
                </div>
              </button>
              {idx < STORY_STEPS.length - 1 && (
                <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
