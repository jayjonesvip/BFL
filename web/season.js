// Final snapshots use team abbreviations so they survive roster reordering.
const historyStats = [
  ["Total yards", (s) => s.yards],
  ["Rushing yards", (s) => s.rushing],
  ["Net passing yards", (s) => s.yards - s.rushing],
  ["Completions / attempts", (s) => s.completions + " / " + s.passes],
  ["First downs", (s) => s.downs],
  ["Longest play", (s) => s.longest],
  ["Turnovers", (s) => s.turnovers],
];
function validResult(game) {
  const pair = (a) => Array.isArray(a) && a.length === 2;
  return (
    game &&
    Number.isFinite(new Date(game.at).getTime()) &&
    pair(game.teams) &&
    game.teams.every((id) => teams.some((t) => t.abbr === id)) &&
    pair(game.score) &&
    game.score.every(Number.isSafeInteger) &&
    pair(game.stats) &&
    game.stats.every(
      (s) =>
        s &&
        [
          "yards",
          "rushing",
          "completions",
          "passes",
          "downs",
          "longest",
          "turnovers",
        ].every((k) => Number.isSafeInteger(s[k])),
    ) &&
    [1, 2, 5].includes(game.minutes)
  );
}
function loadRecord() {
  try {
    const saved = JSON.parse(readSetting("record"));
    if (
      [saved?.wins, saved?.losses].every(
        (n) => Number.isSafeInteger(n) && n >= 0,
      )
    ) {
      return {
        wins: saved.wins,
        losses: saved.losses,
        road: readRoad(saved.road),
        games: Array.isArray(saved.games)
          ? saved.games.map(game => Array.isArray(game?.teams) ?
              { ...game, teams: game.teams.map(cityCode) } : game).filter(validResult)
          : [],
      };
    }
  } catch {}
  return { wins: 0, losses: 0, games: [] };
}
function storeRecord(record) {
  // Preserve lifetime totals if the browser runs out of space for older details.
  let count = record.games.length;
  while (true) {
    try {
      localStorage.setItem(
        "bfl.record",
        JSON.stringify({ ...record, games: record.games.slice(0, count) }),
      );
      return;
    } catch (error) {
      if (error.name !== "QuotaExceededError" || !count) {
        $("#noSave").hidden = false;
        return;
      }
      count = Math.floor(count * 0.9);
    }
  }
}
function showRecord({ wins, losses }) {
  $("#winCount").textContent = wins;
  $("#lossCount").textContent = losses;
}
const playerCategories = [
  {
    title: "Passing",
    sort: "passYards",
    keys: ["attempts"],
    columns: [
      ["CMP/ATT", (p) => (p.completions || 0) + "/" + p.attempts],
      ["YDS", "passYards"],
      ["TD", "passTD"],
      ["INT", "picksThrown"],
    ],
  },
  {
    title: "Rushing",
    sort: "rushYards",
    keys: ["carries"],
    columns: [
      ["CAR", "carries"],
      ["YDS", "rushYards"],
      ["TD", "rushTD"],
    ],
  },
  {
    title: "Receiving",
    sort: "recYards",
    keys: ["catches"],
    columns: [
      ["REC", "catches"],
      ["YDS", "recYards"],
      ["TD", "recTD"],
    ],
  },
  {
    title: "Defense",
    sort: "tackles",
    keys: ["tackles", "interceptions"],
    columns: [
      ["TACKLES", "tackles"],
      ["INT", "interceptions"],
    ],
  },
];
function showPlayerLines(panel, team, stats) {
  panel.replaceChildren();
  const players = Object.entries(stats).filter(
    ([num, line]) => /^(old-)*\d{1,2}$/.test(num) && typeof line?.pos === "string",
  );
  for (const { title, sort, keys, columns } of playerCategories) {
    const rows = players
      .filter(([, line]) => keys.some((key) => line[key]))
      .sort(([, a], [, b]) => (b[sort] || 0) - (a[sort] || 0));
    if (!rows.length) continue;
    const table = document.createElement("table");
    table.setAttribute("aria-label", team + " " + title);
    const heading = table.createTHead().insertRow();
    for (const name of [title, ...columns.map(([label]) => label)]) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = name;
      heading.append(th);
    }
    const body = table.createTBody();
    for (const [num, line] of rows) {
      const tr = body.insertRow();
      const player = document.createElement("th");
      player.scope = "row";
      const jersey = document.createElement("b");
      jersey.textContent = "#" + num.replace(/^(old-)+/, "");
      const prior = num.startsWith("old-");
      const name = typeof line.name === "string" && line.name;
      if (name || prior) {
        const label = document.createElement("span");
        label.textContent = name || "Prior roster";
        player.append(label);
      }
      player.append(jersey, " " + line.pos);
      tr.append(player);
      for (const [, key] of columns)
        tr.insertCell().textContent =
          typeof key === "function" ? key(line) : (line[key] ?? 0);
    }
    panel.append(table);
  }
  if (!panel.childElementCount) {
    const empty = document.createElement("p");
    empty.textContent = "No individual stats recorded for this team.";
    panel.append(empty);
  }
}
function showGamePlayers() {
  const panel = $("#roadPanel"), body = $("#roadDetails");
  const tabs = document.createElement("div"), lines = document.createElement("div");
  tabs.className = "stat-views game-players";
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Team");
  lines.className = "player-lines";
  for (const i of [0, 1]) {
    const team = club(i), button = document.createElement("button");
    button.textContent = team.city;
    button.onclick = () => {
      for (const tab of tabs.children)
        tab.setAttribute("aria-pressed", String(tab === button));
      showPlayerLines(lines, team.abbr, g.playerStats[i]);
    };
    tabs.append(button);
  }
  $("#roadPanelTitle").textContent = "Player stats";
  body.replaceChildren(tabs, lines);
  tabs.firstElementChild.click();
  held.clear();
  panel.showModal();
  panel.scrollTop = 0;
}
function installStatViews(card, game) {
  const stats = game.playerStats;
  if (!Array.isArray(stats) || stats.length !== 2 || !stats.every(Boolean))
    return; // Older results contain team totals only.
  const views = card.querySelector(".stat-views");
  const buttons = views.querySelectorAll("button");
  const panel = card.querySelector(".player-lines");
  const totals = card.querySelector(".team-totals");
  views.hidden = false;
  buttons.forEach((button, index) => {
    const team = game.teams[index - 1];
    if (index) button.textContent = team + " players";
    button.onclick = () => {
      for (const other of buttons)
        other.setAttribute("aria-pressed", String(button === other));
      totals.hidden = index !== 0;
      panel.hidden = index === 0;
      if (index) showPlayerLines(panel, team, stats[index - 1]);
    };
  });
}
function historyCard(game, expanded) {
  const { score, stats, minutes, ot } = game,
    win = score[0] > score[1];
  const card = $("#game-card").content.firstElementChild.cloneNode(true);
  card.open = expanded;
  card.classList.toggle("lost", !win);
  const date = new Date(game.at);
  card.querySelector("time").textContent = date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  card.querySelector("time").dateTime = date.toISOString();
  card.querySelector(".result").textContent = win ? "WIN" : "LOSS";
  card.querySelector(".game-mode").textContent =
    game.season ? "Road to Glory · S" + game.season + " · Game " + game.round : "Quick Game";
  card.querySelector(".length").textContent =
    minutes + " MIN QTR" + (ot ? " · OT" : "");
  const sides = card.querySelectorAll(".club");
  game.teams.forEach((id, i) => {
    const index = teams.findIndex((team) => team.abbr === id),
      team = teams[index];
    sides[i].querySelector("img").src = helmetArt(index).toDataURL();
    sides[i].querySelector("span").textContent = team.name;
    sides[i].querySelector("b").textContent = score[i];
    sides[i].style.setProperty("--team", shade(team.uniforms[0][2], -0.36));
  });
  const table = card.querySelector("table");
  const heading = table.createTHead().insertRow();
  for (const text of [
    game.teams[0] + " · YOU",
    "TEAM STATS",
    game.teams[1] + " · CPU",
  ]) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = text;
    heading.append(th);
  }
  const body = table.createTBody();
  for (const [label, value] of historyStats) {
    const tr = body.insertRow();
    tr.insertCell().textContent = value(stats[0]);
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = label;
    tr.append(th);
    tr.insertCell().textContent = value(stats[1]);
  }
  installStatViews(card, game);
  return card;
}
function installRecord() {
  const dialog = $("#history"),
    list = $("#game-list"),
    more = $("#older-games");
  let record = loadRecord(),
    shown = 0;
  initRoad(() => record);
  const counted = new WeakSet();
  function addPage() {
    const end = Math.min(record.games.length, shown + 10);
    for (; shown < end; shown++)
      list.append(historyCard(record.games[shown], shown === 0));
    more.hidden = shown >= record.games.length;
  }
  function fillHistory() {
    const { wins, losses, games } = record;
    $("#past-totals").textContent = wins + " W  ·  " + losses + " L";
    $("#history-empty").hidden = games.length > 0;
    $("#history-note").hidden = wins + losses <= games.length;
    list.replaceChildren();
    shown = 0;
    addPage();
    dialog.scrollTop = 0;
  }
  function openHistory() {
    if (g && mode !== "final" && !overlay) pause();
    held.clear();
    fillHistory();
    dialog.showModal();
    if (!atTitle) render();
  }
  $(".record").onclick = openHistory;
  $("#navRecord").onclick = () => { $("#roadPanel").close(); openHistory(); };
  $("#close-history").onclick = () => dialog.close();
  dialog.onclose = () => {
    if (!atTitle) canvas.focus({ preventScroll: true });
  };
  more.onclick = addPage;
  showRecord(record);
  onGameFinished = (match) => {
    if (counted.has(match)) return;
    counted.add(match);
    const result = {
      at: Date.now(),
      minutes: match.period / 3600,
      ot: match.q === 5,
      teams: selected.map((i) => teams[i].abbr),
      score: match.score.slice(),
      stats: match.stats.map((s) => ({ ...s })),
      playerStats: structuredClone(match.playerStats),
    };
    if (match.road) finishRoad(record, match, result);
    record.games.unshift(result);
    record[result.score[0] > result.score[1] ? "wins" : "losses"]++;
    storeRecord(record);
    showRecord(record);
  };
  window.addEventListener("storage", (event) => {
    if (event.key === "bfl.record" || event.key === null) {
      record = loadRecord();
      restoreLeague(season(), record.games);
      refreshRoad();
      showRecord(record);
      if (dialog.open) fillHistory();
    }
  });
}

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

