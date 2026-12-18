import type { SubtitleState } from '../data/types';
import { audioEngine } from './audio';

export interface VoiceSpeakOptions {
  speaker: string;
  text: string;
  pitch?: number;
  rate?: number;
  accentColor?: string;
  interrupt?: boolean;
  onPlayCount?: () => void;
}

class VoiceEngine {
  private enabled = true;
  private subtitleListener: ((sub: SubtitleState | null) => void) | null = null;
  private clearTimer: number | null = null;
  private subId = 0;
  private voices: SpeechSynthesisVoice[] = [];
  private lastSpokenAt = 0;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.loadVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => this.loadVoices());
    }
  }

  private loadVoices() {
    try {
      this.voices = window.speechSynthesis.getVoices() || [];
    } catch {
      this.voices = [];
    }
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) this.stop();
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setSubtitleListener(fn: ((sub: SubtitleState | null) => void) | null) {
    this.subtitleListener = fn;
  }

  public stop() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    if (this.clearTimer !== null) {
      window.clearTimeout(this.clearTimer);
      this.clearTimer = null;
    }
    this.subtitleListener?.(null);
  }

  private pickVoice(pitch: number): SpeechSynthesisVoice | null {
    if (this.voices.length === 0) return null;
    const en = this.voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const pool = en.length > 0 ? en : this.voices;
    if (pitch < 0.72) {
      return (
        pool.find((v) => /david|daniel|alex|fred|george|arthur|male/i.test(v.name)) ??
        pool[0]
      );
    }
    if (pitch > 1.2) {
      return (
        pool.find((v) => /samantha|victoria|zira|karen|google uk english/i.test(v.name)) ??
        pool[Math.min(1, pool.length - 1)]
      );
    }
    return pool[0];
  }

  public speak(opts: VoiceSpeakOptions) {
    const now = performance.now();
    if (!opts.interrupt && now - this.lastSpokenAt < 1100) {
      return;
    }
    this.lastSpokenAt = now;

    const pitch = opts.pitch ?? 1.0;
    const rate = opts.rate ?? 1.0;
    const id = ++this.subId;

    this.subtitleListener?.({
      speaker: opts.speaker,
      text: opts.text,
      accentColor: opts.accentColor ?? '#7cdb2e',
      id,
    });

    opts.onPlayCount?.();

    const durationMs = Math.max(2200, Math.min(6200, opts.text.length * 62));
    if (this.clearTimer !== null) {
      window.clearTimeout(this.clearTimer);
    }
    this.clearTimer = window.setTimeout(() => {
      if (this.subId === id) {
        this.subtitleListener?.(null);
      }
    }, durationMs);

    if (!this.enabled || audioEngine.isMuted()) return;

    audioEngine.playVoicePrefix(pitch);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (opts.interrupt) {
          window.speechSynthesis.cancel();
        }
        const utter = new SpeechSynthesisUtterance(opts.text);
        const voice = this.pickVoice(pitch);
        if (voice) utter.voice = voice;
        utter.pitch = Math.max(0.45, Math.min(1.65, pitch));
        utter.rate = Math.max(0.75, Math.min(1.45, rate));
        utter.volume = 0.92;
        window.speechSynthesis.speak(utter);
      } catch {
        // Subtitle still displays gracefully
      }
    }
  }
}

export const voiceEngine = new VoiceEngine();
