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
  function loop(key) {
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
    source.loop = true;
    gain.gain.value = 0;
    source.connect(gain).connect(ac.destination);
    source.start(0, ac.currentTime % source.buffer.duration);
    return { source, gain, target: 0 };
  }
  function fade(layer, value) {
    if (layer.target === value) return;
    layer.gain.gain.setTargetAtTime(
      value,
      ac.currentTime,
      value > layer.target ? 0.105 : layer === cheer && !value ? 0.035 : 0.42,
    );
    layer.target = value;
  }
  function stop() {
    surge = until = 0;
    if (!murmur) return;
    for (const layer of [murmur, cheer]) {
      layer.gain.gain.setTargetAtTime(0, ac.currentTime, 0.012);
      layer.source.stop(ac.currentTime + 0.07);
    }
    murmur = cheer = null;
  }
  function react(name) {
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
      (mode === "final" && g.age >= 240)
    )
      return stop();
    if (!murmur) {
      murmur = loop("stands");
      cheer = loop("cheers");
    }
    // Never carry a roar across possession changes or into the next play.
    if (mode !== "dead" || g.off !== homeSide()) surge = until = 0;
    const intensity = homeCheer(g, mode, homeSide(), ac.currentTime < until ? surge : 0);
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
  const msg = game.msg;
  if (msg === "SAFETY!" || msg === "NO GOOD" || msg === "TURNOVER ON DOWNS")
    return !offense && game.age < 90 ? 0.88 : 0;
  if (msg.endsWith("ONSIDE RECOVERY"))
    return game.carrier?.i === home && game.age < 65 ? 0.72 : 0;
  if (msg === "TOUCHDOWN!" || msg === "FIELD GOAL GOOD" || msg === "EXTRA POINT GOOD")
    return offense ? surge : 0;
  if (game.firstDown) return offense ? Math.max(surge, 0.47) : 0;
  if (game.age >= 65) return 0;
  if (offense) return surge;
  if (msg === "SACK!" || game.impact?.monster) return 0.85;
  if (msg === "PASS BLOCKED!" || msg === "PASS TIPPED!") return 0.52;
  if (msg === "INCOMPLETE") return 0.32;
  return game.carrier && gain < 0 && !game.returning ? 0.44 : 0;
}
