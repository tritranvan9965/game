import { AmbienceMode, StepKind } from '../engine/stealth';
import { SettingsState } from '../types/game';

export type { AmbienceMode, StepKind };

/**
 * Procedural Web Audio API sound engine for Ngọn Lửa Dưới Tro Tàn:
 * - Surface & stance footsteps (cộp cộp, guốc mộc, sỏi, vũng nước, sàn gỗ, rón rén, chạy)
 * - Gestures & stealth cues (Space nín thở, vào/ra bóng tối, đèn pin rọi, báo động)
 * - Interactions & UI (mở cửa, cửa khóa, phết hồ dán, kéo ròng rọc, gõ ám hiệu, tim đập, mở/đóng sổ tay)
 * - 16 distinct environmental soundscapes for Title Screen + all 15 Hanoi 1945 maps
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private bgmOsc1: OscillatorNode | null = null;
  private bgmOsc2: OscillatorNode | null = null;
  private bgmLoopTimer: number | null = null;
  private settings: SettingsState | null = null;
  private userUnlocked = false;
  private pendingBgmMode: 'night' | 'tense' | 'anthem' | null = null;
  private ambienceMode: AmbienceMode = 'quiet';
  private pendingAmbienceMode: AmbienceMode | null = null;
  private ambienceTimers: number[] = [];
  private ambienceSources: AudioScheduledSourceNode[] = [];
  private ambienceNodes: AudioNode[] = [];
  private ambienceLoopGain: GainNode | null = null;
  private ambienceBaseVol = 0.06;
  private waterGain: GainNode | null = null;
  private waterSource: AudioBufferSourceNode | null = null;

  private markDom(key: 'ambience' | 'lastSfx', value: string) {
    if (typeof document !== 'undefined' && document.body) {
      document.body.dataset[key] = value;
    }
  }

  public updateSettings(s: SettingsState) {
    const prevBgmEnabled = this.settings?.bgmEnabled ?? true;
    this.settings = s;
    if (this.bgmGain && this.ctx) {
      const target = s.bgmEnabled ? s.bgmVolume * 0.08 : 0;
      this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
    }
    if (this.ambienceLoopGain && this.ctx) {
      const target = s.bgmEnabled ? this.ambienceBaseVol * (s.bgmVolume ?? 0.45) : 0;
      this.ambienceLoopGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }
    if (!s.bgmEnabled) {
      this.stopBgm();
      this.stopAmbience();
      this.setWaterProximity(0);
    } else if (!prevBgmEnabled && this.ambienceMode !== 'quiet') {
      this.setAmbienceMode(this.ambienceMode);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || !this.userUnlocked) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.userUnlocked = true;
    this.ensureContext();
    if (this.pendingBgmMode && (this.settings?.bgmEnabled ?? true)) {
      const mode = this.pendingBgmMode;
      this.pendingBgmMode = null;
      this.startAmbientBgm(mode);
    }
    if (this.pendingAmbienceMode && (this.settings?.bgmEnabled ?? true)) {
      const mode = this.pendingAmbienceMode;
      this.pendingAmbienceMode = null;
      this.setAmbienceMode(mode);
    }
  }

  private getSfxGain(): number {
    if (!this.settings) return 0.75;
    return this.settings.sfxEnabled ? this.settings.sfxVolume : 0;
  }

  private getAmbienceGain(mult = 1): number {
    if (this.settings && !this.settings.bgmEnabled) return 0;
    return (this.settings?.bgmVolume ?? 0.45) * mult;
  }

  public playFootstep(kind: StepKind = 'player', scale = 1) {
    const sfxName =
      kind === 'player'
        ? 'step_walk'
        : (`step_${kind}` as
            | 'step_sprint'
            | 'step_sneak'
            | 'step_guard'
            | 'step_puddle'
            | 'step_gravel'
            | 'step_plank');
    const vol = this.getSfxGain() * Math.max(0, Math.min(1, scale));
    if (vol <= 0.01) return;
    this.markDom('lastSfx', sfxName);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (kind === 'gravel') {
      const dur = 0.075;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * (1 - i / len) * (i % 5 === 0 ? 1.3 : 0.75);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2150 + Math.random() * 450;
      filter.Q.value = 1.2;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'guard') {
      // Cộp cộp giày đinh
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(115 + (Math.random() - 0.5) * 14, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.085);
      gain.gain.setValueAtTime(0.24 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    } else if (kind === 'puddle') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.09);
      gain.gain.setValueAtTime(0.13 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    } else if (kind === 'plank') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(148 + (Math.random() - 0.5) * 18, now);
      osc.frequency.exponentialRampToValueAtTime(66, now + 0.075);
      gain.gain.setValueAtTime(0.1 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    } else if (kind === 'sneak') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115 + (Math.random() - 0.5) * 10, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.042);
      gain.gain.setValueAtTime(0.036 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    } else if (kind === 'sprint') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(195 + (Math.random() - 0.5) * 24, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.06);
      gain.gain.setValueAtTime(0.11 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    } else {
      // Guốc mộc khẽ
      osc.type = 'sine';
      osc.frequency.setValueAtTime(175 + (Math.random() - 0.5) * 20, now);
      osc.frequency.exponentialRampToValueAtTime(76, now + 0.045);
      gain.gain.setValueAtTime(0.065 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playGuardStepProximity(volume01: number) {
    if (volume01 <= 0.03) return;
    this.playFootstep('guard', volume01);
  }


  public playBreathHold(holding: boolean) {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', holding ? 'breath_in' : 'breath_out');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const dur = 0.14;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(holding ? 520 : 760, ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(holding ? 780 : 420, ctx.currentTime + dur);
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08 * vol, ctx.currentTime);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(ctx.currentTime);
  }

  public playShadowSlip(entering: boolean) {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', entering ? 'shadow_in' : 'shadow_out');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(entering ? 210 : 155, now);
    osc.frequency.exponentialRampToValueAtTime(entering ? 120 : 230, now + 0.12);
    gain.gain.setValueAtTime(0.045 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playDetectionTick(progress01: number) {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', 'detect_tick');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const freq = 340 + progress01 * 480;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime((0.06 + progress01 * 0.09) * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  public playDoorOpen() {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', 'door_open');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.linearRampToValueAtTime(240, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.24);
    gain.gain.setValueAtTime(0.12 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playLockedDoor() {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', 'door_locked');
    const ctx = this.ensureContext();
    if (!ctx) return;

    [0, 0.09].forEach((offset) => {
      const now = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.055);
      gain.gain.setValueAtTime(0.09 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    });
  }

  public playSaveChime() {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', 'save_chime');
    const ctx = this.ensureContext();
    if (!ctx) return;

    [392.0, 523.25].forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.09 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    });
  }

  public playItemPickup() {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', 'item_pickup');
    const ctx = this.ensureContext();
    if (!ctx) return;

    [523.25, 659.25].forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.09 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    });
  }

  public playPasteBrush() {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', 'paste_brush');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const dur = 0.09;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(1750, ctx.currentTime + dur);
    filter.Q.value = 1.1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11 * vol, ctx.currentTime);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(ctx.currentTime);
  }

  public playPulleyCreak(progress01 = 0.5) {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', 'pulley');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const base = 220 + Math.max(0, Math.min(1, progress01)) * 220;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base * 1.24, now + 0.14);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 850;
    filter.Q.value = 2.0;
    gain.gain.setValueAtTime(0.085 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playTabSwitch() {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', 'tab_switch');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.032);
    gain.gain.setValueAtTime(0.065 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playModalToggle(open: boolean) {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', open ? 'modal_open' : 'modal_close');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(open ? 280 : 380, now);
    osc.frequency.exponentialRampToValueAtTime(open ? 410 : 210, now + 0.08);
    gain.gain.setValueAtTime(0.07 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playUiClick() {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', 'ui_click');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.028);
    gain.gain.setValueAtTime(0.06 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  private playCricketChirp(intensity = 1) {
    const vol = this.getAmbienceGain(0.032 * intensity);
    if (vol <= 0.002) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const baseFreq = 3900 + Math.random() * 650;
    const pulses = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < pulses; i++) {
      const start = ctx.currentTime + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.062);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.07);
    }
  }

  private playWaterDrip() {
    const vol = this.getAmbienceGain(0.055);
    if (vol <= 0.002) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const f0 = 760 + Math.random() * 240;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.55, now + 0.065);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  private playBicycleBell() {
    const vol = this.getAmbienceGain(0.042);
    if (vol <= 0.002) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    [0, 0.09].forEach((offset, idx) => {
      const start = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 1580 : 1760, start);
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.18);
    });
  }

  private playAnvilClank() {
    const vol = this.getAmbienceGain(0.048);
    if (vol <= 0.002) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [740, 1185].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq + Math.random() * 40, now);
      gain.gain.setValueAtTime(vol * (i === 0 ? 1 : 0.55), now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    });
  }

  private playBannerSnap() {
    const vol = this.getAmbienceGain(0.05);
    if (vol <= 0.002) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const dur = 0.08;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 620;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(ctx.currentTime);
  }

  private playBootCadence() {
    const vol = this.getAmbienceGain(0.04);
    if (vol <= 0.002) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.08);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  private scheduleAccentLoop(minMs: number, maxMs: number, fn: () => void) {
    const schedule = () => {
      const delay = minMs + Math.random() * Math.max(50, maxMs - minMs);
      const id = window.setTimeout(() => {
        fn();
        schedule();
      }, delay);
      this.ambienceTimers.push(id);
    };
    schedule();
  }

  private startFilteredNoiseBed(opts: {
    filterType: BiquadFilterType;
    freq: number;
    q: number;
    gainBase: number;
    swellFreq: number;
    swellDepth: number;
    grit?: number;
    humHz?: number;
    humMix?: number;
  }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const dur = 3.2;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      const tNorm = i / bufSize;
      const swell = 1 - opts.swellDepth + opts.swellDepth * (0.5 + 0.5 * Math.sin(tNorm * Math.PI * 2 * opts.swellFreq));
      let sample = lastOut * 2.6 * swell;
      if (opts.grit && Math.random() < opts.grit) {
        sample += white * 0.28;
      }
      if (opts.humHz && opts.humMix) {
        sample += Math.sin((i / ctx.sampleRate) * Math.PI * 2 * opts.humHz) * opts.humMix;
      }
      data[i] = Math.max(-0.95, Math.min(0.95, sample));
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType;
    filter.frequency.value = opts.freq;
    filter.Q.value = opts.q;

    const gain = ctx.createGain();
    this.ambienceBaseVol = opts.gainBase;
    const target = this.getAmbienceGain(opts.gainBase);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(target, ctx.currentTime + 0.7);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.ambienceSources.push(src);
    this.ambienceNodes.push(filter, gain);
    this.ambienceLoopGain = gain;
  }

  public setAmbienceMode(mode: AmbienceMode) {
    this.ambienceMode = mode;
    this.markDom('ambience', mode);

    if (this.settings && !this.settings.bgmEnabled) {
      this.stopAmbience();
      return;
    }
    if (!this.userUnlocked) {
      this.pendingAmbienceMode = mode;
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopAmbience();
    if (mode === 'quiet') return;

    switch (mode) {
      case 'menu_crickets':
        this.startFilteredNoiseBed({ filterType: 'lowpass', freq: 340, q: 0.7, gainBase: 0.032, swellFreq: 2, swellDepth: 0.4 });
        this.playCricketChirp(1.0);
        this.scheduleAccentLoop(900, 2300, () => this.playCricketChirp(1.0));
        break;
      case 'attic_rain_lamp':
        this.startFilteredNoiseBed({ filterType: 'lowpass', freq: 480, q: 0.8, gainBase: 0.048, swellFreq: 2, swellDepth: 0.25, grit: 0.004, humHz: 55, humMix: 0.08 });
        this.scheduleAccentLoop(1800, 3600, () => this.playCricketChirp(0.45));
        break;
      case 'curfew_alley':
      case 'night':
        this.startFilteredNoiseBed({ filterType: 'bandpass', freq: 310, q: 1.4, gainBase: 0.052, swellFreq: 2, swellDepth: 0.55 });
        this.playCricketChirp(0.6);
        this.scheduleAccentLoop(1600, 3200, () => this.playCricketChirp(0.62));
        break;
      case 'drain_printshop':
        this.startFilteredNoiseBed({ filterType: 'lowpass', freq: 420, q: 1.1, gainBase: 0.048, swellFreq: 3, swellDepth: 0.3, humHz: 48, humMix: 0.12 });
        this.playWaterDrip();
        this.scheduleAccentLoop(1100, 2500, () => this.playWaterDrip());
        break;
      case 'theater_murmur':
        this.startFilteredNoiseBed({ filterType: 'bandpass', freq: 380, q: 0.9, gainBase: 0.06, swellFreq: 3, swellDepth: 0.35 });
        break;
      case 'boulevard_day':
        this.startFilteredNoiseBed({ filterType: 'bandpass', freq: 640, q: 0.7, gainBase: 0.055, swellFreq: 2, swellDepth: 0.35 });
        this.scheduleAccentLoop(2200, 4400, () => this.playBicycleBell());
        break;
      case 'foundry_forge':
        this.startFilteredNoiseBed({ filterType: 'lowpass', freq: 220, q: 0.9, gainBase: 0.09, swellFreq: 4, swellDepth: 0.32, humHz: 62, humMix: 0.22 });
        this.playAnvilClank();
        this.scheduleAccentLoop(1600, 3300, () => this.playAnvilClank());
        break;
      case 'market_bazaar':
      case 'crowd':
        this.startFilteredNoiseBed({ filterType: 'bandpass', freq: 620, q: 0.6, gainBase: 0.085, swellFreq: 4, swellDepth: 0.4 });
        this.scheduleAccentLoop(1400, 2800, () => this.playBannerSnap());
        break;
      case 'schoolyard_breeze':
        this.startFilteredNoiseBed({ filterType: 'highpass', freq: 720, q: 0.5, gainBase: 0.048, swellFreq: 2, swellDepth: 0.48 });
        this.scheduleAccentLoop(2400, 4500, () => this.playBicycleBell());
        break;
      case 'rally_tension':
        this.startFilteredNoiseBed({ filterType: 'bandpass', freq: 470, q: 0.75, gainBase: 0.085, swellFreq: 5, swellDepth: 0.35, humHz: 75, humMix: 0.14 });
        this.scheduleAccentLoop(900, 1400, () => this.playBootCadence());
        break;
      case 'uprising_dawn':
        this.startFilteredNoiseBed({ filterType: 'bandpass', freq: 580, q: 0.65, gainBase: 0.08, swellFreq: 3, swellDepth: 0.38 });
        this.playBannerSnap();
        this.scheduleAccentLoop(1200, 2400, () => this.playBannerSnap());
        break;
      case 'lake_march':
        this.startFilteredNoiseBed({ filterType: 'bandpass', freq: 500, q: 0.7, gainBase: 0.078, swellFreq: 3, swellDepth: 0.35 });
        this.playBootCadence();
        this.scheduleAccentLoop(540, 620, () => this.playBootCadence());
        break;
      case 'barricade_standoff':
        this.startFilteredNoiseBed({ filterType: 'lowpass', freq: 210, q: 1.2, gainBase: 0.085, swellFreq: 2, swellDepth: 0.25, humHz: 52, humMix: 0.26 });
        break;
      case 'palace_courtyard':
        this.startFilteredNoiseBed({ filterType: 'bandpass', freq: 560, q: 0.65, gainBase: 0.088, swellFreq: 3, swellDepth: 0.4 });
        this.playBannerSnap();
        this.scheduleAccentLoop(1100, 2200, () => this.playBannerSnap());
        break;
      case 'victory_lantern_night':
        this.startFilteredNoiseBed({ filterType: 'bandpass', freq: 460, q: 0.75, gainBase: 0.062, swellFreq: 2, swellDepth: 0.35 });
        this.playCricketChirp(0.7);
        this.scheduleAccentLoop(1600, 3200, () => this.playCricketChirp(0.7));
        break;
      case 'ba_dinh_solemn':
        this.startFilteredNoiseBed({ filterType: 'lowpass', freq: 620, q: 0.6, gainBase: 0.072, swellFreq: 2, swellDepth: 0.32, humHz: 146.83, humMix: 0.06 });
        this.scheduleAccentLoop(1800, 3400, () => this.playBannerSnap());
        break;
    }
  }

  public stopAmbience() {
    for (const id of this.ambienceTimers) {
      window.clearTimeout(id);
    }
    this.ambienceTimers = [];
    for (const src of this.ambienceSources) {
      try {
        src.stop();
      } catch {
        // ignore
      }
    }
    this.ambienceSources = [];
    for (const node of this.ambienceNodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.ambienceNodes = [];
    this.ambienceLoopGain = null;
  }

  /** Chuyển địa điểm: giở bản đồ, vài bước chân rồi một tiếng chốt khi đến nơi. */
  public playMapTravel(durationMs: number) {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playPaperRustle();
    this.markDom('lastSfx', 'map');

    const now = ctx.currentTime;
    const end = now + durationMs / 1000;
    const thud = (at: number, freq: number, peak: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, at);
      osc.frequency.exponentialRampToValueAtTime(freq / 2, at + 0.09);
      gain.gain.setValueAtTime(vol * peak, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.11);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.12);
    };
    for (let at = now + 0.14, i = 0; at < end - 0.1; at += 0.19, i++) thud(at, i % 2 ? 120 : 150, 0.5);

    const bell = ctx.createOscillator();
    const bellGain = ctx.createGain();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(740, end);
    bellGain.gain.setValueAtTime(vol * 0.35, end);
    bellGain.gain.exponentialRampToValueAtTime(0.001, end + 0.45);
    bell.connect(bellGain).connect(ctx.destination);
    bell.start(end);
    bell.stop(end + 0.5);
  }

  public playPaperRustle() {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', 'paper');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const bufferSize = Math.floor(ctx.sampleRate * 0.08);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;

    const gain = ctx.createGain();
    gain.gain.value = 0.14 * vol;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playKnock(light = false) {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', light ? 'knock_light' : 'knock_heavy');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(light ? 190 : 135, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
    gain.gain.setValueAtTime((light ? 0.14 : 0.28) * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playHeartbeat() {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', 'heartbeat');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const pulse = (offset: number, amp: number) => {
      const now = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(66, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.14);
      gain.gain.setValueAtTime(amp * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    };
    pulse(0, 0.26);
    pulse(0.16, 0.16);
  }

  public playWhisperBlip(pitchBase = 320) {
    if (this.settings && !this.settings.whisperEnabled) return;
    const vol = (this.settings?.whisperVolume ?? 0.65) * 0.07;
    if (vol <= 0.002) return;
    this.markDom('lastSfx', 'whisper');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchBase + (Math.random() - 0.5) * 45, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playStampSuccess() {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', 'stamp_success');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [293.66, 349.23, 440, 587.33];
    notes.forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.12 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  public playAlertCaught() {
    const vol = this.getSfxGain();
    if (vol <= 0.01) return;
    this.markDom('lastSfx', 'alert');
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(110, now + 0.35);
    gain.gain.setValueAtTime(0.18 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public startAmbientBgm(mode: 'night' | 'tense' | 'anthem') {
    if (this.settings && !this.settings.bgmEnabled) return;
    if (!this.userUnlocked) {
      this.pendingBgmMode = mode;
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopBgm();

    const gain = ctx.createGain();
    gain.gain.value = (this.settings?.bgmVolume ?? 0.45) * 0.06;
    gain.connect(ctx.destination);
    this.bgmGain = gain;

    const scale =
      mode === 'anthem'
        ? [261.63, 293.66, 329.63, 392.0, 440.0, 523.25]
        : mode === 'tense'
        ? [220.0, 261.63, 293.66, 329.63, 392.0]
        : [196.0, 220.0, 261.63, 293.66, 329.63];

    let step = 0;
    const playNote = () => {
      if (!this.ctx || !this.bgmGain || (this.settings && !this.settings.bgmEnabled)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      osc.type = mode === 'anthem' ? 'triangle' : 'sine';
      const freq = scale[step % scale.length];
      step += mode === 'anthem' ? 1 : 2;
      osc.frequency.setValueAtTime(freq, now);
      noteGain.gain.setValueAtTime(0.001, now);
      noteGain.gain.linearRampToValueAtTime(0.35, now + 0.35);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
      osc.connect(noteGain);
      noteGain.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 1.95);
    };

    playNote();
    this.bgmLoopTimer = window.setInterval(playNote, mode === 'anthem' ? 1400 : 2300);
  }

  public stopBgm() {
    if (this.bgmLoopTimer !== null) {
      clearInterval(this.bgmLoopTimer);
      this.bgmLoopTimer = null;
    }
    try {
      this.bgmOsc1?.stop();
      this.bgmOsc2?.stop();
    } catch {
      // ignore
    }
    this.bgmOsc1 = null;
    this.bgmOsc2 = null;
    this.bgmGain?.disconnect();
    this.bgmGain = null;
  }

  public setWaterProximity(volume01: number) {
    const clamped = Math.max(0, Math.min(1, volume01));
    const bgmOn = this.settings ? this.settings.bgmEnabled : true;
    if (!bgmOn || clamped <= 0.01) {
      if (this.waterGain && this.ctx) {
        this.waterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      }
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.waterSource || !this.waterGain) {
      const len = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        lp = lp * 0.94 + w * 0.06;
        const lfo = 0.55 + 0.45 * Math.sin((i / ctx.sampleRate) * 2.1 * Math.PI * 0.55);
        data[i] = lp * lfo * 1.9;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.9;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.waterSource = src;
      this.waterGain = gain;
    }

    const target = clamped * (this.settings?.bgmVolume ?? 0.45) * 0.34;
    this.waterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.2);
  }

  public playNpcStepProximity(volume01: number) {
    if (volume01 <= 0.04) return;
    const vol = this.getSfxGain() * Math.min(1, volume01) * 0.42;
    if (vol <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 105 + Math.random() * 26;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.055);
    gain.gain.setValueAtTime(vol * 0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playDistractClatter() {
    this.markDom('lastSfx', 'distract_clatter');
    const vol = this.getSfxGain();
    if (vol <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const strikes = [0, 0.07, 0.16, 0.27];
    strikes.forEach((delay, idx) => {
      const t = now + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const f = 540 - idx * 85 + Math.random() * 90;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.58, t + 0.09);
      const a = 0.2 * vol * Math.pow(0.76, idx);
      gain.gain.setValueAtTime(a, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1150;
      bp.Q.value = 2.4;
      osc.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public playCrowdMurmur(intensity = 0.45) {
    const vol = this.getAmbienceGain(intensity * 0.28);
    if (vol <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.65 + Math.random() * 0.45;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = (Math.random() * 2 - 1) * 0.7;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(280 + Math.random() * 220, now);
    bp.Q.value = 2.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.16);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }
}

export const soundEngine = new SoundEngine();
