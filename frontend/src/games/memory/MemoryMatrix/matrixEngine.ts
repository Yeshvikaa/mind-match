export type MatrixMode = 'classic' | 'sequence' | 'reverse' | 'moving' | 'survival';

export interface MatrixLevelConfig {
  level: number;
  title: string;
  gridSize: number;
  targetCount: number;
  distractorCount: number;
  memorizeMs: number;
  rotateAfterMemorize: boolean;
  waves: number;
  isBossLevel: boolean;
  multiColor: boolean;
}

export const MATRIX_MODES: Array<{ id: MatrixMode; label: string; desc: string }> = [
  { id: 'classic', label: 'Classic', desc: 'Reproduce the exact highlighted pattern.' },
  { id: 'sequence', label: 'Sequence', desc: 'Tap tiles in exact activation order.' },
  { id: 'reverse', label: 'Reverse', desc: 'Recall the sequence backward!' },
  { id: 'moving', label: 'Moving 90°', desc: 'Grid rotates 90° CW after hiding.' },
  { id: 'survival', label: 'Survival', desc: 'Endless escalating waves with 3 lives.' },
];

export const rotateIndexCW = (idx: number, gridSize: number): number => {
  const r = Math.floor(idx / gridSize);
  const c = idx % gridSize;
  return c * gridSize + (gridSize - 1 - r);
};

export const getMatrixLevelConfig = (level: number, mode: MatrixMode, survivalWave = 1): MatrixLevelConfig => {
  if (mode === 'survival') {
    const gridSize = survivalWave <= 2 ? 3 : survivalWave <= 5 ? 4 : 5;
    const targetCount = Math.min(gridSize * gridSize - 2, 3 + survivalWave);
    return {
      level,
      title: `Survival Wave ${survivalWave}`,
      gridSize,
      targetCount,
      distractorCount: survivalWave >= 4 ? 2 : 0,
      memorizeMs: Math.max(1100, 2100 - survivalWave * 110),
      rotateAfterMemorize: survivalWave >= 6 && survivalWave % 2 === 0,
      waves: 1,
      isBossLevel: false,
      multiColor: survivalWave >= 3,
    };
  }

  const clamped = Math.max(1, Math.min(30, level));
  const isBossLevel = clamped % 10 === 0;
  const gridSize = clamped <= 5 ? 3 : clamped <= 15 ? 4 : clamped <= 24 ? 5 : 6;
  const targetCount = Math.min(
    gridSize * gridSize - 3,
    3 + Math.floor((clamped - 1) / 3) + (isBossLevel ? 1 : 0),
  );
  const distractorCount = clamped >= 6 ? (clamped >= 18 ? 3 : 2) : 0;
  const rotateAfterMemorize = mode === 'moving' || (clamped >= 12 && clamped % 4 === 0);
  const waves = clamped >= 21 ? 2 : 1;
  const multiColor = clamped >= 8;
  const memorizeMs = Math.max(1150, 2400 - clamped * 38);

  const tierTitle =
    isBossLevel
      ? `Boss Chamber ${clamped}`
      : clamped <= 5
        ? 'Synapse Awakening'
        : clamped <= 10
          ? 'Distractor Field'
          : clamped <= 15
            ? 'Kinetic Rotation'
            : clamped <= 20
              ? 'Phantom Grid'
              : clamped <= 25
                ? 'Dual-Wave Recall'
                : 'Singularity Core';

  return {
    level: clamped,
    title: tierTitle,
    gridSize,
    targetCount,
    distractorCount,
    memorizeMs,
    rotateAfterMemorize,
    waves,
    isBossLevel,
    multiColor,
  };
};

export interface GeneratedMatrixRound {
  targets: number[];
  expectedOrder: number[];
  distractors: number[];
  tileColors: Record<number, string>;
}

const TILE_PALETTE = ['#0EA5E9', '#4F46E5', '#10B981', '#8B5CF6'];

export const generateMatrixRound = (cfg: MatrixLevelConfig, mode: MatrixMode): GeneratedMatrixRound => {
  const total = cfg.gridSize * cfg.gridSize;
  const indices = Array.from({ length: total }, (_, i) => i).sort(() => Math.random() - 0.5);

  const targets = indices.slice(0, cfg.targetCount);
  const distractors = indices.slice(cfg.targetCount, cfg.targetCount + cfg.distractorCount);

  const transformedTargets = cfg.rotateAfterMemorize
    ? targets.map(t => rotateIndexCW(t, cfg.gridSize))
    : [...targets];

  const expectedOrder =
    mode === 'reverse' ? [...transformedTargets].reverse() : transformedTargets;

  const tileColors: Record<number, string> = {};
  targets.forEach((t, i) => {
    tileColors[t] = cfg.multiColor ? TILE_PALETTE[i % TILE_PALETTE.length] : '#4F46E5';
    if (cfg.rotateAfterMemorize) {
      tileColors[rotateIndexCW(t, cfg.gridSize)] = tileColors[t];
    }
  });

  return {
    targets,
    expectedOrder,
    distractors,
    tileColors,
  };
};
