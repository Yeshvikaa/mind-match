export type CubeMode =
  | 'rotation_master'
  | 'hidden_face'
  | 'shape_reconstruction'
  | 'shadow_detective'
  | 'dimension_shift'
  | 'cube_memory';

export type CubeDir = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface CubeState {
  front: string;
  back: string;
  top: string;
  bottom: string;
  left: string;
  right: string;
}

export const CUBE_GLYPHS = ['🧠', '⚡', '🔮', '💎', '🌀', '🧬'];

export const CUBE_MODES: Array<{ id: CubeMode; label: string }> = [
  { id: 'rotation_master', label: 'Rotation' },
  { id: 'hidden_face', label: 'Hidden Face' },
  { id: 'shape_reconstruction', label: '3D Rebuild' },
  { id: 'shadow_detective', label: 'Shadow' },
  { id: 'dimension_shift', label: 'Dim Shift' },
  { id: 'cube_memory', label: 'Cube Memory' },
];

export const rotateCubeState = (c: CubeState, dir: CubeDir): CubeState => {
  if (dir === 'RIGHT') {
    return { ...c, front: c.left, right: c.front, back: c.right, left: c.back };
  }
  if (dir === 'LEFT') {
    return { ...c, front: c.right, left: c.front, back: c.left, right: c.back };
  }
  if (dir === 'UP') {
    return { ...c, front: c.bottom, top: c.front, back: c.top, bottom: c.back };
  }
  return { ...c, front: c.top, bottom: c.front, back: c.bottom, top: c.back };
};

export const createSeededCube = (level: number): CubeState => {
  const shift = level % CUBE_GLYPHS.length;
  const arr = [...CUBE_GLYPHS.slice(shift), ...CUBE_GLYPHS.slice(0, shift)];
  return {
    front: arr[0],
    back: arr[1],
    top: arr[2],
    bottom: arr[3],
    left: arr[4],
    right: arr[5],
  };
};

export interface CubePuzzle {
  mode: CubeMode;
  initialCube: CubeState;
  targetFront?: string;
  targetTop?: string;
  questionText: string;
  expectedAnswer?: string;
  explanation: string;
  // 3D Voxel reconstruction (2x2x2 = 8 voxels: bottom 0..3, top 4..7)
  targetVoxels?: number[];
  // Shadow Detective (3x3 top-down shadow of a 3D object + 3 candidate voxel sets)
  shadowGrid?: number[];
  shadowCandidates?: Array<{ label: string; footprint: number[]; isMatch: boolean }>;
  // Dimension shift steps
  shiftSteps?: CubeDir[];
  // Cube memory
  memorizeMs?: number;
}

