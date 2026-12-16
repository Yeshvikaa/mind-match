import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { API_BASE } from '../config';
import { useAuth } from './AuthContext';
import { soundEngine } from '../utils/soundEngine';
import { FALLBACK_CATEGORIES, FALLBACK_GAMES } from '../games/shared/fallbackCatalog';

interface OdysseyContextValue {
  odysseyState: any;
  neuralShards: number;
  catalogs: any;
  worldEvents: any[];
  loading: boolean;
  refreshOdyssey: () => Promise<void>;
  advanceStory: (chapter?: number, introSeen?: boolean) => Promise<void>;
  updateAvatar: (payload: { buyCosmeticId?: string; equip?: any }) => Promise<void>;
  companionAction: (companionId: string, action: 'unlock' | 'equip' | 'unequip' | 'upgrade') => Promise<void>;
  claimMission: (missionId: string) => Promise<void>;
  claimSeasonReward: (level: number) => Promise<void>;
  unlockSkillNode: (skillId: string) => Promise<void>;
  upgradePower: (powerId: string) => Promise<void>;
  completeMiniGame: (payload: { mode: string; score: number; accuracy: number; timeMs: number }) => Promise<any>;
  completeBossBattle: (payload: { bossId: string; victory: boolean; damageDealt: number; phasesCleared: number; timeMs: number }) => Promise<any>;
  updateSettings: (opts: any) => Promise<void>;
  brainLab: {
    categories: any[];
    games: any[];
    dailyChallenges: any[];
    labProgress: Record<string, any>;
    dailyCompleted: string[];
  };
  refreshLabCatalog: () => Promise<void>;
  completeLabLevel: (payload: {
    gameId: string;
    level: number;
    score: number;
    accuracy: number;
    hintsUsed?: number;
    mistakes?: number;
    timeMs?: number;
    dailyId?: string | null;
  }) => Promise<any>;
}

const OdysseyContext = createContext<OdysseyContextValue | null>(null);

