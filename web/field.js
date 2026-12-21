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

let reverseKits = false;
function swapKits() {
  reverseKits = !reverseKits;
  saveSetting("swapped", reverseKits);
  tone("tap");
}
function uniformSide(i) {
  const whiteFirst = hostClub().legacy === "DAL";
  return i ^ homeSide() ^ Number(whiteFirst) ^ Number(reverseKits);
}
const suitCache = new Map();
// Decode the little-endian indices once. The live renderer only sees 48 x 40 frames.
const art = BFL_DATA.playerArt;
const playerPixels = (() => {
  const raw = atob(art.tiles);
  const indices = new Uint16Array(raw.length / 2);
  for (let i = 0; i < indices.length; i++)
    indices[i] = raw.charCodeAt(2 * i) | (raw.charCodeAt(2 * i + 1) << 8);
  return indices;
})();
const kitPalettes = new WeakMap();
function playerPalette(kit) {
  if (kitPalettes.has(kit)) return kitPalettes.get(kit);
  const colors = art.inks.map((ink) => {
    if (!ink) return null;
    const [role, shade] = ink;
    const value = role ? parseInt(kit[role - 1].slice(1), 16) : shade;
    return [16, 8, 0].map((bit) => {
      const channel = (value >> bit) & 255;
      return !role
        ? channel
        : Math.round(
            shade > 0
              ? channel + (255 - channel) * shade
              : channel * (1 + shade),
          );
    });
  });
  const palette = new Uint8ClampedArray(4 * art.recipes.length);
  const labels = [];
  art.recipes.forEach((recipe, id) => {
    if (!recipe) return;
    const [number, ...samples] = recipe;
    if (number) labels.push([id, number - 1]);
    for (let ch = 0; ch < 3; ch++) {
      let v = colors[samples[0]][ch];
      if (samples.length > 1) {
        v =
          samples.reduce((sum, idx) => sum + colors[idx][ch], 0) /
          samples.length;
        if (samples.length === 4) v = v * 0.48 + colors[samples[2]][ch] * 0.52;
        v = Math.round((v - 120) * 1.1 + 120);
      }
      palette[4 * id + ch] = v;
    }
    palette[id * 4 + 3] = 255;
  });
  const numberInk = new Uint8Array(4);
  numberInk.set(
    kit[4]
      .slice(1)
      .match(/../g)
      .map((hex) => parseInt(hex, 16)),
  );
  numberInk[3] = 255;
  const result = {
    base: new Uint32Array(palette.buffer),
    labels,
    ink: new Uint32Array(numberInk.buffer)[0],
  };
  kitPalettes.set(kit, result);
  return result;
}
const digits = [
  "75557",
  "26227",
  "71747",
  "71717",
  "55711",
  "74717",
  "74757",
  "71122",
  "75757",
  "75717",
];
// Seven-pixel versions of the helmet insignia. Each row is drawn from
// left to right, with the low bit at the right edge of the shell.
const runningCrests = {
  BUF: [0x3e, 0x18, 0x7f, 0x30],
  IND: [0x1c, 0x22, 0x41, 0x63],
  MIA: [0x18, 0x35, 0x4c, 0x10],
  NE: [0x7f, 0x1c, 0x3e, 0x08],
  NY1: [0x7f, 0x06, 0x3c, 0x18],
  CIN: [0x55, 0x7f, 0x36, 0x36],
  CLE: [0x18, 0x6c, 0x3e, 0x6c],
  TEN: [0x09, 0x3e, 0x6b, 0x1c],
  PIT: [0x49, 0x7f, 0x1c, 0x3e],
  DEN: [0x08, 0x14, 0x63, 0x1c],
  KC: [0x2a, 0x1c, 0x7f, 0x3e],
  LV: [0x66, 0x33, 0x33, 0x66],
  LA1: [0x0a, 0x1f, 0x36, 0x08],
  SEA: [0x08, 0x1c, 0x3e, 0x08],
  WAS: [0x63, 0x1c, 0x1c, 0x62],
  NY2: [0x08, 0x1c, 0x49, 0x3e],
  PHI: [0x1c, 0x1c, 0x3e, 0x08],
  ARI: [0x2a, 0x1c, 0x7f, 0x14],
  DAL: [0x49, 0x3e, 0x08, 0x36],
  CHI: [0x2b, 0x56, 0x56, 0x2a],
  DET: [0x3f, 0x70, 0x0f, 0x7e],
  GB: [0x08, 0x1c, 0x63, 0x08],
  MIN: [0x41, 0x63, 0x36, 0x1c],
  TB: [0x1c, 0x3e, 0x49, 0x1c],
  SF: [0x0e, 0x38, 0x7f, 0x0e],
  LA2: [0x33, 0x66, 0x66, 0x32],
  NO: [0x08, 0x3e, 0x49, 0x08],
  ATL: [0x7f, 0x30, 0x3e, 0x08],
  CAR: [0x0e, 0x38, 0x60, 0x1c],
  JAX: [0x6c, 0x36, 0x1b, 0x06],
  BAL: [0x77, 0x3e, 0x08, 0x14],
  HOU: [0x63, 0x36, 0x1c, 0x08],
};
function uniformSprite(pose, i, num = 7, left = false, outline = false) {
  return teamSprite(club(i), uniformSide(i), pose, num, left, outline);
}
function teamSprite(team, side, pose, num, left = false, outline = false) {
  const key = [team.legacy, side, pose, num, left, outline].join("/");
  if (suitCache.has(key)) return suitCache.get(key);
  const kit = team.uniforms[side],
    number = String(num);
  const { base, labels, ink } = playerPalette(kit);
  const palette = base.slice();
  for (const [id, cell] of labels) {
    let x = cell % 7;
    if (left) x = 6 - x;
    if (number.length === 1) x -= 2;
    const digit = digits[number[Math.floor(x / 4)]];
    if (
      x >= 0 &&
      x % 4 !== 3 &&
      digit &&
      Number(digit[Math.floor(cell / 7)]) & (4 >> (x % 4))
    )
      palette[id] = ink;
  }
  const sheet = document.createElement("canvas");
  sheet.width = 48;
  sheet.height = 40;
  const c = sheet.getContext("2d"),
    image = c.createImageData(48, 40);
  const pixels = new Uint32Array(image.data.buffer);
  for (let j = 0; j < 1920; j++)
    pixels[j] = palette[playerPixels[pose * 1920 + j]];
  // Expand opaque silhouettes by one source pixel once per cached sprite.
  if (outline) {
    const mask = pixels.slice();
    for (let j = 0; j < pixels.length; j++) {
      if (!mask[j] && (mask[j - 48] || mask[j + 48] ||
          (j % 48 && mask[j - 1]) || (j % 48 !== 47 && mask[j + 1])))
        image.data.set([2, 11, 26, 213], j * 4);
    }
  }
  c.putImageData(image, 0, 0);
  const crest = art.crests[pose];
  if (crest) {
    const [x, y] = crest;
    c.fillStyle = team.legacy === "KC" ? "#ffcd39" : kit[1];
    runningCrests[team.legacy].forEach((row, v) => {
      for (let u = 0; u < 7; u++)
        if (row & (64 >> u)) c.fillRect(x + u, y + v, 1, 1);
    });
  }
  if (suitCache.size >= 2600) suitCache.delete(suitCache.keys().next().value);
  suitCache.set(key, sheet);
  return sheet;
}
function matchupPose(i) {
  if (quietMotion.matches) return 42;
  const cycle = ticks + (i ? 270 : 0);
  const age = (cycle % 540) - 156;
  if (age < 0) return 42;
  const stretch = Math.floor(cycle / 540) % 2;
  const sequence = stretch
    ? [
        [12, 48],
        [25, 51],
        [86, 52],
        [100, 51],
        [111, 48],
      ]
    : [
        [9, 48],
        [21, 49],
        [32, 50],
        [41, 49],
        [49, 50],
        [59, 49],
        [68, 48],
      ];
  return sequence.find(([until]) => age < until)?.[1] ?? 42;
}
function previewKits() {
  // Subdue the crowd just behind the players so dark uniforms stay readable.
  const backdrop = ctx.createLinearGradient(125, 0, 227, 0);
  for (const [point, alpha] of [
    [0, 0],
    [0.14, 0.76],
    [0.86, 0.76],
    [1, 0],
  ])
    backdrop.addColorStop(point, "rgba(3,15,30," + alpha + ")");
  rect(125, 100, 102, 29, backdrop);
  for (let i = 0; i < 2; i++) {
    const x = i ? 199 : 153;
    const p = person(i, 2);
    const pose = matchupPose(i);
    const shirt = uniformSprite(pose, i, p.num, !!i);
    const frame = stanceFrame(
      { i, k: 1, p, preview: true },
      pose,
      shirt,
      ticks,
    );
    rect(x - 16, 143, 32, 3, "#042d3390");
    rect(x - 12, 142, 24, 3, "#041d2990");
    ctx.save();
    ctx.translate(x, 143);
    ctx.scale(1.22, 1.22);
    if (i) ctx.scale(-1, 1);
    ctx.drawImage(frame, -24, -36);
    ctx.restore();
  }
}
// The simulation clears the pass read on contact. Keep the visible leap
// separate so the receiver can finish it without delaying a move or a hit.
function nextHighCatch() {
  const f = g.flight, prev = g.highCatch;
  if (f && !f.tip && f.a) {
    const a = f.a, left = f.t - f.n;
    if (a.fall || a.dive || a.reach || a.lock) return null;
    if (a.jump && a.jump <= 9) {
      const face = Math.sign(f.x - a.x) || a.f;
      const height = 6 + (f.z >> 8);
      const lift = jumpHeight(a) * clamp((height + a.y - f.y - 11) / 7, 0.45, 1);
      const reach = clamp((15 - Math.abs(a.x - f.x)) / 6, 0, 1);
      const ballX = f.x + clamp(a.x + face * 5 - f.x, -3, 3) * reach;
      const ballZ = height + clamp(f.y - a.y + 14 + lift - height, 0, 5) * reach;
      return { a, face, pose: a.jump < 4 ? 55 : 56, lift, ballX, ballZ, ballY: f.y - ballZ };
    }
    if (left > 9 || a.jump) return null;
    let face = prev?.a === a ? prev.face : 0;
    if (!face) {
      // A descending lob can pass over the helmet several ticks before
      // the ordinary catch check. Only go up for one within arm's reach.
      if (left < 4 || f.setup || f.vz >= 0) return null;
      const n = left - 4;
      const x = f.x - a.x + n * (f.vx / 256 - a.dx);
      const y = f.y - a.y + n * (f.vy / 256 - a.dy);
      const height = 6 + f.z / 256 + n * (f.vz - (n + 1) * f.gravity / 2) / 65536 - y;
      if (height < 14 || height > 26 || Math.abs(x) > 10 || Math.abs(y) > 10) return null;
      face = Math.sign(x) || a.f;
    }
    // Ease the last few displayed flight samples toward the raised gloves.
    // Keep the actual pass coordinates untouched for tips, picks and misses.
    const u = clamp((8 - left) / 7, 0, 1);
    const handX = a.x + face * 5;
    const height = 6 + (f.z >> 8);
    const ballX = f.x + clamp(handX - f.x, -6, 6) * u * u;
    const ballZ = height + Math.max(0, f.y - a.y + 19 + left - height) * u;
    return { a, face, pose: left >= 8 ? 54 : left >= 5 ? 55 : 56,
      lift: clamp(8 - left, 0, 5), ballX, ballZ };
  }
  if (!prev || f || g.loose || g.carryMove || g.returning) return null;
  const { a, face } = prev;
  if (g.passBounce) return g.age < 10 ? prev : null;
  if (g.impact) return g.carrier === a && g.age < 6 ? prev : null;
  if (!g.completed || g.carrier !== a || a.fall || a.lock) return null;
  const age = (prev.age ?? -1) + (g.grab ? 2 : 1);
  if (age >= 16) return null;
  const peak = prev.peak ?? prev.lift;
  const lift = peak * Math.max(0, 1 - (age / 12) ** 2);
  const turn = clamp((age - 6) / 6, 0, 1);
  const side = face + (a.f - face) * turn;
  // Ease the last airborne position into the gloves over five frames.
  const catchX = prev.catchX ?? prev.ballX;
  const catchY = prev.catchY ?? prev.ballY;
  return { a, face, side, age, peak, lift, catchX, catchY,
    pose: age < 2 ? 56 : age < 6 ? 57 : age < 12 ? 58 : 59 };
}
function playerLift(a) {
  if (g.impact) return 0;
  const lift = g.highCatch?.a === a ? g.highCatch.lift : jumpHeight(a);
  return lift * (g.passBounce ? Math.max(0, 1 - g.age / 9) : 1);
}
function visiblePass(f) {
  return [g.highCatch?.ballX ?? f.x, g.highCatch?.ballZ ?? 6 + (f.z >> 8)];
}
function poseIndex(a, stance, moving, frame) {
  if (g.kind === "punt" && (mode === "kick" || mode === "airKick")) {
    if (mode === "kick") return a.stance === 3 ? 43 : 42;
    if (
      a.i === g.kicker &&
      a.r === 29 &&
      g.age >= puntContact - 3 &&
      g.age < puntContact + 9
    )
      return 53;
    if (a.i !== g.kicker && a !== g.actors[0] && !quietMotion.matches) {
      // Show the shoulders rotating as the return unit releases and plants.
      const sinceKick = g.age - puntContact;
      if (g.kickBall.frames - g.age <= 3) return 30 + frame;
      if (sinceKick > 0 && sinceKick <= 4) return 18 + frame;
    }
    if (a.stance === 3 && g.age < puntContact + 4)
      return g.age < 5 ? 43 : 36 + ((g.age >> 2) % 6);
  }
  if (g.hitStick?.player === a) return 36 + frame;
  if (a === g.carrier && g.carryMove)
    return g.carryMove.kind === "dive" ? 46 : 36 + frame;
  if (a.fall) {
    if (a.diveRecovery && a.fall <= 16) return a.fall > 5 ? 43 : 42;
    return 47;
  }
  if (g.highCatch?.a === a && (!g.passBounce || g.age < 10))
    return g.passBounce && g.age >= 5 ? 59 : g.highCatch.pose;
  if (a.dive || a.reach) return 46;
  if (a.wind) return 43;
  if (a.lock || (g.grab && (a === g.carrier || a === g.grab.a)))
    return 36 + ((ticks >> 2) % 6);
  if (a === g.qb && (g.release || a.arm)) return 44;
  if (
    a.jump ||
    (g.flight?.a === a && Math.hypot(a.x - g.flight.x, a.y - g.flight.y) < 12)
  )
    return 45;
  if (!moving)
    return stance && (a.stance === 3 || (a.r >= 12 && a.r <= 19)) ? 43 : 42;
  if (Math.abs(a.dx) < 0.28) return (a.dy < 0 ? 24 : 30) + frame;
  if (Math.abs(a.dy) >= 0.28) return (a.dy < 0 ? 12 : 18) + frame;
  return frame + (a === g.carrier && !g.flight && !g.transfer ? 6 : 0);
}
const quietMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
// Visual offsets only. Keep the tackle spot, collision state and replay actors intact.
function celebrateStop(a, hit, age) {
  const sack = hit.celebration === "sack", monster = hit.celebration === "monster";
  const n = (age - 20) * 90 / defenseCelebrationFrames, reduced = quietMotion.matches;
  const rise = clamp(n / 12, 0, 1);
  const side = Math.abs(hit.x) > 0.2 ? -Math.sign(hit.x) : -a.f;
  const hop = (start, duration) => {
    const t = clamp((n-start)/duration, 0, 1);
    return 4*t*(1-t);
  };
  const up = reduced ? 0 : hop(16, 20) + (sack ? hop(43, 17) : 0);
  let pose = 48;
  if (reduced) pose = 69;
  else if (n < 6) pose = 43;
  else if (n < 13) pose = 65;
  else if (n < 18) pose = 66;
  else if (sack) pose = n < 34 ? 67 : n < 45 ? 65 : n < 59 ? 67 : n < 65 ? 70 : n < 76 ? 69 : 48;
  else if (monster) pose = n < 35 ? 52 : n < 41 ? 70 : n < 74 ? 69 : 48;
  else pose = n < 34 ? 67 : n < 40 ? 70 : n < 46 || (n >= 52 && n < 59) ? 68 : n < 52 ? 66 : n < 74 ? 69 : 48;
  return {
    x: side * (reduced ? 5 : 10) * rise,
    y: clamp(a.y - hit.y * rise * 6, 1, 159) - a.y,
    z: up * (monster ? 9 : sack ? 7 : 4),
    tilt: up * side * 0.12,
    pose,
  };
}
// Gather around the player who made the stop or converted on fourth down.
// Leave field coordinates untouched for the next spot and replay.
function groupPose(a, rank) {
  const offense = !!g.conversionGroup;
  const players = g.conversionGroup || g.stopGroup.players;
  const turnover = g.stopGroup?.turnover;
  const lead = g.actors[players[0]];
  const side = (rank % 2 ? -1 : 1) * (offense ? dir(g.off) : 1);
  const row = Math.ceil(rank / 2);
  const t = g.age - 20 - rank * 4;
  // Leave space for the pointing arm or the football bouncing after a spike.
  const spacing = offense && rank === 2 ? (g.offenseCelebration === "spike" ? 46 : 31) : row * 21;
  const dx = lead.x + side * spacing - a.x;
  const offset = offense ? (lead.y > 32 ? -1 : 1) : (lead.y > 80 ? -1 : 1);
  const dy = clamp(lead.y + offset * (row === 1 ? 9 : 2), 3, 157) - a.y;
  const travel = rank ? clamp(Math.ceil(Math.hypot(dx,dy) / 2.5), 6, turnover ? 48 : 36) : 0;
  const progress = travel ? clamp(t / travel, 0, 1) : 1;
  if (quietMotion.matches) return {x:0, y:0, z:0, tilt:0, pose:69};
  if (progress < 1) return {x:dx*progress, y:dy*progress, z:0, tilt:0,
    face:Math.sign(dx) || a.f, pose:t < 0 ? 48 : Math.floor(t / 4) % 6};
  const style = turnover || offense ? ["sack","monster","hit"][rank % 3] : rank ? "hit" : "monster";
  const pose = celebrateStop(a, {celebration:style, x:side, y:0}, 20 + Math.max(0,t-travel));
  return {...pose, x:dx, y:dy, face:rank ? -side : a.f};
}
// Two planted steps before the fall. Only the simulation moves the ball spot.
function staggerPose(a, age, dx, dy, travel) {
  const n = clamp(age, 0, 30);
  const face = Math.abs(dx) < .15 ? a.f : -Math.sign(dx);
  const step = Math.floor(n / 5);
  const stride = start => clamp((n - start) / 9, 0, 1);
  const one = stride(0), two = stride(11);
  const shift = travel * (.47 * one + .38 * two + .15 * stride(21));
  return {
    x: dx * shift, y: dy * shift,
    z: 4 * (2.6 * one * (1-one) + 1.9 * two * (1-two)),
    tilt: -face * [0, .14, .06, .21, .37, .64, 0][step],
    pose: step < 6 ? 90 + step : 47,
    face: step < 6 ? face : -face,
    stagger: true,
  };
}
function tacklePose(a) {
  if (!a) return null;
  const hit = g.impact;
  const carrier = a === g.carrier;
  const active = hit && (mode === "dead" || (g.loose && a.fall && hit.hitStick));
  const elapsed = hit ? ticks - hit.t : 0;
  let recovery;
  if (!quietMotion.matches) {
    if (active && hit.hitStick && (carrier || (hit.doubleHit && a === g.actors[hit.defender]))) {
      const side = carrier ? 1 : -1;
      const travel = hit.monster ? 18 : 15;
      const pose = staggerPose(a, elapsed, side * hit.x, side * hit.y, travel);
      if (carrier || elapsed < 36) return pose;
      recovery = pose;
    } else if (a.fall && a.truckedAt != null) {
      // A truck already imparts recoil. Let the defender spill to one side
      // as the runner goes through, then return to the real spot before rising.
      const age = ticks - a.truckedAt;
      const [x,y] = unit(a.recoil);
      const pose = staggerPose(a, age, x / 2048, y / 2048, 0);
      const spill = Math.min(clamp(age/12,0,1),clamp((a.fall-1)/10,0,1));
      const lateral = (a.y > 146 ? -1 : 1) * (x < 0 ? -1 : 1) * 10 * spill;
      pose.y += (x / 2048) * lateral;
      pose.x -= (y / 2048) * lateral;
      if (a.fall < 8) {pose.pose = 43;pose.face = a.f;}
      return pose;
    }
  }
  const group = g.conversionGroup || g.stopGroup?.players;
  let celebration;
  if (mode === "dead" && group && g.age >= 20) {
    const rank = group.indexOf(g.actors.indexOf(a));
    if (rank >= 0 && !(g.conversionGroup && carrier)) celebration = groupPose(a, rank);
  }
  if (!celebration && active && !carrier && a === g.actors[hit.defender] && hit.celebration && g.age >= 20)
    celebration = celebrateStop(a, hit, recovery ? g.age - 16 : g.age);
  if (celebration) {
    if (recovery) {
      const rise = clamp((elapsed - 36)/10, 0, 1);
      celebration.x = recovery.x + (celebration.x - recovery.x) * rise;
      celebration.y = recovery.y + (celebration.y - recovery.y) * rise;
      if (elapsed < 42) celebration.pose = 43;
    }
    return celebration;
  }
  if (recovery) return recovery;
  if (!active || (!carrier && a !== g.actors[hit.defender])) return null;
  const n = clamp(elapsed, 0, 19), u = Math.min(1, n / 10);
  const lift = 4 * u * (1 - u),
    bounce = n > 10 ? Math.sin(((n - 10) * Math.PI) / 9) : 0;
  const scale = quietMotion.matches
    ? 0.3
    : hit.monster
      ? 1.85
      : hit.hard
        ? 1
        : 0.57;
  const shift =
    scale * (carrier ? 6 * lift + 1.8 * bounce : 3 * lift - 1.5 * bounce);
  const catchLift = carrier && g.highCatch ? g.highCatch.lift * Math.max(0, 1 - n / 6) : 0;
  return {
    x: hit.x * shift,
    y: hit.y * shift,
    z: catchLift + scale * (carrier ? 6 * lift + 1.2 * bounce : 1.5 * lift),
    tilt: scale * hit.x * (carrier ? 0.68 : -0.35) * lift,
    pose: carrier ? (n < 2 ? 36 : n < 7 ? 46 : 47) : n < 9 ? 46 : 47,
  };
}
// Derive roles from the frozen play so seeking a highlight repeats every gesture.
function disappointedPlayers() {
  const c = g.carrier;
  if (!c) return [];
  const team = g.offenseCelebration ? 1 - c.i : c.i;
  const distance = a => Math.hypot(a.x - c.x, a.y - c.y);
  return g.actors.filter(a => a.i === team && a !== c && a !== g.actors[g.impact?.defender] &&
    !a.fall && !a.dive && !a.reach && !a.jump && distance(a) <= 64)
    .sort((a,b) => distance(a)-distance(b)).slice(0,3);
}
function disappointedPose(rank) {
  const n = g.age - (g.impact ? 20 : 10) - 6 * rank;
  if (n < 0) return null;
  if (quietMotion.matches) return 84;
  const gesture = (rank + Math.floor(g.carrier.x) + g.carrier.r) % 3;
  if (gesture === 0) return n < 6 ? 82 : n < 13 ? 83 : 84;
  if (gesture === 1) return n < 5 ? 82 : n < 12 ? 85 : n < 18 ? 86 : n < 23 ? 85 : n < 30 ? 83 : 84;
  return n < 6 ? 82 : n < 14 ? 87 : n < 17 ? 88 : n < 25 ? 89 : n < 32 ? 83 : 84;
}
// Keep six original phase IDs for menus, old replays and the simulation.
// The atlas interleaves the new half-beats in cells 102–143.
function animationCell(a,id,react) {
  if (react || quietMotion.matches) return id;
  const beat = Math.floor((a.anim ?? ticks) * .4) % 12;
  if (id < 36) return id + (beat % 2 ? 102 : 0);
  if (id < 42) {
    if (g.hitStick?.player === a || (g.carryMove && a === g.carrier)) return 144 + beat;
    return id + ((ticks & 2) ? 102 : 0);
  }
  if (id === 46 && a.dive && a.dive <= 6) return 156 + Math.floor((a.dive-1)/2);
  return id;
}
function drawAthlete(a, x, y, stance, moving, frame, reaction = -1) {
  const react = tacklePose(a);
  if (react) {
    x += react.x;
    y += react.y;
  }
  const id = react?.pose ?? (reaction >= 0 ? disappointedPose(reaction) : null) ?? poseIndex(a, stance, moving, frame),
    left = (react?.face ?? (id >= 54 && id <= 59 ? g.highCatch.side ?? g.highCatch.face : a.f)) < 0;
  ctx.save();
  ctx.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2);
  if (left) ctx.scale(-1, 1);
  rect(-6, 1, 13, 2, "#0324315c");
  rect(-4, 0, 9, 4, "#03243150");
  rect(-5, 1, 11, 1.5, "#042c3380");
  rect(-3, 2, 7, 1, "#06262570");
  if (id === 89) {
    const t = (g.age - (g.impact ? 20 : 10) - 6 * reaction - 17) / 8;
    for (let j = 0; j < 6; j++)
      rect(3 + t * (5+j*1.5), 2 - t*(1-t)*(8+j*3), 1, 0.8, j%2 ? "#b6cf69" : "#b78d51");
  }
  // Keep the shadow at the feet's field position throughout the jump.
  ctx.translate(0, -playerLift(a));
  if (!react && (g.hitStick?.player === a || (a === g.carrier && g.carryMove))) {
    if (g.carryMove?.kind === "dive")
      ctx.translate(0, -4 * Math.sin((Math.PI * g.carryMove.n) / 15));
    else {
      ctx.translate(0, 1);
      ctx.rotate(0.22);
    }
  }
  if (react) {
    ctx.translate(0, -react.z - 5);
    ctx.rotate(react.tilt * (left ? -1 : 1));
    ctx.translate(0, 5);
  }
  // Plant the hands, rise through a crouch and straighten over planted feet.
  if (a.diveRecovery && a.fall && (id === 43 || id === 42)) {
    const rise = 1 - a.fall / 16;
    ctx.translate((left ? -1 : 1) * Math.round(3 * (1 - rise)), 3);
    ctx.scale(1, 0.62 + 0.38 * rise);
    ctx.translate(0, -3);
  }
  // Enlarge field art around the feet without scaling movement or shadows.
  ctx.scale(1.15, 1.15);
  const wrap = react?.stagger && id >= 90 && a === g.carrier && !g.loose;
  const artwork = uniformSprite(wrap ? id + 6 : animationCell(a, id, react), a.i, (a.p || person(a.i, a.r)).num, left, mobileField);
  ctx.drawImage(
    (mode === "ready" || (mode === "kick" && g.kind === "punt")) &&
      stance &&
      !moving &&
      (id === 42 || id === 43)
      ? stanceFrame(a, id, artwork, g.age)
      : artwork,
    -12,
    -15,
    24,
    20,
  );
  if (wrap) {
    const step = id - 90;
    ball([0,-1,-1,-1,-2,-2][step], 0, [5,6,5,5,3,2][step], true);
  }
  ctx.restore();
}
// Emit in world coordinates on simulation ticks. Replay frames share immutable
// events. The effects never consume the football simulation's random sequence.
function fieldEffects(first) {
  g.highCatch = first ? null : nextHighCatch();
  // Timestamp the change once per simulation tick, independent of render rate.
  const owner = mode === "live" && !g.flight && !g.transfer && !g.loose ? g.carrier : null;
  if (first) g.shieldAt = null;
  else if (owner && owner !== g.shieldOwner) g.shieldAt = g.frame;
  g.shieldOwner = owner;
  if (first) {
    g.debris = [];
    g.trail = [];
    g.hitAt = null;
    g.lastGrab = null;
  }
  if (!["live", "airKick", "dead"].includes(mode)) return;
  const list = (g.debris || []).filter((e) => ticks - e.t < e.life);
  if (mode !== "dead") {
    for (const a of g.actors) {
      if (
        a.fall ||
        a.dive ||
        a.lock ||
        a.jump ||
        g.highCatch?.a === a ||
        a.wind ||
        (g.grab && (g.grab.a === a || a === g.carrier)) ||
        Math.hypot(a.dx, a.dy) < 0.45
      )
        continue;
      const primary =
        (a === g.carrier && !g.flight) ||
        (a.def && playing(a.i) && a.k === g.chosen);
      // Fractional strides can cross a footfall without landing exactly on it.
      if ((a.anim + a.k * 3) % (primary ? 7 : 24) >= a.stride) continue;
      const speed = Math.hypot(a.dx, a.dy);
      list.push({
        t: ticks,
        x: a.x - (3 * a.dx) / speed,
        y: a.y - (2 * a.dy) / speed,
        dx: a.dx / speed,
        dy: a.dy / speed,
        seed: (ticks + a.k * 13) % 29,
        life: primary ? 16 : 11,
        type: primary ? "run" : "step",
      });
    }
  }
  if (g.grab && g.lastGrab !== g.grab)
    list.push({
      t: ticks,
      x: g.carrier.x,
      y: g.carrier.y,
      life: 12,
      type: "contact",
    });
  g.lastGrab = g.grab;
  if (g.truckHit?.t === ticks)
    list.push({ ...g.truckHit, life: 15, type: "contact", stagger: true });
  if (g.hitAt === ticks)
    list.push({
      t: ticks,
      x: g.carrier.x,
      y: g.carrier.y,
      life: 23,
      hit: g.impact,
      type: "tackle",
    });
  g.debris = list;
  const f = g.flight;
  if (f) {
    const [x, height] = visiblePass(f);
    g.trail = [...(g.trail || []).slice(-9), [x, f.y - height]];
  } else g.trail = [];
}
// Transparent AniCraft cells. No per-particle paths or random draws in the render loop.
function turf(cam, front = false) {
  if (quietMotion.matches) return;
  for (const e of g.debris || []) {
    const t=ticks-e.t, age=t/e.life;
    const impact=e.type==="tackle" || e.type==="contact";
    const behind = e.hit?.hitStick || e.stagger;
    if (age<0 || age>=1 || (impact && !behind)!==front) continue;
    const x=e.x-cam, y=48+e.y;
    ctx.save();
    if (!impact) {
      const size=(e.type==="step" ? 9 : 16) + (e.seed||0)%4;
      ctx.translate(x, y - e.dy * t * .32);
      ctx.scale(e.dx < 0 ? -1 : 1, 1);
      ctx.globalAlpha=Math.min(1,(1-age)*2);
      ctx.drawImage(uniformSprite(160+Math.floor(age*8),0),-size*.9,-size*.69,size,size*.84);
    } else {
      const heavy=e.hit?.hard || e.life===15;
      const size=e.hit?.monster ? 78 : heavy ? 57 : e.hit ? 43 : 27;
      const duration=e.hit?.monster ? 16 : heavy ? 13 : 10;
      if (t<duration) {
        const first=e.hit?.monster ? 184 : heavy ? 176 : 168;
        ctx.globalAlpha=Math.min(1,2*(1-t/duration));
        ctx.drawImage(uniformSprite(first+Math.floor(t*8/duration),0),x-size/2,y-6-size*.4,size,size*.8);
      }
      if (e.hit && t>=5) {
        const u=(t-5)/(e.life-5);
        ctx.globalAlpha=Math.min(1,2*(1-u));
        ctx.translate(x+e.hit.x*t*.25,y+1);
        for (let j=0;j<2;j++) {
          ctx.scale(-1,1);
          ctx.drawImage(uniformSprite(160+Math.floor(u*8),0),-size*.53,-size*.28,size*.54,size*.35);
        }
      }
    }
    ctx.restore();
  }
}
function passTrail(cam) {
  const points = g.trail || [];
  if (g.flight?.tip) return;
  ctx.save();
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [X, Y] = points[i],
      p = i / points.length;
    const steps = Math.ceil(Math.hypot(X - x, Y - y) * 2);
    const speed = Math.min(1, Math.hypot(X - x, Y - y) / 5);
    const width = p * (.62 + .58 * speed);
    ctx.globalAlpha = p * p * (.48 + speed * .46);
    for (let n = 0; n < steps; n++) {
      const u = n / steps,
        xx = x + (X - x) * u - cam,
        yy = Math.max(mobileField ? 41 : -Infinity, 47 + y + (Y - y) * u);
      ctx.fillStyle = "#ff8b22";
      ctx.fillRect(xx - width, yy - width, 2 * width + .5, 2 * width + .5);
      ctx.fillStyle = p > .8 ? "#fffee1" : "#ffcf5a";
      ctx.fillRect(xx - p * 0.6, yy - p * 0.6, p + 0.5, p + 0.5);
    }
  }
  ctx.restore();
}

