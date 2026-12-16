import { RingtoneOption } from '../types';

export const BUILT_IN_RINGTONES: RingtoneOption[] = [
  {
    id: 'digital',
    name: 'Loud Digital Alarm',
    url: 'https://assets.syncrozz.com/ring_tone/alarm/Alarm%20Jam%20Loceng%20Digital.mp3',
    description: 'Classic loud digital alarm clock ringing',
    category: 'Classic',
  },
  {
    id: 'siren',
    name: 'Emergency Siren Alarm',
    url: 'https://assets.syncrozz.com/ring_tone/alarm/Alarm%20Emergency%201.mp3',
    description: 'High-pitched emergency warning siren',
    category: 'Emergency',
  },
  {
    id: 'buzzer',
    name: 'Electric Clock Buzzer',
    url: 'https://assets.syncrozz.com/ring_tone/alarm/Alarm%20Buzzer%20BioHazard.mp3',
    description: 'Sharp loud electric clock buzzer',
    category: 'Classic',
  },
  {
    id: 'twin-bell',
    name: 'Classic Twin Bell',
    url: 'https://assets.syncrozz.com/ring_tone/alarm/Alarm%20Jam%20Loceng%20Style%20Lama.mp3',
    description: 'Loud ringing twin alarm bell hammer',
    category: 'Classic',
  },
  {
    id: 'facility-emergency',
    name: 'Facility Emergency',
    url: 'https://assets.syncrozz.com/ring_tone/alarm/Alarm%20Facility%20Emergency.wav',
    description: 'Facility level alarm warning tone',
    category: 'Emergency',
  },
  {
    id: 'cyber-alert',
    name: 'Cyber Alert',
    url: 'https://assets.syncrozz.com/ring_tone/alarm/Alarm%20Cyber%20Alert.mp3',
    description: 'Futuristic electronic cyber alert',
    category: 'Alert',
  },
  {
    id: 'robot-siren',
    name: 'Robot Siren',
    url: 'https://assets.syncrozz.com/ring_tone/alarm/Alarm%20Robot%20Siren.mp3',
    description: 'Oscillating robot siren alert',
    category: 'Alert',
  },
  {
    id: 'nuclear-alert',
    name: 'Nuclear Alert',
    url: 'https://assets.syncrozz.com/ring_tone/alarm/Alarm%20Nuclear%20Alert%20Hazard.mp3',
    description: 'Urgent nuclear hazard warning siren',
    category: 'Emergency',
  },
  {
    id: 'timer-complete',
    name: 'Timer Complete',
    url: 'https://assets.syncrozz.com/ring_tone/alarm/Alarm%20Timer%20Time%20untuk%20Stop.wav',
    description: 'Notification signal for timer completion',
    category: 'Alert',
  },
];

/**
 * Generates a 16-bit 44.1kHz ultra-low-amplitude (-84dB) WAV PCM audio buffer.
 * Visually/acoustically silent to humans, while non-zero samples prevent mobile
 * browsers (Android Chrome / iOS Safari) from optimizing away digital-zero silence
 * and suspending the tab audio session when the screen dims.
 */
function writeWavHeader(view: DataView, dataSize: number, sampleRate: number, numChannels = 1, bitsPerSample = 16) {
  const bytesPerSample = bitsPerSample / 8;
  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);
}

/**
 * Generates a 16-bit 44.1kHz sub-audible 15Hz WAV PCM carrier blob.
 */
function createSilentWavBlobUrl(): string {
  try {
    const sampleRate = 44100;
    const duration = 5;
    const totalSamples = sampleRate * duration;
    const dataSize = totalSamples * 2;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);
    writeWavHeader(view, dataSize, sampleRate);

    for (let i = 0; i < totalSamples; i++) {
      const sample = Math.round(Math.sin((2 * Math.PI * 15 * i) / sampleRate) * 24);
      view.setInt16(44 + i * 2, sample, true);
    }

    const blob = new Blob([buffer], { type: 'audio/wav' });
    return URL.createObjectURL(blob);
  } catch (e) {
    console.warn('Failed to build silent wav blob:', e);
    return 'data:audio/wav;base64,UklGRjIAAABXQVZFZm10IBIAAAABAAEAQB8AAEAfAAABAAgAAABmYWN0BAAAAAAAAABkYXRhAAAAAA==';
  }
}

const TRACK_SAMPLE_RATE = 16000;
let cachedCarrier10s: Uint8Array<ArrayBuffer> | null = null;
let cachedCarrier1s: Uint8Array<ArrayBuffer> | null = null;
let cachedSynthAlarm2s: Uint8Array<ArrayBuffer> | null = null;

function createCarrierPcmChunk(seconds: number): Uint8Array<ArrayBuffer> {
  const totalSamples = TRACK_SAMPLE_RATE * seconds;
  const buf = new ArrayBuffer(totalSamples * 2);
  const view = new DataView(buf);
  // 18Hz sub-bass at amplitude 32 (-60dB): inaudible to humans/phone speakers,
  // strictly non-zero in OS 16-bit mixer, zero-crossing at every 1s boundary.
  for (let i = 0; i < totalSamples; i++) {
    const sample = Math.round(Math.sin((2 * Math.PI * 18 * i) / TRACK_SAMPLE_RATE) * 32);
    view.setInt16(i * 2, sample, true);
  }
  return new Uint8Array(buf);
}

