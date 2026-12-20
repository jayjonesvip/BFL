// Draw the season board on a separate surface so it never changes the field camera.
function createRoadBoard() {
  const dialog = $("#road"),
    stage = $("#roadStage"),
    wins = $("#roadWins"),
    cv = document.createElement("canvas"),
    ctx = cv.getContext("2d"),
    draw = $("#roadAction"),
    scoreBtn = $("#roadScores"),
    back = $("#roadBack"),
    statusText = $("#roadStatus");
  let YOU,
    beaten,
    opponent,
    picking,
    champ,
    number,
    s,
    noticeTime,
    milestone,
    save,
    frameId;
  const narrow = matchMedia("(max-aspect-ratio: 9/10)");
  function helmet(i, x, y, w, flip = false) {
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(helmetArt(i), -w / 2, 0, w, w);
    ctx.restore();
  }
  const gold = "#ffcc54",
    sun = "#ffec97",
    mint = "#53f0d4",
    red = "#ff604f",
    navy = "#071729",
    ink = "#041123";
  const R = Math.round,
    min = Math.min,
    max = Math.max,
    clamp = (x) => min(1, max(0, x)),
    ease = (x) => 1 - (1 - clamp(x)) ** 3;
  let W,
    H,
    C,
    bleed = 0,
    mobile,
    base,
    begin = null,
    mode = "board",
    order = [],
    bus = null;
  const times = [0];
  for (let j = 1; j < 24; j++)
    times.push(times[j - 1] + 68 + Math.round(410 * (j / 23) ** 5));
  const stop = times.at(-1),
    switchAt = stop + 790,
    done = switchAt + 1080;
  function rect(x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(R(x), R(y), R(w), R(h));
  }
  function grad(y, h, a, b) {
    let g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  function poly(col, ...v) {
    ctx.beginPath();
    for (let i = 0; i < v.length; i += 2) ctx.lineTo(R(v[i]), R(v[i + 1]));
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }
  function box(x, y, w, h, bg, border, line = 2, r = 6) {
    const paint = (z, c) =>
      poly(
        c,
        x + r + z,
        y + z,
        x + w - r - z,
        y + z,
        x + w - z,
        y + r + z,
        x + w - z,
        y + h - r - z,
        x + w - r - z,
        y + h - z,
        x + r + z,
        y + h - z,
        x + z,
        y + h - r - z,
        x + z,
        y + r + z,
      );
    if (border) paint(0, border);
    paint(border ? line : 0, bg);
  }
  function txt(
    s,
    x,
    y,
    size,
    color = white,
    align = "center",
    cap = 800,
    jersey = false,
    slant = 0,
  ) {
    ctx.save();
    ctx.translate(R(x), R(y));
    ctx.transform(1, 0, -slant, 1, 0, 0);
    ctx.font = size + "px " + (jersey ? '"Jersey 10"' : "Anton");
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    const m = ctx.measureText(s);
    ctx.fillStyle = color;
    ctx.fillText(
      s,
      0,
      R((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2),
      cap,
    );
    ctx.restore();
  }
  function star(x, y, s, col) {
    [
      "0001000",
      "0001000",
      "1111111",
      "0111110",
      "0011100",
      "0110110",
      "0100010",
    ].forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (+v) rect(x + (i - 3) * s, y + (j - 3) * s, s, s, col);
      }),
    );
  }
  function trophy(x, y, s) {
    const art = [
      "   fffffffff   ",
      "   yyyyyyyyy   ",
      "yyywywyyyyooyyy",
      "y  wywyyyyooy y",
      "y  wywyyyyooy y",
      " y wywyyyyooy y",
      "  yywyyyyoooyy ",
      "    ywyyyoo    ",
      "     yyooo     ",
      "      yyo      ",
      "      yyo      ",
      "     fyyyo     ",
      "    yyyoooo    ",
      "   nnnnnnnnn   ",
      "   nngggggnn   ",
      "  nnnnnnnnnnn  ",
    ];
    art.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (v !== " ")
          rect(
            x + (i - 7) * s,
            y + (j - 8) * s,
            s,
            s,
            {
              f: "#fff7c9",
              y: gold,
              o: "#e68526",
              w: "#fff392",
              n: "#031121",
              g: "#d48131",
            }[v],
          );
      }),
    );
  }
  function glint(x, y, n) {
    if (n < 1) return;
    rect(x - n, y, 2 * n + 2, 2, white);
    rect(x, y - n, 2, 2 * n + 2, white);
    rect(x - 1, y - 1, 4, 4, white);
  }
  function lights(y, w) {
    for (let d of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const x = C + d * (w + j * 17);
        poly(
          j === 1 ? gold : mint,
          x - d * 6,
          y - 9,
          x - d * 1,
          y - 9,
          x + d * 7,
          y,
          x - d * 1,
          y + 9,
          x - d * 6,
          y + 9,
          x + d * 2,
          y,
        );
      }
  }
  function head() {
    const label = "SEASON " + String(number).padStart(2, "0"),
      record = picking
        ? "PICK TEAM"
        : beaten.length + " W   " + s.losses + " L";
    const y = mobile ? 60 : 49,
      sz = mobile ? 40 : 54;
    if (mobile) {
      badge(ctx, 42, 21, 69);
      txt(label + "    •    " + record, W - 18, 21, 15, white, "right");
    } else {
      badge(ctx, 82, 47, 112);
      rect(156, 26, 2, 43, "#90c5e488");
      txt(label, W - 40, 31, 17, mint, "right");
      txt(record, W - 40, 61, 27, white, "right");
      rect(W - 156, 26, 2, 43, "#90c5e488");
    }
    const titleX = C + (mobile ? 18 : 25);
    for (let dy of [5, 0]) {
      txt(
        "ROAD TO",
        titleX - 5,
        y + dy,
        sz,
        dy ? "#03132a" : white,
        "right",
        260,
        false,
        0.12,
      );
      txt(
        "GLORY",
        titleX + 6,
        y + dy,
        sz,
        dy ? "#7c3f22" : gold,
        "left",
        240,
        false,
        0.12,
      );
    }
    lights(y, mobile ? 147 : 202);
  }
  let table = [],
    headline = "",
    rankPage = 0;
  const rowFor = (id) => table.find((row) => row.id === id);
  function fire(x, y) {
    ctx.save();
    ctx.translate(x, y);
    poly(
      "#ff6531",
      0,
      -10,
      4,
      -4,
      5,
      -6,
      7,
      1,
      5,
      6,
      0,
      8,
      -5,
      6,
      -7,
      1,
      -4,
      -5,
      -3,
      -1,
    );
    poly(gold, 0, -2, 4, 4, 2, 7, -2, 7, -3, 4);
    ctx.restore();
  }
  function clubTile(i, power) {
    const [x, y, w, h] = pos(i),
      row = table.find((z) => z.id === i),
      user = i === YOU,
      won = beaten.includes(i),
      color = power ? white : user ? gold : won ? mint : "#40647e";
    box(
      x,
      y,
      w,
      h,
      grad(
        y,
        h,
        user ? "#674a21" : won ? "#11484c" : "#193951",
        user ? "#261e19" : won ? "#082729" : "#091b30",
      ),
      color,
      user ? 3 : 1,
    );
    const sz = mobile ? 36 : 43;
    helmet(i, x + sz / 2 + 6, y + (h - sz) / 2, sz);
    txt(
      teams[i].abbr,
      x + 73,
      y + h * 0.34,
      mobile ? 18 : 20,
      user ? gold : white,
    );
    txt(row.record, x + 73, y + h * 0.71, mobile ? 16 : 17, user ? gold : mint);
    if (won)
      poly(
        mint,
        x + 4,
        y + 9,
        x + 7,
        y + 6,
        x + 11,
        y + 10,
        x + 18,
        y + 3,
        x + 21,
        y + 6,
        x + 11,
        y + 16,
      );
    if (user) star(x + 12, y + 11, 2, gold);
    if (row.run >= 3) fire(x + w - 7, y + 7);
    rect(x + 8, y + h - 3, w - 16, 2, teams[i].uniforms[0][2]);
  }
  function savedScore() {
    const { q, score } = save.data;
    return "SAVED  •  " + (q === 5 ? "OT" : "Q" + q) + "   " +
      teams[YOU].abbr + " " + score[0] + " – " + score[1] + " " + teams[opponent].abbr;
  }
  function leagueBar() {
    const x = mobile ? 12 : 32,
      y = mobile ? 722 : 558,
      w = W - 2 * x;
    box(x, y, w, 36, "#07192deb", "#335975", 1);
    txt("WEEK " + (s.weeks.length || 1), x + 12, y + 18, 15, gold, "left");
    txt(save ? savedScore() : headline, C, y + 18, 16, white, "center", w - 180);
    txt(
      s.weeks.length ? "SCORES  ›" : "",
      W - x - 12,
      y + 18,
      14,
      mint,
      "right",
    );
    const q = y + 49;
    if (!mobile) {
      helmet(YOU, 63, q + 3, 56);
      txt(
        (rowFor(YOU).rank > 0 ? "#" + rowFor(YOU).rank + "   " : "") + teams[YOU].name,
        105,
        q + 18,
        23,
        gold,
        "left",
        235,
      );
      txt(
        rowFor(YOU).record +
          "    •    " +
          (champ
            ? "CHAMPIONS"
            : opponent >= 0
              ? (roadHost(s) ? "AT " : "VS ") + teams[opponent].abbr
              : "GAME " + (s.weeks.length + 1)),
        106,
        q + 45,
        15,
        white,
        "left",
      );
    }
    action(mobile ? 12 : 358, q, mobile ? 184 : 218, 57, "STANDINGS", false);
    action(mobile ? 206 : 595, q, mobile ? 262 : 333, 57, actionLabel());
    const cy = mobile ? 855 : 688;
    txt("✓  DEFEATED", C - 95, cy, 14, mint);
    fire(C + 12, cy);
    txt("3+ STRAIGHT WINS", C + 86, cy, 14, white);
  }
  function rankings(page) {
    ctx.clearRect(0, 0, W, H);
    badge(ctx, mobile ? 48 : 82, 42, mobile ? 72 : 110);
    txt(
      "STANDINGS",
      C,
      40,
      mobile ? 36 : 44,
      white,
      "center",
      340,
      false,
      0.11,
    );
    txt(
      "WEEK " + (s.weeks.length || 1),
      W - 24,
      40,
      mobile ? 16 : 21,
      gold,
      "right",
    );
    txt("LEAGUE RANK   •   POINT DIFFERENTIAL BREAKS TIES", C, 83, 15, mint);
    const dy = mobile ? 42 : 31;
    for (let col = 0; col < (mobile ? 1 : 2); col++) {
      const x = mobile ? 10 : 20 + col * 466,
        w = mobile ? 460 : 454;
      box(x, 105, w, 39 + dy * 16, "#061629f5", "#42607e", 1);
      for (let [a, b] of [
        [23, "#"],
        [77, "CITY"],
        [267, "W–L"],
        [322, "PF"],
        [372, "PA"],
        [424, "STRK"],
      ])
        txt(b, x + a, 124, 14, mint, b === "CITY" ? "left" : "center");
      for (let n = 0; n < 16; n++) {
        const row = table[16 * (mobile ? page : col) + n],
          y = 141 + n * dy,
          m = y + dy / 2,
          you = row.id === YOU,
          hot = row.run >= 3;
        rect(
          x + 2,
          y,
          w - 4,
          dy - 1,
          you ? "#553d1c" : n % 2 ? "#102940" : "#0c2034",
        );
        if (you) rect(x + 2, y, 4, dy - 1, gold);
        txt(
          String(row.rank),
          x + 23,
          m,
          15,
          you || row.rank <= 3 ? gold : "#9fc0d5",
        );
        helmet(row.id, x + 55, m - 13, 26);
        txt(
          teams[row.id].name + (you ? "   ★" : ""),
          x + 77,
          m,
          mobile ? 18 : 16,
          you ? gold : white,
          "left",
          140,
        );
        if (hot) fire(x + 227, m);
        for (let [j, v] of [row.record, row.pf, row.pa, row.streak].entries())
          txt(
            String(v),
            x + [267, 322, 372, 424][j],
            m,
            j === 0 ? 17 : 15,
            j === 3
              ? v[0] === "W"
                ? mint
                : "#ff977c"
              : j === 0
                ? white
                : "#c3d9eb",
          );
      }
    }
    if (mobile) {
      action(12, 826, 210, 42, "SEASON BOARD", false);
      action(234, 826, 234, 42, page ? "RANKS 1–16" : "RANKS 17–32", false);
    } else action(C - 125, 651, 250, 40, "SEASON BOARD", false);
  }

  function staticBoard() {
    head();
    const pad = mobile ? 12 : 32,
      w = W - pad * 2,
      py = mobile ? 98 : 106;
    box(pad, py, w, 64, grad(py, 64, "#193d55", "#0c253a"), "#37617c", 2);
    const tx = pad + (mobile ? 52 : 67),
      end = W - pad - 18;
    trophy(pad + (mobile ? 25 : 33), py + 32, mobile ? 2 : 3);
    if (picking) {
      txt("CHOOSE YOUR TEAM", tx, py + 20, 20, gold, "left");
      txt(
        s && s.wins.length < roadLimit
          ? "Keep your team or pick another. Confirm to start over."
          : "Beat all 31 opponents with the team you choose.",
        tx,
        py + 44,
        16,
        white,
        "left",
        end - tx,
      );
    } else {
      txt(
        beaten.length + " / 31 DEFEATED",
        tx,
        py + 21,
        mobile ? 17 : 19,
        white,
        "left",
      );
      txt(
        roadLimit - beaten.length + " REMAINING",
        end,
        py + 21,
        mobile ? 16 : 18,
        mint,
        "right",
      );
      txt(
        champ ? "CHAMPION" : roadLevels[roadTier(beaten.length)].toUpperCase(),
        C + 18,
        py + 21,
        16,
        gold,
        "center",
        mobile ? 98 : 200,
      );
      const step = (end - tx + 3) / roadLimit;
      for (let j = 0; j < roadLimit; j++) {
        const x = tx + j * step;
        rect(x, py + 38, step - 3, 12, j < beaten.length ? gold : "#05192b");
        rect(x, py + 38, step - 3, 3, j < beaten.length ? sun : "#06101e");
      }
    }
    divisions.forEach((name, i) => {
      const y = mobile ? 175 + i * 136 : 178 + i * 92;
      rect(pad, y - 6, 4, 12, gold);
      txt(name, pad + 10, y, 15, mint, "left");
      rect(pad + 92, y, w - 92, 1, "#517584");
    });
    for (let i = 0; i < teams.length; i++) tile(i, 0);
    const ky = mobile ? 730 : 566;
    if (picking) {
      txt(
        "SELECT A HELMET   •   " + quarters + " MIN QUARTERS",
        C,
        ky,
        17,
        mint,
      );
      return;
    }
  }
  const pos = (i) => {
    const k = teams[i].order,
      group = k >> 3;
    return mobile
      ? [12 + (k % 4) * 115, 187 + group * 136 + (k % 8 >= 4 ? 60 : 0), 109, 55]
      : [32 + (k % 8) * 113, 191 + group * 92, 105, 70];
  };
  function tile(i, power) {
    if (!picking) return clubTile(i, power);
    cityCard(ctx, i, ...pos(i), i === YOU, !!power, beaten.includes(i));
  }
  function action(x, y, w, h, label, selected = true, move = 0) {
    box(x, y, w, h, selected ? gold : grad(y, h, "#19384f", "#10283e"),
      selected ? sun : "#41647e", 1.5, 4);
    if (selected) {
      const right = x + w - 2;
      poly("#ffc043", right - 53, y + 2, right - 2, y + 2, right, y + 4,
        right, y + h - 4, right - 2, y + h - 2, right - 66, y + h - 2);
      for (let j = 0; j < 2; j++) {
        const px = right - 37 + j * 12 + move, py = y + h / 2;
        poly(j ? ink : "#a26a20", px, py - 8, px + 7, py - 8, px + 13, py,
          px + 7, py + 8, px, py + 8, px + 6, py);
      }
    }
    txt(label, x + w / 2 - (selected ? 13 : 0), y + h / 2,
      selected ? (mobile ? 24 : 26) : 20, selected ? navy : white,
      "center", w - (selected ? 94 : 30));
  }
  function bar(active, lock, t) {
    const pad = mobile ? 12 : 32,
      y = mobile ? 753 : 594;
    const h = mobile ? 62 : 84,
      s = mobile ? 57 : 76;
    box(pad, y, W - 2 * pad, h, grad(y, h, "#102c45", "#06192f"), "#40708e", 2);
    const tx = pad + s + 15;
    for (let i = 0; i < 2; i++) {
      const you = !i,
        id = you ? YOU : active,
        ax = you ? tx : W - tx,
        align = you ? "left" : "right",
        hx = you ? pad + s / 2 + 9 : W - pad - s / 2 - 9;
      if (i && (picking || champ)) {
        txt(
          picking ? "NEW SEASON" : "SEASON COMPLETE",
          ax,
          y + h * 0.31,
          mobile ? 13 : 15,
          mint,
          align,
        );
        txt(
          picking ? "31 OPPONENTS" : s.losses ? "CHAMPIONS" : "PERFECT SEASON",
          ax,
          y + h * 0.68,
          mobile ? 21 : 27,
          white,
          align,
          mobile ? 130 : 180,
        );
        trophy(hx, y + h / 2, mobile ? 3 : 4);
        continue;
      }
      if (id >= 0) helmet(id, hx, y + 7, s, !you);
      else {
        ctx.save();
        ctx.globalAlpha = 0.32;
        ctx.filter = "grayscale(1)";
        helmet(0, hx, y + 7, s, true);
        ctx.restore();
        txt("?", hx + 6, y + h / 2 - 2, 40, white);
      }
      txt(
        you
          ? picking || champ
            ? "YOUR TEAM"
            : roadHost(s)
              ? "YOU • AWAY"
              : "YOU • HOME"
          : lock
            ? "NEXT OPPONENT"
            : "OPPONENT",
        ax,
        y + h * 0.31,
        mobile ? 13 : 15,
        you ? gold : mint,
        align,
      );
      txt(
        id < 0
          ? "UNKNOWN"
          : teams[id].name + (picking ? ", " + teams[id].state : ""),
        ax,
        y + h * 0.68,
        mobile ? 21 : 27,
        white,
        align,
        mobile ? 125 : 184,
      );
    }
    if (mobile && !picking && !champ) txt("VS", C, y + h / 2, 22, gold);
    const w = mobile ? W - 24 : 290,
      x = C - w / 2,
      by = mobile ? 826 : y + 15,
      bh = mobile ? 44 : 54;
    if (mode === "board")
      action(x, by, w, bh, actionLabel(), true, 2 * Math.sin(t / 220));
    else {
      box(x, by, w, bh, lock ? mint : "#081929", mint, 2);
      txt(
        lock
          ? "MATCHUP SET"
          : "DRAWING" + ".".repeat(1 + (Math.floor(t / 190) % 3)),
        C,
        by + bh / 2,
        24,
        lock ? ink : mint,
      );
      if (!lock)
        for (let j = 0; j < 7; j++)
          for (let d of [-1, 1]) {
            let l = 6 + 16 * Math.abs(Math.sin(t * 0.008 + j));
            rect(C + (78 + j * 8) * d, by + (bh - l) / 2, 4, l, mint);
          }
    }
  }
  function controls(btn, x, y, w, h) {
    Object.assign(btn.style, {
      left: (x / W) * 100 + "%",
      top: (y / H) * 100 + "%",
      width: (w / W) * 100 + "%",
      height: (h / H) * 100 + "%",
    });
  }
  function buttons() {
    const result = mode === "result",
      busy = mode === "spin";
    // Use the canvas tile coordinates so the whole helmet works with touch,
    // mouse or keyboard in either board layout.
    wins.replaceChildren();
    if (mode === "board" && !picking) {
      for (let i = 0; i < teams.length; i++) {
        if (!beaten.includes(i)) continue;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.title = "View win against " + teams[i].name;
        btn.setAttribute("aria-label", btn.title);
        btn.setAttribute("aria-haspopup", "dialog");
        btn.onclick = () => showRoadWin(teams[i].abbr);
        controls(btn, ...pos(i));
        wins.append(btn);
      }
    }
    const league = mode === "board" && !picking,
      ranks = mode === "standings";
    back.hidden = !(result || ranks || league);
    back.setAttribute("aria-label", league ? "Standings" : "Season board");
    draw.hidden = ranks && !mobile;
    scoreBtn.hidden = !league || !s.weeks.length;
    if (league) {
      controls(
        scoreBtn,
        mobile ? 12 : 32,
        mobile ? 722 : 558,
        mobile ? 456 : 896,
        36,
      );
      controls(
        back,
        mobile ? 12 : 358,
        mobile ? 771 : 607,
        mobile ? 184 : 218,
        57,
      );
      controls(
        draw,
        mobile ? 206 : 595,
        mobile ? 771 : 607,
        mobile ? 262 : 333,
        57,
      );
    }
    if (ranks) {
      controls(
        back,
        mobile ? 12 : 355,
        mobile ? 826 : 651,
        mobile ? 210 : 250,
        mobile ? 42 : 40,
      );
      if (mobile) controls(draw, 234, 826, 234, 42);
    }
    draw.disabled = busy;
    cv.style.cursor = picking ? "pointer" : "default";
    draw.setAttribute("aria-label", actionLabel());
    if (league || ranks) return;
    if (result) {
      const y = mobile ? 780 : 599;
      controls(back, C - (mobile ? 219 : 307), y, mobile ? 178 : 223, 58);
      controls(draw, C - (mobile ? 30 : 68), y, mobile ? 250 : 376, 58);
    } else
      controls(
        draw,
        mobile ? 12 : 335,
        mobile ? 826 : 609,
        mobile ? 456 : 290,
        mobile ? 44 : 54,
      );
  }
  function showdown(i, u) {
    ctx.clearRect(-bleed, 0, W + 2 * bleed, H);
    const half = C + bleed;
    let v = ease((u - 55) / 375),
      a = ease((u - 400) / 250);
    const top = mobile ? 191 : 145,
      h = mobile ? 166 : 147,
      mid = top + h / 2;
    const home = teams[YOU],
      other = teams[i],
      rgb = other.uniforms[0][2];
    const rnd = seedStream(824);
    for (let j = 0; j < 45; j++) {
      const x = rnd() * W,
        y = rnd() * top;
      if (Math.abs(x - C) > 170) glint(x, y, max(0, Math.sin(u / 257 + j)) * 3);
    }
    badge(ctx, C, mobile ? 65 : 40, 115);
    txt(
      "GAME " + (beaten.length + s.losses + 1),
      C,
      mobile ? 121 : 77,
      21,
      mint,
    );
    lights(mobile ? 121 : 77, 64);
    txt(
      "NEXT MATCHUP",
      C,
      mobile ? 158 : 119,
      mobile ? 40 : 36,
      white,
      "center",
      W - 60,
      false,
      0.09,
    );
    for (let side of [-1, 1]) {
      ctx.save();
      ctx.translate(C + side * (1 - v) * (half + 120), mid);
      ctx.scale(side, 1);
      poly(
        grad(
          -h / 2,
          h,
          side === 1 ? shade(rgb, 0.08) + "d6" : "#627594ce",
          side === 1 ? shade(rgb, -0.67) + "ea" : "#041124ed",
        ),
        32,
        -h / 2,
        half + 40,
        -h / 2,
        half + 40,
        h / 2,
        -32,
        h / 2,
      );
      for (let j = 0; j < Math.ceil((half + 55) / 39); j++) {
        const x = 46 + j * 39 + ((u * 0.04) % 39);
        poly(
          "#ffffff0c",
          x,
          -h / 2,
          x + 12,
          -h / 2,
          x - 52,
          h / 2,
          x - 64,
          h / 2,
        );
      }
      rect(32, -h / 2, half, 4, side === 1 ? shade(rgb, 0.65) : "#d3e2f7");
      rect(
        -32,
        h / 2 - 3,
        half + 44,
        4,
        side === 1 ? shade(rgb, 0.65) : "#d3e2f7",
      );
      for (let j = 0; j < 32; j++) {
        const x =
          45 + ((rnd() * (half + 170) - ((u * 0.65) % 180) + 180) % (half + 120));
        rect(
          x,
          -h / 2 + 10 + rnd() * (h - 20),
          20 + rnd() * 90,
          2 + (j % 3),
          "#ffffff36",
        );
      }
      ctx.restore();
    }
    const size = mobile ? 150 : 138;
    for (let side of [-1, 1]) {
      const xx =
        C +
        side *
          ((mobile ? 125 : 218) +
            (1 - v) * (half + 200) -
            Math.sin(clamp((u - 370) / 170) * Math.PI) * 14);
      const yy = mid - size * 0.46;
      ctx.fillStyle = "#04111f88";
      ctx.beginPath();
      ctx.ellipse(xx, yy + size * 0.89, size * 0.43, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      helmet(side === 1 ? i : YOU, xx, yy, size, side === 1);
    }
    if (a) {
      const flick = max(0, 1 - (u - 400) / 460);
      for (let j = 0; j < 46; j++) {
        const angle = rnd() * 6.28,
          length = (1 - flick) * (80 + rnd() * 420);
        ctx.globalAlpha = flick;
        rect(
          C + Math.cos(angle) * length,
          mid + Math.sin(angle) * length,
          5 + rnd() * 9,
          5,
          [white, gold, mint][j % 3],
        );
      }
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(C, mid);
      const size = (mobile ? 0.76 : 1) * (a + 0.23 * Math.sin(a * Math.PI));
      ctx.scale(size, size);
      poly("#031321", -40, -59, 61, -59, 39, 58, -61, 58);
      poly(gold, -47, -64, 65, -64, 62, -56, -50, -56);
      poly(gold, -63, 56, 48, 56, 45, 64, -66, 64);
      txt("VS", 0, 1, 68, gold, "center", 92, false, 0.13);
      ctx.restore();
    }
    const y = top + h + (mobile ? 52 : 51);
    for (let side of [-1, 1]) {
      ctx.save();
      ctx.globalAlpha = ease((u - 400) / 330);
      let x = C + side * W * 0.25;
      const cap = W * 0.45;
      box(x - cap / 2, y - 35, cap, 105, "#031325f5", "#305777", 2);
      txt(
        side < 0
          ? roadHost(s)
            ? "YOU • AWAY"
            : "YOU • HOME"
          : roadHost(s)
            ? "HOME"
            : "AWAY",
        x,
        y - 14,
        mobile ? 16 : 18,
        side < 0 ? gold : mint,
      );
      txt(
        side < 0 ? home.name : other.name,
        x,
        y + 18,
        mobile ? 26 : 36,
        white,
        "center",
        cap - 20,
      );
      const line = rowFor(side < 0 ? YOU : i);
      txt(
        "#" + line.rank + "    " + line.record + "    •    " + line.streak,
        x,
        y + 53,
        17,
        side < 0 ? gold : mint,
        "center",
        mobile ? 146 : 225,
      );
      if (line.run >= 3) fire(x + (mobile ? 88 : 112), y + 53);
      ctx.restore();
    }
    if (u >= 400 && u < 520)
      rect(
        0,
        0,
        W,
        H,
        "rgba(255,246,210," + 0.48 * (1 - (u - 400) / 120) + ")",
      );
    const ay = mobile ? 780 : 599;
    ctx.save();
    ctx.globalAlpha = ease((u - 685) / 325);
    {
      const { attack: off, coverage: def, tip } = other.coach;
      const stats = rowFor(i),
        avg = (n) => (stats.scored ? (n / stats.scored).toFixed(1) : "–");
      const pf = avg(stats.pf) + " PTS / GAME",
        pa = avg(stats.pa) + " ALLOWED";
      ctx.save();
      ctx.translate(0, (1 - ease((u - 590) / 320)) * 32);
      const l = mobile ? 12 : 48,
        r = W - l,
        w = r - l,
        b = mobile ? 498 : 432,
        h = mobile ? 258 : 148;
      box(l, b, w, h, grad(b, h, "#143452", "#061526"), "#4a7893", 2, 8);
      const bar = b + (mobile ? 30 : 22);
      txt("HC  " + other.coach.name.toUpperCase(), C, bar, mobile ? 23 : 19, gold, "center", mobile ? w - 28 : 190);
      if (mobile) {
        txt(pf + "     •     " + pa, C, b + 152, 19, gold);
      } else {
        txt(pf, C - 330, bar, 15, white);
        txt(pa, C + 330, bar, 15, white);
      }
      for (let side of [-1, 1]) {
        const start = side < 0 ? l + 18 : C + 100;
        rect(
          start + (!mobile && side < 0 ? 160 : 0),
          bar - 1,
          C - l - (mobile ? 118 : 278),
          2,
          "#46738c",
        );
        const x = C + (side * w) / 4;
        txt(
          side < 0 ? "OFFENSE" : "DEFENSE",
          x,
          b + (mobile ? 76 : 56),
          mobile ? 17 : 15,
          mint,
        );
        txt(
          (side < 0 ? off : def).toUpperCase(),
          x,
          b + (mobile ? 111 : 85),
          mobile ? 26 : 28,
          white,
          "center",
          w / 2 - 24,
        );
      }
      rect(C - 1, b + (mobile ? 60 : 44), 2, mobile ? 74 : 58, "#396079");
      rect(l + 12, b + h - (mobile ? 78 : 40), w - 24, 1, "#386481");
      txt(
        "GAME TIP",
        mobile ? C : C - 290,
        b + h - (mobile ? 56 : 20),
        16,
        gold,
      );
      txt(
        tip,
        mobile ? C : C + 58,
        b + h - (mobile ? 25 : 20),
        mobile ? 21 : 19,
        white,
        "center",
        mobile ? w - 42 : w - 210,
      );
      ctx.restore();
    }
    action(
      C - (mobile ? 219 : 307),
      ay,
      mobile ? 178 : 223,
      58,
      "SEASON BOARD",
      false,
    );
    action(
      C - (mobile ? 30 : 68),
      ay,
      mobile ? 250 : 376,
      58,
      "START GAME",
      true,
      Math.sin(u * 0.006) * 2,
    );
    ctx.restore();
  }
  function paint(t, elapsed = -1) {
    ctx.setTransform(2, 0, 0, 2, bleed * 2, 0);
    ctx.imageSmoothingEnabled = false;
    if (mode === "standings") return;
    if (mode === "champion") return celebration(t);
    const win = order.at(-1),
      u = elapsed - switchAt;
    if (u < 240) {
      // The full-screen stadium sits behind the transparent board.
      ctx.clearRect(-bleed, 0, W + 2 * bleed, H);
      ctx.drawImage(base, 0, 0, W, H);
      const index = times.findLastIndex((x) => x <= elapsed),
        id = index < 0 ? opponent : order[index],
        locked = index < 0 ? id >= 0 : elapsed >= stop;
      glint(mobile ? 48 : 78, mobile ? 119 : 117, 4 + Math.sin(t * 0.004) * 5);
      if (id >= 0) {
        const [x, y, w, h] = pos(id),
          phase = index < 0 ? t : elapsed - times[index];
        tile(id, locked ? 1 + 0.25 * Math.cos(phase * 0.018) : 0.72);
        const q = locked ? 1 + 0.5 * Math.cos(phase * 0.018) : 1;
        if (locked) {
          rect(x + 3, y + 3, w - 6, h - 6, "rgba(95,255,222," + 0.22 * q + ")");
          glint(x + w - 5, y + 4, 8 * q);
        }
      }
      if (mode === "board" && !picking) leagueBar();
      else bar(id, locked, t);
      if (mode === "board" && milestone && t - noticeTime < 2350)
        banner(t - noticeTime);
    }
    const x = ((u + 240) / 480) * (W + 2 * bleed + H * 0.32 + 360) - 200 - bleed;
    if (u >= -240) {
      ctx.save();
      if (u < 240) {
        ctx.beginPath();
        ctx.moveTo(-bleed - 1, 0);
        ctx.lineTo(x + 50, 0);
        ctx.lineTo(x + 50 - H * 0.32, H);
        ctx.lineTo(-bleed - 1, H);
        ctx.clip();
      }
      showdown(win, u);
      ctx.restore();
    }
    if (Math.abs(u) < 240) {
      for (const [offset, w, c] of [
        [0, 156, navy],
        [-22, 23, mint],
        [113, 21, gold],
        [161, 8, white],
      ]) {
        const k = x + offset;
        poly(c, k, 0, k + w, 0, k + w - H * 0.32, H, k - H * 0.32, H);
      }
    }
  }
  function note(t, hz, dur, amp, type = "triangle", to = hz) {
    const a = ac,
      o = a.createOscillator(),
      g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.00001, t);
    g.gain.exponentialRampToValueAtTime(amp, t + 0.007);
    g.gain.exponentialRampToValueAtTime(0.00001, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function music() {
    unlock();
    if (!sound || !ac) return;
    const t = ac.currentTime;
    bus?.disconnect();
    bus = ac.createGain();
    bus.gain.value = Number($("#effects-level").value) / 100;
    bus.connect(ac.destination);
    if (mode === "champion") {
      [392, 494, 587, 784, 988, 1175, 1568].forEach((hz, j) => {
        note(t + j * 0.12, hz, 1.6, 0.125, "triangle");
        note(t + j * 0.12, hz / 2, 1.5, 0.08, "square");
      });
      return;
    }
    times.forEach((ms, j) => {
      const at = t + ms / 1000;
      note(at, 520 + 19 * j, 0.085, 0.058, "square", 460 + 21 * j);
      note(at, 116, 0.12, 0.145, "triangle", 62);
    });
    const lock = t + stop / 1000;
    for (let j = 0; j < 3; j++)
      note(lock + j * 0.075, [587, 740, 880][j], 0.48, 0.093, "square");
    note(lock + 0.55, 105, 0.45, 0.23, "sawtooth", 684);
    const hit = t + (switchAt + 400) / 1000;
    note(hit, 180, 0.68, 0.45, "sine", 37);
    [293.66, 440, 587, 740, 880, 1174.6].forEach((hz, j) => {
      note(hit + j * 0.07, hz, 0.9, 0.079, "square");
      note(hit + j * 0.07, hz / 2, 1.3, 0.1, "triangle");
    });
  }
  function actionLabel() {
    if (mode === "standings") return rankPage ? "Ranks 1–16" : "Ranks 17–32";
    if (mode === "result") return "START GAME";
    if (mode === "champion") return "SEASON BOARD";
    if (picking) return "START SEASON";
    if (champ) return "NEW SEASON";
    if (save) return "RESUME GAME";
    if (opponent >= 0) return s.retry ? "RETRY GAME" : "START GAME";
    return "DRAW OPPONENT";
  }
  function banner(t) {
    const w = mobile ? 410 : 480,
      y = H * 0.44 - 55 * max(0, 1 - t / 240) ** 2;
    ctx.save();
    ctx.globalAlpha = clamp((2350 - t) / 360);
    box(C - w / 2, y, w, 91, navy, gold, 3);
    trophy(C - w / 2 + 42, y + 46, 4);
    txt(milestone, C + 27, y + 30, 27, gold, "center", w - 110);
    txt(
      "WIN STREAK  " + s.streak + "   •   BEST  " + s.best,
      C + 27,
      y + 64,
      18,
      white,
    );
    ctx.restore();
  }
  function celebration(t) {
    const time = t - noticeTime;
    ctx.clearRect(0, 0, W, H);
    const rnd = seedStream(17);
    for (let j = 0; j < 155; j++) {
      const x = (rnd() * W + 20 * Math.sin(time * 0.002 + j)) % W,
        y = (rnd() * H + 0.001 * time * (60 + rnd() * 160)) % H;
      rect(
        x,
        y,
        3 + Math.abs(Math.sin(j + time / 100)) * 6,
        5,
        [gold, mint, red, white][j % 4],
      );
    }
    badge(ctx, C, 62, 122);
    txt(
      s.losses ? "SEASON " + number : "★  PERFECT SEASON  ★",
      C,
      124,
      25,
      mint,
    );
    txt(
      "BFL CHAMPIONS",
      C,
      184,
      mobile ? 48 : 65,
      gold,
      "center",
      W - 35,
      false,
      0.1,
    );
    const y = H * 0.51 + 100 * (1 - ease(time / 900));
    trophy(C - 6, y, 14);
    glint(C + 60, y - 102, 10 + Math.sin(time * 0.006) * 10);
    for (const d of [-1, 1])
      helmet(
        YOU,
        C + d * (mobile ? 169 : 242),
        y - 57,
        mobile ? 120 : 170,
        d === 1,
      );
    box(C - 210, H - 210, 420, 106, navy, gold);
    txt(teams[YOU].name, C, H - 174, 36, white, "center", 383);
    txt(
      roadLimit + " W    " + s.losses + " L     •     BEST STREAK  " + s.best,
      C,
      H - 130,
      23,
      mint,
    );
    action(C - 145, H - 80, 290, 53, "SEASON BOARD");
  }
  function drawOpponent() {
    if (!s || s !== season() || s.opponent || champ) return;
    const pool = roadTeams
      .map((_, i) => i)
      .filter((i) => i !== YOU && !beaten.includes(i));
    opponent = pool[pick(pool.length)];
    s.opponent = roadTeams[opponent];
    storeRecord(roadRecord());
    // Only the visual sequence is shuffled. The final pick is already saved.
    order = [];
    for (let j = 0; j < times.length - 1; j++) {
      const choices = pool.filter(
        (i) => i !== order.at(-1) && (j !== times.length - 2 || i !== opponent),
      );
      order.push(
        choices.length
          ? choices[pick(choices.length)]
          : (pool.find((i) => i !== opponent) ?? opponent),
      );
    }
    order.push(opponent);
    begin = performance.now();
    mode = "spin";
    fitMatchup();
    buttons();
    statusText.textContent = "Drawing opponent";
    music();
  }
  function actionClick() {
    if (mode === "standings") {
      if (mobile) {
        rankPage = 1 - rankPage;
        layout();
      }
      return;
    }
    if (mode === "spin" || !base) return;
    if (mode === "champion") return open(false);
    if (picking) return startSeason(YOU);
    if (champ) return open(false, true);
    if (opponent >= 0) return playRoad();
    drawOpponent();
  }
  // Extend the reveal beyond the board without stretching helmets or moving hit targets.
  function fitMatchup() {
    if (mode !== "spin" && mode !== "result") return;
    cv.classList.add("matchup");
    const scale = stage.getBoundingClientRect().width / W;
    if (!scale) return;
    bleed = max(0, Math.ceil((cv.getBoundingClientRect().width / scale - W) / 2));
    const width = 2 * (W + 2 * bleed);
    if (cv.width !== width) cv.width = width;
  }
  function layout() {
    mobile = narrow.matches;
    W = mobile ? 480 : 960;
    H = mobile ? 880 : 700;
    C = W / 2;
    bleed = 0;
    cv.classList.remove("matchup");
    stage.style.aspectRatio = W + " / " + H;
    cv.width = W * 2;
    cv.height = H * 2;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    if (mode === "standings") rankings(rankPage);
    else staticBoard();
    base = document.createElement("canvas");
    base.width = cv.width;
    base.height = cv.height;
    base.getContext("2d").drawImage(cv, 0, 0);
    fitMatchup();
    buttons();
    if (mode === "champion") controls(draw, C - 145, H - 80, 290, 53);
    cv.setAttribute(
      "aria-label",
      "Season " +
        number +
        ". " +
        teams[YOU].name +
        ". " +
        (picking
          ? "Choose a helmet with arrow keys."
          : beaten.length +
            " defeated." +
            (opponent >= 0 ? " Next up " + teams[opponent].name : "")),
    );
  }
  function loop(t) {
    if (!dialog.open) return;
    const ms = begin === null ? -1 : t - begin;
    if (ms >= done && mode === "spin") {
      mode = "result";
      buttons();
      statusText.textContent =
        teams[YOU].name +
        " versus " +
        teams[opponent].name +
        ". Scouting report. " +
        teams[opponent].coach.attack +
        " offense. " +
        teams[opponent].coach.coverage +
        " defense. " +
        teams[opponent].coach.tip;
      draw.focus({ preventScroll: true });
    }
    if (!document.hidden && !$("#roadPanel").open && !$("#office").open) paint(t, ms);
    frameId = requestAnimationFrame(loop);
  }
  function close() {
    cancelAnimationFrame(frameId);
    bus?.disconnect();
    bus = null;
    dialog.close();
    cv.remove();
    wins.replaceChildren();
    base = null;
  }
  async function open(celebrate = false, fresh = false) {
    cancelAnimationFrame(frameId);
    bus?.disconnect();
    bus = null;
    s = season();
    if (s && !fresh) {
      table = leagueTable(s);
      headline = leagueHeadline(s);
    }
    number = nextSeasonNumber();
    picking = !s || fresh;
    champ = !picking && s.wins.length === roadLimit;
    if (!picking) number = s.number;
    YOU =
      !s || (fresh && s.wins.length === roadLimit)
        ? selected[0]
        : roadIndex(s.team);
    beaten = picking ? [] : s.wins.map(roadIndex);
    opponent = picking ? -1 : roadIndex(s.opponent);
    save = roadCheckpoint(s);
    milestone =
      !picking && opponent < 0 && [8, 16, 24, 30].includes(beaten.length)
        ? roadLevels[roadTier(beaten.length)].toUpperCase() + " UNLOCKED"
        : "";
    mode = champ && celebrate ? "champion" : "board";
    begin = null;
    $("#roadStats").hidden = picking;
    $("#roadRestart").hidden = picking || champ;
    $("#roadHome span").textContent = fresh ? "Back" : "Home";
    statusText.textContent = save && !picking ? savedScore() : "";
    stage.prepend(cv);
    if (!dialog.open) dialog.showModal();
    if (celebrate && champ) music();
    await document.fonts.load("30px Anton");
    if (!dialog.open) return;
    cancelAnimationFrame(frameId);
    noticeTime = performance.now();
    layout();
    loop(noticeTime);
    draw.focus({ preventScroll: true });
  }
  function select(i) {
    if (!picking || i === YOU) return;
    YOU = i;
    layout();
    draw.setAttribute("aria-label", "Start season with " + teams[i].name);
  }
  cv.onclick = (e) => {
    if (!picking) return;
    const b = cv.getBoundingClientRect(),
      x = ((e.clientX - b.left) * W) / b.width,
      y = ((e.clientY - b.top) * H) / b.height;
    for (let i = 0; i < teams.length; i++) {
      const [l, t, w, h] = pos(i);
      if (x >= l && x < l + w && y >= t && y < t + h) select(i);
    }
  };
  dialog.addEventListener("keydown", (e) => {
    if (e.repeat && ["Enter", "Space", "KeyX"].includes(e.code)) {
      e.preventDefault();
      return;
    }
    if (e.code === "KeyX") {
      e.stopPropagation();
      e.preventDefault();
      if (wins.contains(e.target) || e.target === back || e.target === scoreBtn)
        e.target.click();
      else actionClick();
    }
    if (picking && e.code.startsWith("Arrow")) {
      e.preventDefault();
      const n = mobile ? 4 : 8;
      select(
        cityOrder[
          (teams[YOU].order +
            teams.length +
            { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[
              e.code
            ]) %
            teams.length
        ],
      );
    }
  });
  draw.onclick = actionClick;
  $("#roadOffice").onclick = () => {
    if (mode === "result" && opponent >= 0) openCoachOffice(opponent, YOU);
    else openCoachOffice(YOU, opponent);
  };
  back.setAttribute("aria-label", "Season board");
  scoreBtn.onclick = () => showLeagueScores(s, s.weeks.length - 1);
  back.onclick = () => {
    if (mode !== "board") return open();
    mode = "standings";
    rankPage = 0;
    statusText.textContent =
      "League standings • " + teams[YOU].name + " " + rowFor(YOU).record;
    layout();
  };
  $("#roadRestart").onclick = () => open(false, true);
  $("#roadHome").onclick = () => (picking && s ? open() : close());
  dialog.oncancel = (e) => {
    e.preventDefault();
    if (mode === "standings") open();
    else close();
  };
  // Redraw only on size changes. The artwork spans the entire dialog, even on ultrawide screens.
  let artSize = "";
  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    const size = width + "x" + height;
    if (!width || !height || size === artSize) return;
    if (base) fitMatchup();
    const art = stadiumCanvas(width, height, true);
    dialog.style.setProperty("--stadium", "url(" + art.toDataURL() + ")");
    artSize = size;
  }).observe(dialog);
  narrow.addEventListener("change", () => {
    if (dialog.open && base) layout();
  });
  return { open, close };
}