// Local coordinates face downfield. Keep the spot and all replay actors fixed.
function drawOffenseCelebration(c, cam) {
  const spike = g.offenseCelebration === "spike";
  const n = Math.max(0, g.age - (spike ? 0 : 9));
  const reduced = quietMotion.matches;
  const pose = (id, lift = 0, tilt = 0) => {
    ctx.save();
    ctx.translate(0, -lift);
    ctx.rotate(tilt);
    const frame = uniformSprite(id, c.i, c.p.num, dir(g.off) < 0, mobileField);
    ctx.drawImage(frame, -13.8, -17.25, 27.6, 23);
    ctx.restore();
  };
  ctx.save();
  ctx.translate(Math.round(c.x - cam), 47 + Math.round(c.y));
  ctx.scale(dir(g.off), 1);
  // Ease into the end zone without moving the recorded scoring position.
  if (spike && !reduced) ctx.translate(Math.min(12, n) * 0.66, 0);
  rect(-7, 1, 15, 2, "#022d3b77");
  rect(-5, 0, 10, 4, "#04162466");
  let bx = 4, by = -5, angle = 0;
  if (!spike) {
    if (n < 18 && !reduced) {
      pose(n < 12 ? 43 : 71);
      bx -= Math.max(0, n - 12) * 1.5;
    } else {
      bx = -5;
      by = -4;
      pose(reduced ? 74 : n < 24 ? 72 : n < 30 ? 73 : n < 75 ? 74 : n < 81 ? 73 : 72);
    }
  } else if (n < 12) {
    pose(reduced ? 75 : 6 + Math.floor(n / 3));
    if (!reduced) {ctx.restore();return;}
  } else {
    const lift = !reduced && n >= 21 && n < 39 ? 3 * Math.sin((n - 21) * Math.PI / 18) : 0;
    const frame = n < 21 ? 4 : n < 27 ? 5 : n < 36 ? 6 : n < 39 ? 7 :
      n < 42 ? 8 : n < 51 ? 9 : n < 57 ? 10 : n < 63 ? 0 : 1;
    pose(71 + frame, lift, !reduced && frame === 9 ? 0.17 : 0);
    if (n < 42) {
      const grip = [[2,-6],[-7,-11],[-5,-16.5],[0,-16.5],[7,-10]][frame-4];
      bx = grip[0];
      by = grip[1] - lift;
      if (frame === 8) angle = 1.25;
    } else {
      const t = n - 42;
      const arc = (start, duration) => {
        const u = clamp((t - start) / duration, 0, 1);
        return 4 * u * (1 - u);
      };
      bx = 8 + Math.min(t, 35) * 0.47;
      by = t < 3 ? t - 4 : -1 - 10 * arc(3, 21) - 4 * arc(24, 12);
      angle = 1.55 + Math.min(t, 37) * 0.21;
      rect(bx - 2, 1, 5, 1, "#19081777");
      if (!reduced && t >= 3 && t < 15) {
        for (let j = 0; j < 9; j++)
          rect(9 + (j - 4) * (t - 3) / 12 * 2.3, 1 - arc(3, 12) * (j % 3 + 2),
            0.65, 0.75, j % 2 ? "#ffbb66" : "#fff4c5");
      }
    }
  }
  ctx.translate(bx, by);
  ctx.rotate(angle);
  ctx.drawImage(leather(2), -3.3, -3.3, 6.6, 6.6);
  ctx.restore();
}