// The season and its completed games share one atomic local record. Checkpoints
// are small, separate saves so a new down never rewrites the entire history.
const roadTeams = teams.map((t) => t.abbr);
const roadLevels = ["Rookie", "Pro", "All-Pro", "Elite", "Championship"];
const roadTier = (wins) => [8, 16, 24, 30].filter((n) => wins >= n).length;
const roadLimit = roadTeams.length - 1;
let roadRecord, roadBoard, exhibitionChoices, roadSave;
const season = () => roadRecord().road?.current;
const roadIndex = (id) => roadTeams.indexOf(id);
// A reused jersey must not inherit another player's stats from an old save.
const rosterEdition = 2;
// The first named roster saved seasons and checkpoints with an edition,
// but its individual stat lines still contained only a number and position.
function identifyStatLines(team, lines) {
  for (const [num, line] of Object.entries(lines || {})) {
    if (!line?.pos || line.name || num.startsWith("old-")) continue;
    const player = team.players.find(p => p.num === num && p.pos === line.pos);
    if (player) line.name = player.name;
  }
}
function previousPlayers(lines) {
  return Object.fromEntries(Object.entries(lines || {}).map(([num, line]) =>
    [/^(old-)*\d{1,2}$/.test(num) ? "old-" + num : num, line]));
}
// One fixed venue per opponent draw. Retries don't consume another slot.
function venueSchedule(random = Math.random) {
  const homeCount = 15 + Number(random() < 0.5);
  const plan = Array.from({length: roadLimit}, (_, n) => Number(n >= homeCount));
  for (let i = plan.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [plan[i], plan[j]] = [plan[j], plan[i]];
  }
  return plan;
}
function roadHost(s) {
  return s?.venues?.[s.wins.length] ?? 0;
}
function readRoad(value) {
  if (!value || !Array.isArray(value.trophies)) return;
  const s = value.current;
  if (s && typeof s === "object") {
    s.team = cityCode(s.team);
    s.opponent = cityCode(s.opponent);
    if (Array.isArray(s.wins)) s.wins = s.wins.map(cityCode);
  }
  for (const trophy of value.trophies)
    if (trophy?.team) trophy.team = cityCode(trophy.team);
  const valid =
    s &&
    roadTeams.includes(s.team) &&
    Array.isArray(s.wins) &&
    s.wins.every((id) => roadTeams.includes(id) && id !== s.team) &&
    new Set(s.wins).size === s.wins.length &&
    (s.opponent == null ||
      (roadTeams.includes(s.opponent) &&
        s.opponent !== s.team &&
        !s.wins.includes(s.opponent))) &&
    [1, 2, 5].includes(s.minutes) &&
    Number.isInteger(s.losses) &&
    s.losses >= 0 &&
    Number.isInteger(s.number) &&
    s.players;
  if (valid && (!Array.isArray(s.venues) || s.venues.length !== roadLimit ||
      !s.venues.every(n => n === 0 || n === 1))) {
    s.venues = venueSchedule(seedStream(871 + s.number + roadIndex(s.team)));
    // Keep the current game of a pre-venue season on the original home field.
    if (s.opponent && roadHost(s)) {
      const swap = s.venues.indexOf(0);
      s.venues[swap] = 1;
      s.venues[s.wins.length] = 0;
    }
  }
  if (valid && (s.rosterEdition ?? 0) < rosterEdition) {
    s.players = previousPlayers(s.players);
    s.rosterEdition = rosterEdition;
  }
  if (valid && s.rosterEdition === rosterEdition)
    identifyStatLines(teams[roadIndex(s.team)], s.players);
  return {
    current: valid ? s : null,
    trophies: value.trophies.filter((t) => t && roadTeams.includes(t.team)),
  };
}
function refreshRoad() {
  const s = season(), card = $(".record");
  $("#roadBtn span").textContent = s && s.wins.length < roadLimit ? "Continue Season" : "New Season";
  card.hidden = !s || !(s.wins.length || s.losses);
  if (!card.hidden) {
    const index = roadIndex(s.team);
    card.querySelector("img").src = helmetArt(index).toDataURL();
    card.querySelector("span").textContent = teams[index].name;
    card.querySelector("strong").textContent = s.wins.length + " W  ·  " + s.losses + " L";
  }
  if ($("#road").open) roadBoard.open();
}
function nextSeasonNumber() {
  return (season()?.number ?? roadRecord().road?.trophies.length ?? 0) + 1;
}
function startSeason(index, replacing = null) {
  const record = roadRecord(),
    last = season();
  if (replacing && last !== replacing) return;
  if (last && last.wins.length < roadLimit && !replacing) {
    confirmAction("Restart Road to Glory?",
      "Start over with " + teams[index].name + "? This ends your " + last.team +
      " season (" + last.wins.length + "/31 wins) and removes its saved game. Your record, game history, trophies and highlights stay.",
      "Start over", () => startSeason(index, last));
    return;
  }
  record.road ??= { trophies: [] };
  record.road.current = {
    number: nextSeasonNumber(),
    venues: venueSchedule(),
    weeks: [],
    leagueSeed: Math.floor(Math.random()*2147483647),
    team: roadTeams[index],
    minutes: quarters,
    wins: [],
    losses: 0,
    opponent: null,
    streak: 0,
    best: 0,
    players: {},
    rosterEdition,
    retry: false,
  };
  storeRecord(record);
  if (replacing) {
    roadSave = null;
    try { localStorage.removeItem("bfl.roadCheckpoint"); } catch {}
  }
  refreshRoad();
}
function finishRoad(record, match, result) {
  const s = season(),
    game = match.road;
  result.season = game.number;
  result.round = game.round;
  // Another tab may already have recorded this round.
  if (!s || !sameRound(s, game)) return;
  const won = result.score[0] > result.score[1];
  addLeagueWeek(s,s.opponent,result.score,roadHost(s));
  if (won) {
    s.wins.push(s.opponent);
    s.opponent = null;
    s.best = Math.max(s.best, ++s.streak);
  } else {
    s.losses++;
    s.streak = 0;
  }
  s.retry = !won;
  for (const [num, line] of Object.entries(result.playerStats[0])) {
    const total = (s.players[num] ??= { pos: line.pos });
    if (line.name) total.name ??= line.name;
    for (const [stat, n] of Object.entries(line))
      if (typeof n === "number") total[stat] = (total[stat] || 0) + n;
  }
  if (s.wins.length === roadLimit) {
    record.road.trophies.unshift({
      number: s.number,
      team: s.team,
      losses: s.losses,
      best: s.best,
      at: result.at,
      players: s.players,
    });
  }
  roadSave = null;
  try {
    localStorage.removeItem("bfl.roadCheckpoint");
  } catch {}
  refreshRoad();
}
function sameRound(s, game) {
  return (
    s.number === game.number &&
    s.team === game.team &&
    s.opponent === game.opponent &&
    s.wins.length + s.losses + 1 === game.round
  );
}
function roadCheckpoint(s) {
  if (!s?.opponent) return null;
  try {
    const raw = readSetting("roadCheckpoint");
    if (raw) roadSave = JSON.parse(raw);
    if (roadSave?.game) {
      roadSave.game.team = cityCode(roadSave.game.team);
      roadSave.game.opponent = cityCode(roadSave.game.opponent);
    }
  } catch {}
  return roadSave?.game &&
    sameRound(s, roadSave.game) &&
    ["call", "kick"].includes(roadSave.phase) &&
    roadSave.data?.score?.length === 2 &&
    roadSave.data?.stats?.length === 2
    ? roadSave
    : null;
}
function checkpoint() {
  if (!season() || !sameRound(season(), g.road)) return;
  const data = {};
  for (const key of [
    "period",
    "q",
    "time",
    "clockRunoff",
    "score",
    "points",
    "stats",
    "playerStats",
    "injuryAt",
    "injury",
    "monsterUsed",
    "trickUses",
    "off",
    "spot",
    "line",
    "down",
    "hash",
    "calls",
    "recentSnaps",
    "kind",
    "kicker",
    "random",
    "frame",
  ])
    data[key] = g[key];
  roadSave = { rosterEdition, game: g.road, phase: mode, data: structuredClone(data) };
  saveSetting("roadCheckpoint", JSON.stringify(roadSave));
}
function playRoad() {
  const s = season();
  if (!s?.opponent) return;
  unlock();
  const saved = roadCheckpoint(s);
  exhibitionChoices = { selected, quarters };
  selected = [roadIndex(s.team), roadIndex(s.opponent)];
  quarters = s.minutes;
  const game = {
    number: s.number,
    team: s.team,
    host: roadHost(s),
    opponent: s.opponent,
    wins: s.wins.length,
    round: s.wins.length + s.losses + 1,
    tier: roadTier(s.wins.length),
  };
  roadBoard.close();
  newGame([0, 0], null, saved ? null : game);
  g.host = game.host;
  if (!saved) g.intro = 180;
  if (saved) {
    const d = saved.data;
    Object.assign(g, structuredClone(d));
    if ((saved.rosterEdition ?? 0) < rosterEdition) {
      g.playerStats = g.playerStats.map(previousPlayers);
    } else if (saved.rosterEdition === rosterEdition) {
      g.playerStats.forEach((lines, i) => identifyStatLines(club(i), lines));
    }
    if (g.injury) {
      // Old fullback and slot-receiver injuries have no active slot now.
      const { team, slot } = g.injury;
      if (reserves[slot] == null) g.injury = null;
      else {
        g.injury.starter = club(team).players[slot];
        g.injury.backup = club(team).players[reserves[slot]];
      }
    }
    if (saved.phase === "kick") kick(d.kicker, d.kind);
    else {
      call();
      g.calls = d.calls.slice();
    }
    g.road = game;
  }
  expandGame();
  launchMatchup();
}
function leaveRoad(home) {
  const champion = mode === "final" && season()?.wins.length === roadLimit;
  clearTouchPad();
  goMenu();
  selected = exhibitionChoices.selected;
  quarters = exhibitionChoices.quarters;
  exhibitionChoices = null;
  showTitle();
  if (!home) roadBoard.open(champion);
}
function showRoadWin(opponent) {
  const s = season();
  if (!s?.wins.includes(opponent)) return;
  // A team can appear in losses, exhibitions and other seasons too.
  const win = roadRecord().games.find(
    (game) =>
      game.season === s.number &&
      game.teams[0] === s.team &&
      game.teams[1] === opponent &&
      game.score[0] > game.score[1],
  );
  const panel = $("#roadPanel"),
    body = $("#roadDetails");
  $("#roadPanelTitle").textContent = "Game stats";
  if (win) body.replaceChildren(historyCard(win, true));
  else
    body.textContent =
      "You defeated " +
      teams[roadIndex(opponent)].name +
      ", but the score and stats are no longer in this browser’s game history.";
  panel.showModal();
  panel.scrollTop = 0;
}
function roadPanel(stats) {
  const s = season(),
    panel = $("#roadPanel"),
    body = $("#roadDetails");
  $("#roadPanelTitle").textContent = stats ? "Season stats" : "Trophy case";
  body.replaceChildren();
  function row(team, title, detail) {
    const item = document.createElement("div"),
      image = new Image(),
      label = document.createElement("div"),
      sub = document.createElement("small");
    item.className = "roadRow";
    image.src = helmetArt(roadIndex(team)).toDataURL();
    image.alt = "";
    sub.textContent = detail;
    label.append(title, sub);
    item.append(image, label);
    return item;
  }
  if (stats && s) {
    body.append(
      row(
        s.team,
        teams[roadIndex(s.team)].name +
          " · " +
          s.wins.length +
          " W  " +
          s.losses +
          " L",
        "Season " +
          s.number +
          " · " +
          s.minutes +
          " min qtr · Streak " +
          s.streak +
          " · Best " +
          s.best,
      ),
    );
    const lines = document.createElement("div");
    lines.className = "player-lines";
    showPlayerLines(lines, s.team, s.players);
    body.append(lines);
  } else {
    const trophies = roadRecord().road?.trophies || [];
    if (!trophies.length)
      body.textContent =
        "Beat all 31 opponents in Road to Glory to earn your first championship trophy.";
    for (const t of trophies) {
      const trophy = document.createElement("details");
      const heading = document.createElement("summary");
      const item = row(
        t.team,
        teams[roadIndex(t.team)].name + " · " + roadLimit + "–" + t.losses,
        "Season " +
          t.number +
          " · " +
          (t.losses ? "Champions" : "★ Perfect season") +
          " · Best " +
          t.best,
      );
      const cup = $("#trophyBtn svg").cloneNode(true);
      cup.setAttribute("aria-hidden", "true");
      item.append(cup);
      heading.append(item);
      trophy.append(heading);
      const lines = document.createElement("div");
      lines.className = "player-lines";
      trophy.append(lines);
      trophy.ontoggle = () => {
        if (trophy.open) showPlayerLines(lines, t.team, t.players || {});
      };
      body.append(trophy);
    }
  }
  panel.showModal();
}
function initRoad(record) {
  roadRecord = record;
  restoreLeague(season(), record().games);
  onRoadCheckpoint = checkpoint;
  roadBoard = createRoadBoard();
  $("#roadBtn").onclick = () => roadBoard.open(false, season()?.wins.length === roadLimit);
  $("#trophyBtn").onclick = () => { $("#navRecord").hidden = false; roadPanel(false); };
  $("#roadPanel").addEventListener("close", () => { $("#navRecord").hidden = true; });
  $("#roadStats").onclick = () => roadPanel(true);
  $("#roadDone").onclick = () => $("#roadPanel").close();
  refreshRoad();
}

