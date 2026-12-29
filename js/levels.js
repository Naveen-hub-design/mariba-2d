// Marimba Archimedes — Level Definitions (Phase 14: Level 1 implemented)

export const LEVELS = [
  // LEVEL 1: Introductory two-node Archimedes stage — NO charged rails, NO active dampeners.
  {
    id: 1,
    name: "First Resonance",
    bpm: 84,
    target: 6,
    integrity: 3,
    gravitySlip: 0.055,
    hint: "Hold D / Right / Up (or drag up) to spin the brass screw-pump and lift water.",
    nodes: [
      {
        id: "src",
        type: "source",
        x: 340,
        y: 505,
        label: "Well",
        charged: false,
        toggleable: false,
        spawnInterval: 2.3,
      },
      {
        id: "cis1",
        type: "cistern",
        x: 920,
        y: 235,
        label: "Cistern",
        charged: false,
        toggleable: false,
        target: 6,
      },
    ],
    rails: [],
    pumps: [
      {
        id: "p1",
        fromNodeId: "src",
        toNodeId: "cis1",
        pitch: "C4",
        maxOmega: 8.5,
        minLiftOmega: 0.6,
        torquePower: 22,
        damping: 0.92,
        liftScale: 0.095,
      },
    ],
    dampeners: [], // Explicitly zero active dampeners on Level 1
  },
];