// Original pixel insignia. The 11 x 9 masks are mirrored with the helmet.
const insignia = [
  [0x1fc, 0x3f8, 0x30, 0x7fe, 0x3fc, 0x70, 0xc0, 0x180, 0x100],
  [0x70, 0xd8, 0x18c, 0x306, 0x673, 0x306, 0x18c, 0xd8, 0x70],
  [0, 0x60, 0xf1, 0x19b, 0x30e, 0x63c, 0x78, 0x30, 0],
  [0x7ff, 0x3fe, 0x70, 0x70, 0x1fc, 0xf8, 0x70, 0x20, 0x20],
  [0x7ff, 0x3fe, 0x1c, 0x7f8, 0x3f0, 0x38, 0x1f0, 0xe0, 0x40],
  [0x673, 0x673, 0x7ff, 0x7ff, 0x3fe, 0x3de, 0x38e, 0x38e, 0x78f], // CIN fortress
  [0x60, 0x70, 0x678, 0x33c, 0x19e, 0x33c, 0x678, 0x70, 0x60],
  [0x20, 0x32, 0x1b6, 0x1fc, 0x3fe, 0x38e, 0x1dc, 0xf8, 0x70],
  [0x222, 0x777, 0x3fe, 0x1fc, 0x1fc, 0, 0x1fc, 0xf8, 0x70],
  [0x20, 0x70, 0xf8, 0x1dc, 0x38e, 0x667, 0x20, 0x70, 0xf8],
  [0x020, 0x222, 0x104, 0x0f8, 0x1fc, 0x5fd, 0x7ff, 0, 0x1fc], // KC sunrise
  [0x660, 0x330, 0x198, 0xcc, 0x66, 0xcc, 0x198, 0x330, 0x660],
  [0x20, 0x70, 0xfa, 0x1df, 0x38e, 0x71c, 0x238, 0x70, 0x20],
  [0x020, 0x070, 0x0f8, 0x070, 0x1fc, 0x0f8, 0x3fe, 0x070, 0x070], // SEA fir
  [0x707, 0x38e, 0x1dc, 0xf8, 0x70, 0xf8, 0x1dc, 0x38e, 0x707],
  [0x20, 0x70, 0x70, 0x1fc, 0x1fc, 0x70, 0x777, 0x3fe, 0x1fc],
  [0x070, 0x0f8, 0x1fc, 0x1fc, 0x1fc, 0x3fe, 0x7ff, 0, 0x070], // PHI bell
  [0x20, 0x124, 0x1fc, 0xf8, 0x7ff, 0xf8, 0x1fc, 0x124, 0x20],
  [0x222, 0x36c, 0x1fc, 0x1fc, 0x70, 0x70, 0xf8, 0x1dc, 0x38e],
  [0x199, 0x333, 0x666, 0x666, 0x666, 0x333, 0x199, 0xcc, 0x44],
  [0x1ff, 0x3fe, 0x380, 0x3fc, 0x1fe, 0xe, 0x70e, 0x7fc, 0x3f8],
  [0x20, 0x70, 0xf8, 0x1dc, 0x38e, 0x707, 0x20, 0x70, 0x20],
  [0x401, 0x603, 0x707, 0x38e, 0x1dc, 0xf8, 0x70, 0x20, 0x20],
  [0x20, 0x70, 0x3fe, 0x1fc, 0x70, 0x633, 0x367, 0x1fe, 0x78],
  [0x1c, 0x3e, 0x73, 0x3e0, 0x7ff, 0x3e0, 0x73, 0x3e, 0x1c],
  [0x33, 0x66, 0xcc, 0x198, 0x330, 0x198, 0xcc, 0x66, 0x33],
  [0x20, 0x70, 0x20, 0x1fc, 0x3fe, 0x222, 0x70, 0xf8, 0x20],
  [0x7ff, 0x3fe, 0x1c0, 0x3fc, 0x1f8, 0xe0, 0x70, 0x38, 0x1c],
  [0x38, 0xfc, 0x1ce, 0x380, 0x700, 0x380, 0x1ce, 0xfc, 0x38],
  [0x71c, 0x39e, 0x1cf, 0xe7, 0x73, 0x39, 0x1c, 0xe, 0x7],
  [0x777, 0x3fe, 0x1dc, 0xf8, 0x70, 0x20, 0x70, 0xf8, 0x20],
  [0x603, 0x707, 0x38e, 0x1dc, 0x1fc, 0xf8, 0x70, 0x70, 0x20],
];
function crest(r, i, trim, shell) {
  const luminance = (c) =>
    [1, 3, 5].reduce(
      (v, n, k) => v + [0.3, 0.6, 0.1][k] * parseInt(c.slice(n, n + 2), 16),
      0,
    );
  const light = luminance(shell) > 134;
  let color =
    Math.abs(luminance(trim) - luminance(shell)) > 78
      ? trim
      : light
        ? "#0c213a"
        : "#fff6d5";
  if (teams[i].legacy === "KC") color = "#ffcd39";
  for (let pass = 0; pass < 2; pass++)
    insignia[i].forEach((row, y) => {
      for (let x = 0; x < 11; x++)
        if (row & (1024 >> x)) {
          const d = 1 - pass;
          r(
            13 + 2 * x - d,
            17 + 2 * y - d,
            2 + d * 2,
            2 + d * 2,
            pass ? color : light ? "#ffffffb0" : "#041427",
          );
        }
    });
}
function ribbon(x, y, w, h, color) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  rect(x, y, w, h, color);
  for (let j = 0; j < 5; j++)
    rect(
      x,
      y + (j * h) / 5,
      w,
      h / 5 + 1,
      ["#ffffff16", "#ffffff0b", "#00000004", "#00051b13", "#00051b27"][j],
    );
  for (let k = -h; k < w + h; k += 13) {
    ctx.fillStyle = "#ffffff08";
    ctx.beginPath();
    ctx.moveTo(x + k, y);
    ctx.lineTo(x + k + 4, y);
    ctx.lineTo(x + k + 4 - h * 0.55, y + h);
    ctx.lineTo(x + k - h * 0.55, y + h);
    ctx.fill();
  }
  ctx.restore();
}
function stadiumLights(t) {
  const beams = surface("beam", 796, 298, (c, r) => {
    for (let s of [-1, 1]) {
      c.save();
      c.translate(s < 0 ? 0 : 796, 0);
      c.scale(-s, 1);
      for (let y = 0; y < 290; y++) {
        r(65 + y * 0.55, y, 58 + y * 0.5, 1, "#b2dcff0e");
        r(70 + y * 0.16, y, 15 + y * 0.27, 1, "#ffe7b310");
      }
      c.restore();
    }
    for (let j = 0; j < 78; j++)
      r((j * 149) % 796, 166 + ((j * 137) % 121), 3, 2, "#ffffff78");
  });
  ctx.drawImage(beams, 0, 0, 398, 149);
  for (let j = 0; j < 6; j++) {
    let n = Math.floor(t / 5) * 6 + j,
      x = (n * 127 + 23) % 394,
      y = 88 + ((n * 37) % 53);
    rect(x - 2, y, 5, 1, "#ffffffbf");
    rect(x, y - 2, 1, 5, "#fffffff0");
  }
}
function arenaDeck() {
  const img = surface("deck", 704, 174, (c, r) => {
    r(0, 0, 704, 174, "#081729");
    for (let i = 0; i < 2; i++) {
      let col = club(i).uniforms[0][2];
      r(i * 352, 0, 352, 54, shade(col, -0.54));
      for (let j = 0; j < 54; j++)
        r(i * 352, j, 352, 1, "rgba(4,14,30," + j / 55 + ")");
      for (let j = 0; j < 9; j++)
        for (let k = 0; k < 42; k++)
          r(i ? 704 - j * 11 - k : 0 + j * 11 + k, k, 5, 1, "#ffffff0a");
    }
    r(351, 5, 2, 42, "#6fadc94f");
  });
  ctx.drawImage(img, 0, 169, 352, 87);
}

