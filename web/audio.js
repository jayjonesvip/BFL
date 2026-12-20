// Both layers play continuously during a drive. Only change their gains
// when the play changes, so reactions don't restart the same recording.
function createStadiumCrowd() {
  const slider = $("#crowd-level"),
    label = $("#crowd-label");
  slider.value = readSetting("audio.crowd", "52");
  label.textContent = slider.value + "%";
  const buffers = new Map();
  let murmur,
    cheer,
    surge = 0,
    until = 0;
  let reaction = null;
  function layerFor(key, repeat = false) {
    if (!buffers.has(key)) {
      const raw = atob(crowdAudio[key]);
      const buffer = ac.createBuffer(1, raw.length, crowdAudio.rate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < raw.length; i++) {
        const v = (raw.charCodeAt(i) - 128) / 127;
        data[i] = v * Math.abs(v);
      }
      buffers.set(key, buffer);
    }
    const source = ac.createBufferSource(),
      gain = ac.createGain();
    source.buffer = buffers.get(key);
    source.loop = repeat;
    gain.gain.value = 0;
    source.connect(gain).connect(ac.destination);
    source.start(0, repeat ? ac.currentTime % source.buffer.duration : 0);
    return { source, gain, target: 0 };
  }
  function fade(layer, value) {
    if (layer.target === value) return;
    layer.gain.gain.setTargetAtTime(
      value,
      ac.currentTime,
      value > layer.target ? (layer === reaction ? 0.012 : 0.105) : layer === cheer && value === 0 ? 0.52 : 0.42,
    );
    layer.target = value;
  }
  function releaseReaction(seconds) {
    if (!reaction) return;
    reaction.gain.gain.setTargetAtTime(0, ac.currentTime, seconds);
    reaction.source.stop(ac.currentTime + 6 * seconds);
    reaction = null;
  }
  function stop() {
    surge = until = 0;
    releaseReaction(0.012);
    if (!murmur) return;
    for (const layer of [murmur, cheer]) {
      layer.gain.gain.setTargetAtTime(0, ac.currentTime, 0.012);
      layer.source.stop(ac.currentTime + 0.07);
    }
    murmur = cheer = null;
  }
  function react(name) {
    if (!g || !ac || !sound || overlay || document.hidden) return;
    const key = crowdReaction(g, mode, homeSide(), name);
    if (key && Number(slider.value)) {
      releaseReaction(0.08);
      const layer = reaction = layerFor(key);
      layer.game = g;
      layer.source.onended = () => { if (reaction === layer) reaction = null; };
      fade(layer, slider.value / 100);
    }
    if (name === "wowCrowd" || !name.endsWith("Crowd")) return;
    surge = until = 0;
    if (!g || mode !== "dead" || g.off !== homeSide()) return;
    const score = g.msg === "TOUCHDOWN!" || g.msg === "FIELD GOAL GOOD" ||
      g.msg === "EXTRA POINT GOOD";
    surge = score ? 1 : 0.68;
    until = ac.currentTime + (g.offenseCelebration === 'spike' ? 3.3 : score ? 1.8 : 1.05);
  }
  function sync(blocked) {
    const level = slider.value / 100;
    if (
      !ac ||
      !sound ||
      !g ||
      !level ||
      blocked ||
      overlay ||
      document.hidden ||
      (mode === "final" && g.age >= 420)
    )
      return stop();
    if (!murmur) {
      murmur = layerFor("stands", true);
      cheer = layerFor("cheers", true);
    }
    if (reaction && reaction.game !== g) releaseReaction(0.05);
    if (reaction) fade(reaction, level);
    // Transient reactions belong only to the play that triggered them.
    if (mode !== "dead" || g.off !== homeSide()) surge = until = 0;
    const intensity = stadiumCheer(g, mode, homeSide(), ac.currentTime < until ? surge : 0);
    const quiet = mode === "call" || mode === "injury" || mode === "break";
    fade(murmur, (quiet ? 0.105 : 0.21) * level);
    fade(cheer, intensity * level);
  }
  slider.oninput = () => {
    label.textContent = slider.value + "%";
    saveSetting("audio.crowd", slider.value);
  };
  return { sync, react };
}

