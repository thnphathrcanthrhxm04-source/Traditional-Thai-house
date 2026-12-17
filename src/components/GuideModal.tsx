import React from 'react';
import { X } from 'lucide-react';
import { STAGES } from '../data/fairData';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-amber-500/30 bg-[#121016] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-800 pb-4">
          <h2 id="guide-modal-title" className="font-display text-2xl font-bold text-amber-100">
            วิธีเล่นและกติกาทั้ง 6 ซุ้ม 3 มิติ
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-800 hover:text-stone-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm text-stone-300 leading-relaxed">
          ในลานงานวัดสามารถกด <strong className="text-amber-200">WASD / ปุ่มลูกศร</strong>{' '}
          หรือคลิกพื้นเพื่อเดินชมบรรยากาศและเดินไปหน้าซุ้มที่ต้องการเล่น แล้วกด{' '}
          <strong className="text-amber-200">E / Spacebar</strong> เพื่อเข้าเล่นได้เลย (หรือคลิกชื่อซุ้มเพื่อเดินไปอัตโนมัติ)
        </p>

        <div className="mt-5 divide-y divide-stone-800">
          {STAGES.map((stage) => (
            <div key={stage.id} className="py-3.5 first:pt-1 last:pb-1">
              <div className="text-sm font-bold text-amber-200">
                ด่านที่ {stage.number}: {stage.title}
              </div>
              <div className="text-xs text-stone-300 mt-1">{stage.shortControls}</div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-stone-950 hover:bg-amber-400 cursor-pointer"
          >
            เข้าใจแล้ว กลับไปสนุกต่อ
          </button>
        </div>
      </div>
    </div>
  );
};