// All signage, pitch artwork and stands are generated locally.
const artCache = new Map();
function surface(id, w, h, paint) {
  if (artCache.has(id)) return artCache.get(id);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const z = c.getContext("2d", { willReadFrequently: true });
  z.imageSmoothingEnabled = false;
  paint(z, (x, y, a, b, color) => {
    z.fillStyle = color;
    z.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
  });
  z.getImageData(0, 0, 1, 1);
  artCache.set(id, c);
  return c;
}
function shade(col, v) {
  let n = parseInt(col.slice(1), 16);
  return (
    "#" +
    [16, 8, 0]
      .map((k) => {
        let x = (n >> k) & 255;
        return Math.round(v > 0 ? x + (255 - x) * v : x * (1 + v))
          .toString(16)
          .padStart(2, "0");
      })
      .join("")
  );
}
function seedStream(n) {
  return () =>
    ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) >>> 8) / 16777216;
}
function blimpRocks() {
  return !quietMotion.matches && ticks % 240 >= 120;
}
function badge(c, x, y, w, rocks = false) {
  c.save();
  c.translate(x, y);
  c.scale(w / 100, w / 100);
  c.transform(1, 0, -0.19, 1, 0, 0);
  const glyph = rocks ? [
    "111001111011110100101111",
    "100101001010000101001000",
    "111001001010000110001111",
    "101001001010000101000001",
    "100101111011110100101111",
  ] : [
    "11111011111011000",
    "11001011000011000",
    "11110011110011000",
    "11001011000011000",
    "11111011000011111",
  ];
  for (const [h, col] of [
    [4, "#031424"],
    [2, rocks ? "#ed6434" : "#13b9ae"],
    [0, rocks ? "#ffce50" : "#fffbe6"],
  ]) {
    c.fillStyle = col;
    c.beginPath();
    glyph.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (v === "1") c.rect((rocks ? -60 : -42) + i * 5, -12 + j * 5 + h, 5, 5);
      }),
    );
    c.fill();
  }
  c.restore();
}
function print(c, s, x, y, size, col, align = "center") {
  c.font = fontAt(size * 0.72);
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillStyle = col;
  c.fillText(s, x, y, s.length > 2 ? 275 : 36);
}
function helmetArt(i) {
  return surface("lid" + i, 80, 80, (c, r) => {
    const [shell, accent, , , , stripe] = teams[i].uniforms[0];
    const trim = accent.toLowerCase() === shell.toLowerCase() ? stripe : accent;
    for (let j = 3; j < 67; j++) {
      const a = Math.sqrt(Math.max(0, 1 - ((j - 34) / 32) ** 2)),
        l = Math.floor(34 - 32 * a),
        end = Math.round(34 + 32 * a);
      const right =
        j < 32
          ? end
          : j < 42
            ? 47 - (j - 32)
            : j < 62
              ? 38 + Math.floor((j - 42) * 0.42)
              : 45;
      if (l >= right) continue;
      r(l - 2, j, right - l + 4, 1, "#061423");
      r(
        l,
        j,
        right - l,
        1,
        j < 9
          ? shade(shell, 0.4)
          : j > 54
            ? shade(shell, -0.5)
            : j > 45
              ? shade(shell, -0.26)
              : shell,
      );
      if (j < 32) {
        const team = teams[i].legacy;
        if (team === "PHI" || team === "CIN") {
          r(end - 8, j, 2, 1, trim);
          r(end - 4, j, 2, 1, trim);
        } else r(end - 8, j, 5, 1, team === "KC" ? stripe : trim);
        r(end - 10, j, 1, 1, "#fff8da");
      }
      if (j > 7 && j < 29) r(l + 4, j, 3, 1, shade(shell, 0.45));
      if (j > 34 && j < 42) r(4, j, 22 - (j - 34) * 2, 1, shade(shell, -0.19));
    }

    // Stepped reflections, vents and recessed eye shield.
    for (let j = 0; j < 12; j++) {
      r(15 + j * 2, 11 - Math.floor(Math.min(j, 5) / 2), 2, 2, "#ffffff8c");
      if (j < 8) r(6 + j * 2, 42 - j, 2, 2, "#06142832");
    }
    for (let x of [38, 43]) {
      r(x, 16, 3, 2, "#061326");
      r(x, 18, 3, 1, "#ffffff97");
    }
    for (let j = 0; j < 15; j++) {
      let start = Math.max(38, 47 - j);
      r(start, 33 + j, 65 - start, 1, j < 9 ? "#091528" : "#15293a");
      if (j < 6) r(47 - j, 34 + j, 15, 1, j < 2 ? "#9bd8ec" : "#305678");
    }
    r(28, 56, 9, 3, "#071e30");
    r(29, 56, 6, 1, "#ffffffe0");
    crest(r, i, trim, shell);
    r(39, 32, 28, 4, "#071722");
    r(42, 31, 23, 2, "#dde9ef");
    for (const [u, v, l, b] of [
      [42, 41, 32, 3],
      [37, 49, 40, 3],
      [43, 60, 33, 3],
      [47, 67, 24, 3],
      [67, 42, 3, 27],
      [74, 49, 3, 14],
      [54, 49, 3, 19],
      [36, 48, 3, 13],
    ]) {
      r(u - 1, v - 1, l + 2, b + 2, "#081724");
      r(u, v, l, b, "#809baa");
      r(u, v, b > 3 ? 1 : l, b > 3 ? b : 1, "#dceaf0");
    }
    r(25, 44, 9, 9, "#081523");
    r(26, 45, 7, 7, shade(shell, -0.36));
    r(28, 47, 3, 3, "#081523");
    r(36, 49, 3, 3, white);
    r(40, 58, 6, 4, trim);
  });
}
function helmet(i, x, y, w, flip = false) {
  const h = helmetArt(i);
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(h, -w / 2, 0, w, w);
  ctx.restore();
}
let arenaKey = "";
function arena() {
  const key = selected.join("/") + "/" + homeSide();
  if (key !== arenaKey) {
    for (const k of artCache.keys())
      if (!k.startsWith("lid")) artCache.delete(k);
    arenaKey = key;
    // Prepare one cached surface at a time between frames during selection.
    const jobs = [
      () => pitch(),
      ...Array.from({ length: 12 }, (_, i) => () => crowdFrame(i)),
    ];
    function warm() {
      if (
        key !== arenaKey ||
        !jobs.length ||
        !["menu", "list", "call", "ready", "kick"].includes(mode)
      )
        return;
      jobs.shift()();
      if (jobs.length) setTimeout(warm, 24);
    }
    setTimeout(warm, 65);
  }
}
// One transparent flag strip above 71 pixels of seating. Build four idle
// and eight home-cheer frames once per matchup, shared by all cameras.
function crowdFrame(phaseIndex) {
  return surface("fans" + phaseIndex, 400, 88, (c, r) => {
    const host = hostClub(),
      team = host.uniforms[0][2],
      visitor = club(1 - homeSide()).uniforms[0][2];
    const gold = "#ffcb59",
      nav = "#061326",
      cream = "#fff6d7",
      panel = shade(team, -0.32);
    const cheer = phaseIndex >= 4,
      n = cheer ? phaseIndex - 4 : phaseIndex;
    const angle = (n * 2 * Math.PI) / (cheer ? 8 : 4);
    c.translate(0, -41);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "8px Anton, sans-serif";
    function label(value, x, y, color) {
      c.fillStyle = color;
      c.fillText(value, x, y, 46);
    }
    function flag(x, y, col) {
      r(x, y - 12, 1, 19, "#afc8d6");
      for (let i = 0; i < 15; i++) {
        let k = y - 12 + Math.round(Math.sin(i * 0.38 - angle) * i * 0.15);
        r(x + i + 1, k, 1, 9, col);
        r(x + i + 1, k + 7, 1, 1, cream);
        if (i >= 5 && i <= 9) r(x + i + 1, k + 2, 1, 3, cream);
      }
    }

    const rand = seedStream(117 + host.order * 997);
    r(0, 58, 400, 74, nav);
    for (let section = 0; section < 4; section++) {
      const left = section * 100;
      for (let j = 0; j < 5; j++) {
        let y = 58 + j * 5;
        r(left, y, 100, 5, j % 2 ? "#11243c" : "#142d44");
        for (let i = 0; i < 25; i++) {
          let x = left + i * 4 + 1,
            y0 = y + (rand() > 0.7 ? 1 : 0);
          const shirt =
            rand() < 0.65 ? team : rand() < 0.45 ? cream : "#526685";
          r(x, y0 + 2, 3, 3, shirt);
          r(x + 1, y0, 2, 2, rand() < 0.5 ? "#c68160" : "#ffe1b5");
        }
        r(left + 44, y, 10, 5, "#263b55");
        r(left + 44, y, 10, 1, "#637184");
      }
    }
    for (let i = 0; i < 8; i++) flag(10 + i * 51, 59, i % 2 ? team : "#162e48");
    r(0, 81, 400, 14, nav);
    r(0, 81, 400, 1, "#8aabba");
    r(0, 93, 400, 1, gold);
    for (let i = 0; i < 5; i++) {
      const x = i * 80;
      r(x + 1, 83, 78, 9, i % 2 ? panel : "#142f4e");
      label(
        i % 2 ? host.name : cheer ? "MAKE NOISE" : "BFL   ROCKS",
        x + 40,
        88,
        cream,
      );
      for (let j = 0; j < 3; j++)
        for (let side of [-1, 1]) {
          let u = x + 40 + side * (34 - 4 * j);
          for (let v = -2; v <= 2; v++)
            r(
              u + side * Math.abs(v),
              88 + v,
              2,
              1,
              (j + n) % 3 === 0 ? gold : "#fd924a",
            );
        }
    }
    for (let j = 0; j < 3; j++) {
      const y = 99 + 11 * j;
      for (let i = 0; i < 41; i++) {
        const x = i * 10 + (j % 2 ? 3 : -2);
        if (i % 10 === 0) {
          r(x, y, 9, 13, "#304055");
          for (let q = 0; q < 3; q++) r(x, y + q * 4, 9, 1, "#7a8da3");
          continue;
        }
        const seed = Math.floor(rand() * 61),
          home = rand() < 0.81,
          skin = ["#a26045", "#ea9963", "#ffce93", "#92513c"][seed % 4];
        const color = home
          ? seed % 5
            ? team
            : cream
          : seed % 2
            ? visitor
            : "#34547b";
        const phase = angle + i * 0.4 + j + (seed % 3),
          loud = home && cheer;
        let lift = loud
          ? Math.max(0, Math.round(4 * Math.sin(phase)))
          : Math.round(Math.sin(phase) * 0.55);
        const d = y - lift;
        r(x + 1, d + 6, 8, 8, shade(color, -0.3));
        r(x + 2, d + 6, 6, 6, color);
        r(x + 3, d + 1, 5, 5, skin);
        r(x + 3, d, 5, 2, seed % 3 ? color : "#33253a");
        r(x + 2, d + 1, 6, 1, seed % 3 ? shade(color, 0.4) : "#231e28");
        r(x + 3, d + 3, 1, 1, nav);
        r(x + 6, d + 3, 1, 1, nav);
        if (loud) r(x + 4, d + 5, 2, 1, nav);
        if (seed % 4 === 1) r(x + 3, d + 3, 5, 1, nav);
        if (seed % 3 !== 1)
          r(x + 4, d + 8, 2, 3, color === cream ? team : cream);
        for (let k of [0, 8]) {
          let up = loud || (home && seed % 9 === 0 && k > 0);
          r(x + k, d + (up ? 2 : 7), 2, up ? 7 : 4, color);
          r(x + k, d + (up ? 0 : 10), 2, 2, skin);
        }
        if (home && seed % 9 === 0 && j !== 0) {
          const sway = Math.round(2 * Math.sin(phase));
          r(x + 8, d - 4, 3, 5, gold);
          r(x + 8 + sway, d - 7, 2, 5, gold);
          r(x + 7, d - 3, 1, 2, gold);
        }
        if (loud && seed % 6 === 1 && j !== 0) {
          r(x, d - 3, 10, 3, cream);
          r(x + 2, d - 2, 6, 1, team);
        }
      }
    }
    // Brief camera flashes on the home crowd's loudest beats.
    if (cheer && n % 3 === 0) {
      const x = [22, 159, 373][n / 3], y = n === 3 ? 110 : 70;
      r(x - 3, y, 7, 1, cream);
      r(x, y - 3, 1, 7, cream);
      r(x - 1, y - 1, 3, 3, "#ffffff");
    }
  });
}
function currentCrowd() {
  return crowdFrame(
    quietMotion.matches ? 0 : crowdPhase(g, mode, ticks, homeSide()),
  );
}

