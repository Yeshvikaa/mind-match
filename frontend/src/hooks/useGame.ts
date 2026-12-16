import { useState, useEffect, useRef, useCallback } from 'react';
import { soundEngine } from '../utils/soundEngine';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'singularity';
export type GameStatus = 'idle' | 'playing' | 'paused' | 'complete';

export interface CardItem {
  id: number;
  value: string | null;
  isFlipped: boolean;
  isMatched: boolean;
  isGlitch?: boolean;
}

export interface FlipLogEntry {
  cardIndex: number;
  cardValue: string;
  timestamp: number;
}

const CARD_EMOJIS = [
  '🧠', '⚡', '👁️', '👑', '🔮', '🌀', '🧪', '💎',
  '🔑', '❤️', '🌟', '🍀', '🛸', '🧬', '🛰️', '💠',
];

export const DIFFICULTY_CONFIG: Record<Difficulty, { pairs: number; cols: number; scoreBase: number }> = {
  easy: { pairs: 4, cols: 4, scoreBase: 800 },
  medium: { pairs: 8, cols: 4, scoreBase: 1200 },
  hard: { pairs: 12, cols: 4, scoreBase: 2000 },
  singularity: { pairs: 16, cols: 4, scoreBase: 3200 },
};

function generateBoard(difficulty: Difficulty): CardItem[] {
  const { pairs } = DIFFICULTY_CONFIG[difficulty];
  const selected = CARD_EMOJIS.slice(0, pairs);
  const deck = [...selected, ...selected];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.map((value, index) => ({
    id: index,
    value,
    isFlipped: false,
    isMatched: false,
    isGlitch: difficulty === 'singularity' && (index % 7 === 3),
  }));
}

