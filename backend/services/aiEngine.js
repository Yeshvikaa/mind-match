/**
 * Mind Match AI Heuristic Engine
 * Computes deep 5-axis cognitive performance metrics, prescriptive 1-min calibration,
 * and per-coordinate board friction heat-maps from raw gameplay card-flip trails.
 */

const buildCalibration = (profile) => {
  const axes = [
    {
      key: 'spatialAccuracy',
      value: profile.spatialAccuracy,
      title: 'Spatial Anchoring Drill',
      drillMode: 'easy',
      recommendedDifficulty: 'easy',
      instruction: 'Divide the 4×2 grid into left/right quadrants. Lock each unflipped card position for 0.5s before selecting the next tile.'
    },
    {
      key: 'recallSpeed',
      value: profile.recallSpeed,
      title: 'Rapid Recall Sprint',
      drillMode: 'medium',
      recommendedDifficulty: 'medium',
      instruction: 'Aim for sub-900ms pair completion once you recognize a symbol. Trust your peripheral memory instead of re-scanning.'
    },
    {
      key: 'retention',
      value: profile.retention,
      title: 'Working-Memory Retention',
      drillMode: 'medium',
      recommendedDifficulty: 'medium',
      instruction: 'Minimize repeat views of the same symbol. Verbally or mentally tag each newly revealed icon with its row/column coordinate.'
    },
    {
      key: 'attentionFocus',
      value: profile.attentionFocus,
      title: 'Rhythmic Flow Calibration',
      drillMode: 'easy',
      recommendedDifficulty: 'easy',
      instruction: 'Maintain a steady, rhythmic 1-second cadence between flips to eliminate attention drift and impulsive backtracking.'
    },
    {
      key: 'stressResilience',
      value: profile.stressResilience,
      title: 'Overdrive Pressure Inoculation',
      drillMode: 'hard',
      recommendedDifficulty: 'hard',
      instruction: 'Practice recovering immediately after a mismatch without chaining consecutive errors. Keep your streak rhythm steady.'
    }
  ];

  const weakest = axes.reduce((min, item) => (item.value < min.value ? item : min), axes[0]);
  return {
    weakestAxis: weakest.key,
    weakestScore: weakest.value,
    title: weakest.title,
    durationSeconds: 60,
    drillMode: weakest.drillMode,
    recommendedDifficulty: weakest.recommendedDifficulty,
    instruction: weakest.instruction
  };
};

