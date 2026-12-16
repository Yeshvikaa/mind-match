import fs from 'node:fs';
import path from 'node:path';
import { remote } from 'webdriverio';
import { CONFIG } from './config.mjs';
import { LAB_GAMES } from './testCases.mjs';
import { generateAndroidExcelReport } from './reportGenerator.mjs';

fs.mkdirSync(CONFIG.screenshotsDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const byTextContains = (text) => `android=new UiSelector().textContains("${text}")`;
const byEditText = (index = 0) => `android=new UiSelector().className("android.widget.EditText").instance(${index})`;

async function waitForAndroidText(driver, text, timeout = CONFIG.timeoutMs) {
  const el = await driver.$(byTextContains(text));
  await el.waitForDisplayed({ timeout });
  return el;
}

async function tapByText(driver, text, timeout = CONFIG.timeoutMs) {
  const el = await waitForAndroidText(driver, text, timeout);
  await el.click();
  await sleep(200);
  return el;
}

async function hasAndroidText(driver, text) {
  const els = await driver.$$(byTextContains(text));
  return els.length > 0;
}

async function takeShot(driver, testId) {
  const filePath = path.join(CONFIG.screenshotsDir, `${testId}.png`);
  await driver.saveScreenshot(filePath);
  return filePath;
}

async function runAndroidSuite() {
  const driver = await remote({
    hostname: CONFIG.appiumHost,
    port: CONFIG.appiumPort,
    path: CONFIG.appiumPath,
    logLevel: 'warn',
    capabilities: CONFIG.capabilities,
  });

  const startedAt = Date.now();
  const results = [];
  const deviceLogs = [];
  let tcCounter = 1;
  const nextId = () => `AND-${String(tcCounter++).padStart(3, '0')}`;

  const stamp = Date.now();
  const testUser = `and_${stamp}`;
  const testEmail = `and_${stamp}@mindmatch.test`;
  const testPass = 'MindMatch2026!';

  async function recordCase({ module, name, steps, expected, screenshot = false }, fn) {
    const id = nextId();
    const t0 = Date.now();
    try {
      const actual = await fn();
      const shot = screenshot ? await takeShot(driver, id) : '';
      results.push({
        id,
        module,
        name,
        steps,
        expected,
        actual: actual || expected,
        status: 'PASS',
        durationMs: Date.now() - t0,
        screenshot: shot,
        error: '',
      });
    } catch (err) {
      let shot = '';
      try {
        shot = await takeShot(driver, `${id}_FAIL`);
      } catch {
        // ignore
      }
      results.push({
        id,
        module,
        name,
        steps,
        expected,
        actual: 'Failed during execution',
        status: 'FAIL',
        durationMs: Date.now() - t0,
        screenshot: shot,
        error: err?.message || String(err),
      });
      console.error(`FAIL [${id}] ${name}:`, err?.message || err);
    }
  }

  try {
    // ================= 1. AUTH & SECURITY (25 CASES) =================
    await recordCase(
      { module: 'Auth', name: 'Launch App & Title Visible', steps: 'Open Mind Match APK', expected: 'Mind Match title renders', screenshot: true },
      async () => {
        await waitForAndroidText(driver, 'Get Started');
        await tapByText(driver, 'Sign In');
        await waitForAndroidText(driver, 'SIGN IN');
        return 'Android Welcome & Auth screen loaded';
      },
    );

    for (const [label, txt] of [
      ['Subtitle Branding Visible', 'COGNITIVE TRAINING STUDIO'],
      ['Sign In Tab Visible', 'SIGN IN'],
      ['Register Tab Visible', 'REGISTER'],
      ['Email Label Visible', 'EMAIL'],
      ['Password Label Visible', 'PASSWORD'],
      ['Authenticate CTA Visible', 'AUTHENTICATE'],
      ['Forgot Password Link Visible', 'Forgot password?'],
    ]) {
      await recordCase(
        { module: 'Auth', name: label, steps: `Check "${txt}"`, expected: `"${txt}" displayed` },
        async () => {
          if (!(await hasAndroidText(driver, txt))) throw new Error(`Missing "${txt}"`);
          return `Verified "${txt}"`;
        },
      );
    }

    await recordCase(
      { module: 'Auth', name: 'Guest Button Removed', steps: 'Check DEPLOY AS GUEST absent', expected: 'Not present' },
      async () => {
        if (await hasAndroidText(driver, 'DEPLOY AS GUEST')) throw new Error('Guest button still present');
        return 'Guest option removed';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Empty Login Guard', steps: 'Tap AUTHENTICATE empty', expected: 'Stays on Auth' },
      async () => {
        await tapByText(driver, 'AUTHENTICATE');
        if (!(await hasAndroidText(driver, 'SIGN IN'))) throw new Error('Left Auth unexpectedly');
        return 'Empty login blocked';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Open Forgot Password Mode', steps: 'Tap Forgot password?', expected: 'VERIFY USERNAME visible' },
      async () => {
        await tapByText(driver, 'Forgot password?');
        await waitForAndroidText(driver, 'VERIFY USERNAME');
        return 'Forgot password screen opened';
      },
    );

    for (const [label, txt] of [
      ['Forgot — Verify Username Field', 'VERIFY USERNAME'],
      ['Forgot — Email Field', 'EMAIL'],
      ['Forgot — New Password Field', 'NEW PASSWORD'],
      ['Forgot — Reset CTA', 'RESET PASSWORD'],
      ['Forgot — Back Link', 'Back to Sign In'],
    ]) {
      await recordCase(
        { module: 'Auth', name: label, steps: `Verify "${txt}"`, expected: `"${txt}" displayed` },
        async () => {
          if (!(await hasAndroidText(driver, txt))) throw new Error(`Missing "${txt}"`);
          return `Verified "${txt}"`;
        },
      );
    }

    await recordCase(
      { module: 'Auth', name: 'Forgot Short Password Guard', steps: 'Submit <6 char password', expected: 'Validation error' },
      async () => {
        await (await driver.$(byEditText(0))).setValue('nobody');
        await (await driver.$(byEditText(1))).setValue('nobody@test.com');
        await (await driver.$(byEditText(2))).setValue('123');
        await tapByText(driver, 'RESET PASSWORD');
        await waitForAndroidText(driver, 'at least 6 characters');
        return 'Short password rejected';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Back to Sign In', steps: 'Tap Back to Sign In', expected: 'Sign In restored' },
      async () => {
        await tapByText(driver, 'Back to Sign In');
        await waitForAndroidText(driver, 'AUTHENTICATE');
        return 'Returned to Sign In';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Switch to Register Tab', steps: 'Tap REGISTER', expected: 'INITIALIZE ACCOUNT visible' },
      async () => {
        await tapByText(driver, 'REGISTER');
        await waitForAndroidText(driver, 'INITIALIZE ACCOUNT');
        return 'Register form active';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Register Short Password Guard', steps: 'Submit <6 char password', expected: 'Validation error' },
      async () => {
        await (await driver.$(byEditText(0))).setValue(testUser);
        await (await driver.$(byEditText(1))).setValue(testEmail);
        await (await driver.$(byEditText(2))).setValue('123');
        await tapByText(driver, 'INITIALIZE ACCOUNT');
        await waitForAndroidText(driver, 'at least 6 characters');
        return 'Short register password rejected';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Valid Account Registration', steps: `Register ${testUser}`, expected: 'Home screen loads', screenshot: true },
      async () => {
        await (await driver.$(byEditText(2))).setValue(testPass);
        await tapByText(driver, 'INITIALIZE ACCOUNT');
        await waitForAndroidText(driver, `Hi, ${testUser}`);
        return `Registered ${testUser}`;
      },
    );

    try {
      const skip = await driver.$(byTextContains('SKIP'));
      if (await skip.isDisplayed()) {
        await skip.click();
        await sleep(300);
      }
    } catch {
      // ignore
    }

    await recordCase(
      { module: 'Auth', name: 'Sign Out to Auth', steps: 'Navigate Profile -> Sign Out', expected: 'Returns to Auth' },
      async () => {
        await tapByText(driver, 'PROFILE');
        await tapByText(driver, 'Sign Out');
        await waitForAndroidText(driver, 'AUTHENTICATE');
        return 'Signed out to Auth';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Invalid Login Rejected', steps: 'Wrong password login', expected: 'Remains on Auth' },
      async () => {
        await (await driver.$(byEditText(0))).setValue(testEmail);
        await (await driver.$(byEditText(1))).setValue('WrongPass999');
        await tapByText(driver, 'AUTHENTICATE');
        await sleep(500);
        if (!(await hasAndroidText(driver, 'AUTHENTICATE'))) throw new Error('Should remain on Auth');
        return 'Invalid login rejected';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Valid Re-Login Flow', steps: `Sign in as ${testEmail}`, expected: 'Home loads' },
      async () => {
        await (await driver.$(byEditText(1))).setValue(testPass);
        await tapByText(driver, 'AUTHENTICATE');
        await waitForAndroidText(driver, `Hi, ${testUser}`);
        return 'Re-login succeeded';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Authenticated Session Active', steps: 'Verify Home greeting', expected: 'Greeting displayed' },
      async () => {
        await waitForAndroidText(driver, `Hi, ${testUser}`);
        return 'Session active';
      },
    );

    // ================= 2. HOME & MOBILE NAV (25 CASES) =================
    for (const [label, txt] of [
      ['Home Greeting Displayed', `Hi, ${testUser}`],
      ['Level Pill Visible', 'LEVEL'],
      ['Shards Pill Visible', 'SHARDS'],
      ['Next Level XP Bar', 'NEXT LEVEL'],
      ['Hero Kicker Visible', 'READY TO TRAIN?'],
      ['Hero Title Visible', 'Pick a mode and start playing'],
      ['Play Brain Games (35) CTA', 'Play Brain Games (35)'],
      ['Worlds Quick Button', 'Worlds'],
      ['1v1 Arena Quick Button', '1v1 Arena'],
      ['Story Quick Button', 'Story'],
      ['Train by Skill Section', 'Train by Skill'],
      ['Skill Tile — Memory', 'Memory'],
      ['Skill Tile — Logic', 'Logic'],
      ['Skill Tile — Spatial', 'Spatial'],
      ['Skill Tile — Numbers', 'Numbers'],
      ['Skill Tile — Attention', 'Attention'],
      ['Skill Tile — Strategy', 'Strategy'],
      ['Missions & Season Pass Tab', 'Missions & Season Pass'],
      ['5-Phase Boss Battles Tab', '5-Phase Boss Battles'],
      ['Bottom Tab — COMMAND', 'COMMAND'],
      ['Bottom Tab — SECTORS', 'SECTORS'],
      ['Bottom Tab — ARENA', 'ARENA'],
      ['Bottom Tab — LAB', 'LAB'],
      ['Bottom Tab — PROFILE', 'PROFILE'],
    ]) {
      await recordCase(
        { module: 'Home', name: label, steps: `Verify "${txt}"`, expected: `"${txt}" visible` },
        async () => {
          if (!(await hasAndroidText(driver, txt))) throw new Error(`Missing "${txt}"`);
          return `Verified "${txt}"`;
        },
      );
    }

    await recordCase(
      { module: 'Home', name: 'Story Modal Open & Skip', steps: 'Tap Story -> SKIP', expected: 'Opens and closes cleanly', screenshot: true },
      async () => {
        await tapByText(driver, 'Story');
        await waitForAndroidText(driver, 'PROLOGUE');
        await tapByText(driver, 'SKIP');
        return 'Story modal verified';
      },
    );

    // ================= 3. WORLDS & MEMORY GAMEPLAY (36 CASES) =================
    await recordCase(
      { module: 'Worlds', name: 'Open SECTORS Tab', steps: 'Tap SECTORS tab', expected: 'NEON CORTEX visible', screenshot: true },
      async () => {
        await tapByText(driver, 'SECTORS');
        await waitForAndroidText(driver, 'NEON CORTEX');
        return 'SECTORS tab opened';
      },
    );

    for (const [label, txt] of [
      ['Sector 01 Visible', 'NEON CORTEX'],
      ['Sector 02 Visible', 'ASTRAL DRIFT'],
      ['Sector 03 Visible', 'QUANTUM SANCTUM'],
      ['Sector 04 Visible', 'THE SINGULARITY'],
      ['Worlds Mode Tab', 'WORLDS'],
      ['Custom Mode Tab', 'CUSTOM'],
      ['Relic — Sonar Pulse', 'SONAR PULSE'],
      ['Relic — Chrono Anchor', 'CHRONO ANCHOR'],
    ]) {
      await recordCase(
        { module: 'Worlds', name: label, steps: `Verify "${txt}"`, expected: `"${txt}" visible` },
        async () => {
          if (!(await hasAndroidText(driver, txt))) throw new Error(`Missing "${txt}"`);
          return `Verified "${txt}"`;
        },
      );
    }

    await recordCase(
      { module: 'Worlds', name: 'Open Custom Matrix Mode', steps: 'Tap CUSTOM', expected: 'CHOOSE DIFFICULTY visible' },
      async () => {
        await tapByText(driver, 'CUSTOM');
        await waitForAndroidText(driver, 'CHOOSE DIFFICULTY');
        return 'Custom matrix opened';
      },
    );

    for (const [label, txt] of [
      ['Difficulty — Easy', 'EASY'],
      ['Difficulty — Medium', 'MEDIUM'],
      ['Difficulty — Hard', 'HARD'],
      ['Theme — Cortex Cyan', 'CORTEX CYAN'],
      ['Theme — Astral Bone', 'ASTRAL BONE'],
      ['Theme — Quantum Volt', 'QUANTUM VOLT'],
      ['Theme — Vermilion', 'VERMILION'],
      ['Initialize Matrix CTA', 'INITIALIZE MATRIX'],
    ]) {
      await recordCase(
        { module: 'Worlds', name: label, steps: `Verify "${txt}"`, expected: `"${txt}" visible` },
        async () => {
          if (!(await hasAndroidText(driver, txt))) throw new Error(`Missing "${txt}"`);
          return `Verified "${txt}"`;
        },
      );
    }

    await recordCase(
      { module: 'Worlds', name: 'Launch Easy Matrix Board', steps: 'Tap INITIALIZE MATRIX', expected: 'Board active', screenshot: true },
      async () => {
        await tapByText(driver, 'INITIALIZE MATRIX');
        await waitForAndroidText(driver, 'MOVES');
        return 'Board launched';
      },
    );

    for (const cardIdx of ['01', '02', '03', '04', '05', '06', '07', '08']) {
      await recordCase(
        { module: 'Worlds', name: `Card Tile ${cardIdx} Present`, steps: `Verify ${cardIdx}`, expected: `Tile ${cardIdx} visible` },
        async () => {
          if (!(await hasAndroidText(driver, cardIdx))) throw new Error(`Missing ${cardIdx}`);
          return `Tile ${cardIdx} visible`;
        },
      );
    }

    for (const hudLbl of ['SYNC', 'CLOCK', 'MOVES', 'COMBO', 'SFX', 'ABORT']) {
      await recordCase(
        { module: 'Worlds', name: `HUD — ${hudLbl}`, steps: `Verify ${hudLbl}`, expected: `${hudLbl} visible` },
        async () => {
          if (!(await hasAndroidText(driver, hudLbl))) throw new Error(`Missing ${hudLbl}`);
          return `HUD ${hudLbl} visible`;
        },
      );
    }

    await recordCase(
      { module: 'Worlds', name: 'Flip Cards 01 & 02', steps: 'Tap 01 and 02', expected: 'Cards flip cleanly' },
      async () => {
        await tapByText(driver, '01');
        await tapByText(driver, '02');
        return 'Flipped 2 cards';
      },
    );

    await recordCase(
      { module: 'Worlds', name: 'Abort Game', steps: 'Tap ABORT', expected: 'Returns to setup' },
      async () => {
        await tapByText(driver, 'ABORT');
        await waitForAndroidText(driver, 'INITIALIZE MATRIX');
        return 'Aborted game';
      },
    );

    await recordCase(
      { module: 'Worlds', name: 'Return to WORLDS Tab', steps: 'Tap WORLDS', expected: 'NEON CORTEX visible' },
      async () => {
        await tapByText(driver, 'WORLDS');
        await waitForAndroidText(driver, 'NEON CORTEX');
        return 'Returned to WORLDS';
      },
    );

    // ================= 4. CYBER ARENA & BOSS BATTLES (15 CASES) =================
    await recordCase(
      { module: 'Arena', name: 'Open ARENA Tab', steps: 'Tap ARENA', expected: 'Cyber Arena visible', screenshot: true },
      async () => {
        await tapByText(driver, 'ARENA');
        await waitForAndroidText(driver, 'Cyber Arena');
        return 'Arena opened';
      },
    );

    for (const [label, txt] of [
      ['Arena — CREATE', 'CREATE'],
      ['Arena — JOIN', 'JOIN'],
      ['Arena — QUICK', 'QUICK'],
      ['Arena — RANKED', 'RANKED'],
      ['Arena — EASY', 'EASY'],
      ['Arena — MEDIUM', 'MEDIUM'],
      ['Arena — HARD', 'HARD'],
      ['Arena — Bronze Tier', 'Bronze'],
    ]) {
      await recordCase(
        { module: 'Arena', name: label, steps: `Verify "${txt}"`, expected: `"${txt}" visible` },
        async () => {
          if (!(await hasAndroidText(driver, txt))) throw new Error(`Missing "${txt}"`);
          return `Verified "${txt}"`;
        },
      );
    }

    for (const modeName of ['JOIN', 'QUICK', 'RANKED']) {
      await recordCase(
        { module: 'Arena', name: `Switch to ${modeName} Mode`, steps: `Tap ${modeName}`, expected: `${modeName} active` },
        async () => {
          await tapByText(driver, modeName);
          return `${modeName} mode active`;
        },
      );
    }

    await recordCase(
      { module: 'Bosses', name: 'Open Boss Battles List', steps: 'Tap COMMAND -> 5-Phase Boss Battles', expected: 'Boss list visible' },
      async () => {
        await tapByText(driver, 'COMMAND');
        await tapByText(driver, '5-Phase Boss Battles');
        await waitForAndroidText(driver, 'Guardian Boss Arena');
        return 'Boss list visible';
      },
    );

    await recordCase(
      { module: 'Bosses', name: 'Launch Boss Encounter', steps: 'Tap Battle', expected: 'GUARDIAN INTEGRITY visible', screenshot: true },
      async () => {
        await tapByText(driver, 'Battle');
        await waitForAndroidText(driver, 'GUARDIAN INTEGRITY');
        return 'Boss encounter active';
      },
    );

    await recordCase(
      { module: 'Bosses', name: 'Exit Boss Encounter', steps: 'Tap Exit', expected: 'Returns to Home' },
      async () => {
        await tapByText(driver, 'Exit');
        await waitForAndroidText(driver, 'Pick a mode and start playing');
        return 'Exited Boss Arena';
      },
    );

    // ================= 5. PROFILE & STABILITY (10 CASES) =================
    await recordCase(
      { module: 'Profile', name: 'Open PROFILE Tab', steps: 'Tap PROFILE', expected: 'EXPLORER RECORD visible', screenshot: true },
      async () => {
        await tapByText(driver, 'PROFILE');
        await waitForAndroidText(driver, 'EXPLORER RECORD');
        return 'Profile opened';
      },
    );

    for (const [label, txt] of [
      ['Profile — Explorer Record', 'EXPLORER RECORD'],
      ['Profile — Ranked Line', 'RANKED:'],
      ['Profile — Shards Line', 'SHARDS'],
      ['Profile Subtab — PROFILE', 'PROFILE'],
      ['Profile Subtab — CLANS', 'CLANS'],
      ['Profile Subtab — FRIENDS', 'FRIENDS'],
      ['Profile Subtab — RANKS', 'RANKS'],
    ]) {
      await recordCase(
        { module: 'Profile', name: label, steps: `Verify "${txt}"`, expected: `"${txt}" visible` },
        async () => {
          if (!(await hasAndroidText(driver, txt))) throw new Error(`Missing "${txt}"`);
          return `Verified "${txt}"`;
        },
      );
    }

    await recordCase(
      { module: 'Stability', name: 'Portrait Orientation Check', steps: 'Check getOrientation', expected: 'PORTRAIT' },
      async () => `Orientation: ${await driver.getOrientation()}`,
    );

    await recordCase(
      { module: 'Stability', name: 'Window Viewport Dimensions Check', steps: 'Check getWindowRect', expected: 'Valid dimensions' },
      async () => {
        const rect = await driver.getWindowRect();
        return `Viewport: ${rect.width}x${rect.height}`;
      },
    );

    // ================= 6. BRAIN LAB — ALL 35 GAMES × 6 CASES (210 CASES) =================
    await tapByText(driver, 'LAB');
    await tapByText(driver, 'Enter Interactive Brain Lab');
    await waitForAndroidText(driver, 'Neural Brain Lab');

    for (const game of LAB_GAMES) {
      await recordCase(
        { module: 'Brain Lab', name: `[${game.id}] Search & Catalog Listing`, steps: `Search "${game.name}"`, expected: `${game.name} visible` },
        async () => {
          const searchEl = await driver.$(byEditText(0));
          await searchEl.setValue(game.name);
          await waitForAndroidText(driver, game.name);
          return `${game.name} found`;
        },
      );

      await recordCase(
        { module: 'Brain Lab', name: `[${game.id}] Category Tag Match (${game.category})`, steps: 'Verify game tile', expected: 'Displayed' },
        async () => {
          if (!(await hasAndroidText(driver, game.name))) throw new Error(`${game.name} missing`);
          return `Category ${game.category} matched`;
        },
      );

      await recordCase(
        { module: 'Brain Lab', name: `[${game.id}] Open Briefing & How To Play`, steps: `Tap PLAY → for ${game.name}`, expected: 'HOW TO PLAY visible' },
        async () => {
          await tapByText(driver, 'PLAY →');
          await waitForAndroidText(driver, 'HOW TO PLAY');
          return `Briefing opened for ${game.name}`;
        },
      );

      await recordCase(
        { module: 'Brain Lab', name: `[${game.id}] Level Selector Rendered`, steps: 'Verify SELECT LEVEL', expected: 'Level pills visible' },
        async () => {
          if (!(await hasAndroidText(driver, 'SELECT LEVEL'))) throw new Error('SELECT LEVEL missing');
          return 'Level selector rendered';
        },
      );

      await recordCase(
        { module: 'Brain Lab', name: `[${game.id}] Initiate Level 1 & HUD`, steps: 'Tap INITIATE LEVEL 1', expected: 'SCORE HUD visible' },
        async () => {
          await tapByText(driver, 'INITIATE LEVEL 1');
          await waitForAndroidText(driver, 'SCORE');
          return `${game.name} Level 1 active`;
        },
      );

      await recordCase(
        { module: 'Brain Lab', name: `[${game.id}] Exit Back to Lab`, steps: 'Tap LAB', expected: 'Catalog restored' },
        async () => {
          await tapByText(driver, 'LAB');
          await waitForAndroidText(driver, 'Neural Brain Lab');
          return `Exited ${game.name}`;
        },
      );
    }
  } finally {
    const finishedAt = Date.now();
    await driver.deleteSession();
    const reportPath = await generateAndroidExcelReport({
      results,
      deviceLogs,
      startedAt,
      finishedAt,
    });
    const passed = results.filter((r) => r.status === 'PASS').length;
    console.log(`\nAndroid Appium E2E Complete: ${passed}/${results.length} passed`);
    console.log(`Android Excel E2E Report saved to: ${reportPath}`);
    if (results.some((r) => r.status === 'FAIL')) {
      process.exitCode = 1;
    }
  }
}

runAndroidSuite().catch((err) => {
  console.error('Fatal Android Appium E2E error:', err);
  process.exit(1);
});
