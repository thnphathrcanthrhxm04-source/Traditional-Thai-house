export type SpeechRole = 'announcer' | 'vendor' | 'villager';

export interface SpeechMessage {
  speaker: string;
  role: SpeechRole;
  text: string;
  seq: number;
}

type AnnounceListener = (msg: SpeechMessage) => void;

interface ChatterEntry {
  speaker: string;
  role: SpeechRole;
  text: string;
  pitch?: number;
  rate?: number;
}

class FairSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmInterval: number | null = null;
  private isMuted = false;
  private volume = 0.7;
  private voiceEnabled = true;
  private bgmEnabled = true;
  private announceListener: AnnounceListener | null = null;
  private stepIndex = 0;
  private chatterInterval: number | null = null;
  private lastSpeechTime = 0;
  private msgSeq = 1;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private chatterCursor = 0;

  // Thai pentatonic scale (C4, D4, E4, G4, A4, C5, D5, E5) in Hz
  private readonly pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
  private readonly melodyPattern = [0, 2, 3, 4, 5, 4, 3, 2, 3, 4, 5, 7, 5, 4, 2, 1];

  private readonly ambientChatterQueue: ChatterEntry[] = [
    {
      speaker: 'โฆษกเสียงตามสาย',
      role: 'announcer',
      text: 'ประกาศจากกองอำนวยการงานวัดครับพี่น้อง คืนนี้มีจุดพลุฉลองบนท้องฟ้าและรำวงย้อนยุคตลอดคืนจ้า!',
      pitch: 1.0,
      rate: 1.04,
    },
    {
      speaker: 'ป้าน้อย (ร้านขนมครก)',
      role: 'vendor',
      text: 'เร่เข้ามาจ้า ขนมครกใบเตยร้อนๆ หน้ากะทิสดหอมหวานมัน แคะใหม่จากเตาเลยจ้า!',
      pitch: 1.16,
      rate: 1.06,
    },
    {
      speaker: 'ชาวบ้าน (น้าสมหมาย)',
      role: 'villager',
      text: 'โห คนแน่นลานวัดเลยคืนนี้ แสงไฟประดับอุโบสถกับเจดีย์ทองสวยอลังการจริงๆ!',
      pitch: 0.92,
      rate: 1.02,
    },
    {
      speaker: 'พี่บอย (รถเข็นสายไหม)',
      role: 'vendor',
      text: 'สายไหมสีพาสเทลนุ่มๆ กับน้ำอัดลมโบราณใส่น้ำแข็งเย็นชื่นใจ ไม้ละยี่สิบบาทจ้า!',
      pitch: 1.05,
      rate: 1.1,
    },
    {
      speaker: 'ชาวบ้าน (น้องมิ้นท์)',
      role: 'villager',
      text: 'พี่ๆ ไปขึ้นชิงช้าสวรรค์ชมวิวกันเถอะ เห็นเขาบอกว่าข้างบนเห็นพลุชัดแจ๋วเลยนะ!',
      pitch: 1.2,
      rate: 1.06,
    },
    {
      speaker: 'เจ๊แดง (ซุ้มไก่ย่างส้มตำ)',
      role: 'vendor',
      text: 'ไก่ย่างร้อนๆ ส้มตำปลาร้านัวๆ ลูกชิ้นปิ้งน้ำจิ้มมะขามรสเด็ด เชิญแวะชิมทางนี้เลยจ้า!',
      pitch: 1.12,
      rate: 1.08,
    },
    {
      speaker: 'โฆษกเสียงตามสาย',
      role: 'announcer',
      text: 'เชิญร่วมสนุกตามซุ้มยิงปืนจุกน้ำปลา ปาโป่ง ตักไข่ และท้าประลองความกล้าที่บ้านผีสิงเรือนไทยได้นะจ๊ะ!',
      pitch: 1.0,
      rate: 1.05,
    },
    {
      speaker: 'ลุงมิ่ง (ร้านน้ำแข็งไส)',
      role: 'vendor',
      text: 'น้ำแข็งไสน้ำแดงใส่นมข้นหวานเย็นเจี๊ยบ โคมลอยมงคลก็มีขายนะหลานเอ๊ย แวะมาคุยกันได้!',
      pitch: 0.95,
      rate: 1.0,
    },
    {
      speaker: 'ชาวบ้าน (พี่เอก)',
      role: 'villager',
      text: 'เมื่อกี้ลองเข้าบ้านผีสิงเรือนไทยมา ผีนางรำโผล่มาตกใจแทบแย่ แต่สนุกสุดๆ ไปเลย!',
      pitch: 0.96,
      rate: 1.05,
    },
  ];

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const refreshVoices = () => {
        try {
          this.cachedVoices = window.speechSynthesis.getVoices();
        } catch {
          this.cachedVoices = [];
        }
      };
      refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    }
  }

  public setAnnounceListener(listener: AnnounceListener | null) {
    this.announceListener = listener;
  }

  public getState() {
    return {
      isMuted: this.isMuted,
      volume: this.volume,
      voiceEnabled: this.voiceEnabled,
      bgmEnabled: this.bgmEnabled,
    };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        this.cachedVoices = window.speechSynthesis.getVoices();
      } catch {
        // Ignore
      }
    }
    if (this.bgmEnabled && !this.bgmInterval) {
      this.startBGM();
    }
    if (!this.chatterInterval) {
      this.startCrowdChatter();
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  public setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public setBgmEnabled(enabled: boolean) {
    this.bgmEnabled = enabled;
    if (enabled) {
      this.startBGM();
    } else {
      this.stopBGM();
    }
  }

  public playPaChime() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.32);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.34);
    });
  }

  private getPreferredThaiVoice(): SpeechSynthesisVoice | undefined {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
    if (this.cachedVoices.length === 0) {
      this.cachedVoices = window.speechSynthesis.getVoices();
    }
    return (
      this.cachedVoices.find((v) => v.lang.toLowerCase() === 'th-th') ||
      this.cachedVoices.find((v) => v.lang.toLowerCase().startsWith('th')) ||
      this.cachedVoices.find((v) => v.name.toLowerCase().includes('thai'))
    );
  }

  public speak(
    text: string,
    options?: {
      speaker?: string;
      role?: SpeechRole;
      interrupt?: boolean;
      rate?: number;
      pitch?: number;
      chime?: boolean;
    }
  ) {
    const speaker = options?.speaker ?? 'โฆษกงานวัด';
    const role: SpeechRole = options?.role ?? 'announcer';

    if (this.announceListener) {
      this.announceListener({
        speaker,
        role,
        text,
        seq: this.msgSeq++,
      });
    }
    if (this.isMuted || !this.voiceEnabled) return;

    if (options?.chime) {
      this.playPaChime();
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      const synth = window.speechSynthesis;
      if (options?.interrupt !== false) {
        synth.cancel();
      }
      this.lastSpeechTime = Date.now();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'th-TH';
      utter.rate = options?.rate ?? (role === 'vendor' ? 1.07 : 1.04);
      utter.pitch = options?.pitch ?? (role === 'vendor' ? 1.08 : 1.02);
      utter.volume = Math.min(1, this.volume * 0.96);

      const thaiVoice = this.getPreferredThaiVoice();
      if (thaiVoice) {
        utter.voice = thaiVoice;
      }
      synth.speak(utter);
    } catch {
      // Speech synthesis may be unavailable in restricted sandboxes
    }
  }

  public triggerNextChatterNow() {
    const entry = this.ambientChatterQueue[this.chatterCursor % this.ambientChatterQueue.length];
    this.chatterCursor += 1;
    this.speak(entry.text, {
      speaker: entry.speaker,
      role: entry.role,
      interrupt: true,
      pitch: entry.pitch,
      rate: entry.rate,
      chime: entry.role === 'announcer',
    });
  }

  public startCrowdChatter() {
    if (typeof window === 'undefined' || this.chatterInterval !== null) return;
    this.chatterInterval = window.setInterval(() => {
      if (this.isMuted || !this.voiceEnabled) return;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        if (window.speechSynthesis.speaking || Date.now() - this.lastSpeechTime < 7200) {
          return;
        }
      }
      const entry = this.ambientChatterQueue[this.chatterCursor % this.ambientChatterQueue.length];
      this.chatterCursor += 1;
      this.speak(entry.text, {
        speaker: entry.speaker,
        role: entry.role,
        interrupt: false,
        rate: entry.rate ?? 1.04,
        pitch: entry.pitch ?? 1.02,
        chime: entry.role === 'announcer',
      });
    }, 8500);
  }

  public playCrowdCheer() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const t = now + i * 0.055;
      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 0.08);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100 + Math.random() * 650;
      filter.Q.value = 1.2;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(t);
    }
  }

  public startBGM() {
    if (typeof window === 'undefined' || this.bgmInterval !== null || !this.bgmEnabled) return;
    this.ensureContext();
    this.bgmInterval = window.setInterval(() => {
      if (this.isMuted || !this.bgmEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx || !this.masterGain || ctx.state !== 'running') return;

      const idx = this.stepIndex % this.melodyPattern.length;
      const noteFreq = this.pentatonic[this.melodyPattern[idx]];
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(noteFreq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.05, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.3);

      if (this.stepIndex % 2 === 0) {
        const drumOsc = ctx.createOscillator();
        const drumGain = ctx.createGain();
        const accent = this.stepIndex % 4 === 0;
        drumOsc.type = 'sine';
        drumOsc.frequency.setValueAtTime(accent ? 115 : 155, now);
        drumOsc.frequency.exponentialRampToValueAtTime(accent ? 52 : 78, now + 0.12);
        drumGain.gain.setValueAtTime(accent ? 0.055 : 0.03, now);
        drumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        drumOsc.connect(drumGain);
        drumGain.connect(this.masterGain);
        drumOsc.start(now);
        drumOsc.stop(now + 0.15);
      }

      if (this.stepIndex % 8 === 0) {
        const murmur = ctx.createBufferSource();
        murmur.buffer = this.createNoiseBuffer(ctx, 1.4);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 460;
        filter.Q.value = 0.7;
        const mGain = ctx.createGain();
        mGain.gain.setValueAtTime(0.001, now);
        mGain.gain.linearRampToValueAtTime(0.016, now + 0.5);
        mGain.gain.linearRampToValueAtTime(0.001, now + 1.4);
        murmur.connect(filter);
        filter.connect(mGain);
        mGain.connect(this.masterGain);
        murmur.start(now);
      }

      this.stepIndex++;
    }, 340);
  }

  public stopBGM() {
    if (this.bgmInterval !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
    if (this.chatterInterval !== null && typeof window !== 'undefined') {
      window.clearInterval(this.chatterInterval);
      this.chatterInterval = null;
    }
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public playClick() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.045);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playCorkPop() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playBottleClink() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [1380, 1960, 2420].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.015);
      gain.gain.setValueAtTime(0.14, now + idx * 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.015);
      osc.stop(now + 0.26);
    });
  }

  public playDartThrow() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.12);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 0.1);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  public playBalloonPop() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.09);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(600, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);

    const osc = ctx.createOscillator();
    const ogain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.06);
    ogain.gain.setValueAtTime(0.28, now);
    ogain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(ogain);
    ogain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playWaterDip() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.12);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playEggCatch() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.2, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.2);
    });
  }

  public playPaperTear() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.22);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.Q.value = 1.5;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  public playBeatTick(accent = false) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 220 : 165, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.09);
    gain.gain.setValueAtTime(accent ? 0.18 : 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playSackHop(good: boolean) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = good ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(good ? 210 : 120, now);
    osc.frequency.exponentialRampToValueAtTime(good ? 410 : 75, now + 0.13);
    gain.gain.setValueAtTime(good ? 0.24 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playWoodCreak() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.linearRampToValueAtTime(84, now + 0.28);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playGhostSpook() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.45);

    lfo.frequency.value = 14;
    lfoGain.gain.value = 28;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc.connect(gain);
    gain.connect(this.masterGain);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.5);
    osc.stop(now + 0.5);
  }

  public playCharmWard() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [880, 1318.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.03);
      gain.gain.setValueAtTime(0.22, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.03);
      osc.stop(now + 0.38);
    });
  }

  public playWheelCreak() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.linearRampToValueAtTime(135, now + 0.25);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playCameraClick() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.06);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    noise.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);

    const chime = ctx.createOscillator();
    const cgain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(1046.5, now + 0.05);
    cgain.gain.setValueAtTime(0.18, now + 0.05);
    cgain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    chime.connect(cgain);
    cgain.connect(this.masterGain);
    chime.start(now + 0.05);
    chime.stop(now + 0.35);
  }

  public playMiss() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.18);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playCountdown(isStart = false) {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isStart ? 880 : 440, now);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isStart ? 0.35 : 0.15));
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (isStart ? 0.36 : 0.16));
  }

  public playFanfare() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [392.0, 523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.22, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.36);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.38);
    });
  }
}

export const soundEngine = new FairSoundEngine();
