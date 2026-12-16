import express from 'express';
import { register, login, getProfile, updateProfile, forgotPassword } from '../controllers/authController.js';
import { saveGameSession, getStats, getLeaderboard } from '../controllers/gameController.js';
import { getActiveChallenges, submitChallengeCompletion } from '../controllers/challengeController.js';
import { getAdminOverview, getAllUsers, publishChallenge, deleteUser, getWorldEvents, publishWorldEvent, getAdminTelemetry } from '../controllers/adminController.js';
import { getExpeditions, completeSector, unlockRelic } from '../controllers/expeditionController.js';
import {
  getOdysseyState,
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
  getBrainLabCatalog,
  completeBrainLabLevel,
  updateAdminLabConfig
} from '../controllers/odysseyController.js';
import { getClans, createClan, joinClan, getFriends, searchPlayers, addFriend } from '../controllers/socialController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// Auth Routes
router.post('/auth/register', register);
router.post('/auth/login', login);
router.post('/auth/forgot-password', forgotPassword);
router.get('/auth/profile', protect, getProfile);
router.put('/auth/profile', protect, updateProfile);

// Game & Stats Routes
router.post('/game/session', protect, saveGameSession);
router.get('/game/stats', protect, getStats);
router.get('/game/leaderboard', getLeaderboard);

// Daily Challenges Routes
router.get('/challenges', protect, getActiveChallenges);
router.post('/challenges/:id/complete', protect, submitChallengeCompletion);

// Neural Expeditions Routes
router.get('/expeditions', protect, getExpeditions);
router.post('/expeditions/complete', protect, completeSector);
router.post('/expeditions/unlock-relic', protect, unlockRelic);

// Neural Odyssey Progression Routes
router.get('/odyssey/state', protect, getOdysseyState);
router.post('/odyssey/story/advance', protect, advanceStory);
router.post('/odyssey/avatar/update', protect, updateAvatar);
router.post('/odyssey/companion/action', protect, companionAction);
router.post('/odyssey/mission/claim', protect, claimMission);
router.post('/odyssey/season/claim', protect, claimSeasonReward);
router.post('/odyssey/skill/unlock', protect, unlockSkillNode);
router.post('/odyssey/power/upgrade', protect, upgradePower);
router.post('/odyssey/minigame/complete', protect, completeMiniGame);
router.post('/odyssey/boss/complete', protect, completeBossBattle);
router.put('/odyssey/settings', protect, updateSettings);
router.get('/odyssey/lab/catalog', protect, getBrainLabCatalog);
router.post('/odyssey/lab/complete', protect, completeBrainLabLevel);
router.post('/admin/lab-config', protect, adminOnly, updateAdminLabConfig);

// Social & Clan Routes
router.get('/social/clans', protect, getClans);
router.post('/social/clans', protect, createClan);
router.post('/social/clans/join', protect, joinClan);
router.get('/social/friends', protect, getFriends);
router.get('/social/search', protect, searchPlayers);
router.post('/social/friends/add', protect, addFriend);

// Admin Routes
router.get('/admin/overview', protect, adminOnly, getAdminOverview);
router.get('/admin/users', protect, adminOnly, getAllUsers);
router.post('/admin/challenges', protect, adminOnly, publishChallenge);
router.delete('/admin/users/:id', protect, adminOnly, deleteUser);
router.get('/admin/events', protect, adminOnly, getWorldEvents);
router.post('/admin/events', protect, adminOnly, publishWorldEvent);
router.get('/admin/telemetry', protect, adminOnly, getAdminTelemetry);

export default router;
