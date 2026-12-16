export type CircuitMode = 'power_restoration' | 'gate_master' | 'circuit_escape' | 'energy_balance';

export type Dir = 0 | 1 | 2 | 3; // 0: Up, 1: Right, 2: Down, 3: Left

export type ConnectorKind = 'straight' | 'corner' | 'tee' | 'oneway';

export type GateKind = 'AND' | 'OR' | 'NOT' | 'XOR';

export interface CellSpec {
  id: number;
  kind: 'empty' | 'blocked' | 'source' | 'switch' | 'wire' | 'gate' | 'target';
  switchId?: 'A' | 'B';
  connector?: ConnectorKind;
  rotation?: Dir;
  locked?: boolean;
  gateKind?: GateKind;
  targetId?: string;
}

export interface CircuitLevelSpec {
  level: number;
  title: string;
  mode: CircuitMode;
  cols: number;
  rows: number;
  cells: CellSpec[];
  tray: Record<ConnectorKind, number>;
  initialSwitches: { A: boolean; B: boolean };
  maxMoves: number;
  hint: string;
  stages: number;
}

export const CIRCUIT_MODES: Array<{ id: CircuitMode; label: string; desc: string }> = [
  { id: 'power_restoration', label: 'Power Restore', desc: 'Route power to all destination cores.' },
  { id: 'gate_master', label: 'Gate Master', desc: 'Satisfy AND / OR / NOT / XOR logic gates.' },
  { id: 'circuit_escape', label: 'Circuit Escape', desc: 'Solve 2 linked stages to unlock the door.' },
  { id: 'energy_balance', label: 'Energy Balance', desc: 'Power multiple targets with limited parts.' },
];

const BASE_PORTS: Record<ConnectorKind, Dir[]> = {
  straight: [1, 3], // Left-Right
  corner: [0, 1], // Up-Right
  tee: [0, 1, 3], // Up-Right-Left
  oneway: [1, 3], // Accepts Left (3), emits Right (1) when rotated
};

export const getOpenPorts = (kind: ConnectorKind, rot: Dir = 0): Dir[] =>
  BASE_PORTS[kind].map(d => ((d + rot) % 4) as Dir);

export const OPPOSITE_DIR: Record<Dir, Dir> = { 0: 2, 1: 3, 2: 0, 3: 1 };

const DELTA: Record<Dir, [number, number]> = {
  0: [-1, 0],
  1: [0, 1],
  2: [1, 0],
  3: [0, -1],
};

export interface SimulationResult {
  energizedCells: Set<number>;
  gateStates: Record<number, { inputs: boolean[]; output: boolean }>;
  targetsPowered: string[];
  allTargetsPowered: boolean;
  diagnostic: string;
}