// Choose one response per event. The score already includes the touchdown.
function crowdReaction(game, phase, home, name) {
  if (name === "wowCrowd" && phase === "live" && game.moment)
    return game.moment.side === home ? "wow" : "gasp";
  if (name === "interception")
    return phase === "live" && game.pickReturn && game.off !== home ? "awayPick" : null;
  if (phase !== "dead") return null;
  if (name === "whistle")
    return game.kind === "fg" && game.kicker === home && game.msg === "NO GOOD" ? "missedFG" : null;
  if (game.off === home || (name !== "passCrowd" && name !== "runCrowd")) return null;
  if (game.msg === "TOUCHDOWN!") {
    const lead = game.score[game.off] - game.score[home];
    const lastPlay = game.q === 5 || (game.q === 4 && game.time <= 0);
    return lastPlay && lead > 0 && lead <= 6 ? "awayWinner" : "awayTD";
  }
  if (game.firstDown?.gain >= 25 ||
      (game.msg.startsWith("RETURN") && (game.carrier.x - game.snapX) * dir(game.off) >= 200))
    return "awayGain";
  return null;
}

// Follow the scoring sequence, even if the player waits at the kick meter.
// Keep this separate from the shorter spectator jumping animation.
function stadiumCheer(game, phase, home, surge) {
  if (game.off === home && phase === "dead" && game.msg === "TOUCHDOWN!")
    return game.age < 120 ? 1 : 0.82;
  if (game.kind === "pat" && game.kicker === home) {
    if (phase === "kick") return 0.64;
    if (phase === "airKick") return 0.72;
  }
  return homeCheer(game, phase, home, surge);
}

// g.off switches to the recovering team as soon as a turnover return begins.
function homeCheer(game, phase, home, surge = 0) {
  if (phase === "final") return game.age < 240 && game.score[home] > game.score[1-home] ? 0.8 : 0;
  const offense = game.off === home;
  const gain = game.carrier ? (game.carrier.x - game.snapX) * dir(game.off) : 0;
  if (phase === "live") {
    if (game.loose || game.flight || !offense) return 0;
    if (game.pickReturn || game.fumbleReturn) return 0.85;
    if (gain >= 160) return 0.74;
    if (gain >= 80) return 0.46;
    return gain >= 40 ? 0.24 : 0;
  }
  if (phase !== "dead") return 0;
  if (game.stopGroup) {
    const big = game.stopGroup.turnover;
    return !offense && game.age < (big ? 145 : 100) ? (big ? 1 : 0.73) : 0;
  }
  const msg = game.msg;
  if (msg === "SAFETY!" || msg === "NO GOOD" || msg === "TURNOVER ON DOWNS")
    return !offense && game.age < 90 ? 0.88 : 0;
  if (msg.endsWith("ONSIDE RECOVERY"))
    return game.carrier?.i === home && game.age < 65 ? 0.72 : 0;
  if (msg === "TOUCHDOWN!" || msg === "FIELD GOAL GOOD" || msg === "EXTRA POINT GOOD")
    return offense ? surge : 0;
  if (game.firstDown) return offense ? Math.max(surge, game.conversionGroup ? 0.9 : 0.47) : 0;
  if (game.age >= 65) return 0;
  if (offense) return surge;
  if (msg === "SACK!" || game.impact?.monster) return 0.85;
  if (msg === "PASS BLOCKED!" || msg === "PASS TIPPED!") return 0.52;
  if (msg === "INCOMPLETE") return 0.32;
  return game.carrier && gain < 0 && !game.returning ? 0.44 : 0;
}

