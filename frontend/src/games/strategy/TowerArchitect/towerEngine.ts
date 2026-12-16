export type TowerMode =
  | 'tower_of_moves'
  | 'balance_master'
  | 'bridge_builder'
  | 'resource_planner'
  | 'minimum_path'
  | 'structure_rescue';

export const TOWER_MODES: Array<{ id: TowerMode; label: string }> = [
  { id: 'tower_of_moves', label: 'Tower Moves' },
  { id: 'balance_master', label: 'Balance' },
  { id: 'bridge_builder', label: 'Bridge' },
  { id: 'resource_planner', label: 'Resources' },
  { id: 'minimum_path', label: 'Min Path' },
  { id: 'structure_rescue', label: 'Rescue' },
];

export interface TowerPuzzleSpec {
  mode: TowerMode;
  level: number;
  title: string;
  hint: string;
  // Tower of Moves
  diskCount: number;
  optimalMoves: number;
  targetTowerIdx: number;
  // Balance Master (positions: -2, -1, +1, +2)
  availableWeights: number[];
  requiredPlaced: number;
  // Bridge Builder (4 spans with load requirements)
  spanLoads: number[];
  materialStock: { steel: number; truss: number; cable: number };
  // Resource Planner
  budget: number;
  zoneDemands: number[];
  // Minimum Path
  optimalBudget: number;
  // Structure Rescue
  rescueTarget: string[];
  rescueLockedIdx: number;
}

export const computeBeamTorque = (slots: Array<number | null>): {
  leftTorque: number;
  rightTorque: number;
  netTorque: number;
  placedCount: number;
  isBalanced: boolean;
} => {
  // Slots correspond to positions [-2, -1, +1, +2]
  const positions = [-2, -1, 1, 2];
  let leftTorque = 0;
  let rightTorque = 0;
  let placedCount = 0;

  slots.forEach((w, idx) => {
    if (typeof w === 'number' && w > 0) {
      placedCount += 1;
      const pos = positions[idx];
      if (pos < 0) leftTorque += w * Math.abs(pos);
      else rightTorque += w * pos;
    }
  });

  const netTorque = rightTorque - leftTorque;
  return {
    leftTorque,
    rightTorque,
    netTorque,
    placedCount,
    isBalanced: placedCount > 0 && netTorque === 0,
  };
};

export const validateTowerMove = (
  towers: number[][],
  fromIdx: number,
  toIdx: number,
): { valid: boolean; reason?: string } => {
  if (fromIdx === toIdx) return { valid: false, reason: 'Select a different destination tower.' };
  const src = towers[fromIdx];
  const dst = towers[toIdx];
  if (!src || src.length === 0) return { valid: false, reason: 'Source tower is empty.' };
  const movingDisk = src[src.length - 1];
  const topDst = dst[dst.length - 1];
  if (topDst !== undefined && movingDisk > topDst) {
    return { valid: false, reason: `Block ${movingDisk} cannot rest atop smaller Block ${topDst}.` };
  }
  return { valid: true };
};

export const getTowerPuzzle = (level: number, mode: TowerMode): TowerPuzzleSpec => {
  const clamped = Math.max(1, Math.min(30, level));
  const diskCount = clamped <= 8 ? 3 : clamped <= 20 ? 4 : 5;
  const optimalMoves = Math.pow(2, diskCount) - 1;
  const targetTowerIdx = clamped % 5 === 0 ? 1 : 2; // Every 5th level targets middle Tower B!

  const d1 = 3 + (clamped % 3);
  const d2 = 4 + ((clamped + 1) % 3);
  const d3 = 3 + ((clamped + 2) % 3);

  return {
    mode,
    level: clamped,
    title:
      mode === 'tower_of_moves'
        ? `Tower Transfer (${diskCount} Blocks)`
        : mode === 'balance_master'
          ? 'Static Equilibrium Beam'
          : mode === 'bridge_builder'
            ? 'Load-Bearing Span'
            : mode === 'resource_planner'
              ? 'Allocation Matrix'
              : mode === 'minimum_path'
                ? 'Optimal Transit Graph'
                : 'Damaged Spire Rescue',
    hint:
      mode === 'tower_of_moves'
        ? `Target is Tower ${['A', 'B', 'C'][targetTowerIdx]}. Optimal is ${optimalMoves} moves.`
        : mode === 'balance_master'
          ? 'Torque = Weight × Distance. Example: 2kg at pos -2 balances 4kg at pos +1 (4 = 4).'
          : mode === 'bridge_builder'
            ? 'Place Steel (cap 3) on heavy 3-load spans and Truss (cap 2) or Cable (cap 1) on lighter spans.'
            : mode === 'resource_planner'
              ? `Allocate exact zone demands: ${d1} / ${d2} / ${d3}.`
              : mode === 'minimum_path'
                ? 'Optimal route: S -> A (2) -> C (3) -> SUMMIT (4) = 9 energy.'
                : 'Slot the matching structural blocks into the upper tiers above the locked base.',
    diskCount,
    optimalMoves,
    targetTowerIdx,
    availableWeights: clamped >= 10 ? [1, 2, 3, 4] : [1, 2, 2, 4],
    requiredPlaced: clamped >= 12 ? 3 : 2,
    spanLoads: clamped >= 10 ? [2, 3, 3, 1] : [1, 3, 2, 1],
    materialStock: clamped >= 10 ? { steel: 2, truss: 1, cable: 1 } : { steel: 1, truss: 2, cable: 2 },
    budget: d1 + d2 + d3,
    zoneDemands: [d1, d2, d3],
    optimalBudget: 9,
    rescueTarget: ['BASE', 'CORE', 'SPIRE'],
    rescueLockedIdx: 0,
  };
};