export const simulateCircuit = (
  cells: CellSpec[],
  switches: { A: boolean; B: boolean },
  cols: number,
  rows: number,
): SimulationResult => {
  const energized = new Set<number>();
  const gateStates: Record<number, { inputs: boolean[]; output: boolean }> = {};

  const getPortsForCell = (cell: CellSpec): Dir[] => {
    if (cell.kind === 'source' || cell.kind === 'switch' || cell.kind === 'target' || cell.kind === 'gate') {
      return [0, 1, 2, 3];
    }
    if (cell.kind === 'wire' && cell.connector) {
      return getOpenPorts(cell.connector, cell.rotation || 0);
    }
    return [];
  };

  const canEmitDir = (cell: CellSpec, dir: Dir): boolean => {
    if (cell.kind === 'wire' && cell.connector === 'oneway') {
      const emitDir = ((1 + (cell.rotation || 0)) % 4) as Dir;
      return dir === emitDir;
    }
    return getPortsForCell(cell).includes(dir);
  };

  const canAcceptDir = (cell: CellSpec, fromDir: Dir): boolean => {
    if (cell.kind === 'wire' && cell.connector === 'oneway') {
      const inDir = ((3 + (cell.rotation || 0)) % 4) as Dir;
      return fromDir === inDir;
    }
    return getPortsForCell(cell).includes(fromDir);
  };

  // Iterative propagation (handles wires + logic gates cleanly)
  for (let pass = 0; pass < 12; pass++) {
    let changed = false;

    for (const cell of cells) {
      if (cell.kind === 'source') {
        if (!energized.has(cell.id)) {
          energized.add(cell.id);
          changed = true;
        }
      } else if (cell.kind === 'switch') {
        const on = cell.switchId === 'B' ? switches.B : switches.A;
        if (on && !energized.has(cell.id)) {
          energized.add(cell.id);
          changed = true;
        } else if (!on && energized.has(cell.id)) {
          energized.delete(cell.id);
          changed = true;
        }
      }
    }

    // BFS along wires from currently energized sources/switches/active gates
    const queue: number[] = [];
    for (const id of energized) {
      const c = cells[id];
      if (c && c.kind !== 'gate') queue.push(id);
      if (c && c.kind === 'gate' && gateStates[id]?.output) queue.push(id);
    }

    while (queue.length > 0) {
      const curId = queue.shift()!;
      const cur = cells[curId];
      if (!cur) continue;
      const r = Math.floor(curId / cols);
      const c = curId % cols;

      for (const dir of [0, 1, 2, 3] as Dir[]) {
        if (!canEmitDir(cur, dir)) continue;
        const [dr, dc] = DELTA[dir];
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const nId = nr * cols + nc;
        const neighbor = cells[nId];
        if (!neighbor || neighbor.kind === 'empty' || neighbor.kind === 'blocked') continue;
        if (!canAcceptDir(neighbor, OPPOSITE_DIR[dir])) continue;

        if (neighbor.kind === 'wire' || neighbor.kind === 'target') {
          if (!energized.has(nId)) {
            energized.add(nId);
            queue.push(nId);
            changed = true;
          }
        }
      }
    }

    // Evaluate all logic gates based on connected energized neighbors
    for (const cell of cells) {
      if (cell.kind !== 'gate' || !cell.gateKind) continue;
      const r = Math.floor(cell.id / cols);
      const c = cell.id % cols;
      const incomingSignals: boolean[] = [];

      for (const dir of [0, 1, 2, 3] as Dir[]) {
        const [dr, dc] = DELTA[dir];
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const nId = nr * cols + nc;
        const neighbor = cells[nId];
        if (!neighbor || neighbor.kind === 'empty' || neighbor.kind === 'blocked' || neighbor.kind === 'target') continue;
        if (canEmitDir(neighbor, OPPOSITE_DIR[dir])) {
          const sig =
            neighbor.kind === 'gate'
              ? Boolean(gateStates[nId]?.output)
              : energized.has(nId);
          incomingSignals.push(sig);
        }
      }

      const a = incomingSignals[0] ?? false;
      const b = incomingSignals[1] ?? false;
      let out = false;
      if (cell.gateKind === 'AND') out = incomingSignals.length >= 2 && a && b;
      if (cell.gateKind === 'OR') out = incomingSignals.some(Boolean);
      if (cell.gateKind === 'NOT') out = !a;
      if (cell.gateKind === 'XOR') out = incomingSignals.length >= 2 && a !== b;

      const prevOut = gateStates[cell.id]?.output;
      gateStates[cell.id] = { inputs: incomingSignals, output: out };
      if (out) {
        if (!energized.has(cell.id)) changed = true;
        energized.add(cell.id);
      } else if (energized.has(cell.id)) {
        energized.delete(cell.id);
        changed = true;
      }
      if (prevOut !== out) changed = true;
    }

    if (!changed) break;
  }

  const allTargets = cells.filter(c => c.kind === 'target');
  const targetsPowered = allTargets.filter(t => energized.has(t.id)).map(t => t.targetId || 'OUT');
  const allTargetsPowered = allTargets.length > 0 && targetsPowered.length === allTargets.length;

  let diagnostic = 'Route power from the source to every destination core.';
  if (allTargetsPowered) {
    diagnostic = 'All destination cores energized! Logic circuit verified.';
  } else {
    const failedGate = cells.find(c => c.kind === 'gate' && !gateStates[c.id]?.output);
    if (failedGate) {
      const st = gateStates[failedGate.id];
      if (failedGate.gateKind === 'AND') {
        diagnostic = `AND gate requires 2 active inputs (currently ${st?.inputs.filter(Boolean).length || 0}).`;
      } else if (failedGate.gateKind === 'XOR') {
        diagnostic = 'XOR gate requires exactly 1 active input and 1 inactive input.';
      } else if (failedGate.gateKind === 'NOT') {
        diagnostic = 'NOT gate only emits power when its input is OFF (0).';
      } else {
        diagnostic = 'OR gate needs at least 1 active input.';
      }
    } else if (targetsPowered.length > 0) {
      diagnostic = `${targetsPowered.length}/${allTargets.length} destinations powered. Complete remaining path.`;
    } else {
      diagnostic = 'Destination unpowered. Check wire rotations and switch states.';
    }
  }

  return { energizedCells: energized, gateStates, targetsPowered, allTargetsPowered, diagnostic };
};