function showLeagueScores(s,index){
 const panel=$("#roadPanel"),body=$("#roadDetails");
 $("#roadPanelTitle").textContent="Week "+(index+1)+" scores";
 const nav=document.createElement("div");
 nav.className="week-nav";
 for(const step of [-1,1]){
  const button=document.createElement("button");
  button.textContent=step<0?"‹ Previous week":"Next week ›";
  button.disabled=!s.weeks[index+step];
  button.onclick=()=>showLeagueScores(s,index+step);
  nav.append(button);
 }
 body.replaceChildren(nav);
 const labels=document.createElement("div");
 labels.className="league-score";
 labels.innerHTML="<span>AWAY</span><span>HOME</span>";
 body.append(labels);
 for(const [away,home,x,y,winner] of s.weeks[index]){
  const row=document.createElement("div");
  row.className="league-score"+([away,home].includes(s.team)?" user-game":"");
  for(const [code,pts,other] of [[away,x,y],[home,y,x]]){
   const cell=document.createElement("span");
   if(winner===code||pts>other)cell.className="league-winner";
   cell.textContent=teams[roadIndex(code)].name;
   const val=document.createElement("b");
   val.textContent=pts??(winner===code?"W":"L");
   cell.append(val);
   row.append(cell);
  }
  body.append(row);
 }
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
}

// Shared helmet cards for Exhibition and Road to Glory.
function cityCard(c, id, x, y, w, h, chosen, opponent, out, blocked = "") {
  const team = teams[id], trim = team.uniforms[0][2];
  const edge = chosen ? yellow : opponent ? sky : "#486680";
  const caption = h * (w / h > 1.6 ? 0.32 : 0.26), helmetSize = Math.min(h - caption, w * 0.82);
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.roundRect(0, 0, w, h, h * 0.055);
  c.fillStyle = chosen ? yellow : "#0b2135";
  c.fill();
  c.lineWidth = h * (chosen || opponent ? 0.063 : 0.027);
  c.strokeStyle = edge;
  c.stroke();
  c.clip();
  c.fillStyle = shade(trim, -0.32);
  c.fillRect(0, 0, w, h - caption);
  c.fillStyle = "#ffffff0a";
  for (let j = 0; j < 7; j++) {
    c.save();
    c.translate(w * j / 4, 0);
    c.transform(1, 0, -0.67, 1, 0, 0);
    c.fillRect(0, 0, w / 9, h - caption);
    c.restore();
  }
  c.fillStyle = chosen || opponent ? edge : shade(trim, 0.38);
  c.fillRect(0, h - caption - h * 0.025, w, h * 0.025);
  c.drawImage(helmetArt(id), (w - helmetSize) / 2, (h - caption - helmetSize) / 2, helmetSize, helmetSize);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = (caption * 0.71) + "px Anton";
  c.fillStyle = chosen ? navy : white;
  c.fillText(team.name, w / 2, h - caption * 0.46, w * 0.92);
  if (out || blocked) {
    c.fillStyle = "#031325a6";
    c.fillRect(0, 0, w, h - caption);
    c.fillStyle = blocked ? yellow : sky;
    c.font = h * 0.21 + "px Anton";
    c.fillText(blocked || "WIN", w / 2, h * 0.37);
  }
  c.restore();
}

const cityPortrait = matchMedia("(max-aspect-ratio:9/10)");
let cityBackdrop;
function list() {
  const phone = cityPortrait.matches, cols = phone ? 4 : 8;
  const height = viewHeight(), stride = phone ? 118 : 46;
  const cardW = 336 / cols - 3, cardH = phone ? 47 : 34;
  if (cityBackdrop?.heightKey !== height)
    cityBackdrop = {heightKey: height, image: stadiumCanvas(1056, height * 3)};
  ctx.drawImage(cityBackdrop.image, 0, 0, 352, height);
  rect(0, 0, 352, height, "#03132888");
  badge(ctx, 29, 14, 39);
  lettering(side ? "SELECT OPPONENT" : "SELECT YOUR TEAM", 176, 14, phone ? 15 : 11, white, "center");
  lettering("32 CITIES", 343, 14, 6, sky, "right");
  divisions.forEach((label, row) => {
    const y = 29 + row * stride;
    rect(9, y, 1.8, 5.5, yellow);
    lettering(label, 14, y + 3, phone ? 7 : 5.3, sky);
    rect(59, y + 3, 284, 0.5, "#94c6de66");
  });
  for (const i of cityOrder) {
    const n = teams[i].order, blocked = i === selected[1-side];
    const x = 9 + n % cols * (cardW + 3);
    const y = 38 + Math.floor(n / 8) * stride + (phone && n % 8 >= 4 ? 51 : 0);
    const over = !blocked && hit(x, y, cardW, cardH, () => selectTeam(i));
    cityCard(ctx, i, x, y, cardW, cardH, i === menuCursor, over, false, blocked ? side ? "YOU" : "CPU" : "");
  }
  const team = teams[menuCursor], y = height - 23;
  panel(8, y - 14, 336, 30, 3, "#102b43", "#58839a");
  helmet(menuCursor, 25, y - 12, 25, false);
  lettering(divisions[team.order >> 3], 43, y - 6, 5, sky);
  lettering(team.name + ", " + team.state, 43, y + 5, 9, white, "left", 123);
  lettering("QB " + last(team.players[0]) + "    RB " + last(team.players[2]), 225, y, 7, white, "center");
  button("BACK", 283, y - 9, 53, () => (mode = "menu"));
}

