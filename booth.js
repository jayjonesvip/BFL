// The booth sits above the field and never follows the field camera.
function drawBooth() {
  const moment = g.boothCall || g.moment;
  if (!moment?.announce || (mode !== "live" && mode !== "dead")) return;
  const c = ctx,
    t = boothAge();
  const duration = moment.duration ?? boothFrames;
  if (t < 0 || t >= duration) return;
  const anim = quietMotion.matches ? 1 : Math.min(1, t / 10, (duration - t) / 10);

  const scale = Math.min(0.41, viewWidth() / 755);
  const x = moment.right ? 256 + fieldPad() - 328 * scale : 5 - fieldPad();
  c.save();
  c.translate(
    x + (moment.right ? 1 : -1) * 336 * scale * (1 - anim) ** 3,
    3 - fieldInset(),
  );
  c.scale(scale, scale);
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
  const ink = "#061427",
    mint = "#51eed7",
    gold = "#ffca50",
    paper = "#fffce9";
  function box(x, y, w, h, f) {
    c.fillStyle = f;
    c.fillRect(x, y, w, h);
  }
  function panel(x, y, w, h, f) {
    box(x + 5, y, w - 10, h, f);
    box(x, y + 5, w, h - 10, f);
  }
  panel(1, 3, 88, 84, ink);
  panel(1, 0, 88, 83, mint);
  panel(4, 3, 82, 77, ink);
  for (let i = 0; i < 9; i++)
    box(6, 5 + i * 8, 78, 8, i % 2 ? "#193754" : "#15304a");
  panel(99, 14, 224, 62, ink);
  panel(99, 11, 224, 62, ink);
  panel(102, 14, 218, 56, paper);
  for (let i = 0; i < 5; i++) box(87 + i * 4, 42 - i * 3, 4, 5 + i * 6, ink);
  for (let i = 0; i < 4; i++) box(93 + i * 4, 43 - i * 3, 4, 3 + i * 6, paper);
  box(119, 5, 88, 18, ink);
  box(124, 11, 7, 7, "#ff735e");
  c.fillStyle = mint;
  c.font = "13px Anton";
  c.fillText("BFL  /  LIVE", 138, 19);
  c.fillStyle = ink;
  const line = moment.line ?? boothCalls[moment.kind][2];
  c.textAlign = "center";
  c.font = (line.length > 19 ? 22 : 30) + "px Anton";
  c.fillText(line, 211, line.length > 19 ? 55 : 58, 200);
  c.scale(3, 3);
  const bob = quietMotion.matches ? 0 : Math.round(Math.sin(t * 0.31)),
    talk = quietMotion.matches ? 2 : [1, 3, 4, 2, 1, 3][Math.floor(t / 5) % 6];
  const excited = ["bomb", "jump", "fourthScore", "fourthConversion", "broken", "escape"].includes(moment.kind);
  const beat = quietMotion.matches ? 0 : Math.max(0, Math.sin((t-12)*Math.PI/37));
  const punch = quietMotion.matches ? 0 : Math.max(0, Math.sin((t-14)*Math.PI/45));
  const skin = "#ef9c60",
    lit = "#ffc187",
    shadow = "#b66041";
  box(4, 23, 22, 4, ink);
  box(7, 21, 16, 5, ink);
  box(5, 24, 20, 3, "#2976a2");
  box(9, 22, 12, 5, "#164874");
  box(12, 22, 7, 5, paper);
  box(14, 23, 3, 4, gold);
  box(11, 21, 9, 2, shadow);
  c.translate(0, bob - Math.round(beat));
  box(8, 5, 14, 15, ink);
  box(10, 3, 11, 19, ink);
  box(12, 4, 8, 19, ink);
  box(10, 6, 11, 13, skin);
  box(11, 7, 10, 13, lit);
  box(12, 19, 8, 3, skin);
  box(11, 19, 1, 2, shadow);
  box(9, 7, 2, 11, shadow);
  box(11, 8, 1, 9, skin);
  box(9, 4, 13, 3, ink);
  box(8, 6, 5, 5, ink);
  box(12, 6, 4, 2, ink);
  box(11, 4, 9, 1, "#535473");
  box(10, 5, 4, 1, "#888696");
  box(7, 6, 2, 9, ink);
  box(9, 3, 3, 3, ink);
  box(11, 2, 9, 2, ink);
  box(20, 3, 2, 2, ink);
  box(8, 6, 1, 6, paper);
  box(9, 4, 2, 2, paper);
  box(11, 3, 8, 1, paper);
  box(21, 10, 2, 5, ink);
  box(6, 11, 5, 7, ink);
  box(7, 12, 3, 5, mint);
  box(7, 13, 2, 3, "#1487a1");
  for (let x of [13, 18]) {
    const brow = 9 - Math.round(beat * (excited ? 2 : 1));
    box(x, brow, 3, 1, ink);
    if (!excited) box(x === 13 ? x+2 : x, brow+1, 1, 1, ink);
    box(x, 11, 3, 3, paper);
    box(x + 1, 11, 2, 3, ink);
    if (!quietMotion.matches && (t+19)%70 < 5) box(x, 11, 3, 2, lit);
  }
  box(16, 14, 2, 2, skin);
  box(16, 15, 2, 1, shadow);
  box(14, 17, 6, talk, ink);
  box(14, 17, 6, 1, paper);
  if (talk >= 3) box(15, 16 + talk, 4, 1, "#ff7365");
  box(8, 17, 1, 2, ink);
  box(9, 19, 5, 1, ink);
  box(12, 18, 2, 2, ink);
  // Cup the headphones on the first call, then point or pump a fist.
  if (!quietMotion.matches) {
    const ear = Math.max(0, Math.min(1, (t-5)/10, (51-t)/12));
    if (ear > 0) {
      const y = 23 - Math.round(ear*10);
      box(1,y,6,27-y,ink); box(2,y+3,4,23-y,"#2976a2");
      box(2,y,6,5,ink); box(3,y,4,4,skin); box(4,y,3,1,lit);
      box(6,y+2,2,2,lit);
    }
    if (punch > 0) {
      const y = 22 - Math.round(punch * (excited ? 10 : 6));
      box(23,y,6,27-y,ink); box(24,y+4,4,22-y,"#2976a2");
      box(23,y,6,5,ink); box(24,y+1,4,3,skin); box(24,y+1,3,1,lit);
      if (!excited) { box(27,y,5,3,ink); box(27,y+1,4,1,lit); }
    }
  }
  c.restore();
}
