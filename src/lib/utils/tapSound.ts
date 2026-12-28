let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function playNote(
  ac: AudioContext,
  freq: number,
  startTime: number,
  dur: number
) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, startTime);
  g.gain.exponentialRampToValueAtTime(0.06, startTime + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
  g.connect(ac.destination);

  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, startTime);
  osc.connect(g);
  osc.start(startTime);
  osc.stop(startTime + dur + 0.02);
}

export function playTapSound(): void {
  try {
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime;
    playNote(ac, 988, now, 0.12);
    playNote(ac, 1319, now + 0.055, 0.16);
  } catch {
    // Audio is a nice-to-have; never break the UI
  }
}