// Draw the season board on a separate surface so it never changes the field camera.
function createRoadBoard() {
  const dialog = $("#road"),
    stage = $("#roadStage"),
    wins = $("#roadWins"),
    cv = document.createElement("canvas"),
    ctx = cv.getContext("2d"),
    draw = $("#roadAction"),
    scoreBtn = $("#roadScores"),
    back = $("#roadBack"),
    statusText = $("#roadStatus");
  let YOU,
    beaten,
    opponent,
    picking,
    champ,
    number,
    s,
    noticeTime,
    milestone,
    save,
    frameId;
  const narrow = matchMedia("(max-aspect-ratio: 9/10)");
  function helmet(i, x, y, w, flip = false) {
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(helmetArt(i), -w / 2, 0, w, w);
    ctx.restore();
  }
  const gold = "#ffcc54",
    sun = "#ffec97",
    mint = "#53f0d4",
    red = "#ff604f",
    navy = "#071729",
    ink = "#041123";
  const R = Math.round,
    min = Math.min,
    max = Math.max,
    clamp = (x) => min(1, max(0, x)),
    ease = (x) => 1 - (1 - clamp(x)) ** 3;
  let W,
    H,
    C,
    bleed = 0,
    mobile,
    base,
    begin = null,
    mode = "board",
    order = [],
    bus = null;
  const times = [0];
  for (let j = 1; j < 24; j++)
    times.push(times[j - 1] + 68 + Math.round(410 * (j / 23) ** 5));
  const stop = times.at(-1),
    switchAt = stop + 790,
    done = switchAt + 1080;
  function rect(x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(R(x), R(y), R(w), R(h));
  }
  function grad(y, h, a, b) {
    let g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  function poly(col, ...v) {
    ctx.beginPath();
    for (let i = 0; i < v.length; i += 2) ctx.lineTo(R(v[i]), R(v[i + 1]));
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }
  function box(x, y, w, h, bg, border, line = 2, r = 6) {
    const paint = (z, c) =>
      poly(
        c,
        x + r + z,
        y + z,
        x + w - r - z,
        y + z,
        x + w - z,
        y + r + z,
        x + w - z,
        y + h - r - z,
        x + w - r - z,
        y + h - z,
        x + r + z,
        y + h - z,
        x + z,
        y + h - r - z,
        x + z,
        y + r + z,
      );
    if (border) paint(0, border);
    paint(border ? line : 0, bg);
  }
  function txt(
    s,
    x,
    y,
    size,
    color = white,
    align = "center",
    cap = 800,
    jersey = false,
    slant = 0,
  ) {
    ctx.save();
    ctx.translate(R(x), R(y));
    ctx.transform(1, 0, -slant, 1, 0, 0);
    ctx.font = size + "px " + (jersey ? '"Jersey 10"' : "Anton");
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    const m = ctx.measureText(s);
    ctx.fillStyle = color;
    ctx.fillText(
      s,
      0,
      R((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2),
      cap,
    );
    ctx.restore();
  }
  function star(x, y, s, col) {
    [
      "0001000",
      "0001000",
      "1111111",
      "0111110",
      "0011100",
      "0110110",
      "0100010",
    ].forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (+v) rect(x + (i - 3) * s, y + (j - 3) * s, s, s, col);
      }),
    );
  }
  function trophy(x, y, s) {
    const art = [
      "   fffffffff   ",
      "   yyyyyyyyy   ",
      "yyywywyyyyooyyy",
      "y  wywyyyyooy y",
      "y  wywyyyyooy y",
      " y wywyyyyooy y",
      "  yywyyyyoooyy ",
      "    ywyyyoo    ",
      "     yyooo     ",
      "      yyo      ",
      "      yyo      ",
      "     fyyyo     ",
      "    yyyoooo    ",
      "   nnnnnnnnn   ",
      "   nngggggnn   ",
      "  nnnnnnnnnnn  ",
    ];
    art.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (v !== " ")
          rect(
            x + (i - 7) * s,
            y + (j - 8) * s,
            s,
            s,
            {
              f: "#fff7c9",
              y: gold,
              o: "#e68526",
              w: "#fff392",
              n: "#031121",
              g: "#d48131",
            }[v],
          );
      }),
    );
  }
  function glint(x, y, n) {
    if (n < 1) return;
    rect(x - n, y, 2 * n + 2, 2, white);
    rect(x, y - n, 2, 2 * n + 2, white);
    rect(x - 1, y - 1, 4, 4, white);
  }
  function lights(y, w) {
    for (let d of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const x = C + d * (w + j * 17);
        poly(
          j === 1 ? gold : mint,
          x - d * 6,
          y - 9,
          x - d * 1,
          y - 9,
          x + d * 7,
          y,
          x - d * 1,
          y + 9,
          x - d * 6,
          y + 9,
          x + d * 2,
          y,
        );
      }
  }
  function head() {
    const label = "SEASON " + String(number).padStart(2, "0"),
      record = picking
        ? "PICK TEAM"
        : beaten.length + " W   " + s.losses + " L";
    const y = mobile ? 60 : 49,
      sz = mobile ? 40 : 54;
    if (mobile) {
      badge(ctx, 42, 21, 69);
      txt(label + "    •    " + record, W - 18, 21, 15, white, "right");
    } else {
      badge(ctx, 82, 47, 112);
      rect(156, 26, 2, 43, "#90c5e488");
      txt(label, W - 40, 31, 17, mint, "right");
      txt(record, W - 40, 61, 27, white, "right");
      rect(W - 156, 26, 2, 43, "#90c5e488");
    }
    const titleX = C + (mobile ? 18 : 25);
    for (let dy of [5, 0]) {
      txt(
        "ROAD TO",
        titleX - 5,
        y + dy,
        sz,
        dy ? "#03132a" : white,
        "right",
        260,
        false,
        0.12,
      );
      txt(
        "GLORY",
        titleX + 6,
        y + dy,
        sz,
        dy ? "#7c3f22" : gold,
        "left",
        240,
        false,
        0.12,
      );
    }
    lights(y, mobile ? 147 : 202);
  }
  let table = [],
    headline = "",
    rankPage = 0;
  const rowFor = (id) => table.find((row) => row.id === id);
  function fire(x, y) {
    ctx.save();
    ctx.translate(x, y);
    poly(
      "#ff6531",
      0,
      -10,
      4,
      -4,
      5,
      -6,
      7,
      1,
      5,
      6,
      0,
      8,
      -5,
      6,
      -7,
      1,
      -4,
      -5,
      -3,
      -1,
    );
    poly(gold, 0, -2, 4, 4, 2, 7, -2, 7, -3, 4);
    ctx.restore();
  }
  function clubTile(i, power) {
    const [x, y, w, h] = pos(i),
      row = table.find((z) => z.id === i),
      user = i === YOU,
      won = beaten.includes(i),
      color = power ? white : user ? gold : won ? mint : "#40647e";
    box(
      x,
      y,
      w,
      h,
      grad(
        y,
        h,
        user ? "#674a21" : won ? "#11484c" : "#193951",
        user ? "#261e19" : won ? "#082729" : "#091b30",
      ),
      color,
      user ? 3 : 1,
    );
    const sz = mobile ? 36 : 43;
    helmet(i, x + sz / 2 + 6, y + (h - sz) / 2, sz);
    txt(
      teams[i].abbr,
      x + 73,
      y + h * 0.34,
      mobile ? 18 : 20,
      user ? gold : white,
    );
    txt(row.record, x + 73, y + h * 0.71, mobile ? 16 : 17, user ? gold : mint);
    if (won)
      poly(
        mint,
        x + 4,
        y + 9,
        x + 7,
        y + 6,
        x + 11,
        y + 10,
        x + 18,
        y + 3,
        x + 21,
        y + 6,
        x + 11,
        y + 16,
      );
    if (user) star(x + 12, y + 11, 2, gold);
    if (row.run >= 3) fire(x + w - 7, y + 7);
    rect(x + 8, y + h - 3, w - 16, 2, teams[i].uniforms[0][2]);
  }
  function savedScore() {
    const { q, score } = save.data;
    return "SAVED  •  " + (q === 5 ? "OT" : "Q" + q) + "   " +
      teams[YOU].abbr + " " + score[0] + " – " + score[1] + " " + teams[opponent].abbr;
  }
  function leagueBar() {
    const x = mobile ? 12 : 32,
      y = mobile ? 722 : 558,
      w = W - 2 * x;
    box(x, y, w, 36, "#07192deb", "#335975", 1);
    txt("WEEK " + (s.weeks.length || 1), x + 12, y + 18, 15, gold, "left");
    txt(save ? savedScore() : headline, C, y + 18, 16, white, "center", w - 180);
    txt(
      s.weeks.length ? "SCORES  ›" : "",
      W - x - 12,
      y + 18,
      14,
      mint,
      "right",
    );
    const q = y + 49;
    if (!mobile) {
      helmet(YOU, 63, q + 3, 56);
      txt(
        (rowFor(YOU).rank > 0 ? "#" + rowFor(YOU).rank + "   " : "") + teams[YOU].name,
        105,
        q + 18,
        23,
        gold,
        "left",
        235,
      );
      txt(
        rowFor(YOU).record +
          "    •    " +
          (champ
            ? "CHAMPIONS"
            : opponent >= 0
              ? (roadHost(s) ? "AT " : "VS ") + teams[opponent].abbr
              : "GAME " + (s.weeks.length + 1)),
        106,
        q + 45,
        15,
        white,
        "left",
      );
    }
    action(mobile ? 12 : 358, q, mobile ? 184 : 218, 57, "STANDINGS", false);
    action(mobile ? 206 : 595, q, mobile ? 262 : 333, 57, actionLabel());
    const cy = mobile ? 855 : 688;
    txt("✓  DEFEATED", C - 95, cy, 14, mint);
    fire(C + 12, cy);
    txt("3+ STRAIGHT WINS", C + 86, cy, 14, white);
  }
  function rankings(page) {
    ctx.clearRect(0, 0, W, H);
    badge(ctx, mobile ? 48 : 82, 42, mobile ? 72 : 110);
    txt(
      "STANDINGS",
      C,
      40,
      mobile ? 36 : 44,
      white,
      "center",
      340,
      false,
      0.11,
    );
    txt(
      "WEEK " + (s.weeks.length || 1),
      W - 24,
      40,
      mobile ? 16 : 21,
      gold,
      "right",
    );
    txt("LEAGUE RANK   •   POINT DIFFERENTIAL BREAKS TIES", C, 83, 15, mint);
    const dy = mobile ? 42 : 31;
    for (let col = 0; col < (mobile ? 1 : 2); col++) {
      const x = mobile ? 10 : 20 + col * 466,
        w = mobile ? 460 : 454;
      box(x, 105, w, 39 + dy * 16, "#061629f5", "#42607e", 1);
      for (let [a, b] of [
        [23, "#"],
        [77, "CITY"],
        [267, "W–L"],
        [322, "PF"],
        [372, "PA"],
        [424, "STRK"],
      ])
        txt(b, x + a, 124, 14, mint, b === "CITY" ? "left" : "center");
      for (let n = 0; n < 16; n++) {
        const row = table[16 * (mobile ? page : col) + n],
          y = 141 + n * dy,
          m = y + dy / 2,
          you = row.id === YOU,
          hot = row.run >= 3;
        rect(
          x + 2,
          y,
          w - 4,
          dy - 1,
          you ? "#553d1c" : n % 2 ? "#102940" : "#0c2034",
        );
        if (you) rect(x + 2, y, 4, dy - 1, gold);
        txt(
          String(row.rank),
          x + 23,
          m,
          15,
          you || row.rank <= 3 ? gold : "#9fc0d5",
        );
        helmet(row.id, x + 55, m - 13, 26);
        txt(
          teams[row.id].name + (you ? "   ★" : ""),
          x + 77,
          m,
          mobile ? 18 : 16,
          you ? gold : white,
          "left",
          140,
        );
        if (hot) fire(x + 227, m);
        for (let [j, v] of [row.record, row.pf, row.pa, row.streak].entries())
          txt(
            String(v),
            x + [267, 322, 372, 424][j],
            m,
            j === 0 ? 17 : 15,
            j === 3
              ? v[0] === "W"
                ? mint
                : "#ff977c"
              : j === 0
                ? white
                : "#c3d9eb",
          );
      }
    }
    if (mobile) {
      action(12, 826, 210, 42, "SEASON BOARD", false);
      action(234, 826, 234, 42, page ? "RANKS 1–16" : "RANKS 17–32", false);
    } else action(C - 125, 651, 250, 40, "SEASON BOARD", false);
  }

  function staticBoard() {
    head();
    const pad = mobile ? 12 : 32,
      w = W - pad * 2,
      py = mobile ? 98 : 106;
    box(pad, py, w, 64, grad(py, 64, "#193d55", "#0c253a"), "#37617c", 2);
    const tx = pad + (mobile ? 52 : 67),
      end = W - pad - 18;
    trophy(pad + (mobile ? 25 : 33), py + 32, mobile ? 2 : 3);
    if (picking) {
      txt("CHOOSE YOUR TEAM", tx, py + 20, 20, gold, "left");
      txt(
        s && s.wins.length < roadLimit
          ? "Keep your team or pick another. Confirm to start over."
          : "Beat all 31 opponents with the team you choose.",
        tx,
        py + 44,
        16,
        white,
        "left",
        end - tx,
      );
    } else {
      txt(
        beaten.length + " / 31 DEFEATED",
        tx,
        py + 21,
        mobile ? 17 : 19,
        white,
        "left",
      );
      txt(
        roadLimit - beaten.length + " REMAINING",
        end,
        py + 21,
        mobile ? 16 : 18,
        mint,
        "right",
      );
      txt(
        champ ? "CHAMPION" : roadLevels[roadTier(beaten.length)].toUpperCase(),
        C + 18,
        py + 21,
        16,
        gold,
        "center",
        mobile ? 98 : 200,
      );
      const step = (end - tx + 3) / roadLimit;
      for (let j = 0; j < roadLimit; j++) {
        const x = tx + j * step;
        rect(x, py + 38, step - 3, 12, j < beaten.length ? gold : "#05192b");
        rect(x, py + 38, step - 3, 3, j < beaten.length ? sun : "#06101e");
      }
    }
    divisions.forEach((name, i) => {
      const y = mobile ? 175 + i * 136 : 178 + i * 92;
      rect(pad, y - 6, 4, 12, gold);
      txt(name, pad + 10, y, 15, mint, "left");
      rect(pad + 92, y, w - 92, 1, "#517584");
    });
    for (let i = 0; i < teams.length; i++) tile(i, 0);
    const ky = mobile ? 730 : 566;
    if (picking) {
      txt(
        "SELECT A HELMET   •   " + quarters + " MIN QUARTERS",
        C,
        ky,
        17,
        mint,
      );
      return;
    }
  }
  const pos = (i) => {
    const k = teams[i].order,
      group = k >> 3;
    return mobile
      ? [12 + (k % 4) * 115, 187 + group * 136 + (k % 8 >= 4 ? 60 : 0), 109, 55]
      : [32 + (k % 8) * 113, 191 + group * 92, 105, 70];
  };
  function tile(i, power) {
    if (!picking) return clubTile(i, power);
    cityCard(ctx, i, ...pos(i), i === YOU, !!power, beaten.includes(i));
  }
  function action(x, y, w, h, label, selected = true, move = 0) {
    box(x, y, w, h, selected ? gold : grad(y, h, "#19384f", "#10283e"),
      selected ? sun : "#41647e", 1.5, 4);
    if (selected) {
      const right = x + w - 2;
      poly("#ffc043", right - 53, y + 2, right - 2, y + 2, right, y + 4,
        right, y + h - 4, right - 2, y + h - 2, right - 66, y + h - 2);
      for (let j = 0; j < 2; j++) {
        const px = right - 37 + j * 12 + move, py = y + h / 2;
        poly(j ? ink : "#a26a20", px, py - 8, px + 7, py - 8, px + 13, py,
          px + 7, py + 8, px, py + 8, px + 6, py);
      }
    }
    txt(label, x + w / 2 - (selected ? 13 : 0), y + h / 2,
      selected ? (mobile ? 24 : 26) : 20, selected ? navy : white,
      "center", w - (selected ? 94 : 30));
  }
  function bar(active, lock, t) {
    const pad = mobile ? 12 : 32,
      y = mobile ? 753 : 594;
    const h = mobile ? 62 : 84,
      s = mobile ? 57 : 76;
    box(pad, y, W - 2 * pad, h, grad(y, h, "#102c45", "#06192f"), "#40708e", 2);
    const tx = pad + s + 15;
    for (let i = 0; i < 2; i++) {
      const you = !i,
        id = you ? YOU : active,
        ax = you ? tx : W - tx,
        align = you ? "left" : "right",
        hx = you ? pad + s / 2 + 9 : W - pad - s / 2 - 9;
      if (i && (picking || champ)) {
        txt(
          picking ? "NEW SEASON" : "SEASON COMPLETE",
          ax,
          y + h * 0.31,
          mobile ? 13 : 15,
          mint,
          align,
        );
        txt(
          picking ? "31 OPPONENTS" : s.losses ? "CHAMPIONS" : "PERFECT SEASON",
          ax,
          y + h * 0.68,
          mobile ? 21 : 27,
          white,
          align,
          mobile ? 130 : 180,
        );
        trophy(hx, y + h / 2, mobile ? 3 : 4);
        continue;
      }
      if (id >= 0) helmet(id, hx, y + 7, s, !you);
      else {
        ctx.save();
        ctx.globalAlpha = 0.32;
        ctx.filter = "grayscale(1)";
        helmet(0, hx, y + 7, s, true);
        ctx.restore();
        txt("?", hx + 6, y + h / 2 - 2, 40, white);
      }
      txt(
        you
          ? picking || champ
            ? "YOUR TEAM"
            : roadHost(s)
              ? "YOU • AWAY"
              : "YOU • HOME"
          : lock
            ? "NEXT OPPONENT"
            : "OPPONENT",
        ax,
        y + h * 0.31,
        mobile ? 13 : 15,
        you ? gold : mint,
        align,
      );
      txt(
        id < 0
          ? "UNKNOWN"
          : teams[id].name + (picking ? ", " + teams[id].state : ""),
        ax,
        y + h * 0.68,
        mobile ? 21 : 27,
        white,
        align,
        mobile ? 125 : 184,
      );
    }
    if (mobile && !picking && !champ) txt("VS", C, y + h / 2, 22, gold);
    const w = mobile ? W - 24 : 290,
      x = C - w / 2,
      by = mobile ? 826 : y + 15,
      bh = mobile ? 44 : 54;
    if (mode === "board")
      action(x, by, w, bh, actionLabel(), true, 2 * Math.sin(t / 220));
    else {
      box(x, by, w, bh, lock ? mint : "#081929", mint, 2);
      txt(
        lock
          ? "MATCHUP SET"
          : "DRAWING" + ".".repeat(1 + (Math.floor(t / 190) % 3)),
        C,
        by + bh / 2,
        24,
        lock ? ink : mint,
      );
      if (!lock)
        for (let j = 0; j < 7; j++)
          for (let d of [-1, 1]) {
            let l = 6 + 16 * Math.abs(Math.sin(t * 0.008 + j));
            rect(C + (78 + j * 8) * d, by + (bh - l) / 2, 4, l, mint);
          }
    }
  }
  function controls(btn, x, y, w, h) {
    Object.assign(btn.style, {
      left: (x / W) * 100 + "%",
      top: (y / H) * 100 + "%",
      width: (w / W) * 100 + "%",
      height: (h / H) * 100 + "%",
    });
  }
  function buttons() {
    const result = mode === "result",
      busy = mode === "spin";
    // Use the canvas tile coordinates so the whole helmet works with touch,
    // mouse or keyboard in either board layout.
    wins.replaceChildren();
    if (mode === "board" && !picking) {
      for (let i = 0; i < teams.length; i++) {
        if (!beaten.includes(i)) continue;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.title = "View win against " + teams[i].name;
        btn.setAttribute("aria-label", btn.title);
        btn.setAttribute("aria-haspopup", "dialog");
        btn.onclick = () => showRoadWin(teams[i].abbr);
        controls(btn, ...pos(i));
        wins.append(btn);
      }
    }
    const league = mode === "board" && !picking,
      ranks = mode === "standings";
    back.hidden = !(result || ranks || league);
    back.setAttribute("aria-label", league ? "Standings" : "Season board");
    draw.hidden = ranks && !mobile;
    scoreBtn.hidden = !league || !s.weeks.length;
    if (league) {
      controls(
        scoreBtn,
        mobile ? 12 : 32,
        mobile ? 722 : 558,
        mobile ? 456 : 896,
        36,
      );
      controls(
        back,
        mobile ? 12 : 358,
        mobile ? 771 : 607,
        mobile ? 184 : 218,
        57,
      );
      controls(
        draw,
        mobile ? 206 : 595,
        mobile ? 771 : 607,
        mobile ? 262 : 333,
        57,
      );
    }
    if (ranks) {
      controls(
        back,
        mobile ? 12 : 355,
        mobile ? 826 : 651,
        mobile ? 210 : 250,
        mobile ? 42 : 40,
      );
      if (mobile) controls(draw, 234, 826, 234, 42);
    }
    draw.disabled = busy;
    cv.style.cursor = picking ? "pointer" : "default";
    draw.setAttribute("aria-label", actionLabel());
    if (league || ranks) return;
    if (result) {
      const y = mobile ? 780 : 599;
      controls(back, C - (mobile ? 219 : 307), y, mobile ? 178 : 223, 58);
      controls(draw, C - (mobile ? 30 : 68), y, mobile ? 250 : 376, 58);
    } else
      controls(
        draw,
        mobile ? 12 : 335,
        mobile ? 826 : 609,
        mobile ? 456 : 290,
        mobile ? 44 : 54,
      );
  }
  function showdown(i, u) {
    ctx.clearRect(-bleed, 0, W + 2 * bleed, H);
    const half = C + bleed;
    let v = ease((u - 55) / 375),
      a = ease((u - 400) / 250);
    const top = mobile ? 191 : 145,
      h = mobile ? 166 : 147,
      mid = top + h / 2;
    const home = teams[YOU],
      other = teams[i],
      rgb = other.uniforms[0][2];
    const rnd = seedStream(824);
    for (let j = 0; j < 45; j++) {
      const x = rnd() * W,
        y = rnd() * top;
      if (Math.abs(x - C) > 170) glint(x, y, max(0, Math.sin(u / 257 + j)) * 3);
    }
    badge(ctx, C, mobile ? 65 : 40, 115);
    txt(
      "GAME " + (beaten.length + s.losses + 1),
      C,
      mobile ? 121 : 77,
      21,
      mint,
    );
    lights(mobile ? 121 : 77, 64);
    txt(
      "NEXT MATCHUP",
      C,
      mobile ? 158 : 119,
      mobile ? 40 : 36,
      white,
      "center",
      W - 60,
      false,
      0.09,
    );
    for (let side of [-1, 1]) {
      ctx.save();
      ctx.translate(C + side * (1 - v) * (half + 120), mid);
      ctx.scale(side, 1);
      poly(
        grad(
          -h / 2,
          h,
          side === 1 ? shade(rgb, 0.08) + "d6" : "#627594ce",
          side === 1 ? shade(rgb, -0.67) + "ea" : "#041124ed",
        ),
        32,
        -h / 2,
        half + 40,
        -h / 2,
        half + 40,
        h / 2,
        -32,
        h / 2,
      );
      for (let j = 0; j < Math.ceil((half + 55) / 39); j++) {
        const x = 46 + j * 39 + ((u * 0.04) % 39);
        poly(
          "#ffffff0c",
          x,
          -h / 2,
          x + 12,
          -h / 2,
          x - 52,
          h / 2,
          x - 64,
          h / 2,
        );
      }
      rect(32, -h / 2, half, 4, side === 1 ? shade(rgb, 0.65) : "#d3e2f7");
      rect(
        -32,
        h / 2 - 3,
        half + 44,
        4,
        side === 1 ? shade(rgb, 0.65) : "#d3e2f7",
      );
      for (let j = 0; j < 32; j++) {
        const x =
          45 + ((rnd() * (half + 170) - ((u * 0.65) % 180) + 180) % (half + 120));
        rect(
          x,
          -h / 2 + 10 + rnd() * (h - 20),
          20 + rnd() * 90,
          2 + (j % 3),
          "#ffffff36",
        );
      }
      ctx.restore();
    }
    const size = mobile ? 150 : 138;
    for (let side of [-1, 1]) {
      const xx =
        C +
        side *
          ((mobile ? 125 : 218) +
            (1 - v) * (half + 200) -
            Math.sin(clamp((u - 370) / 170) * Math.PI) * 14);
      const yy = mid - size * 0.46;
      ctx.fillStyle = "#04111f88";
      ctx.beginPath();
      ctx.ellipse(xx, yy + size * 0.89, size * 0.43, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      helmet(side === 1 ? i : YOU, xx, yy, size, side === 1);
    }
    if (a) {
      const flick = max(0, 1 - (u - 400) / 460);
      for (let j = 0; j < 46; j++) {
        const angle = rnd() * 6.28,
          length = (1 - flick) * (80 + rnd() * 420);
        ctx.globalAlpha = flick;
        rect(
          C + Math.cos(angle) * length,
          mid + Math.sin(angle) * length,
          5 + rnd() * 9,
          5,
          [white, gold, mint][j % 3],
        );
      }
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(C, mid);
      const size = (mobile ? 0.76 : 1) * (a + 0.23 * Math.sin(a * Math.PI));
      ctx.scale(size, size);
      poly("#031321", -40, -59, 61, -59, 39, 58, -61, 58);
      poly(gold, -47, -64, 65, -64, 62, -56, -50, -56);
      poly(gold, -63, 56, 48, 56, 45, 64, -66, 64);
      txt("VS", 0, 1, 68, gold, "center", 92, false, 0.13);
      ctx.restore();
    }
    const y = top + h + (mobile ? 52 : 51);
    for (let side of [-1, 1]) {
      ctx.save();
      ctx.globalAlpha = ease((u - 400) / 330);
      let x = C + side * W * 0.25;
      const cap = W * 0.45;
      box(x - cap / 2, y - 35, cap, 105, "#031325f5", "#305777", 2);
      txt(
        side < 0
          ? roadHost(s)
            ? "YOU • AWAY"
            : "YOU • HOME"
          : roadHost(s)
            ? "HOME"
            : "AWAY",
        x,
        y - 14,
        mobile ? 16 : 18,
        side < 0 ? gold : mint,
      );
      txt(
        side < 0 ? home.name : other.name,
        x,
        y + 18,
        mobile ? 26 : 36,
        white,
        "center",
        cap - 20,
      );
      const line = rowFor(side < 0 ? YOU : i);
      txt(
        "#" + line.rank + "    " + line.record + "    •    " + line.streak,
        x,
        y + 53,
        17,
        side < 0 ? gold : mint,
        "center",
        mobile ? 146 : 225,
      );
      if (line.run >= 3) fire(x + (mobile ? 88 : 112), y + 53);
      ctx.restore();
    }
    if (u >= 400 && u < 520)
      rect(
        0,
        0,
        W,
        H,
        "rgba(255,246,210," + 0.48 * (1 - (u - 400) / 120) + ")",
      );
    const ay = mobile ? 780 : 599;
    ctx.save();
    ctx.globalAlpha = ease((u - 685) / 325);
    {
      const { attack: off, coverage: def, tip } = other.coach;
      const stats = rowFor(i),
        avg = (n) => (stats.scored ? (n / stats.scored).toFixed(1) : "–");
      const pf = avg(stats.pf) + " PTS / GAME",
        pa = avg(stats.pa) + " ALLOWED";
      ctx.save();
      ctx.translate(0, (1 - ease((u - 590) / 320)) * 32);
      const l = mobile ? 12 : 48,
        r = W - l,
        w = r - l,
        b = mobile ? 498 : 432,
        h = mobile ? 258 : 148;
      box(l, b, w, h, grad(b, h, "#143452", "#061526"), "#4a7893", 2, 8);
      const bar = b + (mobile ? 30 : 22);
      txt("HC  " + other.coach.name.toUpperCase(), C, bar, mobile ? 23 : 19, gold, "center", mobile ? w - 28 : 190);
      if (mobile) {
        txt(pf + "     •     " + pa, C, b + 152, 19, gold);
      } else {
        txt(pf, C - 330, bar, 15, white);
        txt(pa, C + 330, bar, 15, white);
      }
      for (let side of [-1, 1]) {
        const start = side < 0 ? l + 18 : C + 100;
        rect(
          start + (!mobile && side < 0 ? 160 : 0),
          bar - 1,
          C - l - (mobile ? 118 : 278),
          2,
          "#46738c",
        );
        const x = C + (side * w) / 4;
        txt(
          side < 0 ? "OFFENSE" : "DEFENSE",
          x,
          b + (mobile ? 76 : 56),
          mobile ? 17 : 15,
          mint,
        );
        txt(
          (side < 0 ? off : def).toUpperCase(),
          x,
          b + (mobile ? 111 : 85),
          mobile ? 26 : 28,
          white,
          "center",
          w / 2 - 24,
        );
      }
      rect(C - 1, b + (mobile ? 60 : 44), 2, mobile ? 74 : 58, "#396079");
      rect(l + 12, b + h - (mobile ? 78 : 40), w - 24, 1, "#386481");
      txt(
        "GAME TIP",
        mobile ? C : C - 290,
        b + h - (mobile ? 56 : 20),
        16,
        gold,
      );
      txt(
        tip,
        mobile ? C : C + 58,
        b + h - (mobile ? 25 : 20),
        mobile ? 21 : 19,
        white,
        "center",
        mobile ? w - 42 : w - 210,
      );
      ctx.restore();
    }
    action(
      C - (mobile ? 219 : 307),
      ay,
      mobile ? 178 : 223,
      58,
      "SEASON BOARD",
      false,
    );
    action(
      C - (mobile ? 30 : 68),
      ay,
      mobile ? 250 : 376,
      58,
      "START GAME",
      true,
      Math.sin(u * 0.006) * 2,
    );
    ctx.restore();
  }
  function paint(t, elapsed = -1) {
    ctx.setTransform(2, 0, 0, 2, bleed * 2, 0);
    ctx.imageSmoothingEnabled = false;
    if (mode === "standings") return;
    if (mode === "champion") return celebration(t);
    const win = order.at(-1),
      u = elapsed - switchAt;
    if (u < 240) {
      // The full-screen stadium sits behind the transparent board.
      ctx.clearRect(-bleed, 0, W + 2 * bleed, H);
      ctx.drawImage(base, 0, 0, W, H);
      const index = times.findLastIndex((x) => x <= elapsed),
        id = index < 0 ? opponent : order[index],
        locked = index < 0 ? id >= 0 : elapsed >= stop;
      glint(mobile ? 48 : 78, mobile ? 119 : 117, 4 + Math.sin(t * 0.004) * 5);
      if (id >= 0) {
        const [x, y, w, h] = pos(id),
          phase = index < 0 ? t : elapsed - times[index];
        tile(id, locked ? 1 + 0.25 * Math.cos(phase * 0.018) : 0.72);
        const q = locked ? 1 + 0.5 * Math.cos(phase * 0.018) : 1;
        if (locked) {
          rect(x + 3, y + 3, w - 6, h - 6, "rgba(95,255,222," + 0.22 * q + ")");
          glint(x + w - 5, y + 4, 8 * q);
        }
      }
      if (mode === "board" && !picking) leagueBar();
      else bar(id, locked, t);
      if (mode === "board" && milestone && t - noticeTime < 2350)
        banner(t - noticeTime);
    }
    const x = ((u + 240) / 480) * (W + 2 * bleed + H * 0.32 + 360) - 200 - bleed;
    if (u >= -240) {
      ctx.save();
      if (u < 240) {
        ctx.beginPath();
        ctx.moveTo(-bleed - 1, 0);
        ctx.lineTo(x + 50, 0);
        ctx.lineTo(x + 50 - H * 0.32, H);
        ctx.lineTo(-bleed - 1, H);
        ctx.clip();
      }
      showdown(win, u);
      ctx.restore();
    }
    if (Math.abs(u) < 240) {
      for (const [offset, w, c] of [
        [0, 156, navy],
        [-22, 23, mint],
        [113, 21, gold],
        [161, 8, white],
      ]) {
        const k = x + offset;
        poly(c, k, 0, k + w, 0, k + w - H * 0.32, H, k - H * 0.32, H);
      }
    }
  }
  function note(t, hz, dur, amp, type = "triangle", to = hz) {
    const a = ac,
      o = a.createOscillator(),
      g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.00001, t);
    g.gain.exponentialRampToValueAtTime(amp, t + 0.007);
    g.gain.exponentialRampToValueAtTime(0.00001, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function music() {
    unlock();
    if (!sound || !ac) return;
    const t = ac.currentTime;
    bus?.disconnect();
    bus = ac.createGain();
    bus.gain.value = Number($("#effects-level").value) / 100;
    bus.connect(ac.destination);
    if (mode === "champion") {
      [392, 494, 587, 784, 988, 1175, 1568].forEach((hz, j) => {
        note(t + j * 0.12, hz, 1.6, 0.125, "triangle");
        note(t + j * 0.12, hz / 2, 1.5, 0.08, "square");
      });
      return;
    }
    times.forEach((ms, j) => {
      const at = t + ms / 1000;
      note(at, 520 + 19 * j, 0.085, 0.058, "square", 460 + 21 * j);
      note(at, 116, 0.12, 0.145, "triangle", 62);
    });
    const lock = t + stop / 1000;
    for (let j = 0; j < 3; j++)
      note(lock + j * 0.075, [587, 740, 880][j], 0.48, 0.093, "square");
    note(lock + 0.55, 105, 0.45, 0.23, "sawtooth", 684);
    const hit = t + (switchAt + 400) / 1000;
    note(hit, 180, 0.68, 0.45, "sine", 37);
    [293.66, 440, 587, 740, 880, 1174.6].forEach((hz, j) => {
      note(hit + j * 0.07, hz, 0.9, 0.079, "square");
      note(hit + j * 0.07, hz / 2, 1.3, 0.1, "triangle");
    });
  }
  function actionLabel() {
    if (mode === "standings") return rankPage ? "Ranks 1–16" : "Ranks 17–32";
    if (mode === "result") return "START GAME";
    if (mode === "champion") return "SEASON BOARD";
    if (picking) return "START SEASON";
    if (champ) return "NEW SEASON";
    if (save) return "RESUME GAME";
    if (opponent >= 0) return s.retry ? "RETRY GAME" : "START GAME";
    return "DRAW OPPONENT";
  }
  function banner(t) {
    const w = mobile ? 410 : 480,
      y = H * 0.44 - 55 * max(0, 1 - t / 240) ** 2;
    ctx.save();
    ctx.globalAlpha = clamp((2350 - t) / 360);
    box(C - w / 2, y, w, 91, navy, gold, 3);
    trophy(C - w / 2 + 42, y + 46, 4);
    txt(milestone, C + 27, y + 30, 27, gold, "center", w - 110);
    txt(
      "WIN STREAK  " + s.streak + "   •   BEST  " + s.best,
      C + 27,
      y + 64,
      18,
      white,
    );
    ctx.restore();
  }
  function celebration(t) {
    const time = t - noticeTime;
    ctx.clearRect(0, 0, W, H);
    const rnd = seedStream(17);
    for (let j = 0; j < 155; j++) {
      const x = (rnd() * W + 20 * Math.sin(time * 0.002 + j)) % W,
        y = (rnd() * H + 0.001 * time * (60 + rnd() * 160)) % H;
      rect(
        x,
        y,
        3 + Math.abs(Math.sin(j + time / 100)) * 6,
        5,
        [gold, mint, red, white][j % 4],
      );
    }
    badge(ctx, C, 62, 122);
    txt(
      s.losses ? "SEASON " + number : "★  PERFECT SEASON  ★",
      C,
      124,
      25,
      mint,
    );
    txt(
      "BFL CHAMPIONS",
      C,
      184,
      mobile ? 48 : 65,
      gold,
      "center",
      W - 35,
      false,
      0.1,
    );
    const y = H * 0.51 + 100 * (1 - ease(time / 900));
    trophy(C - 6, y, 14);
    glint(C + 60, y - 102, 10 + Math.sin(time * 0.006) * 10);
    for (const d of [-1, 1])
      helmet(
        YOU,
        C + d * (mobile ? 169 : 242),
        y - 57,
        mobile ? 120 : 170,
        d === 1,
      );
    box(C - 210, H - 210, 420, 106, navy, gold);
    txt(teams[YOU].name, C, H - 174, 36, white, "center", 383);
    txt(
      roadLimit + " W    " + s.losses + " L     •     BEST STREAK  " + s.best,
      C,
      H - 130,
      23,
      mint,
    );
    action(C - 145, H - 80, 290, 53, "SEASON BOARD");
  }
  function drawOpponent() {
    if (!s || s !== season() || s.opponent || champ) return;
    const pool = roadTeams
      .map((_, i) => i)
      .filter((i) => i !== YOU && !beaten.includes(i));
    opponent = pool[pick(pool.length)];
    s.opponent = roadTeams[opponent];
    storeRecord(roadRecord());
    // Only the visual sequence is shuffled. The final pick is already saved.
    order = [];
    for (let j = 0; j < times.length - 1; j++) {
      const choices = pool.filter(
        (i) => i !== order.at(-1) && (j !== times.length - 2 || i !== opponent),
      );
      order.push(
        choices.length
          ? choices[pick(choices.length)]
          : (pool.find((i) => i !== opponent) ?? opponent),
      );
    }
    order.push(opponent);
    begin = performance.now();
    mode = "spin";
    fitMatchup();
    buttons();
    statusText.textContent = "Drawing opponent";
    music();
  }
  function actionClick() {
    if (mode === "standings") {
      if (mobile) {
        rankPage = 1 - rankPage;
        layout();
      }
      return;
    }
    if (mode === "spin" || !base) return;
    if (mode === "champion") return open(false);
    if (picking) return startSeason(YOU);
    if (champ) return open(false, true);
    if (opponent >= 0) return playRoad();
    drawOpponent();
  }
  // Extend the reveal beyond the board without stretching helmets or moving hit targets.
  function fitMatchup() {
    if (mode !== "spin" && mode !== "result") return;
    cv.classList.add("matchup");
    const scale = stage.getBoundingClientRect().width / W;
    if (!scale) return;
    bleed = max(0, Math.ceil((cv.getBoundingClientRect().width / scale - W) / 2));
    const width = 2 * (W + 2 * bleed);
    if (cv.width !== width) cv.width = width;
  }
  function layout() {
    mobile = narrow.matches;
    W = mobile ? 480 : 960;
    H = mobile ? 880 : 700;
    C = W / 2;
    bleed = 0;
    cv.classList.remove("matchup");
    stage.style.aspectRatio = W + " / " + H;
    cv.width = W * 2;
    cv.height = H * 2;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    if (mode === "standings") rankings(rankPage);
    else staticBoard();
    base = document.createElement("canvas");
    base.width = cv.width;
    base.height = cv.height;
    base.getContext("2d").drawImage(cv, 0, 0);
    fitMatchup();
    buttons();
    if (mode === "champion") controls(draw, C - 145, H - 80, 290, 53);
    cv.setAttribute(
      "aria-label",
      "Season " +
        number +
        ". " +
        teams[YOU].name +
        ". " +
        (picking
          ? "Choose a helmet with arrow keys."
          : beaten.length +
            " defeated." +
            (opponent >= 0 ? " Next up " + teams[opponent].name : "")),
    );
  }
  function loop(t) {
    if (!dialog.open) return;
    const ms = begin === null ? -1 : t - begin;
    if (ms >= done && mode === "spin") {
      mode = "result";
      buttons();
      statusText.textContent =
        teams[YOU].name +
        " versus " +
        teams[opponent].name +
        ". Scouting report. " +
        teams[opponent].coach.attack +
        " offense. " +
        teams[opponent].coach.coverage +
        " defense. " +
        teams[opponent].coach.tip;
      draw.focus({ preventScroll: true });
    }
    if (!document.hidden && !$("#roadPanel").open && !$("#office").open) paint(t, ms);
    frameId = requestAnimationFrame(loop);
  }
  function close() {
    cancelAnimationFrame(frameId);
    bus?.disconnect();
    bus = null;
    dialog.close();
    cv.remove();
    wins.replaceChildren();
    base = null;
  }
  async function open(celebrate = false, fresh = false) {
    cancelAnimationFrame(frameId);
    bus?.disconnect();
    bus = null;
    s = season();
    if (s && !fresh) {
      table = leagueTable(s);
      headline = leagueHeadline(s);
    }
    number = nextSeasonNumber();
    picking = !s || fresh;
    champ = !picking && s.wins.length === roadLimit;
    if (!picking) number = s.number;
    YOU =
      !s || (fresh && s.wins.length === roadLimit)
        ? selected[0]
        : roadIndex(s.team);
    beaten = picking ? [] : s.wins.map(roadIndex);
    opponent = picking ? -1 : roadIndex(s.opponent);
    save = roadCheckpoint(s);
    milestone =
      !picking && opponent < 0 && [8, 16, 24, 30].includes(beaten.length)
        ? roadLevels[roadTier(beaten.length)].toUpperCase() + " UNLOCKED"
        : "";
    mode = champ && celebrate ? "champion" : "board";
    begin = null;
    $("#roadStats").hidden = picking;
    $("#roadRestart").hidden = picking || champ;
    $("#roadHome span").textContent = fresh ? "Back" : "Home";
    statusText.textContent = save && !picking ? savedScore() : "";
    stage.prepend(cv);
    if (!dialog.open) dialog.showModal();
    if (celebrate && champ) music();
    await document.fonts.load("30px Anton");
    if (!dialog.open) return;
    cancelAnimationFrame(frameId);
    noticeTime = performance.now();
    layout();
    loop(noticeTime);
    draw.focus({ preventScroll: true });
  }
  function select(i) {
    if (!picking || i === YOU) return;
    YOU = i;
    layout();
    draw.setAttribute("aria-label", "Start season with " + teams[i].name);
  }
  cv.onclick = (e) => {
    if (!picking) return;
    const b = cv.getBoundingClientRect(),
      x = ((e.clientX - b.left) * W) / b.width,
      y = ((e.clientY - b.top) * H) / b.height;
    for (let i = 0; i < teams.length; i++) {
      const [l, t, w, h] = pos(i);
      if (x >= l && x < l + w && y >= t && y < t + h) select(i);
    }
  };
  dialog.addEventListener("keydown", (e) => {
    if (e.repeat && ["Enter", "Space", "KeyX"].includes(e.code)) {
      e.preventDefault();
      return;
    }
    if (e.code === "KeyX") {
      e.stopPropagation();
      e.preventDefault();
      if (wins.contains(e.target) || e.target === back || e.target === scoreBtn)
        e.target.click();
      else actionClick();
    }
    if (picking && e.code.startsWith("Arrow")) {
      e.preventDefault();
      const n = mobile ? 4 : 8;
      select(
        cityOrder[
          (teams[YOU].order +
            teams.length +
            { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[
              e.code
            ]) %
            teams.length
        ],
      );
    }
  });
  draw.onclick = actionClick;
  $("#roadOffice").onclick = () => {
    if (mode === "result" && opponent >= 0) openCoachOffice(opponent, YOU);
    else openCoachOffice(YOU, opponent);
  };
  back.setAttribute("aria-label", "Season board");
  scoreBtn.onclick = () => showLeagueScores(s, s.weeks.length - 1);
  back.onclick = () => {
    if (mode !== "board") return open();
    mode = "standings";
    rankPage = 0;
    statusText.textContent =
      "League standings • " + teams[YOU].name + " " + rowFor(YOU).record;
    layout();
  };
  $("#roadRestart").onclick = () => open(false, true);
  $("#roadHome").onclick = () => (picking && s ? open() : close());
  dialog.oncancel = (e) => {
    e.preventDefault();
    if (mode === "standings") open();
    else close();
  };
  // Redraw only on size changes. The artwork spans the entire dialog, even on ultrawide screens.
  let artSize = "";
  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    const size = width + "x" + height;
    if (!width || !height || size === artSize) return;
    if (base) fitMatchup();
    const art = stadiumCanvas(width, height, true);
    dialog.style.setProperty("--stadium", "url(" + art.toDataURL() + ")");
    artSize = size;
  }).observe(dialog);
  narrow.addEventListener("change", () => {
    if (dialog.open && base) layout();
  });
  return { open, close };
}