export const getCircuitLevel = (level: number, mode: CircuitMode, stage = 1): CircuitLevelSpec => {
  const cols = 4;
  const rows = 3;
  const emptyGrid = (): CellSpec[] =>
    Array.from({ length: cols * rows }, (_, id) => ({ id, kind: 'empty' as const }));

  const cells = emptyGrid();
  const variant = (level + stage) % 4;

  if (mode === 'gate_master' || (mode === 'circuit_escape' && stage === 2)) {
    // 4x3 with Switch A at (0,0), Switch B at (2,0), Gate at (1,1), Target at (1,3)
    const gateType: GateKind =
      variant === 0 ? 'AND' : variant === 1 ? 'XOR' : variant === 2 ? 'OR' : 'NOT';

    cells[0] = { id: 0, kind: 'switch', switchId: 'A', locked: true };
    cells[8] = { id: 8, kind: 'switch', switchId: 'B', locked: true };
    cells[1] = { id: 1, kind: 'wire', connector: 'corner', rotation: 2, locked: true }; // Right->Down? Wait: corner rot 2 = [2,3] Down-Left! Connects Left(0) to Down(5)
    cells[9] = { id: 9, kind: 'wire', connector: 'corner', rotation: 3, locked: true }; // corner rot 3 = [3,0] Left-Up! Connects Left(8) to Up(5)
    cells[5] = { id: 5, kind: 'gate', gateKind: gateType, locked: true };
    cells[6] = { id: 6, kind: 'wire', connector: 'straight', rotation: 0, locked: false }; // Player needs to rotate from vertical/placed or place!
    cells[7] = { id: 7, kind: 'target', targetId: 'CORE', locked: true };

    // On higher levels, leave slot 6 empty so player drags/places a straight or one-way connector
    const needPlace = level >= 6;
    if (needPlace) {
      cells[6] = { id: 6, kind: 'empty' };
    } else {
      cells[6] = { id: 6, kind: 'wire', connector: 'straight', rotation: 1, locked: false };
    }

    if (level >= 12) {
      cells[4] = { id: 4, kind: 'blocked', locked: true };
    }

    return {
      level,
      title: `${gateType} Logic Calibration`,
      mode,
      cols,
      rows,
      cells,
      tray: {
        straight: needPlace ? 1 : 0,
        corner: level >= 15 ? 1 : 0,
        tee: 0,
        oneway: 0,
      },
      initialSwitches: { A: gateType === 'NOT', B: gateType === 'XOR' },
      maxMoves: 6,
      hint:
        gateType === 'AND'
          ? 'Turn BOTH Switch A and Switch B ON, and align the right-side wire horizontally.'
          : gateType === 'XOR'
            ? 'Make Switch A and Switch B OPPOSITE (one ON, one OFF) and connect the output.'
            : gateType === 'NOT'
              ? 'Keep Switch A and B OFF so the NOT gate outputs 1!'
              : 'Turn at least ONE switch ON and complete the output wire.',
      stages: mode === 'circuit_escape' ? 2 : 1,
    };
  }

  if (mode === 'energy_balance') {
    // 1 Source at (1,0)=4 splitting via T-junction at (1,1)=5 to Target 1 (0,3)=3 and Target 2 (2,3)=11
    cells[4] = { id: 4, kind: 'source', locked: true };
    cells[5] = { id: 5, kind: 'empty' }; // Place T-junction
    cells[1] = { id: 1, kind: 'wire', connector: 'corner', rotation: 1, locked: false }; // Needs to be Down-Right (rot 1 = [1,2])
    cells[2] = { id: 2, kind: 'wire', connector: 'straight', rotation: 1, locked: false }; // Needs rot 0
    cells[3] = { id: 3, kind: 'target', targetId: 'OUT-1', locked: true };
    cells[9] = { id: 9, kind: 'wire', connector: 'corner', rotation: 0, locked: true }; // Up-Right [0,1]
    cells[10] = { id: 10, kind: 'empty' }; // Place straight
    cells[11] = { id: 11, kind: 'target', targetId: 'OUT-2', locked: true };
    cells[6] = { id: 6, kind: 'blocked', locked: true };

    return {
      level,
      title: 'Dual-Core Energy Balance',
      mode,
      cols,
      rows,
      cells,
      tray: { straight: 1, corner: 0, tee: 1, oneway: 0 },
      initialSwitches: { A: true, B: false },
      maxMoves: 8,
      hint: 'Place the T-Junction at row 2 col 2 (cell 6), a Straight wire at row 3 col 3, and rotate top wires to connect both targets.',
      stages: 1,
    };
  }

  // Power Restoration & Circuit Escape Stage 1
  cells[0] = { id: 0, kind: 'source', locked: true };
  cells[1] = { id: 1, kind: 'wire', connector: 'straight', rotation: 1, locked: false }; // rotate to 0
  cells[2] = { id: 2, kind: 'wire', connector: 'corner', rotation: 0, locked: false }; // rotate to 2 (Down-Left)
  cells[6] = { id: 6, kind: 'empty' }; // place straight or oneway
  cells[10] = { id: 10, kind: 'wire', connector: 'corner', rotation: 2, locked: false }; // rotate to 0 (Up-Right)
  cells[11] = { id: 11, kind: 'target', targetId: 'MAIN', locked: true };
  cells[5] = { id: 5, kind: 'blocked', locked: true };
  cells[9] = { id: 9, kind: 'blocked', locked: true };

  return {
    level,
    title: mode === 'circuit_escape' ? 'Escape Stage 01 // Conduit' : `Power Conduit L${level}`,
    mode,
    cols,
    rows,
    cells,
    tray: {
      straight: level % 2 === 0 ? 0 : 1,
      corner: 0,
      tee: 0,
      oneway: level % 2 === 0 ? 1 : 0,
    },
    initialSwitches: { A: true, B: false },
    maxMoves: 8,
    hint: 'Rotate cell 2 horizontally, cell 3 to point Left+Down, place the connector at cell 7 (rotated vertically), and point cell 11 Up+Right.',
    stages: mode === 'circuit_escape' ? 2 : 1,
  };
};
