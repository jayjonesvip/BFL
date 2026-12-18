// The play clock sets the phase without using the game's random stream.
const idleCache = new WeakMap();
function stanceFrame(a, pose, sheet, age) {
  if (quietMotion.matches) return sheet;
  const low = pose === 43,
    qb = a === g?.qb,
    back = a.def && !low,
    lb = back && a.r >= 20 && a.r <= 23;
  const seed = a.i * 101 + a.k * 47 + Number(a.p.num) * 17;
  const period = a.preview
    ? a.i
      ? 163
      : 139
    : (low ? 113 : lb ? 98 : back ? 122 : qb ? 135 : 124) + ((seed * 13) % 52);
  const phaseOffset = a.preview ? a.i * 0.41 : ((seed * 37) % 179) / 179;
  const wave = (age / period + phaseOffset) * Math.PI * 2;
  const rise = Math.round((1 - Math.cos(wave)) * (low ? 0.61 : 1));
  const lean = Math.sin(wave - 0.6) > 0.36 ? 1 : 0;
  const shift = qb ? Number(Math.sin(wave * 0.6) > 0.35) : lean;
  const key = [low, qb, back, lb, rise, lean, shift].join("/");
  if (!idleCache.has(sheet)) idleCache.set(sheet, new Map());
  const frames = idleCache.get(sheet);
  if (frames.has(key)) return frames.get(key);
  const sprite = document.createElement("canvas");
  sprite.width = 48;
  sprite.height = 40;
  const paint = sprite.getContext("2d");
  // Keep cleats and the down hand fixed. Ease shoulder lift out above the hips.
  const top = low ? 20 : 16,
    base = low ? 26 : 27;
  for (let y = 0; y < 40; y++) {
    const weight = Math.max(0, Math.min(1, (base - y) / (base - top)));
    const offset = Math.round(
      weight * (low ? lean : lb ? 3 + lean : qb ? shift - 1 : lean),
    );
    const up = Math.round(weight * (rise - (lb ? 4 : back ? 1 : 0)));
    paint.drawImage(sheet, 0, y + up, 48, 1, offset, y, 48, 1);
  }
  frames.set(key, sprite);
  return sprite;
}