// Capture the first three seconds once per matchup. No title, match, replay
// or random state from the practice snap survives this synchronous call.
function recordFilm(defense, offense) {
  const saved = { g, mode, ticks, held, overlay, observePlay, sound, gameRandom };
  const frames = [];
  let seed = 228;
  try {
    gameRandom = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    observePlay = fieldEffects;
    sound = false;
    ticks = 0;
    held = new Set();
    newGame();
    drive(1, 400);
    g.calls = [defense, offense];
    lineup();
    while (g.age < g.snapAt - 1) step();
    const save = () => frames.push({ state: replay.snapshot(), mode, ticks });
    save();
    step(); // CPU snap
    while (frames.length <= 180 && mode === "live") {
      step();
      if (g.off !== 1) break;
      save();
    }
    return frames;
  } finally {
    ({ g, mode, ticks, held, overlay, observePlay, sound, gameRandom } = saved);
  }
}

function installFilmRoom() {
  const defense = $("#filmDefense"), offense = $("#filmOffense"),
    seek = $("#filmSeek"), toggle = $("#filmPlay"), speed = $("#filmSpeed");
  const field = document.createElement("canvas");
  const narrow = matchMedia("(max-width: 640px) and (orientation: portrait)");
  field.setAttribute("aria-label", "Defender movement after the snap");
  const filmContext = field.getContext("2d");

  const colors = {
    rush: "#ffb84e", blitz: "#ff5c70", zone: "#61ffdf", man: "#9dcfff",
    spy: "#ffe653", fit: "#e0a7ff", edge: "#ff966e",
  };
  function setupPractice() {
    for (const page of ["run", "pass"]) {
      for (const selector of [defense, offense]) {
        const defending = selector === defense;
        const group = document.createElement("optgroup");
        group.label = page.toUpperCase() + (defending ? " DEFENSE" : " PLAYS");
        for (const id of (defending ? defenseSlots : playSlots)[page]) {
          const name = defending ? coverages[id].name : plays[club(1).book[id]].name;
          group.append(new Option(name, id));
        }
        selector.append(group);
      }
    }
    defense.value = "3";
    offense.value = "12";
    for (const [role, color] of Object.entries(colors)) {
      const label = document.createElement("span");
      label.style.setProperty("--trail", color);
      label.textContent = role;
      $("#filmKey").append(label);
    }
  }

  let frames = [], at = 0, running = false, timer = 0, last = 0, animation, clip;
  // Keep a steady camera while scrubbing. On portrait phones trim empty
  // turf from both ends, leaving room for every player across the clip.
  function practiceWidth() {
    let left = Infinity, right = -Infinity;
    for (const { state } of frames) {
      for (const a of state.actors) {
        left = Math.min(left, a.x);
        right = Math.max(right, a.x);
      }
    }
    const width = narrow.matches ? clamp(Math.ceil(right - left + 36), 298, 398) : 398;
    for (const { state } of frames) state.cam = (left + right) / 2 - 128;
    return width;
  }
  function fitFilm() {
    field.width = (clip ? clip.width : practiceWidth()) * 3;
    field.height = 672;
    field.style.aspectRatio = field.width + "/672";
    filmContext.scale(3, 3);
    filmContext.imageSmoothingEnabled = false;
  }
  narrow.addEventListener("change", () => {
    if (!filmRoom.open) return;
    fitFilm();
    draw();
  });
  function draw() {
    const saved = { g, mode, ticks, ctx, logicalWidth, selected, reverseKits, overlay, hits };
    try {
      ({ state: g, mode, ticks } = frames[at]);
      ctx = filmContext;
      const w = logicalWidth = field.width / 3;
      if (clip) {
        selected = clip.teams.map(roadIndex);
        reverseKits = clip.swapped;
        overlay = "replay";
        hits = [];
        drawGame(true);
      } else drawAssignments(w);
    } finally {
      ({ g, mode, ticks, ctx, logicalWidth, selected, reverseKits, overlay, hits } = saved);
    }
    seek.value = at;
    $("#filmTime").textContent = (at / 60).toFixed(2) + " s";
    $("#filmPrev").disabled = at === 0;
    $("#filmNext").disabled = at === frames.length - 1;
  }
  function drawAssignments(w) {
    const call = coverages[+defense.value], play = plays[club(1).book[+offense.value]];
    ctx.save();
    ctx.translate(fieldPad(), 0);
    drawFieldAction(false);
    const cam = fieldCam();
    ctx.lineCap = ctx.lineJoin = "round";
    call.roles.forEach((r, k) => {
      const role = r.fit && !frames[0].state.pass ? "fit"
        : r.role === "rush" && r.depth > 8 ? "blitz" : r.role;
      const ink = colors[role];
      ctx.beginPath();
      for (let n = 0; n <= at; n++) {
        const a = frames[n].state.actors[unitSize + k];
        ctx.lineTo(a.x - cam, 46 + a.y);
      }
      ctx.strokeStyle = "#031424cc";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      const a = g.actors[unitSize + k];
      ctx.beginPath();
      ctx.arc(a.x - cam, 46 + a.y, 2.35, 0, 2 * Math.PI);
      ctx.fillStyle = ink;
      ctx.fill();
      ctx.lineWidth = 0.85;
      ctx.strokeStyle = "#00132e";
      ctx.stroke();
    });
    ctx.restore();
    rect(0, 0, w, 28, "#10283b");
    badge(ctx, 21, 14, 31);
    lettering(call.name, 45, 14, 10, sky, "left", w / 2 - 56);
    lettering("VS", w / 2, 14, 8, white, "center");
    lettering(play.name, w - 11, 14, 10, yellow, "right", w / 2 - 30);
    rect(0, 211, w, 13, "#10283b");
    lettering(club(0).abbr + "    /    DEFENSE", 8, 217, 6, sky);
    lettering(at ? "FRAME  " + at : "PRE-SNAP", w / 2, 217, 6, white, "center");
    lettering(club(1).abbr + "    /    OFFENSE", w - 8, 217, 6, yellow, "right");
  }
  function move(frame, play = false) {
    at = clamp(frame, 0, frames.length - 1);
    running = play;
    toggle.textContent = play ? "Pause" : "Play";
    last = performance.now();
    timer = at === 0 && play ? -900 : 0;
    draw();
  }
  function loadFilm() {
    frames = recordFilm(+defense.value, +offense.value);
    fitFilm();
    seek.max = frames.length - 1;
    $("#filmTip").textContent = coverages[+defense.value].tip;
    move(0, !quietMotion.matches);
  }
  function update(t) {
    if (!filmRoom.open) return;
    if (running && !document.hidden) {
      timer += clamp(t - last, 0, 100);
      if (at === frames.length - 1) {
        if (timer >= 1400) move(0, true);
      } else {
        const ms = 1000 / (60 * Number(speed.value));
        if (timer >= ms) {
          at = Math.min(at + Math.floor(timer / ms), frames.length - 1);
          timer %= ms;
          draw();
        }
      }
    }
    last = t;
    animation = requestAnimationFrame(update);
  }
  defense.onchange = offense.onchange = loadFilm;
  toggle.onclick = () => move(!running && at === frames.length - 1 ? 0 : at, !running);
  $("#filmRestart").onclick = () => move(0, true);
  $("#filmPrev").onclick = () => move(at - 1);
  $("#filmNext").onclick = () => move(at + 1);
  seek.oninput = () => move(+seek.value);
  function open(savedClip) {
    clip = savedClip;
    filmRoom.classList.toggle("highlight", !!clip);
    filmRoom.classList.toggle("compactClip", clip?.width === 298);
    $("#filmTitle").textContent = clip ? "Highlight Reel" : "Film Room";
    field.setAttribute("aria-label", clip ? clip.result : "Defender movement after the snap");
    held.clear();
    $("#filmScreen").append(field);
    filmRoom.showModal();
    if (clip) {
      frames = clip.frames;
      fitFilm();
      seek.max = frames.length - 1;
      $("#filmTip").textContent = clip.teams.join(" vs ") + " · " + clip.result;
      move(0, !quietMotion.matches);
    } else loadFilm();
    animation = requestAnimationFrame(update);
  }
  // Practice film is a local development tool. Saved highlights share this viewer.
  if (location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) {
    window.openFilmRoom = () => {
      if (!atTitle || document.querySelector("dialog[open]")) return;
      if (!defense.options.length) setupPractice();
      open(null);
    };
  }
  $("#filmClose").onclick = () => filmRoom.close();
  filmRoom.onclose = () => {
    cancelAnimationFrame(animation);
    frames = [];
    clip = null;
    field.remove();
    render();
  };
  return open;
}