function getCarrier10sChunk(): Uint8Array<ArrayBuffer> {
  if (!cachedCarrier10s) cachedCarrier10s = createCarrierPcmChunk(10);
  return cachedCarrier10s;
}

function getCarrier1sChunk(): Uint8Array<ArrayBuffer> {
  if (!cachedCarrier1s) cachedCarrier1s = createCarrierPcmChunk(1);
  return cachedCarrier1s;
}

function getSynthAlarm2sChunk(): Uint8Array<ArrayBuffer> {
  if (cachedSynthAlarm2s) return cachedSynthAlarm2s;
  const seconds = 2;
  const totalSamples = TRACK_SAMPLE_RATE * seconds;
  const buf = new ArrayBuffer(totalSamples * 2);
  const view = new DataView(buf);
  const pulses = [
    [0.0, 0.11],
    [0.16, 0.27],
    [0.32, 0.43],
    [0.48, 0.59],
    [1.0, 1.11],
    [1.16, 1.27],
    [1.32, 1.43],
    [1.48, 1.59],
  ];

  for (let i = 0; i < totalSamples; i++) {
    const t = i / TRACK_SAMPLE_RATE;
    let val = 0;
    for (let p = 0; p < pulses.length; p++) {
      const start = pulses[p][0];
      const end = pulses[p][1];
      if (t >= start && t < end) {
        const dt = t - start;
        const dur = end - start;
        const fade = Math.min(1, dt / 0.005, (dur - dt) / 0.005);
        const tone =
          0.6 * Math.sin(2 * Math.PI * 1760 * t) +
          0.35 * Math.sin(2 * Math.PI * 880 * t) +
          0.25 * Math.sin(2 * Math.PI * 2640 * t);
        val = Math.max(-1, Math.min(1, tone)) * 27000 * fade;
        break;
      }
    }
    view.setInt16(i * 2, Math.round(val), true);
  }
  cachedSynthAlarm2s = new Uint8Array(buf);
  return cachedSynthAlarm2s;
}

function createDecodedAlarmPcmChunk(decodedBuffer: AudioBuffer): { chunk: Uint8Array<ArrayBuffer>; seconds: number } {
  const maxSeconds = Math.min(10, Math.max(1, decodedBuffer.duration));
  const totalSamples = Math.max(TRACK_SAMPLE_RATE, Math.floor(maxSeconds * TRACK_SAMPLE_RATE));
  const buf = new ArrayBuffer(totalSamples * 2);
  const view = new DataView(buf);
  const srcRate = decodedBuffer.sampleRate;
  const numChannels = Math.max(1, decodedBuffer.numberOfChannels);
  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(decodedBuffer.getChannelData(c));
  }

  let peak = 0;
  const mono = new Float32Array(totalSamples);
  for (let i = 0; i < totalSamples; i++) {
    const srcIdx = Math.min(decodedBuffer.length - 1, Math.floor((i * srcRate) / TRACK_SAMPLE_RATE));
    let sum = 0;
    for (let c = 0; c < numChannels; c++) {
      sum += channels[c][srcIdx] || 0;
    }
    const avg = sum / numChannels;
    mono[i] = avg;
    const abs = Math.abs(avg);
    if (abs > peak) peak = abs;
  }

  const norm = peak > 0.01 ? Math.min(3.5, 0.9 / peak) : 1;
  for (let i = 0; i < totalSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, mono[i] * norm));
    view.setInt16(i * 2, Math.round(clamped * 30000), true);
  }

  return { chunk: new Uint8Array(buf), seconds: totalSamples / TRACK_SAMPLE_RATE };
}

interface CountdownAlarmTrack {
  url: string;
  pureAlarmUrl: string;
  carrierSeconds: number;
  totalSeconds: number;
}

/**
 * Builds a single continuous WAV Blob containing [carrierSeconds of sub-audible 18Hz]
 * followed immediately by [180s of loud alarm] using virtual Blob slice references (~350KB RAM).
 * Because the alarm is baked into the already-playing <audio> stream, mobile OSes play
 * the alarm automatically at expiry even if JS/Workers/AudioContext are frozen while locked.
 */
function buildCountdownAlarmTrack(
  carrierSeconds: number,
  decodedBuffer?: AudioBuffer
): CountdownAlarmTrack | null {
  if (typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return null;
  }
  try {
    const safeCarrierSecs = Math.max(1, Math.floor(carrierSeconds));
    const tens = Math.floor(safeCarrierSecs / 10);
    const ones = safeCarrierSecs % 10;

    const alarmInfo = decodedBuffer
      ? createDecodedAlarmPcmChunk(decodedBuffer)
      : { chunk: getSynthAlarm2sChunk(), seconds: 2 };

    const targetAlarmSecs = 180;
    const alarmRepeats = Math.max(1, Math.ceil(targetAlarmSecs / alarmInfo.seconds));
    const actualAlarmSecs = alarmRepeats * alarmInfo.seconds;

    const c10 = getCarrier10sChunk();
    const c1 = getCarrier1sChunk();

    const carrierBytes = safeCarrierSecs * TRACK_SAMPLE_RATE * 2;
    const alarmBytes = alarmRepeats * alarmInfo.chunk.byteLength;
    const totalDataSize = carrierBytes + alarmBytes;

    const headerBuf = new ArrayBuffer(44);
    writeWavHeader(new DataView(headerBuf), totalDataSize, TRACK_SAMPLE_RATE);

    const parts: BlobPart[] = [new Uint8Array(headerBuf)];
    for (let i = 0; i < tens; i++) parts.push(c10);
    for (let i = 0; i < ones; i++) parts.push(c1);
    for (let i = 0; i < alarmRepeats; i++) parts.push(alarmInfo.chunk);

    const trackBlob = new Blob(parts, { type: 'audio/wav' });
    const url = URL.createObjectURL(trackBlob);

    const pureHeaderBuf = new ArrayBuffer(44);
    writeWavHeader(new DataView(pureHeaderBuf), alarmInfo.chunk.byteLength, TRACK_SAMPLE_RATE);
    const pureBlob = new Blob([new Uint8Array(pureHeaderBuf), alarmInfo.chunk], { type: 'audio/wav' });
    const pureAlarmUrl = URL.createObjectURL(pureBlob);

    return {
      url,
      pureAlarmUrl,
      carrierSeconds: safeCarrierSecs,
      totalSeconds: safeCarrierSecs + actualAlarmSecs,
    };
  } catch (err) {
    console.warn('Countdown track build fallback:', err);
    return null;
  }
}