export const analyzeGameplayLog = (flipLog, difficulty) => {
  if (!flipLog || flipLog.length < 4) {
    const defaultProfile = {
      spatialAccuracy: 75,
      recallSpeed: 72,
      retention: 78,
      attentionFocus: 80,
      stressResilience: 74
    };
    return {
      spatialAccuracy: 75,
      averageRecallDelay: 1500,
      forgettingRate: 1.2,
      attentionFocusScore: 80,
      cognitiveLoadScore: 40,
      cognitiveProfile: defaultProfile,
      calibration: buildCalibration(defaultProfile),
      frictionMap: {},
      insights: ['Play a full game to generate deeper 5-axis AI memory diagnostics!']
    };
  }

  let totalTurns = 0;
  let spatialHits = 0;
  let spatialOpportunities = 0;
  let visualBacktracks = 0;
  let consecutiveMistakes = 0;
  let maxConsecutiveMistakes = 0;

  const revealedPositions = {}; // cardIndex -> { value, timestamp }
  const matchCounts = {}; // cardValue -> viewCount
  const matchDelays = [];
  const cardFriction = {}; // cardIndex -> { flips, backtracks }

  const recordFlip = (idx, isBacktrack = false) => {
    if (!cardFriction[idx]) {
      cardFriction[idx] = { flips: 0, backtracks: 0 };
    }
    cardFriction[idx].flips += 1;
    if (isBacktrack) {
      cardFriction[idx].backtracks += 1;
    }
  };

  for (let i = 0; i < flipLog.length - 1; i += 2) {
    totalTurns++;
    const f1 = flipLog[i];
    const f2 = flipLog[i + 1];
    if (!f1 || !f2) break;

    recordFlip(f1.cardIndex, false);
    revealedPositions[f1.cardIndex] = { value: f1.cardValue, timestamp: f1.timestamp };
    matchCounts[f1.cardValue] = (matchCounts[f1.cardValue] || 0) + 1;

    let knownMatchIndex = -1;
    for (const [idx, data] of Object.entries(revealedPositions)) {
      const numericIdx = parseInt(idx, 10);
      if (numericIdx !== f1.cardIndex && data.value === f1.cardValue) {
        knownMatchIndex = numericIdx;
        break;
      }
    }

    let turnMatched = f1.cardValue === f2.cardValue;
    let isBacktrackF2 = false;

    if (knownMatchIndex !== -1) {
      spatialOpportunities++;
      if (f2.cardIndex === knownMatchIndex) {
        spatialHits++;
        matchDelays.push(Math.max(100, f2.timestamp - f1.timestamp));
      } else if (revealedPositions[f2.cardIndex]) {
        visualBacktracks++;
        isBacktrackF2 = true;
      }
    } else if (!turnMatched && revealedPositions[f2.cardIndex]) {
      visualBacktracks++;
      isBacktrackF2 = true;
    }

    if (turnMatched) {
      consecutiveMistakes = 0;
    } else {
      consecutiveMistakes++;
      if (consecutiveMistakes > maxConsecutiveMistakes) {
        maxConsecutiveMistakes = consecutiveMistakes;
      }
    }

    recordFlip(f2.cardIndex, isBacktrackF2);
    revealedPositions[f2.cardIndex] = { value: f2.cardValue, timestamp: f2.timestamp };
    matchCounts[f2.cardValue] = (matchCounts[f2.cardValue] || 0) + 1;
  }

  // 1. Spatial Accuracy (%)
  const spatialAccuracy = spatialOpportunities > 0
    ? Math.round((spatialHits / spatialOpportunities) * 100)
    : 100;

  // 2. Average Recall Delay (ms) & Recall Speed (0-100)
  const averageRecallDelay = matchDelays.length > 0
    ? Math.round(matchDelays.reduce((sum, val) => sum + val, 0) / matchDelays.length)
    : 1200;
  const recallSpeed = Math.max(25, Math.min(100, Math.round(115 - averageRecallDelay / 35)));

  // 3. Forgetting Rate & Retention (0-100)
  const viewCounts = Object.values(matchCounts);
  const forgettingRate = viewCounts.length > 0
    ? parseFloat((viewCounts.reduce((sum, v) => sum + v, 0) / (viewCounts.length * 2)).toFixed(2))
    : 1.0;
  const retention = Math.max(25, Math.min(100, Math.round(135 - forgettingRate * 35)));

  // 4. Attention Focus Score (0-100)
  let focus = 100 - visualBacktracks * 5;
  const timeDiffs = [];
  for (let i = 0; i < flipLog.length - 1; i++) {
    timeDiffs.push(flipLog[i + 1].timestamp - flipLog[i].timestamp);
  }
  if (timeDiffs.length > 0) {
    const mean = timeDiffs.reduce((a, b) => a + b, 0) / timeDiffs.length;
    const variance = timeDiffs.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / timeDiffs.length;
    const stdDev = Math.sqrt(variance);
    focus -= Math.min(15, Math.round(stdDev / 300));
  }
  const attentionFocusScore = Math.max(35, Math.min(100, Math.round(focus)));

  // 5. Stress Resilience (0-100) & Cognitive Load
  const gridFactor = difficulty === 'singularity' ? 10 : difficulty === 'hard' ? 8 : difficulty === 'medium' ? 6 : 4;
  const baseLoad = totalTurns > 0 ? (visualBacktracks / totalTurns) * 100 : 20;
  const cognitiveLoadScore = Math.max(15, Math.min(100, Math.round(baseLoad + gridFactor * 4)));

  const streakPenalty = maxConsecutiveMistakes * 7;
  const difficultyBonus = difficulty === 'singularity' ? 10 : difficulty === 'hard' ? 6 : 0;
  const stressResilience = Math.max(30, Math.min(100, Math.round(96 - streakPenalty - visualBacktracks * 2 + difficultyBonus)));

  const cognitiveProfile = {
    spatialAccuracy,
    recallSpeed,
    retention,
    attentionFocus: attentionFocusScore,
    stressResilience
  };

  // Normalize Board Memory Friction Heat-Map
  const maxFlips = Math.max(1, ...Object.values(cardFriction).map(c => c.flips + c.backtracks * 2));
  const frictionMap = {};
  for (const [idx, data] of Object.entries(cardFriction)) {
    const raw = (data.flips - 1 + data.backtracks * 2) / maxFlips;
    frictionMap[idx] = {
      flips: data.flips,
      backtracks: data.backtracks,
      heat: parseFloat(Math.max(0, Math.min(1, raw)).toFixed(2))
    };
  }

  const insights = [];
  if (forgettingRate > 1.4) {
    insights.push('Memory Decay Alert: Divide the board mentally into quadrants to anchor your visual mapping.');
  } else {
    insights.push('Retention Star: Strong short-term memory anchoring with minimal repeat exposures.');
  }
  if (spatialAccuracy < 70) {
    insights.push('Spatial Precision Note: Lock each flipped tile position briefly before moving to the next.');
  } else {
    insights.push('High Visual Recall: Excellent spatial recall on previously revealed cards.');
  }
  if (attentionFocusScore < 70) {
    insights.push('Concentration Drift: Steady rhythmic pacing will improve recall efficiency.');
  } else {
    insights.push('Flow State Achieved: Consistent execution speed and focused attention.');
  }

  return {
    spatialAccuracy,
    averageRecallDelay,
    forgettingRate,
    attentionFocusScore,
    cognitiveLoadScore,
    cognitiveProfile,
    calibration: buildCalibration(cognitiveProfile),
    frictionMap,
    insights
  };
};
