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
      value > layer.target ? 0.105 : 0.42,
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
    const score =
      mode === "dead" && (g.msg === "TOUCHDOWN!" || (g.good && !g.carrier));
    surge = score ? 1 : name === "monsterCrowd" ? 0.85 : 0.68;
    until = ac.currentTime + (score ? 1.8 : 1.05);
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
      mode === "final"
    )
      return stop();
    if (!murmur) {
      murmur = loop("stands");
      cheer = loop("cheers");
    }
    let intensity = 0;
    if (mode === "live") {
      const gain = g.carrier ? (g.carrier.x - g.snapX) * dir(g.off) : 0;
      if (g.pickReturn || g.fumbleReturn || g.loose) intensity = 0.85;
      else if (gain >= 160) intensity = 0.74;
      else if (g.flight || gain >= 80) intensity = 0.46;
      else intensity = 0.22;
    } else if (mode === "airKick") intensity = 0.32;
    else if (mode === "ready" && g.down >= 3) intensity = 0.17;
    else if (mode === "dead" && g.firstDown) intensity = 0.47;
    if (ac.currentTime < until) intensity = Math.max(intensity, surge);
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