function confirmAction(title, message, label, action) {
  const dialog = $("#confirmAction");
  dialog.classList.toggle("gameExit", !!g && mode === "call" && !overlay);
  dialog.querySelector("[value=cancel]").textContent = dialog.classList.contains("gameExit") ? "Keep playing" : "Cancel";
  $("#confirmTitle").textContent = title;
  $("#confirmText").textContent = message;
  $("#confirmYes").textContent = label;
  dialog.returnValue = "";
  dialog.onclose = () => {
    if (dialog.returnValue === "yes") action();
  };
  dialog.showModal();
}

// IndexedDB preserves shared object references between actors and the ball.
// Keep the small list entries separate so opening the reel loads no frames.
async function reelStore(operation, id, metadata, frames) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open("bfl.highlights", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("clips", { keyPath: "id" });
      request.result.createObjectStore("frames");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const write = operation === "save" || operation === "delete";
      const tx = db.transaction(["clips", "frames"], write ? "readwrite" : "readonly");
      const clips = tx.objectStore("clips"), data = tx.objectStore("frames");
      let result;
      tx.oncomplete = () => resolve(result?.result);
      tx.onabort = () => reject(tx.error);
      try {
        if (operation === "save") {
          data.add(frames, id);
          clips.add(metadata);
        } else if (operation === "delete") {
          data.delete(id);
          clips.delete(id);
        } else result = operation === "list" ? clips.getAll() : data.get(id);
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  } finally {
    db.close();
  }
}

