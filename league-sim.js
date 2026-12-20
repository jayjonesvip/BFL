// Each week is one user result followed by fifteen simulations. Away team first.
// Scores stay in the season record independently of the browser's history limit.
function leagueTable(s, count = s.weeks.length) {
  const rows = roadTeams.map((code, id) => ({
    code,
    id,
    w: 0,
    l: 0,
    pf: 0,
    pa: 0,
    scored: 0,
    run: 0,
  }));
  for (const week of s.weeks.slice(0, count)) {
    for (const [a, b, x, y, legacyWinner] of week) {
      for (const [code, pf, pa] of [
        [a, x, y],
        [b, y, x],
      ]) {
        const r = rows[roadIndex(code)],
          win = legacyWinner ? code === legacyWinner : pf > pa;
        if (pf !== null) {
          r.pf += pf;
          r.pa += pa;
          r.scored++;
        }
        r[win ? "w" : "l"]++;
        r.run = win ? Math.max(0, r.run) + 1 : Math.min(0, r.run) - 1;
      }
    }
  }
  rows.sort(
    (a, b) =>
      b.w - a.w ||
      b.pf - b.pa - (a.pf - a.pa) ||
      b.pf - a.pf ||
      teams[a.id].name.localeCompare(teams[b.id].name),
  );
  return rows.map((r, i) => ({
    ...r,
    rank: count ? i + 1 : "–",
    record: r.w + "–" + r.l,
    streak: r.run ? (r.run > 0 ? "W" : "L") + Math.abs(r.run) : "–",
  }));
}
function leagueScore(a, b, home, drives, rng) {
  const t = teams[roadIndex(a)],
    d = teams[roadIndex(b)];
  const mean = (team, ids) =>
    ids.reduce((n, id) => n + team.players[id].ovr, 0) / ids.length;
  const pass = t.coach.passRate;
  const attack =
    pass * mean(t, [0, 0, 6, 7, 10]) + (1 - pass) * mean(t, [2, 2, 12, 15, 16]);
  const defense =
    pass * mean(d, [24, 25, 26, 21, 22]) +
    (1 - pass) * mean(d, [17, 18, 19, 21, 22]);
  const edge =
    (attack - defense) * 0.008 +
    (home ? 0.035 : 0) -
    (pass - 0.5) * d.coach.readBias * 0.012;
  const risk = t.coach.depth * 0.065 + (t.coach.gamble ? 0.035 : 0);
  let pts = 0;
  for (let i = 0; i < drives; i++) {
    const roll = rng();
    if (roll < clamp(0.258 + edge + risk * 0.45, 0.09, 0.52))
      pts += rng() < 0.95 ? 7 : 6;
    else if (roll < 0.408 + edge - risk * 0.45) pts += 3;
  }
  return pts;
}
function addLeagueWeek(s, opp, score, host, legacyWinner) {
  const rng = seedStream(s.leagueSeed + 7919 * s.weeks.length);
  const week = [
    host ? [s.team, opp, ...score] : [opp, s.team, score[1], score[0]],
  ];
  if (legacyWinner) week[0].push(legacyWinner);
  const pool = roadTeams.filter((c) => c !== s.team && c !== opp);
  const take = () => pool.splice(Math.floor(rng() * pool.length), 1)[0];
  const drives = { 1: 5, 2: 7, 5: 10 }[s.minutes] || 10;
  while (pool.length) {
    let a = take(),
      b;
    // Favor fresh matchups while keeping every team active, including on retries.
    const cost = (c) =>
      s.weeks.reduce(
        (v, games, i) =>
          v +
          (games.some(([x, y]) => (x === a && y === c) || (y === a && x === c))
            ? i === s.weeks.length - 1
              ? 3
              : 1
            : 0),
        rng(),
      );
    let best = Infinity;
    for (const c of pool) {
      const v = cost(c);
      if (v < best) {
        best = v;
        b = c;
      }
    }
    pool.splice(pool.indexOf(b), 1);
    let x = leagueScore(a, b, false, drives, rng),
      y = leagueScore(b, a, true, drives, rng);
    if (x === y) {
      const ot = rng() < 0.6 ? 3 : 6;
      if (rng() < 0.5) x += ot;
      else y += ot;
    }
    week.push([a, b, x, y]);
  }
  s.weeks.push(week);
}
function restoreLeague(s, games) {
  if (!s) return;
  const rounds = s.wins.length + s.losses;
  if (
    Array.isArray(s.weeks) &&
    s.weeks.length === rounds &&
    s.weeks.every(
      (week) =>
        Array.isArray(week) &&
        week.length === 16 &&
        week.every(
          (g) =>
            Array.isArray(g) &&
            roadTeams.includes(g[0]) &&
            roadTeams.includes(g[1]),
        ) &&
        new Set(week.flatMap((g) => g.slice(0, 2))).size === 32,
    )
  )
    return;
  s.weeks = [];
  s.leagueSeed = 4571 * s.number + roadIndex(s.team);
  // Rebuild older seasons in round order. A missing score counts only toward W/L.
  const log = games.filter(
    (g) => g.season === s.number && g.teams[0] === s.team,
  );
  let wins = 0;
  for (let round = 1; round <= rounds; round++) {
    const game = log.find((g) => g.round === round);
    const laterWins = log.filter(
      (g) => g.round > round && g.score[0] > g.score[1],
    ).length;
    const won = game
      ? game.score[0] > game.score[1]
      : wins + laterWins < s.wins.length;
    const opp = game?.teams[1] ?? s.wins[wins] ?? s.opponent ?? s.wins.at(-1);
    if (!opp) break;
    addLeagueWeek(
      s,
      opp,
      game?.score ?? [null, null],
      s.venues[wins],
      game ? null : won ? s.team : opp,
    );
    if (won) wins++;
  }
}
function leagueHeadline(s) {
  if (!s.weeks.length) return "OPENING WEEK   •   32 TEAMS";
  const before = leagueTable(s, s.weeks.length - 1);
  const ranked = (code) => before.find((r) => r.code === code);
  let best = -Infinity,
    headline;
  for (const [a, b, x, y] of s.weeks.at(-1)) {
    if (x === null) continue;
    const [winner, loser] = x > y ? [a, b] : [b, a];
    const gap = ranked(loser).w - ranked(winner).w;
    const label =
      gap >= 2
        ? "UPSET"
        : ranked(loser).run >= 3
          ? "STREAK ENDS"
          : Math.abs(x - y) <= 3
            ? "CLOSE FINISH"
            : "FINAL";
    const weight =
      gap >= 2
        ? 10 + gap
        : ranked(loser).run >= 3
          ? 8
          : Math.abs(x - y) <= 3
            ? 4
            : 0;
    if (weight > best) {
      best = weight;
      headline =
        label +
        "   •   " +
        winner +
        " " +
        Math.max(x, y) +
        "   " +
        loser +
        " " +
        Math.min(x, y);
    }
  }
  return headline;
}
