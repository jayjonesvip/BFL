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
function installTutorial() {
  const card = $("#rookie"), guide = $("#guide"), next = $("#nextLesson");
  let page = 0;
  function draw() {
    const touch = touchLayout.matches;
    const lessons = [
      ["Your first return", "Start with Exhibition. Pick your teams and choose Kick Off. After the catch, follow the mint triangle and run right with " + (touch ? "the left thumbstick." : "the arrow keys.")],
      ["Move the chains", (touch ? "Tap" : "Click") + " Run, then a play. Press [X] to snap. Run past the gold line for a first down. Use [X] to truck or [Z] to dive."],
      ["Find a receiver", "Choose Pass. Press [Z] to cycle the pink route, then [X] to snap. You can still change targets with [Z]. Press [X] again to throw."],
      ["Make the stop", "Pick a defense. Use [X] or [Z] to switch before the snap. Stay with your defender and chase the red marker. [X] hits hard. [Z] dives."],
      ["Save a big play", "After the whistle, " + (touch ? "open the gear and tap Replay" : "press R for Replay") + ". Choose Save highlight to keep the play in Highlight Reel on this device."],
    ];
    const [title, body] = lessons[page];
    $("#lessonTitle").textContent = "First game  ·  " + (page + 1) + "/" + lessons.length + "    /    " + title;
    $("#lessonText").replaceChildren(...body.split(/(\[[XZ]\])/).map(s => {
      if (s !== "[X]" && s !== "[Z]") return s;
      const key = document.createElement("kbd");
      key.textContent = s[1];
      key.className = s[1];
      return key;
    }));
    $("#progressBars").replaceChildren(...lessons.map((_, i) => {
      const bar = document.createElement("i");
      if (i <= page) bar.className = "lit";
      return bar;
    }));
    $("#prevLesson").disabled = page === 0;
    next.textContent = page === lessons.length - 1 ? "Done" : "Next";
    next.onclick = page === lessons.length - 1 ? finish : () => {
      page++;
      draw();
    };
    card.hidden = false;
  }
  function finish() {
    card.hidden = true;
    saveSetting("tutorial", "done");
    (guide.open ? $("#learn") : $("#startBtn")).focus({preventScroll:true});
  }
  $("#skipLesson").onclick = finish;
  $("#prevLesson").onclick = () => { page--; draw(); if (!page) next.focus(); };
  $("#learn").onclick = () => {
    $("#learn").after(card);
    page = 0;
    draw();
    next.focus();
  };
  guide.addEventListener("close", () => {
    if (!guide.contains(card)) return;
    card.hidden = true;
    $("#titleActions").prepend(card);
  });
  if (!readSetting("tutorial") && !readSetting("homeTeam")) draw();
}
function installShell() {
  restoreChoices();
  installTutorial();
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
