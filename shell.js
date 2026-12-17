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
function openGuide() {
  const touch = touchLayout.matches;
  const list = $("#guideList");
  list.replaceChildren();
  for (const [label, key] of [
    ["Move", touch ? "Thumbstick" : "Arrow keys"],
    ["Play type", touch ? "Tap a category" : "Run X / Pass Z / Kicks →"],
    ["Defense", touch ? "Tap Run or Pass" : "Run D X / Pass D Z"],
    ["Choose play", touch ? "Tap a card" : "Click or 1–8"],
    ["Fourth down", touch ? "Tap an option" : "P / F / Esc"],
    ["Snap / throw / kick", "X"],
    ["Cycle receiver", "Z"],
    ["Runner dive / truck", "Z / X"],
    ["Switch before snap", "X or Z"],
    ["Kick in air", "X cycle / Z nearest"],
    ["Defender dive / hit stick", "Z / X"],
    ["Escape / shed / tackle", "Tap X"],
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
  installHighlights(installFilmRoom());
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
  // Share the stadium across menus and redraw only when its size changes.
  let lastSize = "";
  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    const size = width + "x" + height;
    if (width && height && size !== lastSize) {
      $("#skyline").src = stadiumBackdrop(width, height);
      lastSize = size;
    }
  }).observe($("#skyline"));
}