export const useGame = (difficulty: Difficulty = 'medium') => {
  const [cards, setCards] = useState<CardItem[]>([]);
  const [moves, setMoves] = useState(0);
  const [matchesFound, setMatchesFound] = useState(0);
  const [time, setTime] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [score, setScore] = useState(0);
  const [gameStatus, setGameStatus] = useState<GameStatus>('idle');
  const [flipLog, setFlipLog] = useState<FlipLogEntry[]>([]);
  const [combo, setCombo] = useState(0);
  const [mismatchIndices, setMismatchIndices] = useState<number[]>([]);
  const [sonarIndices, setSonarIndices] = useState<number[]>([]);
  const [sonarUsed, setSonarUsed] = useState(false);
  const [chronoUsed, setChronoUsed] = useState(false);
  const [chronoActive, setChronoActive] = useState(false);
  const [distortionActive, setDistortionActive] = useState(false);

  const flippedRef = useRef<number[]>([]);
  const lockRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const frozenMsRef = useRef<number>(0);
  const chronoUntilRef = useRef<number>(0);
  const cardsRef = useRef<CardItem[]>([]);
  const movesRef = useRef(0);
  const matchesRef = useRef(0);
  const comboRef = useRef(0);
  const consecutiveMismatchesRef = useRef(0);
  const scoreAccumRef = useRef(0);

  const { pairs, scoreBase } = DIFFICULTY_CONFIG[difficulty];
  const multiplier = combo >= 3 ? 4 : combo >= 2 ? 2 : 1;

  const startTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    timerRef.current = setInterval(() => {
      const now = Date.now();
      if (now < chronoUntilRef.current) {
        return;
      }
      const ms = now - startTimeRef.current - frozenMsRef.current;
      setElapsedMs(ms);
      setTime(Math.floor(ms / 1000));
    }, 250);
  }, []);

  const startGame = useCallback(() => {
    const initialBoard = generateBoard(difficulty);
    cardsRef.current = initialBoard;
    movesRef.current = 0;
    matchesRef.current = 0;
    comboRef.current = 0;
    consecutiveMismatchesRef.current = 0;
    scoreAccumRef.current = 0;
    frozenMsRef.current = 0;
    chronoUntilRef.current = 0;

    setCards(initialBoard);
    setMoves(0);
    setMatchesFound(0);
    setTime(0);
    setElapsedMs(0);
    setScore(0);
    setFlipLog([]);
    setCombo(0);
    setMismatchIndices([]);
    setSonarIndices([]);
    setSonarUsed(false);
    setChronoUsed(false);
    setChronoActive(false);
    setDistortionActive(false);
    flippedRef.current = [];
    lockRef.current = false;
    setGameStatus('playing');
    startTimeRef.current = Date.now();
    startTimer();
  }, [difficulty, startTimer]);

  const pauseGame = useCallback(() => {
    setGameStatus(s => {
      if (s === 'playing') {
        if (timerRef.current) {
          clearInterval(timerRef.current);
        }
        return 'paused';
      }
      if (s === 'paused') {
        startTimeRef.current = Date.now() - elapsedMs - frozenMsRef.current;
        startTimer();
        return 'playing';
      }
      return s;
    });
  }, [elapsedMs, startTimer]);

  const triggerSonarPulse = useCallback(() => {
    if (sonarUsed || gameStatus !== 'playing') {
      return false;
    }
    const unflipped = cardsRef.current.filter(c => !c.isFlipped && !c.isMatched && c.value);
    for (let i = 0; i < unflipped.length; i++) {
      const pair = unflipped.find(c => c.id !== unflipped[i].id && c.value === unflipped[i].value);
      if (pair) {
        setSonarUsed(true);
        setSonarIndices([unflipped[i].id, pair.id]);
        soundEngine.playRelic('sonar_pulse');
        setTimeout(() => setSonarIndices([]), 800);
        return true;
      }
    }
    return false;
  }, [sonarUsed, gameStatus]);

  const triggerChronoAnchor = useCallback(() => {
    if (chronoUsed || gameStatus !== 'playing') {
      return false;
    }
    setChronoUsed(true);
    setChronoActive(true);
    setDistortionActive(false);
    chronoUntilRef.current = Date.now() + 5000;
    frozenMsRef.current += 5000;
    soundEngine.playRelic('chrono_anchor');
    setTimeout(() => setChronoActive(false), 5000);
    return true;
  }, [chronoUsed, gameStatus]);

  const flipCard = useCallback((index: number) => {
    if (lockRef.current || gameStatus !== 'playing') {
      return;
    }
    const card = cardsRef.current[index];
    if (!card || card.isFlipped || card.isMatched || !card.value) {
      return;
    }

    soundEngine.playFlip();
    const logEntry: FlipLogEntry = { cardIndex: index, cardValue: card.value, timestamp: Date.now() };
    setFlipLog(prev => [...prev, logEntry]);

    const updatedBoard = cardsRef.current.map((c, idx) =>
      idx === index ? { ...c, isFlipped: true } : c,
    );
    cardsRef.current = updatedBoard;
    setCards(updatedBoard);

    flippedRef.current = [...flippedRef.current, index];

    if (flippedRef.current.length === 2) {
      lockRef.current = true;
      const [i1, i2] = flippedRef.current;
      flippedRef.current = [];

      const nextMoves = movesRef.current + 1;
      movesRef.current = nextMoves;
      setMoves(nextMoves);

      setTimeout(() => {
        const currentBoard = cardsRef.current;
        if (!currentBoard[i1] || !currentBoard[i2]) {
          lockRef.current = false;
          return;
        }

        if (currentBoard[i1].value === currentBoard[i2].value) {
          const nextCombo = comboRef.current + 1;
          comboRef.current = nextCombo;
          consecutiveMismatchesRef.current = 0;
          setCombo(nextCombo);

          const activeMult = nextCombo >= 3 ? 4 : nextCombo >= 2 ? 2 : 1;
          scoreAccumRef.current += 50 * activeMult;
          soundEngine.playMatch(nextCombo);

          const matchedBoard = currentBoard.map((c, idx) =>
            idx === i1 || idx === i2 ? { ...c, isMatched: true } : c,
          );
          cardsRef.current = matchedBoard;
          setCards(matchedBoard);

          const newMatches = matchesRef.current + 1;
          matchesRef.current = newMatches;
          setMatchesFound(newMatches);

          if (newMatches === pairs) {
            if (timerRef.current) {
              clearInterval(timerRef.current);
            }
            const finalMs = Math.max(500, Date.now() - startTimeRef.current - frozenMsRef.current);
            const finalTime = Math.floor(finalMs / 1000);
            const timeBonusRaw = Math.max(0, scoreBase - finalTime * 8);
            const movePenalty = Math.max(0, (nextMoves - pairs) * 15);
            const finalScore = Math.max(100, timeBonusRaw - movePenalty + scoreAccumRef.current);
            setElapsedMs(finalMs);
            setTime(finalTime);
            setScore(finalScore);
            setGameStatus('complete');
            soundEngine.playVictory();
          }
        } else {
          comboRef.current = 0;
          setCombo(0);
          consecutiveMismatchesRef.current += 1;
          soundEngine.playMismatch();
          setMismatchIndices([i1, i2]);
          setTimeout(() => setMismatchIndices([]), 380);

          let resetBoard = currentBoard.map((c, idx) =>
            idx === i1 || idx === i2 ? { ...c, isFlipped: false } : c,
          );

          // Sector 04 Singularity Glitch Tiles & Time Distortion
          if (difficulty === 'singularity' && consecutiveMismatchesRef.current >= 2 && Date.now() >= chronoUntilRef.current) {
            consecutiveMismatchesRef.current = 0;
            const unflippedCandidates = resetBoard.filter(c => !c.isFlipped && !c.isMatched);
            if (unflippedCandidates.length >= 2) {
              const a = unflippedCandidates[0].id;
              const b = unflippedCandidates[unflippedCandidates.length - 1].id;
              const valA = resetBoard[a].value;
              const valB = resetBoard[b].value;
              resetBoard = resetBoard.map(c =>
                c.id === a ? { ...c, value: valB } : c.id === b ? { ...c, value: valA } : c,
              );
              setDistortionActive(true);
              setTimeout(() => setDistortionActive(false), 1200);
            }
          }

          cardsRef.current = resetBoard;
          setCards(resetBoard);
        }
        lockRef.current = false;
      }, 780);
    }
  }, [gameStatus, pairs, scoreBase, difficulty]);

  const resetGame = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    cardsRef.current = [];
    movesRef.current = 0;
    matchesRef.current = 0;
    comboRef.current = 0;
    consecutiveMismatchesRef.current = 0;
    setGameStatus('idle');
    setCards([]);
    setMoves(0);
    setMatchesFound(0);
    setTime(0);
    setElapsedMs(0);
    setScore(0);
    setCombo(0);
    setFlipLog([]);
    setMismatchIndices([]);
    setSonarIndices([]);
    setSonarUsed(false);
    setChronoUsed(false);
    setChronoActive(false);
    setDistortionActive(false);
    flippedRef.current = [];
    lockRef.current = false;
  }, []);

  useEffect(() => () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
  }, []);

  return {
    cards,
    moves,
    matchesFound,
    time,
    elapsedMs,
    score,
    gameStatus,
    flipLog,
    pairs,
    combo,
    multiplier,
    mismatchIndices,
    sonarIndices,
    sonarUsed,
    chronoUsed,
    chronoActive,
    distortionActive,
    startGame,
    pauseGame,
    flipCard,
    resetGame,
    triggerSonarPulse,
    triggerChronoAnchor,
    config: DIFFICULTY_CONFIG[difficulty],
  };
};