// A single source at a time, with independent cursors for the game and sound test.
function createMusicPlayer() {
  const crowd = createStadiumCrowd();
  const score = bflScore,
    songs = score.songs,
    panel = $("#music-panel");
  const select = $("#track"),
    level = $("#music-level"),
    fieldMode = $("#field-mode");
  const preview = $("#listen"),
    enable = $("#music-enabled"),
    readout = $("#music-state");
  const cache = new Map();
  let gameCue = { id: null, offset: 0 },
    testCue = { id: 59, offset: 0 },
    testing = false;
  let active = null,
    previousMode = "",
    oldGame,
    previousPeriod = -1;
  const groups = [
    ["Stadium", [59, 32, 44, 45, 47]],
    ["On the field", [66, 67, 64, 65, 62, 63, 60, 61]],
    ["Game events", [33, 53, 38, 39, 36, 40, 41, 54, 55, 34, 35, 37]],
  ];
  for (const [title, list] of groups) {
    const group = document.createElement("optgroup");
    group.label = title;
    for (const id of list) group.append(new Option(songs[id].name, String(id)));
    select.append(group);
  }
  const saved = (key, def) => readSetting("audio." + key, def);
  const save = (key, value) => saveSetting("audio." + key, value);
  level.value = saved("level", "42");
  const fxLevel = $("#effects-level"),
    buffers = new Map(),
    channels = new Map();
  fxLevel.value = saved("effects", "62");
  fxLevel.oninput = () => {
    save("effects", fxLevel.value);
    updatePanel();
  };
  function stopEffect(channel) {
    const item = channels.get(channel);
    if (!item) return;
    channels.delete(channel);
    const now = ac.currentTime;
    item.gain.gain.cancelScheduledValues(now);
    item.gain.gain.setTargetAtTime(0, now, 0.003);
    item.src.stop(now + 0.016);
  }
  function prepareEffect(name) {
    if (!buffers.has(name)) {
      const pcm = renderEffect(score, name);
      const buffer = ac.createBuffer(1, pcm.length, musicRate);
      buffer.copyToChannel(pcm, 0);
      buffers.set(name, buffer);
    }
  }
  function warmEffects() {
    // Keep synthesis off the critical path of a snap, throw or collision.
    const queue = ["hike", "snap", "kick", "catch", "hit", "tackle", "bigHit", "monsterHit",
      "tip", "ground", "bounce", "dive", "throw", "whistle", "interception", "clockTick"];
    function warm() {
      if (!queue.length) return;
      prepareEffect(queue.shift());
      setTimeout(warm, 16);
    }
    setTimeout(warm, 0);
    setTimeout(prepareAir, 0);
  }
  // A narrow sweep through rushing air gives a spiral its passing whistle.
  function prepareAir() {
    if (!buffers.has("spiral")) {
      const air = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const samples = air.getChannelData(0);
      let seed = 74;
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        samples[i] = seed / 2147483648 - 1;
      }
      buffers.set("spiral", air);
    }
  }
  function passWhizz(flight) {
    stopEffect("spiral");
    prepareAir();
    const src = ac.createBufferSource(), band = ac.createBiquadFilter();
    const gain = ac.createGain(), time = ac.currentTime;
    const duration = Math.max(0.08, (flight.t + flight.setup) / 60);
    const peak = time + Math.min(0.045, duration * 0.38);
    const end = time + duration;
    src.buffer = buffers.get("spiral");
    src.loop = true;
    band.type = "bandpass";
    band.Q.value = 5;
    band.frequency.setValueAtTime(1250, time);
    band.frequency.exponentialRampToValueAtTime(2850, peak);
    band.frequency.exponentialRampToValueAtTime(760, end);
    const volume = 0.82 * Number(fxLevel.value) / 100;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(volume * 0.8, time + 0.008);
    gain.gain.linearRampToValueAtTime(volume, peak);
    gain.gain.linearRampToValueAtTime(volume * 0.38, time + duration * 0.84);
    gain.gain.linearRampToValueAtTime(0, end);
    src.connect(band).connect(gain).connect(ac.destination);
    const item = { src, gain, time, flight };
    channels.set("spiral", item);
    src.onended = () => {
      if (channels.get("spiral") === item) channels.delete("spiral");
    };
    src.start(time);
    src.stop(end);
  }
  function effect(name) {
    if (name === "hike") stopEffect("ready");
    if (name.endsWith("Crowd")) return crowd.react(name);
    if (name === "interception" || name === "whistle") crowd.react(name);
    const fx = score.effects[name];
    if (!fx || !Number(fxLevel.value) || panel.open) return;
    if (name === "throw" && g?.flight && !g.flight.tip) return passWhizz(g.flight);
    const voice = !!fx.bits;
    const channel = voice ? "voice" : name;
    if (
      name !== "interception" &&
      channels.get(channel)?.name === name &&
      ac.currentTime - channels.get(channel).time < 0.06
    )
      return;
    stopEffect(channel);
    prepareEffect(name);
    const src = ac.createBufferSource(),
      gain = ac.createGain();
    src.buffer = buffers.get(name);
    if (fx.semitones) src.playbackRate.value = 2 ** (fx.semitones / 12);
    const time = ac.currentTime;
    const scale =
      {
        hike: 0.49,
        touchdown: 0.78,
        hit: 0.58,
        whistle: 0.49,
        tip: 0.65,
        ground: 0.52,
        select: 0.72,
      }[name] ?? fx.gain ?? (voice ? 1.35 : 1);
    const volume = (scale * fxLevel.value) / 100;
    gain.gain.setValueAtTime(volume, time);
    src.connect(gain).connect(ac.destination);
    channels.set(channel, { src, gain, time, name });
    src.onended = () => {
      if (channels.get(channel)?.src === src) channels.delete(channel);
    };
    src.start(time);
  }
  enable.checked = saved("enabled", "true") === "true";
  const field = saved("field", "auto");
  if (["60", "62", "64", "66"].includes(field)) fieldMode.value = field;
  function fieldTrack() {
    if (fieldMode.value !== "auto") return Number(fieldMode.value) + g.off;
    const close = Math.abs(g.score[0] - g.score[1]) <= 8;
    if (g.q === 5 || (g.q === 4 && g.time <= 60 * 60 && close))
      return 62 + g.off;
    if (!g.returning && (g.down >= 3 || yard(g.spot, g.off) >= 80))
      return 64 + g.off;
    return 66 + g.off;
  }
  function prepare(id) {
    if (cache.has(id)) {
      const record = cache.get(id);
      cache.delete(id);
      cache.set(id, record);
      return record;
    }
    const { pcm, loop } = renderSong(score, id);
    const buffer = ac.createBuffer(1, pcm.length, musicRate);
    buffer.copyToChannel(pcm, 0);
    const record = { buffer, loop: loop < 0 ? -1 : loop / musicRate };
    cache.set(id, record);
    if (cache.size > 8) cache.delete([...cache.keys()].find((k) => k !== 36));
    return record;
  }
  function stop() {
    if (!active) return;
    const { src, gain, start, cue, record } = active,
      now = ac.currentTime;
    let offset = now - start;
    if (record.loop >= 0 && offset >= record.buffer.duration) {
      offset =
        record.loop +
        ((offset - record.loop) % (record.buffer.duration - record.loop));
    }
    cue.offset = Math.max(0, offset);
    src.onended = null;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, 0.005);
    src.stop(now + 0.028);
    active = null;
  }
  function play(cue) {
    if (active?.cue === cue) return;
    stop();
    if (!cue?.id || cue.finished || !ac) return;
    const record = prepare(cue.id),
      src = ac.createBufferSource(),
      gain = ac.createGain();
    src.buffer = record.buffer;
    if (record.loop >= 0) {
      src.loop = true;
      src.loopStart = record.loop;
      src.loopEnd = record.buffer.duration;
    }
    const now = ac.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(level.value / 100, now + 0.012);
    src.connect(gain).connect(ac.destination);
    active = { cue, src, gain, record, start: now - cue.offset };
    src.onended = () => {
      if (active?.src !== src) return;
      active = null;
      cue.finished = true;
      cue.offset = 0;
      if (cue === testCue) {
        testing = false;
        updatePanel();
      }
    };
    src.start(now, cue.offset);
  }
  function setCue(id) {
    // Vary the opening phrase across downs without changing the loop.
    const bar = id >= 60 && id <= 67 && !g.returning ? g.down - 1 : 0;
    gameCue = { id, offset: bar ? (bar * 16 * songs[id].step) / musicRate : 0 };
  }
  function followGame() {
    const changed = g !== oldGame || mode !== previousMode;
    const turnover =
      mode === "live" &&
      (g.loose
        ? gameCue.id !== 55
        : g.pickReturn || g.fumbleReturn
          ? gameCue.id !== 36
          : gameCue.id === 55);
    if (!changed && !turnover && !(mode === "break" && g.q !== previousPeriod))
      return;
    if (!g) {
      if (oldGame || !previousMode) setCue(59);
    } else if (mode === "call") {
      // Use the time in the playbook to synthesize the next two cues.
      if (ac && sound && enable.checked && Number(level.value)) {
        const next = [fieldTrack()];
        if (fieldMode.value === "auto") next.push(60 + g.off);
        for (const id of next) {
          if (!cache.has(id)) window.requestIdleCallback?.(() => {
            if (mode === "call" && sound && enable.checked) prepare(id);
          });
        }
      }
    } else if (mode === "ready") {
      // Keep play selection clear for whistles and scoring stingers.
      setCue(fieldMode.value === "auto" ? 60 + g.off : null);
    } else if (mode === "kick") {
      if (g.kind === "kickoff") setCue(32);
      else if (g.kind !== "pat") setCue(null);
    } else if (mode === "airKick" && g.kind !== "kickoff") setCue(fieldTrack());
    else if (mode === "live") {
      if (g.loose) setCue(55);
      else if (g.pickReturn || g.fumbleReturn) setCue(36);
      else setCue(fieldTrack());
    } else if (mode === "dead") {
      const m = g.msg;
      if (m === "TOUCHDOWN!")
        setCue(g.completed && g.thrown && !g.pickReturn ? 53 : 33);
      else if (m.startsWith("FIRST DOWN")) setCue(38 + g.off);
      else if (m.startsWith("SACK")) setCue(54);
      else if (m.startsWith("FUMBLE")) setCue(55);
      else if (m === "SAFETY!") setCue(34);
      else if (m === "TOUCHBACK") setCue(35);
      else if (m === "TURNOVER ON DOWNS") setCue(37);
      else if (!g.carrier && goalKick()) setCue(g.good ? 40 : 41);
      else setCue(null);
    } else if (mode === "break") setCue(g.q === 3 ? 45 : 44);
    else if (mode === "final") setCue(47);

    previousMode = mode;
    oldGame = g;
    previousPeriod = g?.q;
  }
  function sync() {
    const spiral = channels.get("spiral");
    if (spiral && (spiral.flight !== g?.flight || spiral.flight.tip || mode !== "live" ||
        overlay || !Number(fxLevel.value))) stopEffect("spiral");
    crowd.sync(needsRotation() || atTitle || panel.open);
    if (needsRotation() || (atTitle && !panel.open)) {
      for (const key of channels.keys()) stopEffect(key);
      stop();
      return;
    }
    if (!sound || overlay || document.hidden || panel.open || (!g && oldGame))
      for (const key of channels.keys()) stopEffect(key);
    if (previousMode === "break" && previousPeriod === 3 && mode !== "break") {
      for (const key of ["flyover", "popcorn"]) stopEffect(key);
    }
    followGame();
    if (!sound || !ac || document.hidden || Number(level.value) === 0) {
      stop();
      return;
    }
    // Keep return audio ready before a pass goes up.
    if (enable.checked && mode === "call" && !cache.has(36)) prepare(36);
    if (panel.open) play(testing ? testCue : null);
    else play(!overlay && enable.checked ? gameCue : null);
  }
  function updatePanel() {
    $("#effects-label").textContent = fxLevel.value + "%";
    $("#level-label").textContent = level.value + "%";
    preview.textContent = testing ? "Pause" : "Play";
    const song = songs[Number(select.value)];
    const seconds = Math.round(song.frames / musicHz);
    const time =
      Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    readout.textContent = !sound
      ? "Game sound is off."
      : Number(level.value) === 0
        ? "Volume is at zero"
        : (testing ? "Playing" : "Selected") +
          "  ·  " +
          time +
          (song.loop >= 0 ? "  ·  Loops" : "");
  }
  function startTest(restart) {
    if (!sound) {
      updatePanel();
      return;
    }
    unlock();
    if (restart || testCue.finished)
      testCue = { id: Number(select.value), offset: 0 };
    testing = !testing;
    sync();
    updatePanel();
  }
  $("#prefBtn").onclick = () => {
    held.clear();
    unlock();
    testing = false;
    testCue = { id: gameCue.id || 59, offset: 0 };
    select.value = String(testCue.id);
    $("#qtime").value = String(quarters);
    $("#qrow").hidden = !!g;
    $("#viewtype").value = wideField ? "wide" : "classic";
    panel.showModal();
    sync();
    updatePanel();
  };
  preview.onclick = () => startTest(false);
  select.onchange = () => {
    testing = false;
    testCue = { id: Number(select.value), offset: 0 };
    startTest(true);
  };
  for (const [id, step] of [
    ["#track-prev", -1],
    ["#track-next", 1],
  ]) {
    $(id).onclick = () => {
      select.selectedIndex =
        (select.selectedIndex + step + select.length) % select.length;
      select.onchange();
    };
  }
  level.oninput = () => {
    save("level", level.value);
    unlock();
    if (active)
      active.gain.gain.setTargetAtTime(level.value / 100, ac.currentTime, 0.01);
    sync();
    updatePanel();
  };
  fieldMode.onchange = () => {
    save("field", fieldMode.value);
    if (g && mode === "ready")
      setCue(fieldMode.value === "auto" ? 60 + g.off : null);
    else if (g && gameCue.id >= 60 && gameCue.id <= 67) setCue(fieldTrack());
  };
  enable.onchange = () => {
    save("enabled", String(enable.checked));
    sync();
  };
  $("#master").onchange = () => {
    toggleSound();
    sync();
    updatePanel();
  };
  function closePanel() {
    panel.close();
    testing = false;
    held.clear();
    sync();
    if (!atTitle) canvas.focus();
  }
  $("#music-close").onclick = closePanel;
  panel.oncancel = (e) => {
    e.preventDefault();
    closePanel();
  };
  document.addEventListener("visibilitychange", sync);
  return { sync, effect, warmEffects, open: () => panel.open };
}
