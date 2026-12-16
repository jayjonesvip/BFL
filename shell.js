// Browser preferences stay independent of the per-match and rematch state.
let atTitle = true;
function readSetting(name, fallback = null) {
  try {
    return localStorage.getItem("bfl." + name) ?? fallback;
  } catch {
    $("#noSave").hidden = false;
    return fallback;
  }
}
function saveSetting(name, value) {
  try {
    localStorage.setItem("bfl." + name, String(value));
  } catch {
    $("#noSave").hidden = false;
  }
}
function restoreChoices() {
  const home = readSetting("homeTeam"),
    opponent = readSetting("opponent");
  const i = teams.findIndex((t) => t.abbr === home);
  const j = teams.findIndex((t) => t.abbr === opponent);
  // The home choice wins if both slots resolve to the same team.
  if (i >= 0) {
    if (i === selected[1]) selected[1] = selected[0];
    selected[0] = i;
  }
  if (j >= 0 && j !== selected[0]) selected[1] = j;
  const duration = Number(readSetting("quarters"));
  if ([1, 2, 5].includes(duration)) quarters = duration;
  reverseKits = readSetting("swapped") === "true";
  sound = readSetting("sound") !== "false";
  showSound();
}
function setQuarterLength(value) {
  quarters = value;
  saveSetting("quarters", quarters);
}
function loadRecord() {
  try {
    const record = JSON.parse(readSetting("record"));
    if (
      [record?.wins, record?.losses].every(
        (n) => Number.isSafeInteger(n) && n >= 0,
      )
    )
      return record;
  } catch {
    // An unreadable record does not invalidate other saved preferences.
  }
  return { wins: 0, losses: 0 };
}
function showRecord({ wins, losses }) {
  $("#winCount").textContent = wins;
  $("#lossCount").textContent = losses;
  $("#navRecord").textContent = wins + " W  ·  " + losses + " L";
}
function installRecord() {
  let record = loadRecord(),
    lastGame = null;
  showRecord(record);
  onGameFinished = (match) => {
    if (match === lastGame) return;
    lastGame = match;
    record[match.score[0] > match.score[1] ? "wins" : "losses"]++;
    saveSetting("record", JSON.stringify(record));
    showRecord(record);
  };
  window.addEventListener("storage", (event) => {
    if (event.key === "bfl.record" || event.key === null) {
      record = loadRecord();
      showRecord(record);
    }
  });
}
function openGuide() {
  const touch = touchLayout.matches;
  const list = $("#guideList");
  list.replaceChildren();
  for (const [label, key] of [
    ["Move", touch ? "D-pad" : "Arrow keys"],
    ["Choose play", touch ? "Tap a card" : "Click or 1–8"],
    ["Snap / kick", "X"],
    ["Cycle receiver", "X"],
    ["Pass / dive", "Z"],
    ["Truck / tackle", "Tap X"],
    ["Switch defender", "X"],
    ["Nearest defender", touch ? "Tap player" : "C"],
    ["Pause", touch ? "Gear" : "Esc"],
    ["Replay", touch ? "Gear → Replay" : "R"],
  ]) {
    const row = document.createElement("p"),
      value = document.createElement("span");
    value.textContent = key;
    row.append(label, value);
    list.append(row);
  }
  held.clear();
  $("#guide").showModal();
}
function launchMatchup() {
  atTitle = false;
  document.body.classList.remove("at-title");
  held.clear();
  unlock();
  sizeDirty = true;
  render();
  canvas.focus({ preventScroll: true });
}
function showTitle() {
  if (g) return;
  goMenu();
  atTitle = true;
  document.body.classList.add("at-title");
  soundtrack.sync();
  $("#startBtn").focus({ preventScroll: true });
}
function installShell() {
  restoreChoices();
  installRecord();
  $("#guideBtn").prepend($("#help svg").cloneNode(true));
  for (const btn of ["#prefBtn", "#music"])
    $(btn).prepend($("#pause svg").cloneNode(true));
  $("#guideBtn").onclick = $("#help").onclick = openGuide;
  $("#guide").onclose = () => {
    if (!atTitle) canvas.focus({ preventScroll: true });
  };
  $("#closeGuide").onclick = () => $("#guide").close();
  $("#startBtn").onclick = launchMatchup;
  $("#homeBtn").onclick = showTitle;
  $("#qtime").onchange = (e) => setQuarterLength(Number(e.target.value));
  $("#viewtype").onchange = (e) => {
    if ((e.target.value === "wide") !== wideField) $("#aspect").click();
  };
  // Draw the stadium only when the title is visible and its size changes.
  let lastSize = "";
  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    const size = width + "x" + height;
    if (width && height && size !== lastSize) {
      $("#skyline").src = stadiumBackdrop(width, height);
      lastSize = size;
    }
  }).observe($("#titleScene"));
}
