// A separate read-only view. Browsing a club never changes the game selection.
function openCoachOffice(index, opponent) {
  const dialog = $("#office"),
    city = $("#officeCity"),
    body = $("#officeBody");
  const order = teams
    .map((_, i) => i)
    .sort((a, b) => teams[a].city.localeCompare(teams[b].city));
  const tabs = dialog.querySelectorAll("[data-office]");
  const labels = [
    "Pass preference",
    "Deep passing",
    "QB scrambling",
    "Power running",
    "Blitzing",
    "Aggressiveness",
    "Fourth-down risk",
    "Clock management",
    "Adaptability",
  ];
  const groups = [
    ["Offense", positions],
    ["Defense", defensiveSlots],
    ["Specialists", [28, 29]],
    [
      "Reserves",
      teams[index].players
        .map((_, n) => n)
        .filter(
          (n) =>
            n < 28 && !positions.includes(n) && !defensiveSlots.includes(n),
        ),
    ],
  ];
  let view = "coach",
    team,
    group = 0,
    slot = 0,
    sort = "rank",
    reverse = false;
  const fmt = (n) => n.toFixed(1);
  const crest = (i) =>
    '<img class="oLid" alt="" src="' + helmetArt(i).toDataURL() + '">';
  function bar(label, n, max) {
    return (
      '<div class="oBar"><span>' +
      label +
      '</span><i><em style="width:' +
      (100 * n) / max +
      '%"></em></i><b>' +
      n +
      "</b></div>"
    );
  }
  function matchup() {
    const picker = body.querySelector(".oOpponent");
    if (!teams[opponent] || index === opponent)
      opponent = order.find((i) => i !== index);
    picker.replaceChildren(
      ...order
        .filter((i) => i !== index)
        .map((i) => new Option(teams[i].city, i)),
    );
    picker.value = String(opponent);
    function update() {
      opponent = +picker.value;
      const [home, away] = team.power.opponents[teams[opponent].abbr];
      body.querySelector(".oOdds").textContent =
        team.abbr + " at home " + fmt(home) + "%   /   Away " + fmt(away) + "%";
    }
    picker.onchange = update;
    update();
  }
  function coach() {
    const c = team.coach,
      i = c.portrait,
      r = team.power;
    body.innerHTML = `
      <div class="oGrid"><article>
        <div class="oBio">
          <div class="oPhoto" role="img" aria-label="${c.name}"><span class="atlas${i >> 4}" style="background-position:${((i % 4) * 100) / 3}% ${(((i >> 2) % 4) * 100) / 3}%"></span></div>
          <div>${crest(index)}<small>Head coach</small><h3>${c.name}</h3><strong>${c.archetype}</strong></div>
        </div>
        <div class="oTeamStats"><span>Rank <b>#${r.rank}</b></span><span>OFF <b>${fmt(r.off)}</b></span><span>DEF <b>${fmt(r.def)}</b></span><span>OVR <b>${fmt(r.ovr)}</b></span></div>
        <section><small>${parkName(team)}</small><h3>${c.identity}</h3>
        <p>${c.note}</p><aside><small>How to beat ${team.city}</small>${c.counter}</aside></section>
        <div class="oVs">
          <label>Win projection vs.<select class="oOpponent" aria-label="Compare opponent"></select></label>
          <div class="oOdds" aria-live="polite"></div>
        </div>
      </article>
      <article><h4>Coaching tendencies <small>0–100</small></h4>
      <section class="oBars">${labels.map((name, n) => bar(name, c.tendencies[n], 100)).join("")}</section>
      <div class="oPair"><div><small>Offense</small>${c.attack}</div><div><small>Defense</small>${c.coverage}</div></div>
      <h4>Draft priorities</h4><ol>${c.priorities.map((p) => "<li>" + p + "</li>").join("")}</ol>
      <button class="oGo" data-show="roster">View roster &nbsp; ▶</button></article></div>`;
    matchup();
  }
  function seasonLines(p) {
    const s = season();
    if (s?.team !== team.abbr) return "";
    const line = s.players[p.num];
    if (!line) return "";
    const items = [];
    if (line.attempts)
      items.push(
        (line.completions || 0) + "/" + line.attempts + " passing",
        (line.passYards || 0) + " pass yds",
        (line.passTD || 0) + " pass TD",
      );
    if (line.carries)
      items.push(
        line.carries + " carries",
        (line.rushYards || 0) + " rush yds",
        (line.rushTD || 0) + " rush TD",
      );
    if (line.catches)
      items.push(
        line.catches + " catches",
        (line.recYards || 0) + " rec yds",
        (line.recTD || 0) + " rec TD",
      );
    for (const [k, label] of [
      ["picksThrown", "INT thrown"],
      ["tackles", "tackles"],
      ["sacks", "sacks"],
      ["interceptions", "INT"],
      ["fieldGoals", "FG"],
      ["extraPoints", "XP"],
    ]) {
      if (line[k]) items.push(line[k] + " " + label);
    }
    return items.length
      ? "<h4>Road to Glory <small>Season " +
          s.number +
          '</small></h4><p class="oSeason">' +
          items.join(" &nbsp;·&nbsp; ") +
          "</p>"
      : "";
  }
  function playerCard() {
    const p = team.players[slot],
      position = p.pos;
    const qb = position === "QB",
      kick = p.group === "Kick",
      defense = ["Front", "DB"].includes(p.group);
    const skills = [
      ["Top speed", p.ms],
      ["First step", p.rs],
      ["Acceleration", p.rp],
      ["Contact power", p.hp],
    ];
    if (qb)
      skills.unshift(
        ["Arm strength", p.v],
        ["Accuracy", p.ap],
        ["Ball control", p.w],
        ["Evasion", p.avoid],
      );
    else if (kick) skills.unshift(["Kick power", p.v], ["Control", p.w]);
    else if (defense) skills.unshift(["Interceptions", p.v]);
    else if (p.group === "Skill")
      skills.unshift(
        ["Hands", p.w],
        ["Ball security", p.v],
        ["Evasion", p.avoid],
      );
    const img = teamSprite(team, team.legacy === "DAL" ? 1 : 0, 42, p.num);
    return `<div class="oPlayer">
       <div class="oPlayerArt"><img src="${img.toDataURL()}" alt=""></div>
       <div><small>${team.abbr} &nbsp; / &nbsp; ${position} &nbsp; #${p.num}</small>
       <h3>${p.name}</h3><strong>${p.role}</strong></div>
       </div>
       <div class="oTeamStats"><span>OVR <b>${p.ovr}</b></span><span>Round <b>${Math.ceil(p.pick / 32)}</b></span><span>Pick <b>#${p.pick}</b></span></div>
       <h4>Player attributes <small>0–15</small></h4><section class="oBars">${skills.map(([name, n]) => bar(name, n, 15)).join("")}</section>
       ${seasonLines(p)}`;
  }
  function roster() {
    body.innerHTML = `<div class="oGroups">${groups.map(([name], n) => '<button data-group="' + n + '" aria-pressed="' + (group === n) + '">' + name + "</button>").join("")}</div>
      <div class="oGrid oRoster"><article class="oList"><h4>${team.city} <small>${groups[group][0]}</small></h4>
      ${groups[group][1]
        .map((n) => {
          const p = team.players[n];
          return `<button data-slot="${n}" aria-pressed="${n === slot}"><b>#${p.num}</b><em>${p.pos}</em><span>${p.name}</span><strong>${p.ovr}</strong>›</button>`;
        })
        .join("")}</article>
      <article class="oCard" aria-live="polite">${playerCard()}</article></div>`;
  }
  function ranking() {
    const rows = teams.map((t, i) => ({ i, city: t.city, ...t.power }));
    rows.sort(
      (a, b) =>
        (reverse ? -1 : 1) *
        (sort === "rank"
          ? a.rank - b.rank
          : sort === "city"
            ? a.city.localeCompare(b.city)
            : b[sort] - a[sort]),
    );
    body.innerHTML = `<article class="oRanks"><h4>League projections <small>8-on-8</small></h4>
      <p>Projected wins against all 31 opponents, home and away. Select a city to scout its coach.</p>
      <div class="oCols">${[
        ["rank", "#"],
        ["city", "Team"],
        ["off", "OFF"],
        ["def", "DEF"],
        ["ovr", "OVR"],
        ["win", "Win %"],
      ]
        .map(
          ([k, l]) =>
            '<button data-sort="' +
            k +
            '" aria-pressed="' +
            (sort === k) +
            '">' +
            l +
            "</button>",
        )
        .join("")}</div>
      ${rows
        .map(
          (
            r,
          ) => `<button class="oRow" data-team="${r.i}" aria-current="${r.i === index}"><b>${r.rank}</b>
      <span>${crest(r.i)}<span>${r.city}<small>${teams[r.i].coach.archetype}</small></span></span>
      <span>${fmt(r.off)}</span><span>${fmt(r.def)}</span><span>${fmt(r.ovr)}</span><strong>${fmt(r.win)}%</strong></button>`,
        )
        .join("")}</article>`;
  }
  function renderOffice() {
    team = teams[index];
    city.value = String(index);
    dialog.style.setProperty("--club", team.uniforms[0][2]);
    for (const tab of tabs)
      tab.setAttribute("aria-pressed", tab.dataset.office === view);
    if (view === "coach") coach();
    else if (view === "roster") roster();
    else ranking();
    body.scrollTop = 0;
  }
  function choose(i) {
    if (i === opponent) opponent = index;
    index = i;
    if (view === "rankings") view = "coach";
    renderOffice();
  }
  city.replaceChildren(
    ...order.map((i) => new Option(teams[i].city + ", " + teams[i].state, i)),
  );
  city.onchange = () => choose(+city.value);
  $("#officePrev").onclick = () =>
    choose(order[(order.indexOf(index) + order.length - 1) % order.length]);
  $("#officeNext").onclick = () =>
    choose(order[(order.indexOf(index) + 1) % order.length]);
  $("#officeClose").onclick = () => dialog.close();
  for (const tab of tabs)
    tab.onclick = () => {
      view = tab.dataset.office;
      renderOffice();
    };
  body.onclick = (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    const d = button.dataset;
    if (d.team != null) {
      choose(+d.team);
      city.focus();
      return;
    }
    if (d.slot != null) {
      slot = +d.slot;
      for (const b of body.querySelectorAll("[data-slot]"))
        b.setAttribute("aria-pressed", +b.dataset.slot === slot);
      const card = body.querySelector(".oCard");
      card.innerHTML = playerCard();
      if (matchMedia("(max-width:680px)").matches) body.scrollTop = 0;
      return;
    }
    if (d.sort) {
      reverse = sort === d.sort ? !reverse : false;
      sort = d.sort;
    }
    if (d.show) view = d.show;
    if (d.group != null) {
      group = +d.group;
      slot = groups[group][1][0];
    }
    renderOffice();
    if (d.show) dialog.querySelector('[data-office="roster"]').focus();
    else if (d.sort || d.group != null)
      body
        .querySelector(
          d.sort
            ? '[data-sort="' + sort + '"]'
            : '[data-group="' + group + '"]',
        )
        .focus({ preventScroll: true });
  };
  dialog
    .querySelector(".officeHead")
    .style.setProperty("--stadium", "url(" + $("#skyline").src + ")");
  renderOffice();
  dialog.showModal();
}
$("#officeBtn").onclick = () => {
  $("#quickSheet").close();
  openCoachOffice(
    mode === "list" ? menuCursor : selected[side],
    selected[1 - side],
  );
};
