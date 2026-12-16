export const FALLBACK_CATEGORIES = [
  { id: 'memory', code: '01', name: 'Memory Lab', accent: '#0284C7', environment: 'Spatial Memory Chamber' },
  { id: 'logic', code: '02', name: 'Logic Lab', accent: '#7C3AED', environment: 'Circuit Puzzle Workshop' },
  { id: 'spatial', code: '03', name: 'Spatial Lab', accent: '#059669', environment: 'Dimensional Holo-Grid' },
  { id: 'number', code: '04', name: 'Number Lab', accent: '#D97706', environment: 'Mathematical Reactor' },
  { id: 'attention', code: '05', name: 'Attention Lab', accent: '#E11D48', environment: 'Dynamic Signal Field' },
  { id: 'strategy', code: '06', name: 'Strategy Lab', accent: '#2563EB', environment: 'Tactical Operations Grid' },
  { id: 'hybrid', code: '07', name: 'Hybrid Gauntlets', accent: '#0D9488', environment: 'Singularity Synthesis Core' },
];

const mk = (
  id: string,
  category: string,
  name: string,
  skill: string,
  objective: string,
  howToPlay: string,
  timed = false,
  durationSec = 45,
  axes: string[] = ['Retention', 'Spatial Accuracy'],
) => ({
  id,
  category,
  name,
  skill,
  objective,
  howToPlay,
  timed,
  durationSec,
  maxLevel: 30,
  axes,
  enabled: true,
});

