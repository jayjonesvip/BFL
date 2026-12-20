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
  $("#navRecord").textContent = wins + " W  ·  " + losses + " L";
  for (const button of [$(".record"), $("#navRecord")])
    button.setAttribute(
      "aria-label",
      "Game history, " + wins + " wins, " + losses + " losses",
    );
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
  $(".record").onclick = $("#navRecord").onclick = openHistory;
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
