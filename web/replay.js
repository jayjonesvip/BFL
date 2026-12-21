// Record only what the renderer needs. Do not retain the full collision graph.
function createReplay() {
  const panel = $("#review"),
    bar = $("#timeline"),
    toggle = $("#replay-play");
  let owner = null,
    frames = [],
    marks = [],
    done = false,
    at = 0,
    running = false,
    speed = 0.5,
    result = "";
  function snapshot() {
    const actors = g.actors.map(
      ({
        i,
        r,
        p,
        x,
        y,
        dx,
        dy,
        f,
        jump,
        anim,
        stance,
        wind,
        fall,
        dive,
        diveRecovery,
        truckedAt,
        recoil,
        reach,
        lock,
        arm,
      }) => ({
        i,
        r,
        p,
        x,
        y,
        dx,
        dy,
        f,
        jump,
        anim,
        stance,
        wind,
        fall,
        dive,
        diveRecovery,
        truckedAt,
        recoil,
        reach,
        lock,
        arm,
      }),
    );
    const ref = (a) => (a ? actors[g.actors.indexOf(a)] : null);
    const {
      off,
      kind,
      cam,
      hash,
      spot,
      line,
      age,
      live,
      chosen,
      shotgun,
      exchange,
      snapX,
      pass,
      pending,
      release,
      returning,
      returnAt,
      pickReturn,
      down,
      time,
      q,
      kicker,
      good,
      short,
      goalAim,
      completed,
    } = g;
    const state = {
      host: g.host,
      rival: g.rival,
      carryMove: g.carryMove && { ...g.carryMove },
      truckReady: g.truckReady,
      hitReady: g.hitReady,
      hitStick: g.hitStick && { player: ref(g.hitStick.player) },
      truckHit: g.truckHit,
      open: g.open,
      loose: g.loose && { ...g.loose },
      recoveredAt: g.recoveredAt,
      fumbleReturn: g.fumbleReturn,
      impact: g.impact,
      stopGroup: g.stopGroup,
      conversionGroup: g.conversionGroup,
      moment: g.moment,
      boothCall: g.boothCall,
      frame: g.frame,
      shieldAt: g.shieldAt,
      offenseCelebration: g.offenseCelebration,
      firstDown: g.firstDown,
      passBounce: g.passBounce,
      msg: g.msg,
      debris: g.debris,
      trail: g.trail,
      highCatch: g.highCatch && { ...g.highCatch, a: ref(g.highCatch.a) },
      off,
      kind,
      cam,
      hash,
      spot,
      line,
      age,
      live,
      chosen,
      shotgun,
      exchange,
      snapX,
      pass,
      pending,
      release,
      returning,
      returnAt,
      pickReturn,
      down,
      time,
      q,
      kicker,
      good,
      short,
      goalAim,
      completed,
      score: g.score.slice(),
      kickBall: g.kickBall && { ...g.kickBall },
      actors,
      carrier: ref(g.carrier),
      qb: ref(g.qb),
      targets: pass ? [ref(g.send || g.targets[g.target])] : [],
      target: 0,
      grab: g.grab && { a: ref(g.grab.a) },
      transfer: g.transfer && {
        a: ref(g.transfer.a),
        b: ref(g.transfer.b),
        n: g.transfer.n,
        t: g.transfer.t,
      },
      flight: g.flight && {
        n: g.flight.n,
        tip: !!g.flight.tip,
        pose: g.flight.pose,
        a: ref(g.flight.a),
        x: g.flight.x,
        y: g.flight.y,
        z: g.flight.z,
        toX: g.flight.toX,
        toY: g.flight.toY,
      },
    };
    return state;
  }
  function capture(first) {
    if (first) {
      owner = g;
      frames = [];
      marks = [];
      done = false;
    }
    if (
      !first &&
      (!frames.length || done || !["live", "airKick", "dead"].includes(mode))
    )
      return;
    const state = snapshot();
    const { pickReturn, completed, age, returning } = state;
    const prev = frames.at(-1)?.state;
    function mark(name) {
      marks.push([name, frames.length]);
    }
    if (g.loose && !prev?.loose) mark("Fumble");
    if (prev?.loose && !g.loose && g.recoveredAt != null) mark("Recovery");
    if (first) mark(mode === "live" || goalKick() ? "Snap" : "Kick");
    if (state.carryMove && !prev?.carryMove)
      mark(state.carryMove.kind === "dive" ? "Dive" : "Truck");
    if (state.hitStick && !prev?.hitStick) mark("Hit stick");
    if (state.truckHit && state.truckHit !== prev?.truckHit) mark(state.hitStick ? "Block broken" : "Truck hit");
    if (state.flight && !prev?.flight) mark("Throw");
    if (state.flight?.tip && !prev?.flight?.tip) mark("Tip");
    if (pickReturn && !prev?.pickReturn) mark("Pick");
    else if (prev?.flight && completed && !prev.completed) mark("Catch");
    if (mode === "airKick" && goalKick() && age === 50) mark("Kick");
    if (returning && !pickReturn && !g.fumbleReturn && !prev?.returning)
      mark(mode === "dead" ? "Catch" : "Return");
    if (mode === "dead") {
      done = true;
      result = g.pickReturn ? "Interception · " + g.msg : g.msg;
      if (g.stopGroup && !g.stopGroup.turnover) result = "Third Down Stop · " + g.msg;
      if (g.moment) {
        const gain = Math.round((g.carrier.x - g.snapX) * dir(g.off) / 8);
        const outcome = g.firstDown ? gain + " YDS · FIRST DOWN" : g.msg;
        result = boothCalls[g.moment.kind][0] + " · " + outcome;
      }
      if (g.conversionGroup) result = boothCalls[g.boothCall.kind][0] + " · " + result;
      if (!state.carrier && goalKick()) state.age = 20;
      mark("End");
    }
    frames.push({ state, mode, ticks });
    // Let the final impact disperse even if the whistle is skipped.
    if (
      BFL_DATA.modern &&
      mode === "dead" &&
      (g.hitAt === ticks || g.passBounce || g.offenseCelebration || boothHold())
    ) {
      const tail = Math.max(boothHold(), g.passBounce ? g.passBounce.length - 1 :
        g.offenseCelebration ? celebrationFrames + (g.firstDown ? 8 : -1) :
        23 + celebrationHold());
      for (let n = 1; n <= tail; n++)
        frames.push({
          state: { ...state, age: state.age + n, frame: state.frame + n },
          mode,
          ticks: ticks + n,
        });
      marks.at(-1)[1] = frames.length - 1;
    }
  }
  function seek(n, play = false) {
    at = clamp(n, 0, frames.length - 1);
    running = play && at < frames.length - 1;
    toggle.textContent = running
      ? "Pause"
      : at === frames.length - 1
        ? "Restart"
        : "Play";
  }
  function open() {
    if (!done || owner !== g || (overlay && overlay !== "pause") || !g) return;
    held.clear();
    overlay = "replay";
    panel.hidden = false;
    main.classList.add("reviewing");
    bar.max = frames.length - 1;
    $("#result").textContent = result;
    prepareHighlight(frames, result);
    $("#events").replaceChildren();
    for (const [label, n] of marks) {
      const el = document.createElement("button");
      el.textContent = label;
      el.onclick = () => seek(n);
      $("#events").append(el);
    }
    seek(0, true);
    canvas.focus();
  }
  function close() {
    overlay = "";
    held.clear();
    panel.hidden = true;
    main.classList.remove("reviewing");
    canvas.focus();
  }
  function draw() {
    const saved = { g, mode, ticks },
      n = Math.floor(at),
      frame = frames[n];
    try {
      g = frame.state;
      mode = frame.mode;
      ticks = frame.ticks;
      drawGame(true);
    } finally {
      ({ g, mode, ticks } = saved);
      hits = [];
    }
    bar.value = n;
    $("#counter").textContent = n + " / " + bar.max;
  }
  function update() {
    if (owner !== g) {
      owner = g;
      done = false;
      frames = [];
    }
  }
  function tick() {
    if (running && !document.hidden) seek(at + speed, true);
  }
  function play() {
    seek(at === frames.length - 1 ? 0 : at, !running);
  }
  toggle.onclick = play;
  bar.oninput = () => seek(+bar.value);
  $("#back-frame").onclick = () => seek(Math.floor(at) - 1);
  $("#next-frame").onclick = () => seek(Math.floor(at) + 1);
  $("#speed").onclick = () => {
    speed = speed === 1 ? 0.25 : speed * 2;
    $("#speed").textContent =
      speed === 0.25 ? "¼×" : speed === 0.5 ? "½×" : "1×";
  };
  $("#replay-exit").onclick = close;
  function key(code) {
    if (code === "Escape" || code === "KeyR") close();
    else if (code === "Space") play();
    else if (code === "ArrowLeft") seek(Math.floor(at) - 1);
    else if (code === "ArrowRight") seek(Math.floor(at) + 1);
    else if (code === "Home") seek(0);
    else if (code === "End") seek(frames.length - 1);
  }
  return {
    open,
    draw,
    key,
    capture,
    snapshot,
    tick,
    update,
    available: () => done && owner === g,
  };
}
