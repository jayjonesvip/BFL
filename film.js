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
