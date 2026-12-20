let ctx: AudioContext | undefined
export function chime(index: number, warn: boolean) {
  if (!window.AudioContext) return
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  const tone = ctx.createOscillator(),
    gain = ctx.createGain(),
    now = ctx.currentTime
  tone.frequency.value = warn ? 196 : 330 * Math.pow(2, [0, 2, 4, 7, 9, 12][index % 6] / 12)
  gain.gain.setValueAtTime(0.035, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)
  tone.connect(gain).connect(ctx.destination)
  tone.start()
  tone.stop(now + 0.3)
}
