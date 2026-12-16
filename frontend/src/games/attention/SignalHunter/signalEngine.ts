export type SignalMode =
  | 'target_tracker'
  | 'multiple_targets'
  | 'signal_detection'
  | 'position_recall'
  | 'color_conflict'
  | 'signal_survival';

export const SIGNAL_MODES: Array<{ id: SignalMode; label: string }> = [
  { id: 'target_tracker', label: 'Tracker' },
  { id: 'multiple_targets', label: 'Multi-Target' },
  { id: 'signal_detection', label: 'Detection' },
  { id: 'position_recall', label: 'Stealth' },
  { id: 'color_conflict', label: 'Color Rule' },
  { id: 'signal_survival', label: 'Survival' },
];

export interface SignalLevelConfig {
  level: number;
  objectCount: number;
  targetCount: number;
  moveSteps: number;
  stepMs: number;
  stealthEnd: boolean;
}

export const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const getSignalLevelConfig = (
  level: number,
  mode: SignalMode,
  wave = 1,
): SignalLevelConfig => {
  const effective = mode === 'signal_survival' ? Math.min(30, wave * 3) : Math.max(1, Math.min(30, level));
  const objectCount = Math.min(9, 4 + Math.floor((effective - 1) / 5));
  const targetCount =
    mode === 'multiple_targets'
      ? Math.min(3, 2 + Math.floor(effective / 15))
      : mode === 'signal_survival' && wave >= 3
        ? 2
        : 1;
  const moveSteps = Math.min(8, 4 + Math.floor(effective / 6));
  const stepMs = Math.max(460, 740 - effective * 9);
  const stealthEnd = mode === 'position_recall' || (effective >= 14 && effective % 3 === 0);

  return {
    level: effective,
    objectCount,
    targetCount,
    moveSteps,
    stepMs,
    stealthEnd,
  };
};

export interface Point2D {
  x: number;
  y: number;
}

export const generateTrackWaypoints = (
  cfg: SignalLevelConfig,
  seed: number,
  fieldW = 260,
  fieldH = 190,
): {
  targetIndices: number[];
  paths: Point2D[][];
} => {
  const rng = mulberry32(seed);
  const indices = Array.from({ length: cfg.objectCount }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const targetIndices = indices.slice(0, cfg.targetCount);

  const paths: Point2D[][] = Array.from({ length: cfg.objectCount }, (_, idx) => {
    const startCol = idx % 3;
    const startRow = Math.floor(idx / 3);
    const pts: Point2D[] = [
      {
        x: 16 + startCol * 90 + Math.floor(rng() * 18),
        y: 12 + startRow * 64 + Math.floor(rng() * 14),
      },
    ];
    for (let s = 0; s < cfg.moveSteps; s++) {
      pts.push({
        x: 10 + Math.floor(rng() * (fieldW - 30)),
        y: 10 + Math.floor(rng() * (fieldH - 30)),
      });
    }
    return pts;
  });

  return { targetIndices, paths };
};
