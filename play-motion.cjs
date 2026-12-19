// Sample practice snaps at build time. Opening the playbook never runs a
// second simulation, touches the live game state or consumes its random seed.
module.exports = (BFL_DATA, engine) => {
  function tone() {}
  function capture() {
    selected = [24, 11];
    function snapFrames(defense, offense, defending) {
      let seed = 228;
      gameRandom = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      ticks = 0;
      held = new Set();
      newGame();
      drive(1, 400);
      g.calls = [defense, offense];
      lineup();
      while (g.age < g.snapAt - 1) step();
      const frames = [];
      for (let t = 0; t <= 180; t++) {
        if (t % 6 === 0) {
          const unit = defending ? defenders() : offPlayers();
          if (unit.length !== 8) throw Error("Invalid play diagram");
          frames.push(
            unit.map((a) => [Math.round(400 - a.x), Math.round(a.y - 80)]),
          );
        }
        step();
        if (mode !== "live" || g.off !== 1) break;
      }
      if (frames.length < 2) throw Error("Missing play motion");
      return frames;
    }
    const motion = Object.fromEntries(
      ["run", "pass"].map((page) => [
        page,
        [
          playSlots[page].map((id) => snapFrames(1, id, false)),
          defenseSlots[page].map((id) =>
            snapFrames(id, page === "run" ? 1 : 15, true),
          ),
        ],
      ]),
    );
    motion.trick = [trickPlays.map((_, i) => snapFrames(1, trickStart + i, false))];
    return motion;
  }
  return eval(engine + "\n(" + capture.toString() + ")()");
};
