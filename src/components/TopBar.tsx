import React from 'react';
import { Volume2, VolumeX, MessageSquare } from 'lucide-react';
import { GameScreen } from '../types/game';

interface TopBarProps {
  currentScreen: GameScreen;
  onNavigate: (screen: GameScreen) => void;
  onOpenGuide: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  volume: number;
  onVolumeChange: (value: number) => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentScreen,
  onNavigate,
  onOpenGuide,
  isMuted,
  onToggleMute,
  volume,
  onVolumeChange,
  voiceEnabled,
  onToggleVoice,
}) => {
  return (
    <header className="relative z-30 border-b border-amber-500/20 bg-[#0A0D16]/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('TITLE')}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-amber-100 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          เรือนไทย &amp; งานวัด 3D
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-300">
          <button
            type="button"
            onClick={() => onNavigate('TITLE')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-amber-200 cursor-pointer ${
              currentScreen === 'TITLE' ? 'text-amber-300 underline underline-offset-4' : ''
            }`}
          >
            หน้าแรก
          </button>
          <button
            type="button"
            onClick={() => onNavigate('MAP')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-amber-200 cursor-pointer ${
              currentScreen === 'MAP' ? 'text-amber-300 underline underline-offset-4' : ''
            }`}
          >
            เดินชมลานวัด 3 มิติ
          </button>
          <button
            type="button"
            onClick={onOpenGuide}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-amber-200 cursor-pointer"
          >
            วิธีเล่น
          </button>
          <button
            type="button"
            onClick={() => onNavigate('FINALE')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-amber-200 cursor-pointer ${
              currentScreen === 'FINALE' ? 'text-amber-300 underline underline-offset-4' : ''
            }`}
          >
            สรุปค่ำคืน
          </button>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleVoice}
            title={voiceEnabled ? 'ปิดเสียงโฆษกพากย์ไทย' : 'เปิดเสียงโฆษกพากย์ไทย'}
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              voiceEnabled && !isMuted
                ? 'border-amber-500/35 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                : 'border-stone-700 bg-stone-800/80 text-stone-400 hover:text-stone-200'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>{voiceEnabled ? 'เสียงโฆษก' : 'ปิดโฆษก'}</span>
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            aria-label="ระดับเสียง"
            className="hidden sm:block w-16 accent-amber-400 cursor-pointer"
          />

          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex items-center gap-2 rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs sm:text-sm font-medium text-amber-100 hover:bg-amber-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-rose-300" />
            ) : (
              <Volume2 className="h-4 w-4 text-amber-300" />
            )}
            <span>{isMuted ? 'ปิดเสียง' : 'เปิดเสียง'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
