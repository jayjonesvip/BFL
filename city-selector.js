// Shared helmet cards for Exhibition and Road to Glory.
function cityCard(c, id, x, y, w, h, chosen, opponent, out, blocked = "") {
  const team = teams[id], trim = team.uniforms[0][2];
  const edge = chosen ? yellow : opponent ? sky : "#486680";
  const caption = h * (w / h > 1.6 ? 0.32 : 0.26), helmetSize = Math.min(h - caption, w * 0.82);
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.roundRect(0, 0, w, h, h * 0.055);
  c.fillStyle = chosen ? yellow : "#0b2135";
  c.fill();
  c.lineWidth = h * (chosen || opponent ? 0.063 : 0.027);
  c.strokeStyle = edge;
  c.stroke();
  c.clip();
  c.fillStyle = shade(trim, -0.32);
  c.fillRect(0, 0, w, h - caption);
  c.fillStyle = "#ffffff0a";
  for (let j = 0; j < 7; j++) {
    c.save();
    c.translate(w * j / 4, 0);
    c.transform(1, 0, -0.67, 1, 0, 0);
    c.fillRect(0, 0, w / 9, h - caption);
    c.restore();
  }
  c.fillStyle = chosen || opponent ? edge : shade(trim, 0.38);
  c.fillRect(0, h - caption - h * 0.025, w, h * 0.025);
  c.drawImage(helmetArt(id), (w - helmetSize) / 2, (h - caption - helmetSize) / 2, helmetSize, helmetSize);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = (caption * 0.71) + "px Anton";
  c.fillStyle = chosen ? navy : white;
  c.fillText(team.name, w / 2, h - caption * 0.46, w * 0.92);
  if (out || blocked) {
    c.fillStyle = "#031325a6";
    c.fillRect(0, 0, w, h - caption);
    c.fillStyle = blocked ? yellow : sky;
    c.font = h * 0.21 + "px Anton";
    c.fillText(blocked || "WIN", w / 2, h * 0.37);
  }
  c.restore();
}

const cityPortrait = matchMedia("(max-aspect-ratio:9/10)");
let cityBackdrop;
function list() {
  const phone = cityPortrait.matches, cols = phone ? 4 : 8;
  const height = viewHeight(), stride = phone ? 118 : 46;
  const cardW = 336 / cols - 3, cardH = phone ? 47 : 34;
  if (cityBackdrop?.heightKey !== height)
    cityBackdrop = {heightKey: height, image: stadiumCanvas(1056, height * 3)};
  ctx.drawImage(cityBackdrop.image, 0, 0, 352, height);
  rect(0, 0, 352, height, "#03132888");
  badge(ctx, 29, 14, 39);
  lettering(side ? "SELECT OPPONENT" : "SELECT YOUR TEAM", 176, 14, phone ? 15 : 11, white, "center");
  lettering("32 CITIES", 343, 14, 6, sky, "right");
  divisions.forEach((label, row) => {
    const y = 29 + row * stride;
    rect(9, y, 1.8, 5.5, yellow);
    lettering(label, 14, y + 3, phone ? 7 : 5.3, sky);
    rect(59, y + 3, 284, 0.5, "#94c6de66");
  });
  for (const i of cityOrder) {
    const n = teams[i].order, blocked = i === selected[1-side];
    const x = 9 + n % cols * (cardW + 3);
    const y = 38 + Math.floor(n / 8) * stride + (phone && n % 8 >= 4 ? 51 : 0);
    const over = !blocked && hit(x, y, cardW, cardH, () => selectTeam(i));
    cityCard(ctx, i, x, y, cardW, cardH, i === menuCursor, over, false, blocked ? side ? "YOU" : "CPU" : "");
  }
  const team = teams[menuCursor], y = height - 23;
  panel(8, y - 14, 336, 30, 3, "#102b43", "#58839a");
  helmet(menuCursor, 25, y - 12, 25, false);
  lettering(divisions[team.order >> 3], 43, y - 6, 5, sky);
  lettering(team.name + ", " + team.state, 43, y + 5, 9, white, "left", 123);
  lettering("QB " + last(team.players[0]) + "    RB " + last(team.players[2]), 225, y, 7, white, "center");
  button("BACK", 283, y - 9, 53, () => (mode = "menu"));
}
