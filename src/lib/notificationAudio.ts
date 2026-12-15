let sharedAudioCtx: AudioContext | null = null;
let cachedAudioBuffer: AudioBuffer | null = null;
let isAudioPreloading = false;

function getSharedAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!sharedAudioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      try {
        sharedAudioCtx = new AudioContextClass();
      } catch {
        return null;
      }
    }
  }
  return sharedAudioCtx;
}

async function preloadNotificationBuffer() {
  if (typeof window === "undefined" || cachedAudioBuffer || isAudioPreloading) return;
  const ctx = getSharedAudioContext();
  if (!ctx) return;

  isAudioPreloading = true;
  try {
    const res = await fetch("/sounds/notification.wav");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const arrayBuffer = await res.arrayBuffer();
    cachedAudioBuffer = await ctx.decodeAudioData(arrayBuffer);
  } catch {
    console.warn("Could not preload notification audio buffer");
  } finally {
    isAudioPreloading = false;
  }
}

export function primeAudioPipeline() {
  if (typeof window === "undefined") return;
  const ctx = getSharedAudioContext();
  if (!ctx || isAudioPreloading || (ctx.state === "running" && cachedAudioBuffer)) return;

  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  // Play a silent 1-sample buffer to satisfy Chrome's autoplay gesture requirement
  try {
    const silentBuf = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = silentBuf;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // ignore
  }

  preloadNotificationBuffer();
}

function playSynthesizedChime(ctx: AudioContext) {
  const now = ctx.currentTime;

  // Tone 1: E5 (659.25Hz) resonant chime
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(659.25, now);
  gain1.gain.setValueAtTime(0.85, now);
  gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
  osc1.connect(gain1);
  gain1.connect(ctx.destination);
  osc1.start(now);
  osc1.stop(now + 0.85);

  // Tone 2: A5 (880Hz) resonant harmonic note with full 1.5s sustain
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(880, now + 0.16);
  gain2.gain.setValueAtTime(0.95, now + 0.16);
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
  osc2.connect(gain2);
  gain2.connect(ctx.destination);
  osc2.start(now + 0.16);
  osc2.stop(now + 1.5);
}

export async function playNotificationChime() {
  if (typeof window === "undefined") return;

  const ctx = getSharedAudioContext();

  if (ctx) {
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // ignore
      }
    }

    if (cachedAudioBuffer) {
      try {
        const source = ctx.createBufferSource();
        source.buffer = cachedAudioBuffer;
        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(1.0, ctx.currentTime);
        source.connect(gainNode);
        gainNode.connect(ctx.destination);
        source.start(0);
        return;
      } catch {
        console.warn("Buffer playback failed, using synth fallback");
      }
    }

    // Synthesized chime on active context
    try {
      playSynthesizedChime(ctx);
      return;
    } catch {
      console.warn("Synth playback failed");
    }
  }

  // HTML5 audio fallback
  try {
    const audio = new Audio("/sounds/notification.wav");
    audio.volume = 1.0;
    audio.play().catch(() => {
      console.warn("HTML5 audio playback blocked");
    });
  } catch {
    // ignore
  }
}
