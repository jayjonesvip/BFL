// Offensive preferences index the eight cards on each page. Defensive preferences use coverage IDs.
// Repeated entries add weight without removing any other call.
const offense = {
    Balanced: [0.51, 0, [], []],
    "Quick passes": [0.62, -0.6, [7, 3], [1, 1, 5, 0]],
    "Power running": [0.35, 0, [1, 1, 2, 3], [3, 2]],
    "Vertical passing": [0.65, 0.72, [7, 4], [7, 6, 2, 7]],
    "Ball control": [0.39, -0.5, [0, 2, 5], [1, 5, 4]],
    "West Coast": [0.64, -0.45, [4, 6], [5, 0, 4, 1]],
    "Ground and pound": [0.27, 0, [0, 1, 1, 2], [3, 5]],
    "Inside runs": [0.31, 0, [0, 0, 1, 7], [2, 3]],
    "Air assault": [0.74, 0.65, [7, 5], [7, 6, 3, 7]],
    "Outside runs": [0.34, 0, [4, 6, 4, 6, 2], [0, 5]],
    "Spread offense": [0.61, 0.1, [7, 4, 6], [4, 4, 1, 5, 6]],
    "High risk": [0.6, 0.55, [3, 5, 6], [7, 3, 6]],
  },
  defense = {
    Disciplined: [0, [1, 12, 6], [3, 5, 0]],
    "Cover 2": [3, [1, 11], [5, 5, 2]],
    "Edge pressure": [0, [15, 6], [9, 7]],
    "Man coverage": [2, [1, 1, 10], [0, 0, 7]],
    "Cover 3": [3, [1, 6], [3, 3, 8]],
    "Zone coverage": [4, [11, 12], [5, 3, 8, 2]],
    "Blitz heavy": [0, [15, 15, 13], [7, 7, 9]],
    "Run stuffing": [-6, [10, 14, 13], [0, 9]],
    "Disguised pressure": [0, [15, 10], [9, 9, 2]],
    "Edge contain": [-3, [6, 6, 11], [3, 8]],
    "Bend but don't break": [4, [1, 12], [4, 3, 5]],
    "Deep coverage": [6, [6, 1], [4, 4, 8]],
  },
  profiles = {
    HFD: ["Balanced", "Disciplined", "Watch for the run on second and short."],
    ALB: ["Quick passes", "Cover 2", "Jump the short routes on first down."],
    ROC: [
      "Power running",
      "Edge pressure",
      "Plug the middle before chasing outside.",
    ],
    SYR: [
      "Vertical passing",
      "Man coverage",
      "Keep a safety over the fastest receiver.",
    ],
    PVD: ["Ball control", "Cover 3", "Expect short throws across the middle."],
    PWM: ["West Coast", "Zone coverage", "Cover the flats on early downs."],
    SCR: [
      "Ground and pound",
      "Blitz heavy",
      "Throw quickly when the linebackers creep up.",
    ],
    ALL: [
      "Inside runs",
      "Run stuffing",
      "Try a deep shot against their heavy front.",
    ],
    AKR: [
      "Ground and pound",
      "Run stuffing",
      "Stack the middle on early downs.",
    ],
    DAY: ["Air assault", "Cover 3", "Protect the deep middle on first down."],
    TOL: [
      "Quick passes",
      "Disguised pressure",
      "Look for a dropping lineman before throwing.",
    ],
    GRR: ["Outside runs", "Edge contain", "Force the sweeps back inside."],
    FWA: [
      "Balanced",
      "Man coverage",
      "Use crossing routes to shake their corners.",
    ],
    MAD: [
      "Power running",
      "Zone coverage",
      "Expect a downhill run on short yardage.",
    ],
    DSM: [
      "Inside runs",
      "Disciplined",
      "Bounce runs outside when the gaps close.",
    ],
    BRN: [
      "Ball control",
      "Bend but don't break",
      "Take the short throws they give you.",
    ],
    AUS: [
      "Spread offense",
      "Man coverage",
      "Watch for quick throws to the slot.",
    ],
    BHM: [
      "Power running",
      "Blitz heavy",
      "Be ready for pressure on early downs.",
    ],
    MEM: ["West Coast", "Cover 2", "Guard the short middle on third down."],
    LOU: ["Outside runs", "Run stuffing", "Set the edge against the sweep."],
    KNX: [
      "Balanced",
      "Disguised pressure",
      "Check the flats before throwing a screen.",
    ],
    CHS: [
      "Spread offense",
      "Cover 3",
      "Look for space underneath the deep thirds.",
    ],
    SAV: [
      "Ball control",
      "Edge contain",
      "Attack the middle when they spread out.",
    ],
    LIT: [
      "Ground and pound",
      "Disciplined",
      "Expect another run after a short gain.",
    ],
    BOI: ["Outside runs", "Cover 2", "Keep a linebacker free for the sweep."],
    RNO: [
      "High risk",
      "Disguised pressure",
      "Stay ready for fourth-down attempts.",
    ],
    SPO: [
      "West Coast",
      "Edge pressure",
      "Keep a quick outlet against the blitz.",
    ],
    FRE: [
      "Quick passes",
      "Man coverage",
      "Crowd the receivers on short yardage.",
    ],
    TUC: ["Air assault", "Blitz heavy", "Watch for deep shots on early downs."],
    ABQ: [
      "Spread offense",
      "Zone coverage",
      "Cover the flats before chasing deep routes.",
    ],
    COS: [
      "Vertical passing",
      "Deep coverage",
      "Stay over the top on long yardage.",
    ],
    SLC: [
      "Balanced",
      "Deep coverage",
      "Take the underneath routes against deep zones.",
    ],
  };

module.exports = (code) => {
  const [attack, coverage, tip] = profiles[code];
  const [passRate, depth, runs, passes] = offense[attack];
  const [readBias, fronts, shells] = defense[coverage];
  return {
    attack,
    coverage,
    tip,
    passRate,
    depth,
    runs,
    passes,
    readBias,
    fronts,
    shells,
    gamble: code === "RNO",
  };
};