export interface PlayAlarmOptions {
  vibrate?: boolean;
}

class SoundEngine {
  private silentWavUrl: string = '';
  private activeTrackUrl: string | null = null;
  private activePureAlarmUrl: string | null = null;
  private activeTrackCarrierSeconds = 0;
  private activeTrackTotalSeconds = 0;
  private activeTrackArmedAt = 0;
  private keepAliveAudio: HTMLAudioElement | null = null;
  private alarmAudio: HTMLAudioElement | null = null;
  private preloadedUrl: string | null = null;
  private alarmAudioBlessed = false;
  private alarmAudioBlessingInFlight = false;
  private alarmAudioNeedsRetry = false;
  private audioContext: AudioContext | null = null;
  private audioContextUnlocked = false;
  private keepAliveSource: AudioBufferSourceNode | null = null;
  private keepAliveGain: GainNode | null = null;
  private decodedBuffers = new Map<string, AudioBuffer>();
  private synthAlarmBuffer: AudioBuffer | null = null;
  private scheduledAlarmSource: AudioBufferSourceNode | null = null;
  private scheduledAlarmGain: GainNode | null = null;
  private decodedAlarmSource: AudioBufferSourceNode | null = null;
  private decodedAlarmGain: GainNode | null = null;
  private fallbackLoopSource: AudioBufferSourceNode | null = null;
  private fallbackLoopGain: GainNode | null = null;
  private fallbackOscInterval: number | null = null;
  private vibrationInterval: number | null = null;
  private onStopAction: (() => void) | null = null;
  private onExpiredAction: (() => void) | null = null;
  private targetEndTime: number | null = null;
  private isArmed = false;
  private isAlarmPlaying = false;
  private lastAlarmVolume = 0.8;
  private lastAlarmVibrate = true;
  private lastAlarmUrl = '';
  private lastMediaSessionLabel = '';

  constructor() {
    if (typeof window !== 'undefined') {
      this.silentWavUrl = createSilentWavBlobUrl();
    }
  }

  public setStopHandler(callback: (() => void) | null) {
    this.onStopAction = callback;
  }

  public isPlayingAlarm(): boolean {
    return this.isAlarmPlaying;
  }

