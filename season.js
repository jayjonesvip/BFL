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
  const s = season(), card = $("#roadBtn");
  const active = !!s && s.wins.length < roadLimit;
  const helmet = card.querySelector("img"), record = card.querySelector("strong");
  card.querySelector("svg").style.display = active ? "none" : "";
  helmet.hidden = record.hidden = !active;
  card.querySelector("span").textContent = active ? s.team : "New Season";
  if (active) {
    const index = roadIndex(s.team);
    helmet.src = helmetArt(index).toDataURL();
    card.style.setProperty("--team", teams[index].uniforms[0][0]);
    record.textContent = s.wins.length + " W – " + s.losses + " L";
    card.setAttribute("aria-label", teams[index].name + ", " + record.textContent + ", open season board");
  } else {
    card.removeAttribute("aria-label");
    card.style.removeProperty("--team");
    record.textContent = "";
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
    "lastDefender",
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
function showRoadResults(opponent) {
  const s = season();
  if (!s) return;
  const won = s.wins.includes(opponent);
  // History is newest first. A teal check always opens just the victory.
  const results = roadRecord().games.filter(
    (game) =>
      game.season === s.number &&
      game.teams[0] === s.team &&
      game.teams[1] === opponent &&
      (won ? game.score[0] > game.score[1] : game.score[0] < game.score[1]),
  );
  const panel = $("#roadPanel"),
    body = $("#roadDetails");
  $("#roadPanelTitle").textContent = "Game stats";
  if (results.length)
    body.replaceChildren(...results.map((game, i) => historyCard(game, i === 0)));
  else
    body.textContent =
      (won ? "You defeated " : "You lost to ") +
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