function crowdPhase(game, state, frame, home) {
  const idle = (frame >> 3) & 3;
  if (game && state === "final" && homeCheer(game,state,home)) return 4 + ((frame >> 2) & 7);
  if (!game || (state !== "live" && state !== "dead")) return idle;
  // Use simulation time so muted games and replays get the same response.
  const score = state === "dead" && ["TOUCHDOWN!", "FIELD GOAL GOOD", "EXTRA POINT GOOD"].includes(game.msg);
  const bigReturn = state === "dead" && game.msg?.startsWith("RETURN") &&
    game.carrier && (game.carrier.x - game.snapX) * dir(game.off) >= 200;
  const surge = score && game.age < 108 + (game.offenseCelebration === 'spike' ? celebrationFrames : 0) ? 1 : bigReturn && game.age < 63 ? 0.68 : 0;
  const energy = homeCheer(game, state, home, surge);
  if (energy < 0.46 || (state === "dead" && !score && game.age >= 90)) return idle;
  return 4 + (Math.floor(frame / (energy >= 0.8 ? 4 : 6)) & 7);
}
function stands(x, y, w, h, offset = 0, scale = 1) {
  const img = currentCrowd(),
    tw = Math.round(320 * scale);
  const flags = Math.round((h * 17) / 71);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y - flags, w, h + flags);
  ctx.clip();
  for (let u = x - (((offset % tw) + tw) % tw); u < x + w; u += tw)
    ctx.drawImage(img, Math.floor(u), y - flags, tw, h + flags);
  ctx.restore();
}
// The field camera has room for just the front row and pennants. Keep
// their baseline fixed when the mobile camera follows a breakaway.
function fieldFans(x, w, offset) {
  const img = currentCrowd(),
    bottom = mobileField ? 41 : 38;
  for (let u = x - (((offset % 200) + 200) % 200); u < x + w; u += 200) {
    const left = Math.floor(u);
    ctx.drawImage(img, 0, 0, 400, 17, left, 23, 200, 7);
    ctx.drawImage(img, 0, 72, 400, 16, left, 30, 200, bottom - 30);
  }
}
// Keep the sunset independent of uniform and crowd cache changes.
let exhibitionStadium;
function exhibitionBackdrop(list = false) {
  exhibitionStadium ??= stadiumCanvas(960, 700);
  if (list) {
    ctx.drawImage(exhibitionStadium, 0, 0, 352, 256);
    rect(0, 0, 352, 256, "#04132abf");
    return;
  }
  // Frame the skyline between the logo and helmets, with turf at their feet.
  ctx.drawImage(exhibitionStadium, 0, -64, 352, 239);
  rect(0, 0, 352, 100, "#04132936");
}
function lobby() {
  arena();
  exhibitionBackdrop();
  rect(0, 50, 352, 16, "#07172dd9");
  stands(0, 100, 352, 29);
  rect(0, 100, 352, 29, "#06142862");
  rect(0, 128, 352, 3, sky);
  arenaDeck();
  for (let i = 0; i < 3; i++)
    for (let d of [-1, 1])
      rect(
        d < 0 ? 71 + i * 7 : 245,
        11 + 5 * i,
        36 - 7 * i,
        3,
        i === 1 ? "#ff7842" : sky,
      );
  badge(ctx, 176, 17, 107);
  center("BIGTIME FOOTBALL LEAGUE", 176, 38, white);
  for (let j = -1; j <= 1; j++) star(173 + j * 12, 64, j === 0 ? yellow : sky);
}
function pitch() {
  const subdued = mobile.matches;
  return surface(subdued ? "pitch-touch" : "pitch", 4480, 680, (c, r) => {
    c.scale(2, 2);
    const rand = seedStream(904);
    c.translate(320, 6);
    r(-320, -6, 2240, 340, "#092f30");
    for (let i = 0; i < 20; i++)
      r(80 * i, 0, 80, 320, i % 2 ? "#117651" : "#15865a");

    for (let j = 0; j < 32; j++) {
      r(0, j * 10, 1600, 10, j % 2 ? "#06342e09" : "#c6fca006");
      for (let d of [0, 1])
        r(
          0,
          d ? 319 - j : j,
          1600,
          1,
          "rgba(0,22,34," + (0.22 - j * 0.0068) + ")",
        );
    }
    for (let j = 0; j < 12500; j++)
      r(
        rand() * 1600,
        rand() * 320,
        rand() * 3 + 1,
        1,
        j % 2 ? "#b9fa8711" : "#032d2c1d",
      );
    const host = selected[homeSide()];
    const base = teams[host].uniforms[0][2];
    for (let i = 0; i < 2; i++) {
      const x = i ? 1600 : -160;
      r(x, 0, 160, 320, base);
      for (let k = 0; k < 320; k++)
        for (let j = 0; j < 5; j++)
          r(x + ((k + 40 * j) % 160), k, 8, 1, "#05192e26");
      c.save();
      c.translate(x + 80, 160);
      c.rotate(i ? Math.PI / 2 : -Math.PI / 2);
      zone(c, host, i === 1);
      c.restore();
      for (const y of [0, 310]) r(x + (i ? 2 : 151), y, 7, 10, "#ff7622");
    }
    for (let n = 0; n <= 100; n++) {
      const x = 16 * n;
      if (n % 5 === 0)
        r(x - 1, 0, n === 0 || n === 100 ? 4 : 2, 320, subdued ? "#d9f8df6e" : "#e0ffe5bc");
      for (let y of [4, 127, 186, 304]) r(x, y, 2, 10, subdued ? "#d4fedc79" : "#ceffe3bf");
      if (n > 0 && n < 100 && n % 10 === 0) {
        for (const top of [true, false]) {
          c.save();
          c.translate(x, top ? 55 : 265);
          if (top) c.rotate(Math.PI);
          for (let d of [-1, 1]) {
            const digit = d < 0 ? Math.min(n, 100 - n) / 10 : 0;
            c.font = '31px "Jersey 10"';
            c.textAlign = "center";
            c.textBaseline = "middle";
            c.fillStyle = "#07423388";
            c.fillText(digit, 9 * d, 2);
            c.fillStyle = subdued ? "#d0f4deb0" : "#def6df";
            c.fillText(digit, 9 * d, 0);
          }
          if (n !== 50) {
            const d = (n < 50 ? -1 : 1) * (top ? -1 : 1);
            for (let a = 0; a < 6; a++)
              r(d * (19 + a), a - 5, 1, 11 - 2 * a, subdued ? "#c8efdb99" : "#c8efdb");
          }
          c.restore();
        }
      }
    }
    r(-160, -3, 1920, 5, white);
    r(-160, 318, 1920, 5, white);
    r(-161, 0, 4, 320, white);
    r(1758, 0, 4, 320, white);
    for (const x of [-160, 1760]) {
      r(x - 4, 105, 8, 110, "#ffc451");
      r(x - 12, 145, 24, 32, "#122239");
      r(x - 8, 145, 16, 5, sky);
    }
    c.save();
    c.translate(800, 160);
    for (let j = 0; j < 3; j++) {
      const w = 69 - j * 4;
      c.fillStyle = [white, "#0ed8bf", "#0a2036"][j];
      c.beginPath();
      c.moveTo(-w, -33 + j * 3);
      c.lineTo(w, -33 + j * 3);
      c.lineTo(w - 10, 17 - j);
      c.lineTo(0, 42 - j * 3);
      c.lineTo(-w + 10, 17 - j);
      c.closePath();
      c.fill();
    }
    for (let k = 0; k < 6; k++) r(-52 + k * 18, -25, 8, 37, "#599bbe16");
    badge(c, 0, -3, 114);
    for (let i = -1; i <= 1; i++) r(i * 10 - 3, 20, 6, 4, "#ff9850");
    c.restore();
  });
}
function paintField(cam) {
  arena();
  const pad = fieldPad(),
    w = viewWidth();
  rect(-pad, 0, w, 224, navy);
  ctx.drawImage(pitch(), -cam - 160, 44, 1120, 170);
  rect(-pad, 41, w, 3, "#081a2b");
  rect(-pad, 43, w, 1, sky);
  const wall = surface("rail", 400, 12, (c, r) => {
    r(0, 0, 400, 12, "#081829");
    r(0, 0, 400, 1, "#8bbaca");
    for (let k = 0; k < 2; k++) {
      const x = k * 200;
      for (let j = 0; j < 8; j++)
        r(x + 6 + j * 9, 4, 6, 3, shade(club(k).uniforms[0][2], 0.33));
      badge(c, x + 99, 6, 24);
      for (let j = 0; j < 8; j++)
        r(x + 124 + j * 9, 4, 6, 3, shade(club(k).uniforms[0][2], 0.33));
    }
  });
  for (let x = -pad - (((cam % 200) + 200) % 200); x < 256 + pad; x += 200)
    ctx.drawImage(wall, Math.round(x), mobileField ? 41 : 38, 200, mobileField ? 3 : 6);
  // Undo the carrier zoom for the skyline only. Players and the ball are
  // drawn afterwards, so even high passes stay in front of the mountains.
  ctx.save();
  const zoom = runZoom();
  if (zoom !== 1) {
    ctx.translate(runCamera.x, runCamera.y);
    ctx.scale(1/zoom, 1/zoom);
    ctx.translate(-runCamera.x, -runCamera.y);
  }
  const y = -fieldInset();
  panorama(-pad, y, w, 30-y, cam, true);
  fieldFans(-pad,w,cam-pad);
  ctx.restore();
  for (const x of [g.snapX, g.line]) {
    if (g.returning || mode === "airKick" || mode === "kick") break;
    const target = x === g.line;
    rect(x - cam - 1, 48, 3, 157, "#06203430");
    rect(x - cam, 48, 1, 157, target ? "#ffdb52c9" : "#62c5ffac");
    for (let y of [47, 204])
      rect(x - cam - 2, y, 5, 2, target ? yellow : "#62c5ff");
  }
}
function bowl() {
  arena();
  const w = viewWidth(),
    x = -fieldPad();
  rect(x, 0, w, 224, navy);
  panorama(x, 0, w, 103);
  stands(x, 101, w, 45);
  rect(x, 144, w, 14, black);
  rect(x, 144, w, 1, sky);
  rect(x, 157, w, 1, sky);
  badge(ctx, 128, 151, 25);
  if (mode !== "break" && mode !== "final")
    for (let i = -1; i <= 1; i++)
      center(
        i === 0 ? "" : nameOf(i > 0 ? 1 : 0),
        128 + i * 112,
        147,
        i ? white : sky,
      );
  stands(x, 158, w, 43, 32, 1.6);
  rect(x, 198, w, 4, shade(hostClub().uniforms[0][2], 0.1));
  rect(x, 202, w, 22, "#158256");
  rect(x, 205, w, 2, white);
}
function throughPosts(age = g.age) {
  bowl();
  const t = ((age - postStart) * 90) / postFrames,
    s = dir(g.kicker),
    u = Math.min(1, t / 78);
  const error = g.goalAim - 0.5;
  const offset = g.good
    ? error * 92
    : Math.sign(error) * (48 + Math.abs(error) * 75);
  const x = 128 + s * offset * Math.min(1, u * 1.42),
    y =
      191 -
      143 * Math.sin(u * Math.PI * 0.79) +
      u * u * (g.short ? 154 : 18) +
      Math.max(0, t - 78) * 6;
  const bar = 137;
  const post = (a, b, w, h) => {
    rect(a - 1, b - 1, w + 2, h + 2, "#342d23");
    rect(a, b, w, h, "#ffb51b");
    rect(a, b, w > h ? w : 1, w > h ? 1 : h, "#fff684");
  };
  function posts() {
    post(126, bar, 5, 66);
    post(85, bar, 87, 4);
    for (const px of [85, 168]) {
      post(px, 36, 4, 104);
      rect(px, 32, 4, 7, "#ff552b");
      rect(px + 4, 33, 5 + ((ticks >> 3) % 3), 2, "#ff7640");
    }
    rect(113, 201, 30, 3, "#07352b98");
    rect(120, 171, 17, 33, navy);
    rect(135, 172, 2, 30, "#34526c");
    for (let j = 0; j < 3; j++)
      rect(125, 192 + j * 3, 10, 1, shade(hostClub().uniforms[0][2], 0.28));
    rect(121, 172, 3, 31, sky);
    badge(ctx, 129, 183, 14);
  }
  const draw = () => {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    const z = t < 17 ? 2.5 : t < 35 ? 2 : t < 55 ? 1.5 : 1;
    ctx.scale(z, z);
    spinningBall(0, 0, kickPose(s));
    ctx.restore();
  };
  if (g.short || t < 55) {
    posts();
    draw();
  } else {
    draw();
    posts();
  }
  rect(-fieldPad(), 0, viewWidth(), 20, black);
  center(
    "BFL   " + (g.kind === "pat" ? "EXTRA POINT" : "FIELD GOAL"),
    128,
    6,
    white,
  );
}
function zone(c, host, right) {
  const t = teams[host],
    u = t.uniforms[0],
    gold = u[3],
    ink = "#06182a";
  c.fillStyle = "#00163330";
  c.fillRect(-157, -78, 314, 156);
  for (const side of [-1, 1]) {
    c.fillStyle = gold;
    c.fillRect(-152, side * 71 - 2, 304, 4);
    for (let a = 0; a < 3; a++) {
      c.save();
      c.translate(side * (54 + a * 27), -34);
      c.scale(side, 1);
      for (let j = -16; j <= 16; j++) {
        c.fillStyle = a === 0 ? white : gold;
        c.fillRect(-Math.abs(j), j, 14, 1);
      }
      c.restore();
    }
  }
  const lid = helmetArt(host);
  c.save();
  c.translate(0, -34);
  c.rotate(right ? -Math.PI / 2 : Math.PI / 2);
  if (right) c.scale(-1, 1);
  c.drawImage(lid, -31, -29, 62, 62);
  c.restore();
  c.font = '82px "Jersey 10"';
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.lineJoin = "round";
  const scale = Math.min(1, 286 / c.measureText(t.name).width);
  c.scale(scale, 1);
  c.strokeStyle = ink;
  c.lineWidth = 6 / scale;
  c.strokeText(t.name, 0, 54);
  c.fillStyle = white;
  c.fillText(t.name, 0, 52);
}
function yardText(text, x, y, size, color, width) {
  ctx.font = size + 'px "Jersey 10"';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y, width);
}

// City, park, sky palette, terrain, landmark, foreground.
const parks = {
  HFD: ["Charter Oak Field", 0, "river", "dome", "oak"],
  ALB: ["Empire Plaza", 2, "river", "plaza", "town"],
  ROC: ["High Falls Park", 4, "falls", "mill", "bridge"],
  SYR: ["Orange Hill Bowl", 1, "hills", "tower", "maple"],
  PVD: ["College Hill Field", 3, "river", "spire", "bridge"],
  PWM: ["Harbor Park", 3, "sea", "beacon", "sail"],
  SCR: ["Electric City Bowl", 4, "hills", "furnace", "rail"],
  ALL: ["Valley Forge Field", 1, "river", "stacks", "bridge"],
  AKR: ["Airship Field", 2, "hills", "blimp", "mill"],
  DAY: ["Flight Park", 0, "river", "biplane", "town"],
  TOL: ["Glass City Field", 3, "lake", "cable", "sail"],
  GRR: ["Grand River Park", 5, "river", "mill", "truss"],
  FWA: ["Three Rivers Field", 1, "river", "fort", "oak"],
  MAD: ["Isthmus Field", 5, "lake", "dome", "sail"],
  DSM: ["Golden Dome Park", 0, "plains", "dome", "farm"],
  BRN: ["Ozark Lights", 4, "lake", "wheel", "pine"],
  AUS: ["Violet Crown Field", 4, "river", "spire", "arch"],
  BHM: ["Ironworks Bowl", 1, "hills", "stacks", "rail"],
  MEM: ["Bluff City Park", 0, "river", "pyramid", "truss"],
  LOU: ["Derby Grounds", 2, "hills", "twin", "oak"],
  KNX: ["Sun Tower Field", 5, "hills", "sphere", "bridge"],
  CHS: ["Palmetto Park", 2, "sea", "cable", "palm"],
  SAV: ["River Street Field", 0, "river", "steamer", "oak"],
  LIT: ["Rock Bluff Bowl", 5, "river", "bluff", "arch"],
  BOI: ["Foothills Field", 2, "peaks", "dome", "pine"],
  RNO: ["Silver Strip Stadium", 4, "peaks", "casino", "town"],
  SPO: ["Cascade Field", 5, "falls", "tower", "pine"],
  FRE: ["Orchard Park", 0, "peaks", "barn", "orchard"],
  TUC: ["Saguaro Field", 1, "desert", "mesa", "cactus"],
  ABQ: ["Balloon Fiesta Bowl", 0, "desert", "balloons", "adobe"],
  COS: ["Summit Stadium", 2, "snow", "summit", "pine"],
  SLC: ["Great Salt Bowl", 3, "snow", "spire", "lake"],
};
const homeSide = () => (g?.host === 1 ? 1 : 0);
const hostClub = () => club(homeSide());
const parkName = (team) => parks[team.abbr][0].toUpperCase();
const parkSkies = [
  ["#3b316e", "#f87362", "#ffe19c"],
  ["#33225a", "#e05a63", "#ffba60"],
  ["#214395", "#719edd", "#ffc48d"],
  ["#061332", "#294a82", "#f39790"],
  ["#140f39", "#512b80", "#ff6692"],
  ["#123968", "#4a9aa6", "#ffc697"],
];