export const FALLBACK_GAMES = [
  mk('memory_matrix', 'memory', 'Memory Matrix', 'Spatial Working Memory', 'Memorize illuminated tiles and reconstruct the pattern.', 'Watch the highlighted cells, then tap them back in Classic, Sequence, Reverse, Moving 90°, or Survival mode.'),
  mk('sequence_recall', 'memory', 'Sequence Recall', 'Sequential Recall', 'Encode a growing chain of glyphs and replay in order.', 'Observe the sequence flash, then tap the pad in matching order.'),
  mk('vanishing_objects', 'memory', 'Vanishing Objects', 'Visual Change Detection', 'Spot which object(s) disappeared from the chamber.', 'Scan the initial glyphs before blackout, then pick the missing items.'),
  mk('location_memory', 'memory', 'Location Memory', 'Object-Coordinate Binding', 'Remember where each distinct glyph was anchored.', 'Memorize each symbol coordinate, then tap the cell for the prompted glyph.'),
  mk('double_recall', 'memory', 'Double Recall', 'Dual-Stream Memory', 'Track two independent streams simultaneously.', 'Encode Stream Alpha & Beta, then answer position probes.'),

  mk('pattern_detective', 'logic', 'Pattern Detective', 'Inductive Pattern Recognition', 'Deduce the hidden rule and predict the next element.', 'Analyze deltas or cycles and select the next value.'),
  mk('missing_piece', 'logic', 'Missing Piece', 'Matrix Deduction', 'Complete the 3x3 logic matrix.', 'Inspect row and column invariants to pick the missing glyph.'),
  mk('logic_circuit', 'logic', 'Logic Circuit', 'Boolean Gate Synthesis', 'Restore power by routing wires and satisfying logic gates.', 'Place & rotate wires, toggle switches A/B, and energize all destinations.'),
  mk('truth_machine', 'logic', 'The Truth Machine', 'Propositional Deduction', 'Assign TRUE/FALSE states so all rules hold.', 'Toggle nodes P, Q, R until every constraint turns green.'),
  mk('rule_breaker', 'logic', 'Rule Breaker', 'Anomaly Detection', 'Identify the single item violating the hidden rule.', 'Compare all candidates and tap the outlier.'),

  mk('cube_explorer', 'spatial', 'Cube Explorer', '3D Mental Rotation', 'Rotate the 3D cube and solve spatial transformations.', 'Drag or use snap controls to rotate, inspect hidden faces, or rebuild 3D shapes.'),
  mk('shape_rotation', 'spatial', 'Shape Rotation', '2D Geometric Rotation', 'Rotate the shape to match the target silhouette.', 'Tap Rotate 90° CW until aligned.'),
  mk('neural_maze', 'spatial', 'Neural Maze', 'Route Navigation', 'Memorize the safe corridor and navigate to EXIT.', 'Study the path before it fades, then step through using the D-pad.'),
  mk('mirror_world', 'spatial', 'Mirror World', 'Bilateral Reflection', 'Construct the exact mirror reflection.', 'Tap cells on the right grid to mirror the left pattern.'),
  mk('spatial_construction', 'spatial', 'Spatial Construction', 'Geometric Assembly', 'Place blocks to assemble the target blueprint.', 'Select a piece and tap the board anchor cell.'),

  mk('number_reactor', 'number', 'Number Reactor', 'Arithmetic Synthesis', 'Combine numbers and operators to hit the target.', 'Tap or drag numbers and operators (+, −, ×, ÷) into the workspace.'),
  mk('equation_hacker', 'number', 'Equation Hacker', 'Algebraic Completion', 'Insert the missing value to balance the equation.', 'Evaluate both sides and pick the missing value.'),
  mk('number_sequence', 'number', 'Number Sequence', 'Numerical Progression', 'Compute the next term in the series.', 'Identify differences and pick the next number.'),
  mk('calculation_rush', 'number', 'Calculation Rush', 'Mental Arithmetic Speed', 'Solve rapid arithmetic challenges under time pressure.', 'Answer accurately to build score.', true, 25),
  mk('target_24', 'number', 'Target 24', 'Combinatorial Arithmetic', 'Use all 4 numbers with +, −, ×, ÷ to make 24.', 'Build an expression equal to 24 using all 4 blocks.'),

  mk('signal_hunter', 'attention', 'Signal Hunter', 'Dynamic Visual Tracking', 'Track moving targets across crossing paths.', 'Lock onto highlighted target(s), follow their movement, and tap them when they stop.'),
  mk('focus_lock', 'attention', 'Focus Lock', 'Sustained Object Tracking', 'Follow the target node through swaps.', 'Keep eyes on the target node and select its final position.'),
  mk('color_conflict', 'attention', 'Color Conflict', 'Inhibitory Stroop Control', 'Follow the instructed rule (INK vs WORD).', 'Read the active rule carefully before tapping.', true, 25),
  mk('target_scanner', 'attention', 'Target Scanner', 'Dense Field Scanning', 'Find all target symbols in a 5x5 grid.', 'Tap every matching target before time expires.', true, 30),
  mk('distraction_control', 'attention', 'Distraction Control', 'Noise Filtering', 'Enter the sequence while ignoring decoy alerts.', 'Ignore red decoy banners and tap only the primary keys.', true, 30),

  mk('tower_architect', 'strategy', 'Tower Architect', 'Strategic Construction', 'Rearrange blocks, balance beams, and build bridges.', 'Move blocks under size rules, balance torque, or plan resources.'),
  mk('path_optimizer', 'strategy', 'Path Optimizer', 'Shortest-Path Planning', 'Reach the exit within minimum energy cost.', 'Inspect edge weights and pick the optimal route.'),
  mk('resource_manager', 'strategy', 'Resource Manager', 'Constraint Optimization', 'Allocate limited energy across zones.', 'Distribute budget with +/- controls to meet every threshold.'),
  mk('escape_protocol', 'strategy', 'Escape Protocol', 'Multi-Step Puzzle', 'Inspect clues and crack the 3-dial lock.', 'Read terminals, dial the 3-digit code, and unlock.'),
  mk('sequence_engineer', 'strategy', 'Sequence Engineer', 'Pipeline Ordering', 'Arrange command blocks in execution order.', 'Tap blocks in valid pipeline sequence.'),

  mk('memory_logic', 'hybrid', 'Memory + Logic', 'Encoded Rule Reconstruction', 'Memorize a sequence and deduce the next term.', 'Recall the numbers and apply the rule.'),
  mk('spatial_memory', 'hybrid', 'Spatial + Memory', 'Rotated Coordinate Recall', 'Memorize cells and recall after 90° rotation.', 'Lock cells in mind, rotate 90° CW, and tap new coordinates.'),
  mk('number_strategy', 'hybrid', 'Number + Strategy', 'Calculated Route Planning', 'Compute branch formulas to pick highest yield.', 'Evaluate each expression and pick the largest result.'),
  mk('attention_memory', 'hybrid', 'Attention + Memory', 'Interference-Resistant Recall', 'Hold a pattern while filtering a distraction.', 'Memorize cells, pass the filter check, then restore cells.'),
  mk('neural_gauntlet', 'hybrid', 'Neural Gauntlet', '5-Stage Synthesis', 'Clear 5 consecutive multi-domain challenges.', 'Adapt rapidly across Memory, Logic, Spatial, Number & Strategy.'),
];