export const buildCubePuzzle = (level: number, mode: CubeMode): CubePuzzle => {
  const initialCube = createSeededCube(level);

  if (mode === 'rotation_master') {
    const stepCount = level <= 5 ? 1 : level <= 15 ? 2 : 3;
    const dirs: CubeDir[] = ['RIGHT', 'UP', 'LEFT', 'DOWN'];
    let targetCube = { ...initialCube };
    const applied: CubeDir[] = [];
    for (let i = 0; i < stepCount; i++) {
      const d = dirs[(level + i * 2) % dirs.length];
      targetCube = rotateCubeState(targetCube, d);
      applied.push(d);
    }
    return {
      mode,
      initialCube,
      targetFront: targetCube.front,
      targetTop: targetCube.top,
      questionText: 'Rotate the 3D cube until FRONT and TOP match the target blueprint.',
      explanation: `Target achieved via ${applied.join(' → ')} rotation(s).`,
    };
  }

  if (mode === 'hidden_face') {
    const faceChoice = level % 3;
    const targetFace = faceChoice === 0 ? 'BACK' : faceChoice === 1 ? 'BOTTOM' : 'LEFT';
    const oppositeName = faceChoice === 0 ? 'FRONT' : faceChoice === 1 ? 'TOP' : 'RIGHT';
    const ans =
      faceChoice === 0 ? initialCube.back : faceChoice === 1 ? initialCube.bottom : initialCube.left;
    return {
      mode,
      initialCube,
      questionText: `Inspect the 3D cube. Which glyph is on the hidden ${targetFace} face (opposite ${oppositeName})?`,
      expectedAnswer: ans,
      explanation: `${targetFace} sits directly opposite ${oppositeName} on the 3D cube.`,
    };
  }

  if (mode === 'shape_reconstruction') {
    // 2x2x2 voxel cube (bottom layer 0..3, top layer 4..7)
    const patterns = [
      [1, 1, 1, 0, 1, 0, 0, 0], // L-tower
      [1, 1, 0, 1, 0, 1, 0, 0], // Stepped corner
      [1, 1, 1, 1, 1, 0, 0, 1], // Twin pillars
      [1, 0, 1, 1, 1, 0, 1, 0], // Diagonal ridge
    ];
    const targetVoxels = patterns[level % patterns.length];
    return {
      mode,
      initialCube,
      targetVoxels,
      questionText: 'Toggle Bottom & Top layer blocks to reconstruct the 3D voxel structure.',
      explanation: 'All 8 voxel coordinates match the target 3D blueprint.',
    };
  }

  if (mode === 'shadow_detective') {
    const shadows = [
      {
        shadow: [1, 1, 0, 1, 0, 0, 0, 0, 0],
        candidates: [
          { label: 'L-Prism', footprint: [1, 1, 0, 1, 0, 0, 0, 0, 0], isMatch: true },
          { label: 'Line-3', footprint: [1, 1, 1, 0, 0, 0, 0, 0, 0], isMatch: false },
          { label: 'Block-2x2', footprint: [1, 1, 0, 1, 1, 0, 0, 0, 0], isMatch: false },
        ],
      },
      {
        shadow: [1, 1, 1, 0, 1, 0, 0, 0, 0],
        candidates: [
          { label: 'T-Core', footprint: [1, 1, 1, 0, 1, 0, 0, 0, 0], isMatch: true },
          { label: 'L-Prism', footprint: [1, 1, 0, 1, 0, 0, 0, 0, 0], isMatch: false },
          { label: 'Diagonal', footprint: [1, 0, 0, 0, 1, 0, 0, 0, 1], isMatch: false },
        ],
      },
    ];
    const pick = shadows[level % shadows.length];
    return {
      mode,
      initialCube,
      shadowGrid: pick.shadow,
      shadowCandidates: [...pick.candidates].sort(() => Math.random() - 0.5),
      questionText: 'Which 3D object casts this exact top-down shadow?',
      explanation: 'Orthographic projection preserves the exact 2D footprint of the 3D prism.',
    };
  }

  if (mode === 'dimension_shift') {
    const dirs: CubeDir[] = ['RIGHT', 'UP', 'LEFT', 'DOWN'];
    const steps: CubeDir[] =
      level <= 10
        ? [dirs[level % 4], dirs[(level + 1) % 4]]
        : [dirs[level % 4], dirs[(level + 1) % 4], dirs[(level + 2) % 4]];
    let endCube = { ...initialCube };
    steps.forEach(s => {
      endCube = rotateCubeState(endCube, s);
    });
    return {
      mode,
      initialCube,
      shiftSteps: steps,
      expectedAnswer: endCube.front,
      questionText: `Mentally apply: ${steps.join(' → ')}. Which glyph lands on the FRONT face?`,
      explanation: `Applying ${steps.join(' → ')} brings ${endCube.front} to the front face.`,
    };
  }

  // Cube Memory
  const askFace = level % 2 === 0 ? 'TOP' : 'RIGHT';
  const expectedAnswer = askFace === 'TOP' ? initialCube.top : initialCube.right;
  return {
    mode,
    initialCube,
    expectedAnswer,
    memorizeMs: Math.max(1500, 2800 - level * 40),
    questionText: `Recall: Which glyph was on the ${askFace} face of the 3D cube?`,
    explanation: `${expectedAnswer} was anchored on the ${askFace} face.`,
  };
};