// Paint once per venue. Three seamless planes scroll at independent speeds.
function parkLayer(team, layer, compact) {
  const [, palette, terrain, landmark, front] = parks[team.abbr];
  const rocks = layer === 2 && landmark === "blimp" && blimpRocks();
  const [top, mid, base] = parkSkies[palette];
  const dark = "#101832",
    light = "#ffedb2",
    glow = "#ffba69",
    night = palette === 3 || palette === 4;
  const rand = seedStream(team.order * 541 + 991 + layer);
  return surface(
    "park-" + team.abbr + "-" + layer + "-" + compact + (rocks ? "-rocks" : ""),
    400,
    104,
    (c) => {
      const r = (x, y, w, h, color) => {
        c.fillStyle = color;
        c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      };
      function disc(x, y, a, col) {
        for (let b = -a; b <= a; b++) {
          const u = Math.round(Math.sqrt(a * a - b * b));
          r(x - u, y + b, u * 2 + 1, 1, col);
        }
      }
      function line(x, y, X, Y, col, size = 1) {
        const d = Math.max(1, Math.abs(x - X), Math.abs(y - Y));
        for (let k = 0; k <= d; k++)
          r(x + ((X - x) * k) / d, y + ((Y - y) * k) / d, size, size, col);
      }
      function block(x, y, w, h, col = dark) {
        r(x, y, w, h, col);
        r(x, y, 2, h, shade(col, 0.17));
        for (let a = x + 3; a < x + w - 2; a += 4)
          for (let b = y + 3; b < y + h - 2; b += 5)
            if (rand() < 0.53) r(a, b, 2, 2, rand() < 0.3 ? glow : "#779cc0");
      }
      function ridge(points, col, ice = false) {
        for (let x = 0; x < 400; x++) {
          const k = points.findIndex(([a]) => a > x),
            [u, y] = points[k - 1],
            [v, z] = points[k];
          const h = Math.round(
            y +
              ((z - y) * (x - u)) / (v - u) +
              rand() * 1.7 +
              Math.sin(x * 0.62),
          );
          r(x, h, 1, 104 - h, col);
          if (ice && h < 61)
            r(
              x,
              h,
              1,
              1 + (61 - h) * (0.36 + 0.19 * Math.sin(x * 0.29) + rand() * 0.22),
              y < z ? "#a8c9ec" : "#fff5ed",
            );
        }
      }
      if (layer === 0) {
        const fade = c.createLinearGradient(0, 0, 0, 104);
        fade.addColorStop(0, top);
        fade.addColorStop(0.65, mid);
        fade.addColorStop(1, base);
        r(0, 0, 400, 104, fade);
        for (let i = 0; i < 110; i++)
          r(rand() * 400, rand() * 56, 1, 1, "#ffffee88");
        const x =
            landmark === "beacon"
              ? 77
              : terrain === "desert"
                ? 291
                : 75 + Math.round(rand() * 52),
          y = night ? 31 : 56;
        if (!compact)
          disc(x, y, night ? 12 : 22, night ? "#fffae4" : "#fff3b4");
        if (!compact && !night)
          for (let n = 0; n < 5; n++)
            r(x - 23, y + n * 5, 46, 1 + Math.floor(n / 2), shade(mid, 0.28));
        for (let n = 0; n < 54; n++) {
          let a = rand() * 400,
            b = rand() * 61 + 15;
          r(a, b, rand() * 51, 1, "#ffecc13e");
          r(a + 5, b - 2, rand() * 24, 1, "#ffbb9224");
        }
        return;
      }
      if (layer === 1) {
        const snow = terrain === "snow",
          high = snow || terrain === "peaks",
          sand = terrain === "desert";
        for (let i = 0; i < 2; i++) {
          const points = [[0, 72 + i * 10]];
          for (let a = 1; a < 16; a++)
            points.push([
              a * 25,
              (high ? 28 : sand ? 40 : terrain === "hills" ? 54 : 68) +
                rand() * 24 +
                i * 12,
            ]);
          points.push([400, 72 + i * 10]);
          ridge(points, shade(mid, i ? -0.54 : -0.29), snow);
        }
        if (landmark === "summit")
          ridge(
            [
              [0, 95],
              [126, 79],
              [196, 22],
              [218, 39],
              [229, 37],
              [301, 83],
              [400, 95],
            ],
            "#314878",
            true,
          );
        if (!sand && landmark !== "summit")
          for (let i = 0; i < 28; i++) {
            const x = rand() * 392,
              h = rand() * (terrain === "sea" ? 13 : 32);
            block(x, 91 - h, 9 + rand() * 12, h, shade(top, 0.08));
          }
        if (
          ["sea", "river", "lake", "falls"].includes(terrain) ||
          front === "lake"
        ) {
          r(0, 83, 400, 21, "#214466");
          for (let k = 0; k < 175; k++)
            r(
              rand() * 400,
              84 + rand() * 20,
              rand() * 9,
              1,
              k % 4 ? "#4787a5" : "#ffbe87",
            );
        }
        if (terrain === "falls") {
          r(0, 76, 400, 28, dark);
          for (let x = 63; x < 161; x++)
            r(x, 76, 1, 20 + rand() * 8, rand() < 0.42 ? "#d4fff8" : "#57a7bc");
          r(0, 99, 400, 5, "#92dada");
        }
        return;
      }
      if (layer === 2) {
        const x = landmark === "beacon" ? 304 : landmark === "mesa" ? 133 : 252;
        c.translate(x, 0);
        switch (landmark) {
          case "mesa":
            ridge(
              [
                [0, 68],
                [14, 68],
                [21, 53],
                [48, 53],
                [57, 67],
                [105, 94],
                [400, 97],
              ],
              "#76304c",
            );
            break;
          case "summit":
            break;
          case "beacon":
            for (let j = 0; j < 38; j++) {
              let a = 5 + Math.floor(j / 10);
              r(-a, 49 + j, a * 2, 1, j > 11 && j < 21 ? "#cf2747" : "#ffe6ca");
              r(a - 4, 49 + j, 4, 1, "#a08289");
            }
            r(-10, 46, 20, 4, dark);
            r(-6, 37, 12, 9, dark);
            r(-4, 38, 8, 7, light);
            for (let i = 0; i < 7; i++)
              r(-8 + i, 36 - i, 16 - i * 2, 1, "#b72843");
            r(11, 74, 23, 13, light);
            r(9, 70, 27, 5, "#a93349");
            break;
          case "dome":
          case "spire":
          case "twin":
          case "tower":
          case "fort":
            block(-31, 69, 62, 19);
            for (const a of landmark === "twin" || landmark === "fort"
              ? [-21, 21]
              : [0]) {
              block(a - 8, 46, 16, 35);
              if (landmark === "dome") {
                disc(a, 45, 11, team.abbr === "DSM" ? glow : "#d6dfd6");
                r(-13, 47, 26, 4, light);
                r(0, 26, 1, 10, glow);
              } else if (landmark === "fort") {
                for (let v = -9; v < 10; v += 6) r(a + v, 41, 4, 6, dark);
              } else {
                for (let v = 0; v < 21; v++)
                  r(a - v / 2, 25 + v, 1 + v, 1, dark);
                r(a, 19, 1, 9, light);
                if (landmark === "tower") disc(a, 54, 5, light);
              }
            }
            break;
          case "plaza":
          case "casino":
            for (let j = 0; j < 5; j++) {
              const a = j * 19 - 33,
                h = landmark === "plaza" ? 43 : 30 + rand() * 37;
              block(a, 85 - h, 14, h);
              r(a, 85 - h, 14, 3, j % 2 ? "#fc5485" : "#65fff1");
              r(a, 85 - h, 2, h, light);
            }
            break;
          case "mill":
          case "furnace":
          case "stacks":
            block(-34, 66, 78, 22, "#512947");
            for (let j = 0; j < (landmark === "mill" ? 2 : 5); j++) {
              let a = 15 * j - 29,
                h = 24 + rand() * 18;
              r(a, h, 7, 70 - h, dark);
              r(a - 1, h, 9, 3, "#e96956");
              r(a + 2, h - 2, 2, 2, glow);
              if (landmark === "furnace")
                for (let k = 1; k < 7; k++)
                  disc(a + k * 3, h - k * 3, 2 + k, "#edb89038");
            }
            break;
          case "balloons":
            for (const [a, y, s, col] of [
              [-68, 32, 13, "#ffc552"],
              [-22, 46, 10, "#62e3db"],
              [25, 20, 7, "#ff7644"],
            ]) {
              disc(a, y, s, col);
              r(a - 2, y - s, 4, s * 2, "#c52a43");
              line(a - s, y, a, y + s + 5, col, 2);
              line(a + s, y, a, y + s + 5, col, 2);
              r(a - 2, y + s + 6, 5, 4, dark);
            }
            break;
          case "blimp":
            for (let v = -29; v <= 29; v++) {
              let h = Math.sqrt(841 - v * v) * 0.39;
              r(v, 36 - h, 1, 2 * h, "#e7edf3");
              r(v, 38, 1, h * 0.68, "#869db5");
            }
            r(20, 23, 9, 20, dark);
            r(-7, 46, 14, 4, dark);
            badge(c, 0, 35, 19, rocks);
            break;
          case "biplane":
            r(-23, 43, 48, 5, dark);
            r(-25, 36, 6, 10, dark);
            r(-9, 33, 30, 3, dark);
            r(-10, 50, 27, 3, dark);
            for (let v of [-5, 12, 24]) r(v, 34, 2, 17, dark);
            r(-19, 43, 23, 2, glow);
            break;
          case "cable":
            for (let a of [-40, 36]) {
              r(a, 29, 4, 62, dark);
              for (let j = -4; j <= 4; j++)
                line(a + 1, 30, a + j * 10, 77, light);
            }
            r(-83, 77, 165, 4, dark);
            break;
          case "wheel":
          case "sphere":
            for (let a of [-1, 1]) line(0, 54, 16 * a, 96, dark, 3);
            if (landmark === "sphere") {
              r(-4, 34, 8, 56, dark);
              disc(0, 36, 15, "#ef922b");
              disc(-3, 32, 10, glow);
              disc(-7, 28, 4, light);
            } else
              for (let n = 0; n < 28; n++) {
                let a = (n * Math.PI) / 14,
                  u = 31 * Math.cos(a),
                  v = 31 * Math.sin(a);
                line(0, 54, u, 54 + v, "#84548a");
                disc(
                  Math.round(u),
                  54 + Math.round(v),
                  2,
                  n % 2 ? light : "#fe5498",
                );
              }
            break;
          case "pyramid":
            for (let j = 0; j < 54; j++) {
              r(-j, 29 + j, 2 * j + 1, 1, "#79b2c6");
              r(0, 29 + j, j + 1, 1, "#2a4975");
              if (j % 6 === 0) r(-j, 29 + j, j, 1, light);
            }
            break;
          case "barn":
            block(-25, 63, 45, 26, "#a6393a");
            for (let k = 0; k < 16; k++) r(-k * 1.6, 47 + k, k * 3.2, 1, dark);
            r(24, 47, 12, 42, light);
            break;
          case "steamer":
            r(-43, 79, 82, 8, dark);
            for (let j = 0; j < 3; j++) {
              r(-33 + j * 6, 70 - j * 8, 62 - j * 10, 7, light);
              for (let a = -29 + j * 6; a < 27 - j * 4; a += 6)
                r(a, 71 - j * 8, 3, 4, dark);
            }
            r(9, 32, 6, 22, dark);
            disc(-31, 78, 11, "#db4951");
            break;
          case "bluff":
            for (let a = -60; a < 53; a++) {
              let h = 44 + Math.floor(Math.abs(a) / 14) * 7 + rand() * 5;
              r(a, h, 1, 84 - h, "#713f5d");
            }
            break;
        }
        return;
      }
      // The front edge moves faster than the horizon.
      if (["bridge", "arch", "truss", "rail"].includes(front)) {
        for (let a = 0; a < 400; a += 100) {
          r(a, 86, 6, 18, dark);
          for (let v = 0; v < 100; v++) {
            let d = Math.sin((v * Math.PI) / 100);
            r(a + v, 86 - d * (front === "rail" ? 5 : 19), 1, 3, dark);
            if (v % 10 === 0) r(a + v, 86 - d * 19, 1, d * 19, dark);
          }
        }
        r(0, 86, 400, 4, dark);
        if (front === "rail")
          for (let j = 0; j < 6; j++) block(37 + j * 21, 76, 19, 10);
        return;
      }
      if (front === "sail" || front === "lake") {
        for (let a of [46, 130, 211]) {
          r(a, 95, 17, 2, dark);
          for (let v = 0; v < 14; v++)
            r(a + 9 - v * 0.55, 80 + v, v * 0.55, 1, light);
        }
        return;
      }
      ridge(
        [
          [0, 83],
          [64, 97],
          [124, 91],
          [204, 100],
          [279, 93],
          [350, 97],
          [400, 83],
        ],
        dark,
      );
      for (
        let a = 6;
        a < 395;
        a += front === "pine" ? 4 : front === "cactus" ? 46 : 19
      ) {
        let h = 10 + Math.round(rand() * (front === "cactus" ? 37 : 22)),
          y = 97 - h;
        if (front === "pine") {
          for (let k = 0; k < h; k++) {
            let v = Math.floor(k / 7);
            r(a - v, y + k, 2 * v + 1, 1, dark);
          }
        } else if (front === "cactus") {
          r(a, y, 5, h, dark);
          r(a + 1, y - 1, 3, 1, dark);
          for (let d of [-1, 1]) {
            let b = y + h * (d === 1 ? 0.62 : 0.47);
            r(a + (d < 0 ? -6 : 4), b, 7, 4, dark);
            r(a + (d < 0 ? -8 : 9), b - h * 0.27, 4, h * 0.27 + 2, dark);
          }
        } else if (front === "palm") {
          r(a, y, 3, h, dark);
          for (let d of [-1, 1])
            for (let j = 0; j < 3; j++)
              line(a, y, a + d * (13 - j * 4), y + 6 - j * 6, dark, 2);
        } else if (["oak", "maple", "orchard"].includes(front)) {
          r(a, 80, 4, 22, dark);
          disc(a, 82, 10, front === "maple" ? "#8d3741" : dark);
          disc(a + 6, 86, 8, dark);
        } else if (front === "farm") {
          r(a, 83, 2, 14, dark);
          line(a - 9, 74, a + 9, 92, dark, 2);
          line(a + 9, 74, a - 9, 92, dark, 2);
        } else block(a, y, 17, h, front === "adobe" ? "#873d44" : dark);
      }
    },
  );
}