export const OdysseyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, authHeaders, addToast } = useAuth();
  const [odysseyState, setOdysseyState] = useState<any>(null);
  const [neuralShards, setNeuralShards] = useState(0);
  const [catalogs, setCatalogs] = useState<any>(null);
  const [worldEvents, setWorldEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [brainLab, setBrainLab] = useState<{
    categories: any[];
    games: any[];
    dailyChallenges: any[];
    labProgress: Record<string, any>;
    dailyCompleted: string[];
  }>({
    categories: FALLBACK_CATEGORIES,
    games: FALLBACK_GAMES,
    dailyChallenges: [],
    labProgress: {},
    dailyCompleted: [],
  });

  const refreshLabCatalog = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }
    try {
      const { data } = await axios.get(`${API_BASE}/odyssey/lab/catalog`, authHeaders());
      if (data.success) {
        setBrainLab({
          categories: data.categories?.length ? data.categories : FALLBACK_CATEGORIES,
          games: data.games?.length ? data.games : FALLBACK_GAMES,
          dailyChallenges: data.dailyChallenges || [],
          labProgress: data.labProgress || {},
          dailyCompleted: data.dailyCompleted || [],
        });
      }
    } catch {
      // Keep fallback catalog active
    }
  }, [isAuthenticated, authHeaders]);

  const refreshOdyssey = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.get(`${API_BASE}/odyssey/state`, authHeaders());
      if (data.success) {
        setOdysseyState(data.state);
        setNeuralShards(data.neuralShards || 0);
        setCatalogs(data.catalogs || null);
        setWorldEvents(data.worldEvents || []);
        refreshLabCatalog();
        if (data.state?.settings) {
          soundEngine.updateSettings({
            sfxVolume: data.state.settings.sfxVolume ?? 1,
            hapticsEnabled: data.state.settings.hapticsEnabled ?? true,
            reducedMotion: data.state.settings.reducedMotion ?? false,
          });
        }
      }
    } catch {
      // Non-fatal fallback
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, authHeaders, refreshLabCatalog]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshOdyssey();
    } else {
      setOdysseyState(null);
    }
  }, [isAuthenticated, refreshOdyssey]);

  const advanceStory = async (chapter?: number, introSeen?: boolean) => {
    const { data } = await axios.post(`${API_BASE}/odyssey/story/advance`, { chapter, introSeen }, authHeaders());
    if (data.success) setOdysseyState(data.state);
  };

  const updateAvatar = async (payload: { buyCosmeticId?: string; equip?: any }) => {
    try {
      const { data } = await axios.post(`${API_BASE}/odyssey/avatar/update`, payload, authHeaders());
      if (data.success) {
        setOdysseyState(data.state);
        setNeuralShards(data.neuralShards);
        soundEngine.playReward();
        addToast('Avatar updated!', 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Avatar update failed', 'error');
    }
  };

  const companionAction = async (companionId: string, action: 'unlock' | 'equip' | 'unequip' | 'upgrade') => {
    try {
      const { data } = await axios.post(`${API_BASE}/odyssey/companion/action`, { companionId, action }, authHeaders());
      if (data.success) {
        setOdysseyState(data.state);
        setNeuralShards(data.neuralShards);
        soundEngine.playReward();
        addToast(`Companion ${action}ed!`, 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Companion action failed', 'error');
    }
  };

  const claimMission = async (missionId: string) => {
    try {
      const { data } = await axios.post(`${API_BASE}/odyssey/mission/claim`, { missionId }, authHeaders());
      if (data.success) {
        setOdysseyState(data.state);
        setNeuralShards(data.neuralShards);
        soundEngine.playReward();
        addToast(data.message, 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Cannot claim mission', 'warning');
    }
  };

  const claimSeasonReward = async (level: number) => {
    try {
      const { data } = await axios.post(`${API_BASE}/odyssey/season/claim`, { level }, authHeaders());
      if (data.success) {
        setOdysseyState(data.state);
        setNeuralShards(data.neuralShards);
        soundEngine.playReward();
        addToast(data.message, 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Cannot claim reward', 'warning');
    }
  };

  const unlockSkillNode = async (skillId: string) => {
    try {
      const { data } = await axios.post(`${API_BASE}/odyssey/skill/unlock`, { skillId }, authHeaders());
      if (data.success) {
        setOdysseyState(data.state);
        if (data.neuralShards !== undefined) setNeuralShards(data.neuralShards);
        soundEngine.playLevelUp();
        addToast(data.message, 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Cannot unlock skill', 'error');
    }
  };

  const upgradePower = async (powerId: string) => {
    try {
      const { data } = await axios.post(`${API_BASE}/odyssey/power/upgrade`, { powerId }, authHeaders());
      if (data.success) {
        setOdysseyState(data.state);
        setNeuralShards(data.neuralShards);
        soundEngine.playRelic(powerId);
        addToast(data.message, 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Upgrade failed', 'error');
    }
  };

  const completeMiniGame = async (payload: { mode: string; score: number; accuracy: number; timeMs: number }) => {
    const { data } = await axios.post(`${API_BASE}/odyssey/minigame/complete`, payload, authHeaders());
    if (data.success) {
      setOdysseyState(data.state);
      setNeuralShards(data.neuralShards);
      addToast(`+${data.xpEarned} XP · +${data.shardsEarned} Shards`, 'success');
    }
    return data;
  };

  const completeBossBattle = async (payload: { bossId: string; victory: boolean; damageDealt: number; phasesCleared: number; timeMs: number }) => {
    const { data } = await axios.post(`${API_BASE}/odyssey/boss/complete`, payload, authHeaders());
    if (data.success) {
      setOdysseyState(data.state);
      setNeuralShards(data.neuralShards);
    }
    return data;
  };

  const updateSettings = async (opts: any) => {
    soundEngine.updateSettings(opts);
    try {
      const { data } = await axios.put(`${API_BASE}/odyssey/settings`, opts, authHeaders());
      if (data.success) setOdysseyState(data.state);
    } catch {
      // ignore
    }
  };

  const completeLabLevel = async (payload: {
    gameId: string;
    level: number;
    score: number;
    accuracy: number;
    hintsUsed?: number;
    mistakes?: number;
    timeMs?: number;
    dailyId?: string | null;
  }) => {
    const { data } = await axios.post(`${API_BASE}/odyssey/lab/complete`, payload, authHeaders());
    if (data.success) {
      setOdysseyState(data.state);
      setNeuralShards(data.neuralShards);
      setBrainLab(prev => ({
        ...prev,
        labProgress: {
          ...prev.labProgress,
          [payload.gameId]: data.gameProgress,
        },
        dailyCompleted: data.dailyCompleted || prev.dailyCompleted,
      }));
    }
    return data;
  };

  return (
    <OdysseyContext.Provider
      value={{
        odysseyState,
        neuralShards,
        catalogs,
        worldEvents,
        loading,
        refreshOdyssey,
        advanceStory,
        updateAvatar,
        companionAction,
        claimMission,
        claimSeasonReward,
        unlockSkillNode,
        upgradePower,
        completeMiniGame,
        completeBossBattle,
        updateSettings,
        brainLab,
        refreshLabCatalog,
        completeLabLevel,
      }}>
      {children}
    </OdysseyContext.Provider>
  );
};

export const useOdyssey = () => {
  const ctx = useContext(OdysseyContext);
  if (!ctx) throw new Error('useOdyssey must be used within OdysseyProvider');
  return ctx;
};
