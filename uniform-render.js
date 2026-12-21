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
// The truck already moves its victim in the simulation. Whistled tackles
// use visual displacement only, keeping the ball spot and replay intact.
function staggerPose(a, age, dx, dy, travel) {
  const n = clamp(age, 0, 19);
  const face = Math.abs(dx) < 0.15 ? a.f : -Math.sign(dx);
  const step = Math.floor(n / 3);
  const shift = travel * (1 - (1 - Math.min(n / 16, 1)) ** 2);
  return {
    x: dx * shift, y: dy * shift,
    z: [0, 1.6, 0, 1, 0, 0, 0][step],
    tilt: -face * [0, .08, .04, .14, .26, .48, 0][step],
    pose: step < 6 ? 90 + step : 47,
    face: step < 6 ? face : -face,
    stagger: true,
  };
}
function tacklePose(a) {
  const group = g.conversionGroup || g.stopGroup?.players;
  if (mode === "dead" && group && g.age >= 20) {
    const rank = group.indexOf(g.actors.indexOf(a));
    if (rank >= 0 && !(g.conversionGroup && a === g.carrier)) return groupPose(a, rank);
  }
  const hit = g.impact;
  if (!a) return null;
  if (a.fall && a.truckedAt != null && !quietMotion.matches) {
    const [x,y] = unit(a.recoil);
    return staggerPose(a, ticks - a.truckedAt, x / 2048, y / 2048, 0);
  }
  if (!hit || (mode !== "dead" && !(g.loose && a.fall && hit.hitStick))) return null;
  const carrier = a === g.carrier;
  if (!carrier && a !== g.actors[hit.defender]) return null;
  if (!carrier && hit.celebration && g.age >= 20) {
    const pose = celebrateStop(a, hit, g.age);
    if (!hit.doubleHit || quietMotion.matches) return pose;
    const distance = hit.monster ? 11 : 8;
    const rise = clamp((g.age - 26) / 10, 0, 1);
    if (g.age < 26) return staggerPose(a, 19, -hit.x, -hit.y, distance);
    pose.x = pose.x * rise - hit.x * distance * (1 - rise);
    pose.y = pose.y * rise - hit.y * distance * (1 - rise);
    if (g.age < 31) pose.pose = 43;
    return pose;
  }
  const n = clamp(ticks - hit.t, 0, 19),
    u = Math.min(1, n / 10);
  if (hit.hitStick && (carrier || hit.doubleHit) && !quietMotion.matches) {
    const side = carrier ? 1 : -1;
    return staggerPose(a, n, side * hit.x, side * hit.y, hit.monster ? 11 : 8);
  }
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
  if (g.hitStick?.player === a || (a === g.carrier && g.carryMove)) {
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
  const artwork = uniformSprite(wrap ? id + 6 : id, a.i, (a.p || person(a.i, a.r)).num, left, mobileField);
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
    list.push({ ...g.truckHit, life: 15, type: "contact" });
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
function turf(cam, front = false) {
  for (const e of g.debris || []) {
    const t = ticks - e.t,
      age = t / e.life;
    if (age < 0 || age >= 1) continue;
    const big = e.type === "tackle",
      impact = big || e.type === "contact",
      n = big
        ? e.hit?.hard
          ? 38
          : 26
        : impact
          ? 10
          : e.type === "run"
            ? 8
            : 2;
    if (front !== impact) continue;
    const x = e.x - cam,
      y = 48 + e.y;
    ctx.save();
    ctx.globalAlpha = Math.min(1, 2 * (1 - age));
    if (big && e.hit) {
      const hard = e.hit.hard;
      if (e.hit.monster && t < 14) {
        const radius = 9 + 2 * t;
        ctx.save();
        ctx.translate(x, y - 3);
        ctx.scale(1, 0.56);
        ctx.globalAlpha = 1 - t / 14;
        for (let j = 0; j < 12; j++) {
          ctx.rotate(Math.PI / 6);
          rect(radius, -2, 5, 3, j % 2 ? yellow : white);
          rect(radius + 6, -1, 3, 2, "#ff762f");
        }
        ctx.restore();
      }
      if (t < 7) {
        // A brief, local impact burst with a clear center around the players.
        for (let j = 0; j < (hard ? 13 : 9); j++) {
          const a = j * 2.4 + 0.35,
            reach = (hard ? 17 : 12) + (j % 4) * 2 + t * 1.6;
          const width = 1.7 * (1 - t / 7);
          ctx.save();
          ctx.translate(x, y - 7);
          ctx.scale(1, 0.78);
          ctx.rotate(a);
          ctx.fillStyle = j % 3 ? "#ffac28" : "#fff9ca";
          ctx.beginPath();
          ctx.moveTo(6 + 2 * t, -width);
          ctx.lineTo(reach, 0);
          ctx.lineTo(6 + 2 * t, width);
          ctx.fill();
          ctx.restore();
        }
      }
      if (t >= 9) {
        const v = t - 9;
        ctx.globalAlpha = (1 - v / 14) * 0.85;
        for (let j = 0; j < 14; j++) {
          const dx = (j % 2 ? 1 : -1) * (3 + v * (0.6 + (j % 5) * 0.22));
          rect(
            x + dx,
            y + 1 - Math.sin(v * 0.22) * ((j % 4) + 1),
            (j % 3) + 2,
            1.5,
            j % 2 ? "#c4dc77" : "#a8804c",
          );
        }
      }
    }
    for (let j = 0; j < n; j++) {
      const seed = (j * 17 + (e.seed || 0)) % 23,
        w = 0.45 + seed / 26;
      const angle = j * 2.4;
      const dx = impact
        ? Math.cos(angle) * w
        : -e.dx * w * 0.72 + Math.sin(angle) * 0.44;
      const dy = impact
        ? Math.sin(angle) * w * 0.62
        : -e.dy * w * 0.55 + Math.cos(angle) * 0.35;
      const h = 4 * age * (1 - age) * (impact ? 10 : 4) * w;
      const push = e.hit?.monster ? 1.95 : e.hit?.hard ? 1.45 : 1;
      const px = x + dx * (t + 3) * push + (e.hit?.x || 0) * t * 0.32,
        py = y + dy * (t + 2) - h * push;
      const col = [
        "#633821",
        "#cf8b47",
        "#acde42",
        "#175d2d",
        "#f4c474",
        "#61bc39",
      ][seed % 6];
      rect(
        px,
        py,
        j % 3 === 0 ? 2 : 1,
        j % 4 === 0 && e.type !== "step" ? 1.5 : 1,
        col,
      );
    }
    if (impact && t < 10) {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 + 0.15;
        for (let j = 0; j < 5; j++) {
          const r = 6 + t * 1.5 + j * (1 - age);
          rect(
            x + Math.cos(a) * r,
            y - 7 + Math.sin(a) * r * 0.78,
            1.5,
            1.5,
            j < 2 ? "#fff9bf" : j < 4 ? "#ffcf36" : "#ff7d25",
          );
        }
      }
    }
    ctx.restore();
  }
}
function passTrail(cam) {
  const points = g.trail || [];
  ctx.save();
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [X, Y] = points[i],
      p = i / points.length;
    const steps = Math.ceil(Math.hypot(X - x, Y - y) * 2);
    ctx.globalAlpha = p * 0.85;
    for (let n = 0; n < steps; n++) {
      const u = n / steps,
        xx = x + (X - x) * u - cam,
        yy = Math.max(mobileField ? 41 : -Infinity, 47 + y + (Y - y) * u);
      ctx.fillStyle = "#ff8b22";
      ctx.fillRect(xx - p * 1.4, yy - p * 1.4, 2.8 * p + 0.5, 2.8 * p + 0.5);
      ctx.fillStyle = p > 0.5 ? "#fff5ae" : "#ffcc40";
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