function panorama(x, y, w, h, scroll = 0, compact = false) {
  const team = hostClub(),
    feature = parks[team.abbr][3];
  const offset = quietMotion.matches ? 0 : scroll;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.translate(x, y);
  const phase = quietMotion.matches ? 0 : ticks / 60;
  for (let layer = 0; layer < 4; layer++) {
    const img = parkLayer(team, layer, compact);
    let drift = 0;
    if (layer === 2) {
      if (feature === "blimp") drift = 22 * Math.sin(phase * 0.19);
      if (feature === "biplane") drift = 90 * Math.sin(phase * 0.28);
      if (feature === "balloons") drift = 8 * Math.sin(phase * 0.43);
    }
    const dx = Math.round(
      ((drift - offset * [0, 0.085, 0.16, 0.32][layer]) * w) / 400,
    );
    const rise =
      feature === "balloons" && layer === 2
        ? Math.round(Math.sin(phase) * h * 0.025)
        : 0;
    ctx.drawImage(img, dx, rise, w, h);
    if (dx) ctx.drawImage(img, dx + (dx < 0 ? w : -w), rise, w, h);
    if (compact && layer === 0) {
      const moon = [3, 4].includes(parks[team.abbr][1]);
      const radius = Math.round(h * (moon ? 0.22 : 0.39)),
        sx = Math.round(
          w * (feature === "mesa" ? 0.72 : 0.27) - offset * 0.018,
        );
      for (let j = -radius; j <= radius; j++) {
        const size = Math.round(Math.sqrt(radius * radius - j * j));
        if (moon || j < 0 || j % 3 !== 2)
          rect(
            sx - size,
            Math.round(h * (moon ? 0.35 : 0.48)) + j,
            2 * size + 1,
            1,
            moon ? "#fffae4" : "#fff1b7",
          );
      }
    }
    if (layer === 2 && feature === "beacon") {
      const beam = w * 0.41 * Math.cos(phase * 0.85);
      ctx.fillStyle = "#ffefbe38";
      ctx.beginPath();
      ctx.moveTo(dx + w * 0.76, h * 0.39);
      ctx.lineTo(dx + w * 0.76 + beam, h * 0.29);
      ctx.lineTo(dx + w * 0.76 + beam, h * 0.55);
      ctx.fill();
    }
  }
  if (compact) {
    for (let i = 0; i < 2; i++) {
      let a = Math.round(((i ? 0.95 : 0.2) * w - offset * 0.32 + w) % w);
      rect(a, h * 0.36, 1, h, navy);
      rect(a - 6, 2, 13, 6, navy);
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 2; k++)
          rect(a - 5 + j * 3, 3 + k * 2, 2, 1, "#fff9cd");
    }
  }
  ctx.restore();
}
function stadiumIntro() {
  const left = -fieldPad(),
    w = viewWidth(),
    team = hostClub(),
    t = (180 - g.intro) / 180;
  arena();
  panorama(left, 0, w, 112, t * 78);
  stands(left, 109, w, 42, Math.round(t * 36), 1.25);
  rect(left, 161, w, 63, "#116c51");
  for (let n = -6; n <= 6; n++) {
    ctx.beginPath();
    ctx.moveTo(128 + n * 30, 161);
    ctx.lineTo(128 + n * 56, 224);
    ctx.strokeStyle = "#a1ffda66";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  for (let x of [left + 25, left + w - 25]) {
    rect(x - 2, 48, 5, 62, navy);
    rect(x - 18, 30, 36, 19, navy);
    for (let k = 0; k < 32; k++)
      rect(x - 15 + (k % 8) * 4, 32 + Math.floor(k / 8) * 4, 3, 3, "#fff6cc");
  }
  rect(left, 151, w, 11, navy);
  rect(left, 161, w, 2, sky);
  for (let j = -3; j <= 3; j++) badge(ctx, 128 + j * 66, 156, 21);
  ctx.save();
  // One lower third leaves the host city's landmark visible throughout the intro.
  const reveal = quietMotion.matches ? 1 : 1 - Math.max(0, 1 - t * 7) ** 3;
  ctx.translate(0, Math.round((1 - reveal) * 95));
  broadcastPlate(6, 130, 244, 78, "#02091880", 12);
  broadcastPlate(6, 127, 244, 78, "#071322", 12);
  broadcastPlate(18, 127, 232, 2, sky, 0.4);
  badge(ctx, 43, 150, 37);
  rect(69, 138, 1, 25, "#34526c");
  lettering(parkName(team), 78, 144, 13, white, "left", 154);
  lettering(team.name + ", " + team.state, 78, 160, 7.5, sky, "left", 152);
  for (let i = 0; i < 2; i++) {
    const x = i ? 132 : 13;
    teamPlate(i, x, 172, 100, 29);
    helmet(selected[i], x + 20, 172, 29, !!i);
    lettering(club(i).abbr, x + 50, 186, 12, white, "center", 28);
    lettering(i ? "CPU" : "YOU", x + 79, 181, 7, i ? white : yellow, "center");
    lettering(i === homeSide() ? "HOME" : "AWAY", x + 79, 192, 6, white, "center");
  }
  lettering("VS", 122.5, 186, 8, "#bdd9ea", "center");
  ctx.restore();
  rect(left, 222, w * t, 2, yellow);
  hit(left, 0, w, 224, () => {
    g.intro = 0;
  });
}

// Cache the two blimp messages for the current portrait matchup.
function matchupRoof(h) {
  return Math.round(Math.round(h * 0.71) - Math.min(h * 0.19, 44));
}
const updateMatchupArt = (() => {
  const host = document.getElementById("matchup-art"),
    image = host.querySelector("img");
  let height = 0,
    previous = "", images = [], shown = -1;
  new ResizeObserver(
    ([
      {
        contentRect: { width, height: h },
      },
    ]) => {
      height = width && h >= 100 ? Math.round((256 * h) / width) : 0;
      image.hidden = !height;
      update();
    },
  ).observe(host);
  function update() {
    if ((mode !== "menu" && mode !== "list") || !height) return;
    const key = [...selected, reverseKits, height].join("/");
    if (previous !== key) {
      previous = key;
      images = [];
      shown = -1;
    }
    const frame = matchupRoof(height) > 64 && blimpRocks() ? 1 : 0;
    if (frame === shown) return;
    image.src = images[frame] ??= paintMatchup(height, frame === 1);
    shown = frame;
  }
  return update;
})();
function paintMatchup(h, rocks = false) {
  const sheet = document.createElement("canvas");
  sheet.width = 256;
  sheet.height = h;
  const c = sheet.getContext("2d"),
    rand = seedStream(7331);
  c.imageSmoothingEnabled = false;
  const R = Math.round,
    dark = "#061326",
    white = "#fffbe5",
    mint = "#56edcc";
  function r(x, y, w, b, col) {
    c.fillStyle = col;
    c.fillRect(R(x), R(y), R(w), R(b));
  }
  function glow(x, y, size, ink) {
    const grad = c.createRadialGradient(x, y, 0, x, y, size);
    grad.addColorStop(0, ink + "88");
    grad.addColorStop(1, ink + "00");
    r(x - size, y - size, size * 2, size * 2, grad);
  }
  function star(x, y, w) {
    r(x - w, y, 2 * w + 1, 1, "#ffe9b3");
    r(x, y - w, 1, w * 2 + 1, white);
    r(x - 1, y - 1, 3, 3, white);
  }
  function oval(x, y, w, b, ink) {
    for (let i = -b; i <= b; i++) {
      const half = R(w * Math.sqrt(1 - (i / (b + 0.2)) ** 2));
      r(x - half, y + i, 2 * half + 1, 1, ink);
    }
  }
  const turf = R(h * 0.71),
    roof = matchupRoof(h),
    sun = R(Math.min(44, h * 0.16)),
    cx = 155;
  // Banded dusk with broken cloud edges above the stadium.
  const sky = [
    "#0c1f31",
    "#0d2138",
    "#12294a",
    "#1a305b",
    "#2b386c",
    "#46417a",
    "#6c467e",
    "#974b80",
    "#c5557c",
    "#ed6c70",
    "#ff9069",
    "#ffb665",
    "#ffc570",
  ];
  for (let y = 0; y <= roof + 1; y++)
    r(0, y, 256, 1, sky[Math.min(12, Math.floor((y / roof) ** 1.5 * 13))]);
  for (let j = 0; j < 90; j++) {
    const x = R(rand() * 255),
      y = R(rand() * roof * 0.6);
    r(x, y, 1, 1, j % 4 ? "#5e7896" : "#ffefc8");
  }
  glow(cx, roof - 10, sun * 2, "#ff7551");
  for (let y = -sun; y < sun; y++) {
    const hw = R(Math.sqrt(sun * sun - y * y));
    if (y > 0 && y % 5 === 1) continue;
    r(
      cx - hw,
      roof - sun * 0.73 + y,
      hw * 2,
      1,
      y < -sun * 0.5 ? white : y < 0 ? "#ffed95" : "#ffbc67",
    );
  }
  for (let j = 0; j < 18; j++) {
    const left = j % 2 === 0,
      x = left ? rand() * 100 : 256 - rand() * 65,
      y = roof * (0.46 + rand() * 0.48);
    const w = 8 + rand() * 48;
    r(x - w, y, 2 * w, 2, "#fda08888");
    for (let k = 0; k < 7; k++)
      r(
        x - rand() * w,
        y - 1 - rand() * 5,
        w * 0.7 + rand() * w,
        1 + rand() * 2,
        k % 2 ? "#653c7799" : "#9b477188",
      );
  }
  // A distant skyline and stadium tiers.
  for (let x = 0; x < 256;) {
    const w = 4 + R(rand() * 10),
      y = roof - R((0.02 + rand() * 0.17) * roof);
    r(x, y, w, roof - y + 2, "#392f56");
    r(x + 2, y - 2, w - 4, 3, "#392f56");
    if (w > 10) r(x + 4, y - 7, 1, 7, "#392f56");
    for (let j = x + 2; j < x + w - 1; j += 3)
      for (let k = y + 3; k < roof; k += 4)
        if (rand() < 0.5) r(j, k, 1, 2, "#ff947799");
    x += w + 1;
  }
  const home = club(0).uniforms[uniformSide(0)],
    away = club(1).uniforms[uniformSide(1)];
  const fans = [
    home[2],
    away[2],
    home[5],
    away[5],
    "#b8cee1",
    "#54749e",
    "#ffc76b",
  ];
  for (let x = 0; x < 256; x++) {
    const y = roof - R(((x - 128) ** 2 / 16384) * Math.min(24, h * 0.1));
    r(x, y, 1, turf - y, dark);
    r(x, y, 1, 2, "#536585");
    r(x, y + 2, 1, 3, "#102545");
    r(x, y + 6, 1, 1, "#f69268");
    for (let j = y + 9; j < turf - 6; j += 3)
      if (rand() < 0.56)
        r(
          x,
          j + rand(),
          1 + rand(),
          1 + rand(),
          fans[Math.floor(rand() * fans.length)] + "a5",
        );
    r(x, y + 15, 1, 4, "#162949");
    r(x, y + 16, 1, 1, "#557e9c");
  }
  r(0, turf - 7, 256, 7, "#132746");
  r(0, turf - 7, 256, 1, mint);
  for (let x = 0; x < 256; x += 36) {
    r(x, turf - 4, 27, 1, "#507c96");
    r(x, turf - 3, 18, 1, "#304766");
  }
  for (const side of [-1, 1]) {
    const x = 128 + side * 101,
      y = R(roof * 0.58);
    r(x - 3, y, 6, roof - y - 3, dark);
    r(x - 1, y, 1, roof - y - 3, "#435773");
    r(x - 19, y - 8, 39, 17, dark);
    r(x - 18, y - 7, 37, 15, "#435b78");
    for (let k = 0; k < 9; k++)
      for (let n = 0; n < 3; n++) r(x - 17 + k * 4, y - 6 + n * 5, 3, 4, white);
    glow(x, y, 38, "#ffc779");
    star(x + side * 7, y - 2, 6);
  }
  if (roof > 64) {
    const x = 92,
      y = R(roof * 0.31);
    // Blimp with a pixel wordmark.
    c.save();
    c.translate(x, y);
    c.rotate(-0.12);
    for (let j = 0; j < 12; j++) {
      r(-35 + j, -13 + j, 7 + j * 0.75, 1, dark);
      r(-35 + j, 13 - j, 7 + j * 0.75, 1, dark);
      if (j > 1) {
        r(-33 + j, -13 + j, 4 + j * 0.6, 1, mint);
        r(-33 + j, 13 - j, 4 + j * 0.6, 1, "#128898");
      }
    }
    r(-6, 9, 17, 7, dark);
    r(-5, 12, 14, 2, "#ddae71");
    oval(0, 0, 31, 13, dark);
    oval(0, 0, 29, 12, "#446283");
    oval(1, -2, 28, 10, "#abcddd");
    oval(2, -5, 24, 6, white);
    r(-24, -5, 49, 12, dark);
    r(-20, -6, 40, 1, "#426985");
    badge(c, 0, 0, 34, rocks);
    r(0, -14, 2, 2, "#ff684a");
    c.restore();
  }
  // Perspective turf. Hash marks and yard stripes fan out towards the viewer.
  const depth = h - turf;
  for (let i = 0; i < depth; i++) {
    const v = i / depth,
      span = 30 + v * 73;
    r(
      0,
      turf + i,
      256,
      1,
      v < 0.2 ? "#198269" : v < 0.58 ? "#106254" : "#094343",
    );
    for (let k = -5; k <= 5; k++) {
      const x = R(128 + span * (k + 0.28));
      if (k % 2) r(x, turf + i, R(span), 1, "#07193632");
      r(x, turf + i, 1 + v * 4, 1, "#a2eed1af");
    }
  }
  r(0, turf, 256, 2, white);
  for (let k = 0; k < 320; k++)
    r(
      rand() * 256,
      turf + rand() * depth,
      rand() * 6 + 1,
      1,
      k % 2 ? "#93fdb738" : "#04141c45",
    );
  for (let j = 0; j < 14; j++)
    r(j * 20, turf + depth * 0.76, 3, depth * 0.09, "#a3e5be");
  for (let j = 0; j < 16; j++)
    r(j * 16, turf + depth * 0.32, 2, depth * 0.045, "#a3e5be");
  const size = Math.min(3.35, h / 79);
  const foot = R(turf + depth * 0.62);
  function athlete(x, y, s, team, slot, frame) {
    const player = person(team, slot);
    oval(x, y + 1, R(15 * s), Math.max(2, R(s * 2.6)), "#0323308c");
    oval(x, y, R(10 * s), R(s * 1.4), "#051827b0");
    for (let j = 0; j < 25; j++) {
      const dust = rand() * rand() * 12;
      r(
        x - s * (8 + rand() * 19),
        y - s * dust,
        1 + rand() * s,
        1 + rand() * s * 0.5,
        ["#0a242b", "#197856", "#95d65a", "#dbad66"][j % 4],
      );
    }
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.drawImage(uniformSprite(frame, team, player.num), -24, -35);
    c.restore();
  }
  athlete(75, foot - 8, size * 0.92, 1, 24, 46);
  athlete(174, foot, size, 0, 2, 6);
  return sheet.toDataURL();
}

// BFL double-resolution cutaway character layer
const cutCast = (() => {
  const make = (w, h) =>
    Object.assign(document.createElement("canvas"), { width: w, height: h });
  const hi = make(796, 300),
    lo = make(398, 150),
    q = hi.getContext("2d"),
    b = lo.getContext("2d");
  const K = "#061225",
    D = "#14253b",
    A = "#304761",
    B = "#627f9b",
    C = "#abc3d6",
    W = "#e5f2f6",
    F = "#fffef0",
    M = "#71362c",
    S = "#b4603d",
    L = "#ec935f",
    H = "#ffc985",
    P = "#ffdfa5",
    ice = "#86edf2";
  const smooth = (a) => {
    a = Math.max(0, Math.min(1, a));
    return a * a * (3 - 2 * a);
  };
  const wave = (t, a, b) =>
    Math.sin(Math.PI * Math.max(0, Math.min(1, (t - a) / (b - a))));
  function place(x, y, dir, angle, fn) {
    q.save();
    q.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2);
    q.scale(dir, 1);
    if (angle) q.rotate(angle);
    fn();
    q.restore();
  }
  function draw(x, y, dir, fn) {
    q.setTransform(2, 0, 0, 2, 0, 0);
    q.clearRect(0, 0, 398, 150);
    // The broadcast stretches a 398-wide scene into the classic viewport.
    // Compensate here, anchoring the figures to the top of the score ribbon.
    if (viewWidth() === 298) {
      const scale = 0.81;
      q.translate(x, 150);
      q.scale((scale * 398) / 298, scale);
      place(0, y - 150, dir, 0, fn);
    } else place(x, y, dir, 0, fn);
    b.clearRect(0, 0, 398, 150);
    b.drawImage(hi, 0, 0, 398, 150);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(lo, 0, 0);
    ctx.restore();
  }
  function path(c, n, ...v) {
    q.beginPath();
    q.moveTo(v[0], v[1]);
    for (let i = 2; i < v.length; i += 2) q.lineTo(v[i], v[i + 1]);
    if (n) {
      q.lineCap = "round";
      q.lineJoin = "round";
      q.strokeStyle = c;
      q.lineWidth = n;
      q.stroke();
    } else {
      q.closePath();
      q.fillStyle = c;
      q.fill();
    }
  }
  const poly = (c, ...v) => path(c, 0, ...v);
  function oval(c, x, y, w, h = w) {
    q.fillStyle = c;
    q.beginPath();
    q.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    q.fill();
  }
  function box(c, x, y, w, h) {
    q.fillStyle = c;
    q.fillRect(x, y, w, h);
  }
  function sides(fn) {
    for (const s of [-1, 1]) place(0, 0, s, 0, () => fn(s));
  }
  function hand(x, y, angle, point) {
    place(x, y, 1, angle + Math.PI / 2, () => {
      if (point) {
        poly(
          K,
          -7,
          4,
          -9,
          -5,
          -7,
          -11,
          -6,
          -21,
          -4,
          -23,
          -1,
          -23,
          1,
          -20,
          1,
          -11,
          6,
          -10,
          9,
          -6,
          9,
          0,
          5,
          6,
        );
        path(H, 3.8, -4, -7, -3, -20);
        path(P, 1.4, -5, -11, -4, -19);
        poly(L, -6, 4, -7, -6, -4, -10, 2, -8, 5, -3, 4, 4);
        for (let m = 0; m < 3; m++) {
          const y = -8 + 4 * m;
          path(M, 5, 2, y, 6, y + 1);
          path(H, 3, 2, y - 1, 6, y);
        }
        path(S, 5, -5, -7, 0, -4);
        path(P, 3, -5, -8, 0, -5);
      } else {
        poly(K, -6, 4, -9, -6, -8, -13, 7, -13, 8, -3, 5, 5);
        poly(L, -4, 4, -7, -6, -6, -12, 5, -11, 6, -3, 3, 4);
        poly(H, -4, 0, -6, -6, -5, -10, 3, -9, 4, -4, 0, 0);
        for (let j = 0; j < 4; j++) {
          const x = -5.4 + j * 3.5,
            y = [-17, -19, -18, -15][j];
          path(K, 5.4, x, -10, x, y);
          path(j === 3 ? S : L, 3.1, x, -9, x, y);
          path(H, 1.7, x - 0.4, -11, x - 0.5, y);
          box(S, x - 1, y + 3, 2, 1);
        }
        path(K, 6, -5, -1, -10, -8);
        path(H, 3.4, -5, -1, -10, -8);
        path(S, 1.3, -3, -3, -5, -7);
        path(S, 1.1, -2, -7, 4, -8);
        path(S, 1, 3, -3, 5, -6);
      }
    });
  }
  function sleeve(ex, ey, hx, hy, angle, point, rest) {
    path(K, 17, 22, 7, ex, ey, hx, hy);
    path(S, 13, ex, ey, hx, hy);
    path(L, 10, ex - 1, ey - 1, hx - 1, hy);
    path(H, 4, ex - 3, ey - 2, hx - 2, hy - 1);
    const dx = ex - 22,
      dy = ey - 7,
      len = Math.hypot(dx, dy);
    place(22, 7, 1, Math.atan2(dy, dx), () => {
      path(K, 21, 0, 0, len - 8, 0);
      box(K, 0, -10, len - 2, 20);
      for (const n of [-7, 0, 7]) {
        box(C, 0, n - 1.8, len - 5, 3.6);
        box(F, 0, n - 1.8, len - 10, 3);
      }
      box(D, len - 5, -9, 2, 18);
    });
    place(hx, hy, 1, angle, () => {
      box(K, -6, -7, 6, 14);
      box(A, -5, -6, 2, 8);
    });
    if (!rest) hand(hx, hy, angle, point);
  }
  function refBody() {
    poly(
      K,
      -25,
      -3,
      23,
      -3,
      30,
      6,
      26,
      33,
      22,
      46,
      21,
      86,
      -23,
      86,
      -23,
      45,
      -28,
      29,
      -31,
      7,
    );
    box(D, -19, 54, 38, 28);
    path(A, 2, -1, 58, -1, 84);
    for (let j = -3; j <= 3; j++) {
      const x = j * 7;
      poly(
        C,
        x - 2,
        0,
        x + 2,
        0,
        x * 0.89 + 2,
        27,
        x * 0.91 + 2,
        44,
        x * 0.91 - 2,
        44,
        x * 0.89 - 2,
        27,
      );
      poly(F, x - 2, 0, x + 2, 0, x * 0.89 + 2, 26, x * 0.89 - 1, 33);
      poly(
        W,
        x * 0.94 - 2,
        35,
        x * 0.94 + 1,
        33,
        x * 0.9 + 2,
        41,
        x * 0.9 - 2,
        40,
      );
    }
    path(K, 5, -11, -1, 0, 9, 11, -1);
    path(K, 2, -8, 0, -6, 15, 3, 23, 9, 14, 10, 2);
    box(K, -22, 44, 44, 9);
    box(B, -6, 45, 12, 6);
    box(F, -5, 45, 10, 2);
    box(K, -3, 47, 7, 2);
    box(D, -19, 45, 5, 6);
    box(D, 14, 45, 5, 6);
    // Chest patch
    poly(K, 10, 9, 20, 9, 20, 18, 15, 22, 10, 18);
    box("#ed5356", 11, 10, 8, 3);
    box(W, 12, 14, 6, 2);
    box(W, 14, 16, 2, 3);
    poly(K, -10, -10, 10, -10, 10, 1, 0, 9, -10, 1);
    poly(S, -7, -10, 7, -10, 7, 0, 1, 5, -7, 0);
    poly(L, -5, -5, 7, -6, 7, -1, 2, 2);
  }
  function refHead(profile, t) {
    const x = profile ? 7 : 0;
    for (const s of [-1, 1]) {
      oval(K, s * 14, -17, 4, 6);
      oval(L, s * 14, -17, 2.3, 4);
    }
    poly(
      K,
      -16,
      -28,
      15,
      -29,
      16,
      -15,
      12,
      -6,
      6 + x,
      -2,
      -6 + x,
      -2,
      -15,
      -11,
    );
    poly(S, -13, -26, 13, -26, 13, -13, 6 + x, -5, -5 + x, -5, -12, -13);
    poly(L, -8 + x, -24, 13, -25, 13, -13, 6 + x, -6, -3 + x, -6, -9 + x, -12);
    poly(H, 2 + x, -23, 13, -24, 13, -15, 8 + x, -12, 4 + x, -13);
    if (profile) {
      poly(K, 12, -22, 21, -14, 20, -12, 13, -11);
      poly(H, 12, -21, 18, -14, 12, -14);
      box(D, -14, -26, 9, 10);
      box(D, -11, -19, 5, 6);
      oval(L, -7, -15, 3, 4);
      box(S, -7, -17, 2, 3);
    }
    for (const s of profile ? [1] : [-1, 1]) {
      const u = profile ? 10 : s * 6;
      path(D, 2.4, u - 3, -21 - s, u + 3, -21 + s);
      if (t > 23 && t < 25) box(M, u - 3, -18, 6, 1);
      else {
        box(F, u - 3, -19, 6, 3);
        box(K, u + (profile ? 0 : -1.5), -19, 3, 3.6);
      }
      box(S, u - 2, -15, 4, 1);
    }
    if (!profile) {
      poly(S, 0, -19, 3, -13, 0, -12, -2, -13);
      box(H, -1, -17, 2, 3);
    }
    path(M, 2.4, x - 3, -10, x + 4, -10);
    path(K, 3.5, x + 1, -10, x + 8, -8);
    box(K, x + 5, -11, 9, 8);
    box(C, x + 6, -10, 7, 5);
    box(F, x + 6, -10, 7, 2);
    box(D, x + 8, -8, 3, 2);
    // White cap, piping and badge
    poly(
      K,
      -19,
      -24,
      -18,
      -33,
      -11,
      -40,
      -3,
      -42,
      6,
      -42,
      16,
      -37,
      19,
      -29,
      19,
      -24,
    );
    poly(C, -16, -26, -15, -33, -9, -38, 4, -40, 13, -36, 16, -27);
    poly(F, -11, -28, -9, -36, -2, -40, 6, -39, 13, -35, 15, -28);
    path(B, 1, -10 + x, -27, -8 + x, -36, -5 + x, -39);
    box(K, x - 4, -36, 8, 8);
    box(F, x - 2, -34, 4, 1);
    box(F, x - 1, -32, 2, 2);
    poly(K, -19, -28, 18, -28, 22 + x, -25, 21 + x, -22, -18 + x, -22);
    poly(W, -17, -27, 17, -27, 19 + x, -25, -16 + x, -25);
    box(B, -15 + x, -25, 34, 1.5);
  }
  function referee(x, y, dir, t, signal) {
    const profile = signal === "point",
      miss = signal === "miss";
    if (profile && viewWidth() === 298) x -= dir * 8;
    const lift = smooth(profile ? t / 9 : (t - 3) / 13);
    draw(x, y, dir, () => {
      for (const s of [-1, 1])
        place(0, 0, s, 0, () => {
          if (profile && s < 0) {
            sleeve(37, 26, 22, 40, 2.4, false, true);
            return;
          }
          const a = profile
            ? 1.22 - 1.36 * lift
            : miss
              ? 1.32 - lift * (0.9 + 0.46 * Math.cos(t * 0.53))
              : 1.28 - 2.73 * lift;
          const bend = a - (profile ? 0.45 : 0.6) * Math.sin(lift * Math.PI);
          const ex = 22 + Math.cos(a) * 26,
            ey = 7 + Math.sin(a) * 26;
          sleeve(
            ex,
            ey,
            ex + Math.cos(bend) * 29,
            ey + Math.sin(bend) * 29,
            bend,
            profile,
            false,
          );
        });
      refBody();
      if (profile)
        place(-22, 39, 1, 0, () => {
          oval(K, 0, 1, 9, 7);
          oval(S, 0, 0, 7, 5);
          for (let j = 0; j < 3; j++)
            path(H, 2, -3, j * 3 - 3, 6 - j, j * 3 - 3);
          path(L, 3, -6, -4, -1, -6);
        });
      place(profile ? 3 : 0, Math.round(1.6 * Math.sin(t * 0.21)), 1, 0, () =>
        refHead(profile, t),
      );
    });
  }

  function ballGrip() {
    place(1, -12, 1, 0.49, () => {
      oval(K, 0, 0, 13.5, 20);
      oval("#79301e", 0, 0, 11, 18);
      oval("#b94c25", -2, -1, 9, 16);
      path("#f18740", 3, -3, -14, -7, -9, -9, -1, -8, 5);
      for (const y of [-12, 12]) path(F, 2.8, -7, y, 0, y + Math.sign(y), 7, y);
      path(M, 2, 0, -15, 2, 0, 0, 15);
      path(W, 2, 1, -8, 1, 8);
      for (let j = -6; j <= 6; j += 3) path(F, 1.6, -2, j, 4, j);
    });
  }
  function glove(ball) {
    if (ball) ballGrip();
    poly(K, -12, -6, -6, -11, 7, -11, 12, -6, 10, 6, 6, 10, -8, 10, -12, 4);
    poly(C, -10, -5, -4, -9, 7, -8, 10, -5, 7, 6, -6, 8, -10, 4);
    for (let i = 0; i < 4; i++) {
      const x = -8 + 4.8 * i,
        y = [-8, -10, -10, -8][i] + (ball && i < 2 ? 4 : 0);
      path(A, 5.8, x, 0, x, y);
      path(F, 4, x, 0, x, y);
      path(C, 1.4, x - 1.4, y + 3, x + 1.4, y + 3);
    }
    path(A, 8, -8, 1, 0, -3);
    path(W, 5, -8, 1, 0, -3);
    path(F, 2, -9, 0, 0, -4);
    box(B, -6, 6, 12, 3);
    box(K, -5, 6, 10, 2);
  }
  function shell(kit, t) {
    const [hat, stripe] = kit,
      sh = shade(hat, -0.3),
      deep = shade(hat, -0.58),
      light = shade(hat, 0.48);
    oval(K, 0, -20, 25, 26);
    box(K, -25, -23, 50, 25);
    oval(sh, 0, -20, 22.5, 23);
    oval(hat, -2, -23, 20.5, 20);
    box(sh, -22, -22, 44, 19);
    box(hat, -21, -23, 36, 12);
    path(light, 4, -18, -26, -15, -33, -10, -37, -6, -39);
    path(F, 2, -16, -32, -12, -36, -10, -37);
    poly(W, -4, -43, 4, -43, 6, -20, -6, -20);
    poly(stripe, -2.5, -43, 2.5, -43, 4, -21, -4, -21);
    for (const s of [-1, 1])
      place(0, 0, s, 0, () => {
        path(deep, 2, 8, -36, 11, -33, 12, -30);
        path(K, 2, 8, -33, 9, -31);
        oval(K, 21, -10, 4, 6);
        oval(B, 21, -10, 2, 3);
        box(F, 20, -12, 2, 2);
      });
    poly(
      K,
      -20,
      -23,
      -13,
      -26,
      13,
      -26,
      20,
      -23,
      19,
      -2,
      11,
      10,
      -11,
      10,
      -19,
      -2,
    );
    poly(
      "#1d4761",
      -17,
      -21,
      17,
      -21,
      16,
      -12,
      7,
      -10,
      0,
      -13,
      -8,
      -10,
      -16,
      -12,
    );
    path("#3882a0", 3, -15, -19, -5, -20, 14, -19);
    path(ice, 2, -14, -19, -6, -19);
    path(ice, 2, 9, -19, 15, -19);
    const g = Math.round(-13 + 27 * smooth((t - 12) / 15));
    poly("#c1ffff", g - 2, -20, g + 1, -20, g - 2, -15, g - 5, -15);
    box(W, -5, -26, 10, 3);
    poly(S, -14, -9, 14, -9, 10, 3, -10, 3);
    poly(L, -5, -10, 5, -10, 3, -6, -3, -6);
    box(K, -6, -5, 12, 5);
    box(F, -4, -5, 8, 2);
    for (const s of [-1, 1])
      place(0, 0, s, 0, () => {
        path(K, 6, 20, -12, 17, 1, 10, 6);
        path(B, 3.6, 20, -12, 17, 1, 10, 6);
        path(W, 1.6, 19, -12, 16, 0, 10, 5);
        path(K, 5, 12, -10, 10, 5);
        path(C, 2.5, 12, -10, 10, 5);
      });
    for (const y of [-10, 0]) {
      path(K, 5, -18, y, 0, y + 1, 18, y);
      path(C, 3, -18, y, 0, y + 1, 18, y);
      box(F, -14, y - 1, 15, 1.5);
    }
    poly(K, -10, 2, 10, 2, 7, 11, -7, 11);
    poly(C, -8, 3, 8, 3, 5, 9, -5, 9);
    box(F, -6, 3, 12, 4);
  }
  function player(t, kit, num, td) {
    const rise = smooth((t - 6) / 14),
      jump = wave(t, 9, 26),
      pump = wave(t, 27, 38) + wave(t, 40, 51);
    const j = kit[2],
      p = kit[3],
      n = kit[4],
      trim = kit[5],
      dark = shade(j, -0.43),
      mid = shade(j, -0.19),
      lit = shade(j, 0.35);
    draw(
      viewWidth() === 298 ? 302 : 282,
      82 + 5 * wave(t, 0, 9) - 12 * jump + 4 * wave(t, 26, 31) - 3 * pump,
      1,
      () => {
        sides((s) => {
          const ball = s === 1 && td;
          const ex = 42 + 9 * Math.sin(Math.PI * rise),
            ey = 38 - 34 * rise + (ball ? 0 : 4 * pump);
          const angle = -1.03 - 0.35 * rise + (ball ? 0.22 : -0.3 * pump);
          const hx = ex + 31 * Math.cos(angle),
            hy = ey + 31 * Math.sin(angle);
          path(K, 25, 24, 8, ex, ey);
          path(K, 21, ex, ey, hx, hy);
          path(M, 19, 24, 8, ex, ey);
          path(S, 14, 24, 7, ex + 2, ey - 2);
          path(S, 16, ex, ey, hx, hy);
          path(L, 10, ex + 2, ey - 3, hx + 2, hy);
          path(H, 3, ex + 5, ey - 7, hx + 5, hy + 2);
          path(K, 19, hx - 3, hy + 12, hx, hy);
          path(C, 15, hx - 3, hy + 12, hx, hy);
          path(F, 9, hx - 2, hy + 10, hx, hy);
          place(hx, hy, 1, ball ? 0.05 : -0.14, () => glove(ball));
        });
        poly(
          K,
          -36,
          0,
          -23,
          -8,
          23,
          -8,
          36,
          0,
          32,
          30,
          28,
          58,
          32,
          92,
          -32,
          92,
          -28,
          58,
          -32,
          30,
        );
        box(p, -27, 66, 54, 24);
        box(A, -28, 64, 56, 5);
        box(W, -7, 64, 14, 5);
        poly(dark, -31, 1, 31, 1, 26, 32, 25, 61, -25, 61, -26, 32);
        poly(mid, -28, 0, 25, 0, 22, 31, 18, 56, -19, 56, -23, 30);
        poly(j, -24, 1, 25, 1, 19, 26, 16, 51, -15, 52, -23, 33);
        sides(() => {
          poly(K, 17, -5, 33, -5, 42, 0, 46, 15, 40, 24, 29, 27, 23, 22);
          poly(dark, 18, -3, 32, -3, 40, 2, 43, 15, 37, 22, 28, 23, 22, 18);
          poly(j, 16, -3, 32, -3, 39, 2, 41, 13, 24, 17, 16, 11);
          path(lit, 3, 19, -2, 31, -2, 37, 1);
          poly(trim, 26, 7, 40, 4, 41, 9, 26, 12);
          path(n, 2, 28, 15, 41, 12);
          path(dark, 2, 10, 14, 18, 11);
          path(lit, 1.5, 12, 15, 18, 13);
          path(dark, 3, 23, 48, 15, 52);
          path(dark, 2, 25, 51, 19, 54);
          box(j, 20, 69, 4, 23);
        });
        poly(K, -14, 0, 14, 0, 0, 16);
        poly(lit, -5, 10, 5, 10, 0, 14);
        const nums = [
          "6999996",
          "2622227",
          "e11e88f",
          "e11611e",
          "99ff111",
          "f88e11e",
          "688e996",
          "f112244",
          "6996996",
          "6997116",
        ];
        for (let pass = 0; pass < 2; pass++)
          [...num].forEach((digit, index) => {
            const bits = nums[+digit];
            for (let row = 0; row < 7; row++)
              for (let col = 0; col < 4; col++) {
                const mask = parseInt(bits[row], 16);
                if (mask & (8 >> col))
                  box(
                    pass ? n : dark,
                    (num.length === 1 ? -8 : -18) + 20 * index + 4 * col,
                    17 + 4 * row + (pass ? 0 : 2),
                    4,
                    4,
                  );
              }
          });
        place(
          0,
          Math.round(3 * wave(t, 0, 9) - 3 * jump + 2 * pump),
          1,
          0,
          () => shell(kit, t),
        );
      },
    );
  }
  return { player, referee };
})();