  private ensureAudioContext(): AudioContext | null {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx && (!this.audioContext || this.audioContext.state === 'closed')) {
        this.audioContext = new AudioCtx();
      }
      return this.audioContext;
    } catch (e) {
      console.warn('AudioContext init note:', e);
      return null;
    }
  }

  private isAudioContextRunning(): boolean {
    return Boolean(this.audioContext && this.audioContext.state === 'running');
  }

  /**
   * Unlocks AudioContext AND blesses the alarm HTMLAudioElement inside a user gesture
   * so mobile browsers (iOS Safari / Android Chrome) allow async playback when the timer ends.
   */
  public unlockAudio() {
    const ctx = this.ensureAudioContext();
    if (ctx) {
      if ((ctx.state as string) !== 'running') {
        ctx.resume().catch(() => {});
      }
      if (!this.audioContextUnlocked) {
        try {
          const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          src.connect(ctx.destination);
          src.start(0);
          this.audioContextUnlocked = true;
        } catch {}
      }
    }

    // Bless alarmAudio HTMLAudioElement synchronously using instant local silentWavUrl (zero network delay)
    if (
      typeof Audio !== 'undefined' &&
      !this.alarmAudioBlessed &&
      !this.alarmAudioBlessingInFlight &&
      !this.isAlarmPlaying
    ) {
      try {
        if (!this.alarmAudio) {
          this.alarmAudio = new Audio();
        }
        this.alarmAudio.setAttribute('playsinline', '');
        this.alarmAudio.setAttribute('webkit-playsinline', '');
        this.alarmAudio.preload = 'auto';
        this.alarmAudio.loop = true;

        const prevPreloaded = this.preloadedUrl;
        if (this.silentWavUrl) {
          this.alarmAudio.src = this.silentWavUrl;
        }

        if (this.alarmAudio.src) {
          this.alarmAudioBlessingInFlight = true;
          this.alarmAudio.muted = true;
          const p = this.alarmAudio.play();
          if (p !== undefined) {
            p.then(() => {
              this.alarmAudioBlessed = true;
              this.alarmAudioBlessingInFlight = false;
              if (!this.isAlarmPlaying && this.alarmAudio) {
                try {
                  this.alarmAudio.pause();
                  this.alarmAudio.currentTime = 0;
                } catch {}
                this.alarmAudio.muted = false;
                if (prevPreloaded) {
                  this.alarmAudio.src = prevPreloaded;
                  this.alarmAudio.load();
                }
              }
            }).catch(() => {
              this.alarmAudioBlessingInFlight = false;
              if (!this.isAlarmPlaying && this.alarmAudio) {
                this.alarmAudio.muted = false;
                if (prevPreloaded) {
                  this.alarmAudio.src = prevPreloaded;
                }
              }
            });
          } else {
            this.alarmAudioBlessed = true;
            this.alarmAudioBlessingInFlight = false;
          }
        }
      } catch {
        this.alarmAudioBlessingInFlight = false;
      }
    }
  }

  public resumeAudioIfNeeded() {
    if (this.audioContext && this.audioContext.state !== 'closed' && (this.audioContext.state as string) !== 'running') {
      this.audioContext
        .resume()
        .then(() => {
          if (this.isAlarmPlaying && !this.fallbackLoopSource && this.fallbackOscInterval === null) {
            this.startFallbackBeep(this.lastAlarmVolume);
          }
          if (this.isAlarmPlaying && this.alarmAudioNeedsRetry && !this.decodedAlarmSource) {
            this.tryPlayDecodedBuffer(this.lastAlarmUrl, this.lastAlarmVolume);
          }
        })
        .catch(() => {});
    }

    if (this.isArmed && this.keepAliveAudio && this.keepAliveAudio.paused) {
      if (this.activeTrackArmedAt > 0 && this.activeTrackCarrierSeconds > 0) {
        try {
          const elapsedSecs = Math.max(0, (Date.now() - this.activeTrackArmedAt) / 1000);
          this.keepAliveAudio.currentTime = Math.min(
            Math.max(0, this.activeTrackCarrierSeconds - 0.1),
            elapsedSecs
          );
        } catch {}
      }
      this.keepAliveAudio.play().catch(() => {});
    }

    if (this.isAlarmPlaying) {
      if (this.alarmAudio && (this.alarmAudio.paused || this.alarmAudioNeedsRetry)) {
        this.alarmAudio.muted = false;
        this.alarmAudio.loop = true;
        this.alarmAudio.volume = Math.max(0.05, Math.min(1, this.lastAlarmVolume));
        const p = this.alarmAudio.play();
        if (p !== undefined) {
          p.then(() => {
            this.alarmAudioNeedsRetry = false;
            this.stopDecodedBufferAlarm();
            if (typeof document === 'undefined' || document.visibilityState === 'visible') {
              this.disarmKeepAlive();
            }
          }).catch(() => {
            this.alarmAudioNeedsRetry = true;
          });
        }
      }

      if (!this.fallbackLoopSource && this.fallbackOscInterval === null) {
        this.startFallbackBeep(this.lastAlarmVolume);
      }

      if (this.lastAlarmVibrate && this.vibrationInterval === null) {
        this.startVibrationLoop([800, 300, 800, 300, 800, 300, 800]);
      }
    }
  }

  /**
   * Helper to resolve audio URL from ringtoneId or customDataUrl
   */
  public getAudioUrl(ringtoneId: string, customDataUrl?: string): string {
    if (ringtoneId === 'custom' && customDataUrl) {
      return customDataUrl;
    }
    const found = BUILT_IN_RINGTONES.find((r) => r.id === ringtoneId);
    if (found) {
      return found.url;
    }
    return BUILT_IN_RINGTONES[0].url;
  }

  private getOrCreateSynthAlarmBuffer(ctx: AudioContext): AudioBuffer | null {
    if (this.synthAlarmBuffer && this.synthAlarmBuffer.sampleRate === ctx.sampleRate) {
      return this.synthAlarmBuffer;
    }
    try {
      const sampleRate = ctx.sampleRate;
      const duration = 0.65;
      const totalSamples = Math.floor(sampleRate * duration);
      const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate;
        let sample = 0;
        if (t >= 0 && t < 0.13) {
          const env = Math.max(0, 1 - t / 0.13);
          const sq = Math.sin(2 * Math.PI * 880 * t) >= 0 ? 1 : -1;
          sample = sq * 0.45 * env;
        } else if (t >= 0.16 && t < 0.29) {
          const localT = t - 0.16;
          const env = Math.max(0, 1 - localT / 0.13);
          const sq = Math.sin(2 * Math.PI * 1320 * t) >= 0 ? 1 : -1;
          sample = sq * 0.45 * env;
        }
        data[i] = sample;
      }

      this.synthAlarmBuffer = buffer;
      return buffer;
    } catch {
      return null;
    }
  }

  private scheduleWebAudioAlarm(url: string, volume: number, targetEndTime: number) {
    this.stopScheduledWebAudioAlarm();
    const ctx = this.ensureAudioContext();
    if (!ctx || ctx.state === 'closed') return;

    const buffer = this.decodedBuffers.get(url) || this.getOrCreateSynthAlarmBuffer(ctx);
    if (!buffer) return;

    try {
      const delaySec = Math.max(0.02, (targetEndTime - Date.now()) / 1000);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(Math.max(0.05, Math.min(1, volume)), ctx.currentTime);

      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(ctx.currentTime + delaySec);

      this.scheduledAlarmSource = source;
      this.scheduledAlarmGain = gain;
    } catch {
      // Ignore Web Audio scheduling errors
    }
  }

  private stopScheduledWebAudioAlarm() {
    if (this.scheduledAlarmSource) {
      try {
        this.scheduledAlarmSource.stop();
        this.scheduledAlarmSource.disconnect();
      } catch {}
      this.scheduledAlarmSource = null;
    }
    if (this.scheduledAlarmGain) {
      try {
        this.scheduledAlarmGain.disconnect();
      } catch {}
      this.scheduledAlarmGain = null;
    }
  }

  private async decodeAudioBufferInBackground(url: string) {
    if (!url || this.decodedBuffers.has(url) || typeof fetch === 'undefined') return;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    try {
      const response = await fetch(url);
      if (!response.ok) return;
      const arrayBuf = await response.arrayBuffer();
      const audioBuf = await ctx.decodeAudioData(arrayBuf);
      this.decodedBuffers.set(url, audioBuf);

      // Upgrade pending hardware-scheduled Web Audio alarm to the real ringtone buffer
      if (
        this.isArmed &&
        !this.isAlarmPlaying &&
        this.lastAlarmUrl === url &&
        this.targetEndTime &&
        this.targetEndTime - Date.now() > 300
      ) {
        this.scheduleWebAudioAlarm(url, this.lastAlarmVolume, this.targetEndTime);
      }
    } catch {
      // Ignore CORS/network decode errors; HTMLAudioElement + Web Audio synth remain active
    }
  }

  /**
   * Preloads the selected ringtone into an HTMLAudioElement before the timer starts.
   */
  public preloadRingtone(ringtoneId: string, customDataUrl?: string) {
    if (typeof Audio === 'undefined') return;
    try {
      const url = this.getAudioUrl(ringtoneId, customDataUrl);
      if (!url) return;

      if (!this.alarmAudio) {
        this.alarmAudio = new Audio();
      }
      this.alarmAudio.setAttribute('playsinline', '');
      this.alarmAudio.setAttribute('webkit-playsinline', '');
      this.alarmAudio.preload = 'auto';
      this.alarmAudio.loop = true;

      if (this.preloadedUrl !== url) {
        this.alarmAudio.src = url;
        this.alarmAudio.load();
        this.preloadedUrl = url;
      }

      this.decodeAudioBufferInBackground(url);
    } catch (err) {
      console.warn('Alarm audio preload warning:', err);
    }
  }

  private revokeTrackUrls() {
    if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      if (this.activeTrackUrl) {
        try {
          URL.revokeObjectURL(this.activeTrackUrl);
        } catch {}
      }
      if (this.activePureAlarmUrl) {
        try {
          URL.revokeObjectURL(this.activePureAlarmUrl);
        } catch {}
      }
    }
    this.activeTrackUrl = null;
    this.activePureAlarmUrl = null;
    this.activeTrackCarrierSeconds = 0;
    this.activeTrackTotalSeconds = 0;
    this.activeTrackArmedAt = 0;
  }

  /**
   * Arms the single-timeline [carrier + alarm] audio track, hardware-scheduled Web Audio alarm,
   * and preloads alarm tone. Because the alarm audio is baked into the continuously playing
   * WAV Blob at offset `carrierSeconds`, mobile OSes play it natively even while screen is asleep.
   */
  public armTimer(
    ringtoneId: string,
    customDataUrl?: string,
    volume = 0.8,
    targetEndTime?: number,
    onExpired?: () => void
  ) {
    this.isArmed = true;
    this.isAlarmPlaying = false;
    this.alarmAudioNeedsRetry = false;
    this.lastMediaSessionLabel = '';
    this.targetEndTime = targetEndTime || null;
    this.onExpiredAction = onExpired || null;
    this.lastAlarmVolume = Math.max(0.05, Math.min(1, volume));
    this.lastAlarmUrl = this.getAudioUrl(ringtoneId, customDataUrl);

    this.preloadRingtone(ringtoneId, customDataUrl);
    this.unlockAudio();
    this.revokeTrackUrls();

    const remainingSecs = targetEndTime ? Math.max(1, Math.round((targetEndTime - Date.now()) / 1000)) : 0;
    const track =
      remainingSecs >= 1
        ? buildCountdownAlarmTrack(remainingSecs, this.decodedBuffers.get(this.lastAlarmUrl))
        : null;

    if (track) {
      this.activeTrackUrl = track.url;
      this.activePureAlarmUrl = track.pureAlarmUrl;
      this.activeTrackCarrierSeconds = track.carrierSeconds;
      this.activeTrackTotalSeconds = track.totalSeconds;
      this.activeTrackArmedAt = Date.now();
    }

    // 1. Play single continuous [carrier + alarm] WAV Blob on keepAliveAudio
    try {
      if (typeof Audio !== 'undefined') {
        const chosenSrc = track ? track.url : this.silentWavUrl;
        if (!this.keepAliveAudio) {
          this.keepAliveAudio = new Audio(chosenSrc);
        } else {
          this.keepAliveAudio.src = chosenSrc;
        }
        this.keepAliveAudio.setAttribute('playsinline', '');
        this.keepAliveAudio.setAttribute('webkit-playsinline', '');
        this.keepAliveAudio.preload = 'auto';
        this.keepAliveAudio.muted = false;
        this.keepAliveAudio.loop = !track;
        this.keepAliveAudio.volume = track ? this.lastAlarmVolume : 0.15;
        try {
          this.keepAliveAudio.currentTime = 0;
        } catch {}

        this.keepAliveAudio.ontimeupdate = () => {
          if (!this.isArmed || !this.targetEndTime || this.isAlarmPlaying) return;
          const reachedWallClock = Date.now() >= this.targetEndTime;
          const reachedTrackAlarm =
            this.activeTrackCarrierSeconds > 0 &&
            this.keepAliveAudio !== null &&
            this.keepAliveAudio.currentTime >= this.activeTrackCarrierSeconds;
          if (reachedWallClock || reachedTrackAlarm) {
            const cb = this.onExpiredAction;
            this.onExpiredAction = null;
            if (cb) cb();
          }
        };

        this.keepAliveAudio.onended = () => {
          if (this.isAlarmPlaying && this.activePureAlarmUrl && this.keepAliveAudio) {
            this.keepAliveAudio.src = this.activePureAlarmUrl;
            this.keepAliveAudio.loop = true;
            this.keepAliveAudio.volume = this.lastAlarmVolume;
            this.keepAliveAudio.play().catch(() => {});
          }
        };

        const p = this.keepAliveAudio.play();
        if (p !== undefined) {
          p.catch((err) => console.warn('Carrier play note:', err));
        }
      }
    } catch (err) {
      console.warn('Keep-alive init warning:', err);
    }

    // 2. Start sub-audible 15Hz Web Audio keep-alive buffer (keeps native audio thread active)
    try {
      if (this.audioContext && !this.keepAliveSource) {
        const silentBuffer = this.audioContext.createBuffer(
          1,
          this.audioContext.sampleRate,
          this.audioContext.sampleRate
        );
        const channelData = silentBuffer.getChannelData(0);
        for (let i = 0; i < channelData.length; i++) {
          channelData[i] = Math.sin((2 * Math.PI * 15 * i) / this.audioContext.sampleRate) * 0.0005;
        }
        const source = this.audioContext.createBufferSource();
        source.buffer = silentBuffer;
        source.loop = true;

        const gain = this.audioContext.createGain();
        gain.gain.setValueAtTime(0.25, this.audioContext.currentTime);

        source.connect(gain);
        gain.connect(this.audioContext.destination);
        source.start();

        this.keepAliveSource = source;
        this.keepAliveGain = gain;
      }
    } catch (e) {
      console.warn('Web Audio buffer keep-alive note:', e);
    }

    // 3. Pre-schedule alarm on native Web Audio timeline as secondary hardware layer
    if (targetEndTime) {
      this.scheduleWebAudioAlarm(this.lastAlarmUrl, this.lastAlarmVolume, targetEndTime);
    }

    this.updateMediaSessionRunning('Pemasa sedang berjalan...');
  }

  public disarmKeepAlive() {
    this.isArmed = false;
    this.onExpiredAction = null;
    this.lastMediaSessionLabel = '';
    if (!this.isAlarmPlaying) {
      this.stopScheduledWebAudioAlarm();
    }
    if (this.keepAliveAudio) {
      this.keepAliveAudio.ontimeupdate = null;
      this.keepAliveAudio.onended = null;
      try {
        this.keepAliveAudio.pause();
      } catch {}
    }
    this.revokeTrackUrls();
    if (this.keepAliveSource) {
      try {
        this.keepAliveSource.stop();
        this.keepAliveSource.disconnect();
      } catch {}
      this.keepAliveSource = null;
    }
    if (this.keepAliveGain) {
      try {
        this.keepAliveGain.disconnect();
      } catch {}
      this.keepAliveGain = null;
    }
  }

  /**
   * Updates Media Session metadata so lockscreen displays countdown without spamming OS metadata updates
   */
  public updateMediaSessionRunning(timeLeftFormatted: string) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (this.lastMediaSessionLabel === timeLeftFormatted) return;
    this.lastMediaSessionLabel = timeLeftFormatted;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `One Tap Timer - ${timeLeftFormatted}`,
        artist: 'Pemasa berjalan di latar belakang (Ketik untuk henti)',
        album: 'One Tap Timer',
        artwork: [
          {
            src: 'https://raw.githubusercontent.com/syncrozz/syncrozz-assets/main/logo/OneTapTimer/android-chrome-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'https://raw.githubusercontent.com/syncrozz/syncrozz-assets/main/logo/OneTapTimer/android-chrome-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      });
      navigator.mediaSession.playbackState = 'playing';
      if (
        typeof navigator.mediaSession.setPositionState === 'function' &&
        this.activeTrackTotalSeconds > 0 &&
        this.keepAliveAudio
      ) {
        try {
          navigator.mediaSession.setPositionState({
            duration: this.activeTrackTotalSeconds,
            playbackRate: 1,
            position: Math.min(this.activeTrackTotalSeconds, Math.max(0, this.keepAliveAudio.currentTime || 0)),
          });
        } catch {}
      }
      navigator.mediaSession.setActionHandler('stop', () => {
        if (this.onStopAction) this.onStopAction();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (this.onStopAction) this.onStopAction();
      });
    } catch {}
  }

  private tryPlayDecodedBuffer(url: string, volume: number): boolean {
    const buffer = this.decodedBuffers.get(url);
    if (!buffer || !this.audioContext || this.audioContext.state === 'closed') {
      return false;
    }
    if ((this.audioContext.state as string) !== 'running') {
      this.audioContext.resume().catch(() => {});
    }
    try {
      this.stopDecodedBufferAlarm();
      const source = this.audioContext.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const gain = this.audioContext.createGain();
      gain.gain.setValueAtTime(Math.max(0.05, Math.min(1, volume)), this.audioContext.currentTime);

      source.connect(gain);
      gain.connect(this.audioContext.destination);
      source.start();

      this.decodedAlarmSource = source;
      this.decodedAlarmGain = gain;
      return true;
    } catch {
      return false;
    }
  }

  private stopDecodedBufferAlarm() {
    if (this.decodedAlarmSource) {
      try {
        this.decodedAlarmSource.stop();
        this.decodedAlarmSource.disconnect();
      } catch {}
      this.decodedAlarmSource = null;
    }
    if (this.decodedAlarmGain) {
      try {
        this.decodedAlarmGain.disconnect();
      } catch {}
      this.decodedAlarmGain = null;
    }
  }

  /**
   * Plays selected alarm sound on loop and triggers oscillator fallback + optional vibration.
   * Preserves the active mobile audio session during handoff from keep-alive to alarm.
   * Guarded by `isAlarmPlaying` to guarantee no duplicate audio or vibration loops.
   */
  public playAlarm(
    ringtoneId: string,
    customDataUrl?: string,
    volume = 0.8,
    options: PlayAlarmOptions = {}
  ) {
    if (this.isAlarmPlaying) {
      return;
    }
    this.isAlarmPlaying = true;
    this.isArmed = false;
    this.onExpiredAction = null;
    this.lastMediaSessionLabel = '';
    if (this.keepAliveAudio) {
      this.keepAliveAudio.ontimeupdate = null;
    }
    this.stopScheduledWebAudioAlarm();
    this.stopFallbackBeep();
    this.stopDecodedBufferAlarm();

    const safeVolume = Math.max(0.05, Math.min(1, volume));
    const url = this.getAudioUrl(ringtoneId, customDataUrl);
    this.lastAlarmVolume = safeVolume;
    this.lastAlarmVibrate = options.vibrate !== false;
    this.lastAlarmUrl = url;
    this.alarmAudioNeedsRetry = false;

    // Update Lock Screen controls to alarming state
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: '⏰ MASA TELAH TAMAT!',
          artist: 'Jam Penggera Berbunyi - Ketik Stop untuk henti',
          album: 'One Tap Timer',
          artwork: [
            {
              src: 'https://raw.githubusercontent.com/syncrozz/syncrozz-assets/main/logo/OneTapTimer/android-chrome-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
          ],
        });
        navigator.mediaSession.playbackState = 'playing';
        navigator.mediaSession.setActionHandler('stop', () => {
          if (this.onStopAction) this.onStopAction();
        });
        navigator.mediaSession.setActionHandler('pause', () => {
          if (this.onStopAction) this.onStopAction();
        });
      } catch {}
    }

    const hasEmbeddedAlarmTrack =
      Boolean(this.activeTrackUrl && this.keepAliveAudio && !this.keepAliveAudio.paused);

    // 1. Play synthesized emergency buzzer via hardware-looped AudioBuffer (skip if embedded track already handles lockscreen audio)
    if (!hasEmbeddedAlarmTrack || typeof document === 'undefined' || document.visibilityState === 'visible') {
      this.startFallbackBeep(safeVolume);
    }

    // 2. Play primary ringtone audio file; keep embedded alarm track alive if hidden or if play() fails
    let startedAudioPromise = false;
    try {
      if (typeof Audio !== 'undefined') {
        if (!this.alarmAudio) {
          this.alarmAudio = new Audio();
        }
        this.alarmAudio.setAttribute('playsinline', '');
        this.alarmAudio.setAttribute('webkit-playsinline', '');
        this.alarmAudio.muted = false;
        if (this.preloadedUrl !== url) {
          this.alarmAudio.src = url;
          this.preloadedUrl = url;
        }
        this.alarmAudio.loop = true;
        this.alarmAudio.volume = safeVolume;
        try {
          this.alarmAudio.currentTime = 0;
        } catch {}

        const p = this.alarmAudio.play();
        if (p !== undefined) {
          startedAudioPromise = true;
          p.then(() => {
            if (!this.isAlarmPlaying) return;
            this.alarmAudioNeedsRetry = false;
            const isVisible = typeof document === 'undefined' || document.visibilityState === 'visible';
            if (isVisible || !hasEmbeddedAlarmTrack) {
              this.disarmKeepAlive();
            }
          }).catch((err) => {
            if (!this.isAlarmPlaying) return;
            console.warn('Alarm audio file play note (embedded/WebAudio fallback active):', err);
            this.alarmAudioNeedsRetry = true;
            // Keep active embedded track playing! Only swap src if we were using the short silentWavUrl.
            if (!hasEmbeddedAlarmTrack && this.keepAliveAudio && !this.keepAliveAudio.paused) {
              try {
                this.keepAliveAudio.src = url;
                this.keepAliveAudio.loop = true;
                this.keepAliveAudio.volume = safeVolume;
                this.keepAliveAudio.play().catch(() => {});
              } catch {}
            } else if (!hasEmbeddedAlarmTrack) {
              this.disarmKeepAlive();
            }
            this.tryPlayDecodedBuffer(url, safeVolume);
          });
        }
      }
    } catch (err) {
      console.warn('Alarm audio play error:', err);
    }

    if (!startedAudioPromise && !hasEmbeddedAlarmTrack) {
      this.disarmKeepAlive();
    }

    // 3. Start looping vibration pattern only when enabled
    if (options.vibrate !== false) {
      this.startVibrationLoop([800, 300, 800, 300, 800, 300, 800]);
    } else {
      this.stopVibration();
    }
  }

  /**
   * Web Audio urgent synthesized alert beeper (880Hz / 1320Hz alarm).
   * Prefers a hardware-looped AudioBufferSourceNode so beeps keep repeating even
   * when screen-off throttles JS `setInterval`.
   */
  public startFallbackBeep(volume = 0.8) {
    this.stopFallbackBeep();
    try {
      const ctx = this.ensureAudioContext();
      if (!ctx) return;

      const startLoopNode = () => {
        if (!this.audioContext || this.audioContext.state !== 'running') return;
        if (this.fallbackLoopSource) return;

        const synthBuf = this.getOrCreateSynthAlarmBuffer(this.audioContext);
        if (synthBuf) {
          try {
            const source = this.audioContext.createBufferSource();
            source.buffer = synthBuf;
            source.loop = true;

            const gain = this.audioContext.createGain();
            gain.gain.setValueAtTime(Math.max(0.05, Math.min(1, volume)), this.audioContext.currentTime);

            source.connect(gain);
            gain.connect(this.audioContext.destination);
            source.start();

            this.fallbackLoopSource = source;
            this.fallbackLoopGain = gain;
            return;
          } catch {}
        }

        // Legacy oscillator interval fallback if buffer creation fails
        const triggerOscillators = () => {
          if (!this.audioContext || this.audioContext.state !== 'running') return;
          const now = this.audioContext.currentTime;
          [0, 0.16].forEach((offset, idx) => {
            if (!this.audioContext) return;
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(idx === 0 ? 880 : 1320, now + offset);
            gain.gain.setValueAtTime(Math.min(1, volume * 0.7), now + offset);
            gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
            osc.connect(gain);
            gain.connect(this.audioContext.destination);
            osc.start(now + offset);
            osc.stop(now + offset + 0.13);
          });
        };

        triggerOscillators();
        this.fallbackOscInterval = window.setInterval(triggerOscillators, 650);
      };

      if (this.isAudioContextRunning()) {
        startLoopNode();
      } else {
        ctx
          .resume()
          .then(() => {
            if (this.isAlarmPlaying) {
              startLoopNode();
            }
          })
          .catch(() => {});
      }
    } catch (err) {
      console.warn('Fallback beep note:', err);
    }
  }

  public stopFallbackBeep() {
    if (this.fallbackLoopSource) {
      try {
        this.fallbackLoopSource.stop();
        this.fallbackLoopSource.disconnect();
      } catch {}
      this.fallbackLoopSource = null;
    }
    if (this.fallbackLoopGain) {
      try {
        this.fallbackLoopGain.disconnect();
      } catch {}
      this.fallbackLoopGain = null;
    }
    if (this.fallbackOscInterval !== null) {
      clearInterval(this.fallbackOscInterval);
      this.fallbackOscInterval = null;
    }
  }

  /**
   * Sound preview in settings
   */
  public previewSound(ringtoneId: string, customDataUrl?: string, volume = 0.8) {
    this.stop();
    this.unlockAudio();

    const url = this.getAudioUrl(ringtoneId, customDataUrl);
    if (!url || typeof Audio === 'undefined') return;

    try {
      const audio = new Audio(url);
      audio.setAttribute('playsinline', '');
      audio.setAttribute('webkit-playsinline', '');
      audio.loop = false;
      audio.volume = Math.max(0.05, Math.min(1, volume));
      this.alarmAudio = audio;
      this.preloadedUrl = url;
      this.alarmAudioBlessed = true;

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn('Audio preview note, playing synth beep:', err);
          this.startFallbackBeep(volume);
          setTimeout(() => this.stopFallbackBeep(), 2000);
        });
      }
    } catch (err) {
      console.error('Failed to preview audio:', err);
    }
  }

  public vibrate(pattern: number | number[] = 30) {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {}
    }
  }

  public startVibrationLoop(pattern = [600, 300, 600, 300, 600]) {
    this.stopVibration();
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
        const duration = pattern.reduce((sum, val) => sum + val, 0) + 400;
        this.vibrationInterval = window.setInterval(() => {
          try {
            navigator.vibrate(pattern);
          } catch {}
        }, duration);
      } catch {}
    }
  }

  public stopVibration() {
    if (this.vibrationInterval !== null) {
      clearInterval(this.vibrationInterval);
      this.vibrationInterval = null;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(0);
      } catch {}
    }
  }

  /**
   * Complete stop of all sounds, keep-alives, and vibrations
   */
  public stop() {
    this.isArmed = false;
    this.isAlarmPlaying = false;
    this.alarmAudioNeedsRetry = false;
    this.lastMediaSessionLabel = '';
    this.targetEndTime = null;
    this.stopScheduledWebAudioAlarm();
    this.disarmKeepAlive();
    this.stopFallbackBeep();
    this.stopDecodedBufferAlarm();
    this.stopVibration();

    if (this.alarmAudio) {
      try {
        this.alarmAudio.pause();
        this.alarmAudio.currentTime = 0;
        this.alarmAudio.muted = false;
      } catch {}
    }

    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'none';
      } catch {}
    }
  }
}

export const soundEngine = new SoundEngine();