const highlightSaves = new WeakMap();
function prepareHighlight(frames, result) {
  const button = $("#saveHighlight");
  const show = () => {
    const status = highlightSaves.get(frames);
    button.disabled = status === "Saving…" || status === "Saved";
    button.textContent = status || "Save highlight";
  };
  show();
  button.onclick = async function save() {
    const id = Date.now() + "-" + crypto.getRandomValues(new Uint32Array(1))[0];
    const first = frames[0].state;
    const metadata = {
      id, at: Date.now(), result: result || "Replay",
      teams: selected.map(i => teams[i].abbr), swapped: reverseKits,
      width: viewWidth(), quarter: first.q, seconds: (frames.length - 1) / 60,
    };
    highlightSaves.set(frames, "Saving…");
    show();
    try {
      await reelStore("save", id, metadata, frames);
      highlightSaves.set(frames, "Saved");
    } catch (error) {
      highlightSaves.set(frames, error.name === "QuotaExceededError" ? "Storage full · Retry" : "Save failed · Retry");
    }
    if (button.onclick === save) show();
  };
}

function installHighlights(play) {
  const dialog = $("#reel"), list = $("#reelList"), status = $("#reelStatus");
  function item(clip) {
    const row = document.createElement("div"), watch = document.createElement("button"),
      remove = document.createElement("button"), detail = document.createElement("small");
    clip = { ...clip, teams: clip.teams.map(cityCode) };
    const matchup = clip.teams.join(" vs ");
    detail.textContent = [matchup, clip.quarter === 5 ? "OT" : "Q" + clip.quarter,
      clip.seconds.toFixed(1) + " s", new Date(clip.at).toLocaleString([], {
        month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
      })].join("  ·  ");
    watch.append(clip.result, detail);
    watch.onclick = async () => {
      watch.disabled = true;
      try {
        const frames = await reelStore("load", clip.id);
        if (!frames?.length || clip.teams.some(team => roadIndex(team) < 0)) throw Error();
        if (dialog.open && row.isConnected) play({ ...clip, frames });
      } catch {
        status.textContent = "This replay could not be opened.";
      } finally { watch.disabled = false; }
    };
    remove.textContent = "Delete";
    remove.setAttribute("aria-label", "Delete " + clip.result + " · " + matchup);
    remove.onclick = () => confirmAction("Delete highlight?",
      matchup + " · " + clip.result + " will be removed from this browser.", "Delete",
      async () => {
        try {
          await reelStore("delete", clip.id);
          await refresh();
        } catch { status.textContent = "Could not delete this highlight."; }
      });
    row.append(watch, remove);
    return row;
  }
  async function refresh() {
    list.replaceChildren();
    $("#reelEmpty").hidden = true;
    status.textContent = "Loading…";
    try {
      const clips = await reelStore("list");
      status.textContent = clips.length ? "Saved in this browser" : "No highlights yet";
      $("#reelEmpty").hidden = clips.length > 0;
      list.replaceChildren(...clips.sort((a,b) => b.at - a.at).map(item));
    } catch {
      status.textContent = "Highlight Reel needs local browser storage. Check your site settings.";
    }
  }
  $("#reelBtn").onclick = () => {
    dialog.showModal();
    refresh();
  };
  $("#reelDone").onclick = () => dialog.close();
  dialog.onclose = () => render();
}
