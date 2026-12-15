function createLineups() {
  document.title = "BFL · Browser Football League";
  const panel = $("#lineup-panel"),
    list = $("#slots"),
    tabs = [$("#left-team"), $("#right-team")],
    defaults = teams.map((t) => t.players.slice());
  let current;
  function show(i) {
    current = i;
    const t = club(i);
    tabs.forEach((el, k) => {
      el.textContent = club(k).name;
      el.setAttribute("aria-pressed", String(k === i));
    });
    list.replaceChildren();
    $("#pool-size").textContent = t.pool.length + " players";
    t.players.forEach((player, j) => {
      const label = document.createElement("label"),
        select = document.createElement("select");
      const slot = BFL_DATA.slots[j];
      label.append(slot, select);
      select.setAttribute("aria-label", slot);
      for (const p of t.pool.filter((p) => p.group === player.group)) {
        let k = t.players.findIndex((a) => a.id === p.id);
        select.append(
          new Option(
            "#" +
              p.num +
              " · " +
              p.pos +
              " · " +
              p.ovr +
              " OVR" +
              (k >= 0 && k !== j ? " (" + BFL_DATA.slots[k] + ")" : ""),
            String(p.id),
          ),
        );
      }
      select.value = String(player.id);
      select.onchange = () => {
        const id = Number(select.value),
          k = t.players.findIndex((a) => a.id === id);
        if (k >= 0) t.players[k] = player;
        t.players[j] = t.pool.find((p) => p.id === id);
        let top = panel.scrollTop;
        show(i);
        panel.scrollTop = top;
        list.querySelectorAll("select")[j].focus({ preventScroll: true });
        tone("tap");
      };
      list.append(label);
    });
  }
  tabs.forEach(
    (el, k) =>
      (el.onclick = () => {
        show(k);
        panel.scrollTop = 0;
      }),
  );
  $("#reset-team").onclick = () => {
    club(current).players = defaults[selected[current]].slice();
    show(current);
    panel.scrollTop = 0;
  };
  $("#lineups").onclick = () => {
    held.clear();
    unlock();
    show(side);
    panel.showModal();
    panel.scrollTop = 0;
  };
  function close() {
    panel.close();
    held.clear();
    canvas.focus();
  }
  $("#lineup-close").onclick = close;
  panel.oncancel = (e) => {
    e.preventDefault();
    close();
  };
}
