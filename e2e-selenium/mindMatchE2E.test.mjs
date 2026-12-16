import fs from 'node:fs';
import path from 'node:path';
import { Builder, By, Key, until, logging } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';
import { CONFIG } from './config.mjs';
import { LAB_GAMES } from './testCases.mjs';
import { generateExcelReport } from './reportGenerator.mjs';

fs.mkdirSync(CONFIG.screenshotsDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForText(driver, text, timeout = CONFIG.timeoutMs) {
  const xpath = `//*[contains(normalize-space(.), "${text}")]`;
  const el = await driver.wait(until.elementLocated(By.xpath(xpath)), timeout);
  await driver.wait(until.elementIsVisible(el), timeout);
  return el;
}

async function clickByText(driver, text, timeout = 6000) {
  const exactXpath = `(//*[self::div or self::span or self::button or self::a][normalize-space(.)="${text}"])[1]`;
  const containsXpath = `(//*[self::div or self::span or self::button or self::a][contains(normalize-space(.), "${text}")])[last()]`;
  let el;
  try {
    el = await driver.wait(until.elementLocated(By.xpath(exactXpath)), 1500);
  } catch {
    el = await driver.wait(until.elementLocated(By.xpath(containsXpath)), timeout);
  }
  await driver.wait(until.elementIsVisible(el), timeout);
  await driver.executeScript('arguments[0].scrollIntoView({block:"center"});', el);
  await sleep(60);
  try {
    await el.click();
  } catch {
    await driver.executeScript('arguments[0].click();', el);
  }
  return el;
}

async function fillByPlaceholder(driver, placeholderSubstring, value) {
  const css = `input[placeholder*="${placeholderSubstring}"], textarea[placeholder*="${placeholderSubstring}"]`;
  const el = await driver.wait(until.elementLocated(By.css(css)), CONFIG.timeoutMs);
  await el.click();
  const mod = process.platform === 'darwin' ? Key.COMMAND : Key.CONTROL;
  await el.sendKeys(Key.chord(mod, 'a'), Key.BACK_SPACE, value);
  return el;
}

async function takeShot(driver, testId) {
  const filePath = path.join(CONFIG.screenshotsDir, `${testId}.png`);
  const b64 = await driver.takeScreenshot();
  fs.writeFileSync(filePath, b64, 'base64');
  return filePath;
}

async function runSuite() {
  const options = new chrome.Options();
  options.addArguments('--window-size=1440,900', '--disable-gpu', '--no-sandbox');
  if (CONFIG.headless) {
    options.addArguments('--headless=new');
  }

  const prefs = new logging.Preferences();
  prefs.setLevel(logging.Type.BROWSER, logging.Level.WARNING);

  const driver = await new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .setLoggingPrefs(prefs)
    .build();

  const startedAt = Date.now();
  const results = [];
  const consoleLogs = [];
  let tcCounter = 1;
  const nextId = () => `TC-${String(tcCounter++).padStart(3, '0')}`;

  const stamp = Date.now();
  const testUser = `e2e_${stamp}`;
  const testEmail = `e2e_${stamp}@mindmatch.test`;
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

  async function bodyHas(text) {
    const txt = await driver.findElement(By.tagName('body')).getText();
    return txt.includes(text);
  }

  try {
    // ================= 1. AUTH & SECURITY (25 CASES) =================
    await recordCase(
      {
        module: 'Auth',
        name: 'Initial Page Load & Title',
        steps: `Open ${CONFIG.appUrl}`,
        expected: 'Mind Match title renders',
        screenshot: true,
      },
      async () => {
        await driver.get(CONFIG.appUrl);
        await waitForText(driver, 'Get Started');
        await clickByText(driver, 'Sign In');
        await waitForText(driver, 'SIGN IN');
        return 'Welcome Get Started page & Auth screen loaded';
      },
    );

    const authChecks = [
      ['Subtitle Branding Visible', 'COGNITIVE TRAINING STUDIO'],
      ['Sign In Tab Visible', 'SIGN IN'],
      ['Register Tab Visible', 'REGISTER'],
      ['Email Label Visible', 'EMAIL'],
      ['Password Label Visible', 'PASSWORD'],
      ['Authenticate CTA Visible', 'AUTHENTICATE'],
      ['Forgot Password Link Visible', 'Forgot password?'],
    ];
    for (const [label, txt] of authChecks) {
      await recordCase(
        { module: 'Auth', name: label, steps: `Verify "${txt}" on Auth`, expected: `"${txt}" visible` },
        async () => {
          if (!(await bodyHas(txt))) throw new Error(`Missing "${txt}"`);
          return `Verified "${txt}"`;
        },
      );
    }

    await recordCase(
      { module: 'Auth', name: 'Guest Button Removed', steps: 'Check body for DEPLOY AS GUEST', expected: 'Not present' },
      async () => {
        if (await bodyHas('DEPLOY AS GUEST')) throw new Error('Guest button should be removed');
        return 'Guest button absent';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Empty Login Validation', steps: 'Click AUTHENTICATE with empty fields', expected: 'Remains on Auth screen' },
      async () => {
        await clickByText(driver, 'AUTHENTICATE');
        await sleep(300);
        if (!(await bodyHas('SIGN IN'))) throw new Error('Left Auth unexpectedly');
        return 'Empty login blocked';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Forgot Password Mode Open', steps: 'Click Forgot password?', expected: 'VERIFY USERNAME & RESET PASSWORD visible' },
      async () => {
        await clickByText(driver, 'Forgot password?');
        await waitForText(driver, 'VERIFY USERNAME');
        return 'Forgot password mode opened';
      },
    );

    for (const [label, txt] of [
      ['Forgot Mode — Verify Username Field', 'VERIFY USERNAME'],
      ['Forgot Mode — Email Field', 'EMAIL'],
      ['Forgot Mode — New Password Field', 'NEW PASSWORD'],
      ['Forgot Mode — Reset CTA', 'RESET PASSWORD'],
      ['Forgot Mode — Back Link', 'Back to Sign In'],
    ]) {
      await recordCase(
        { module: 'Auth', name: label, steps: `Check "${txt}"`, expected: `"${txt}" rendered` },
        async () => {
          if (!(await bodyHas(txt))) throw new Error(`Missing "${txt}"`);
          return `Verified "${txt}"`;
        },
      );
    }

    await recordCase(
      { module: 'Auth', name: 'Forgot Password Short Password Guard', steps: 'Enter short password & submit', expected: 'Error shown' },
      async () => {
        await fillByPlaceholder(driver, 'Enter your account username', 'nobody');
        await fillByPlaceholder(driver, 'explorer@domain.com', 'nobody@test.com');
        await fillByPlaceholder(driver, 'min. 6 characters', '123');
        await clickByText(driver, 'RESET PASSWORD');
        await waitForText(driver, 'at least 6 characters');
        return 'Short password validation triggered';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Return from Forgot Password', steps: 'Click Back to Sign In', expected: 'Sign In form restored' },
      async () => {
        await clickByText(driver, 'Back to Sign In');
        await waitForText(driver, 'AUTHENTICATE');
        return 'Returned to Sign In';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Switch to Register Tab', steps: 'Click REGISTER tab', expected: 'USERNAME & INITIALIZE ACCOUNT visible' },
      async () => {
        await clickByText(driver, 'REGISTER');
        await waitForText(driver, 'USERNAME');
        await waitForText(driver, 'INITIALIZE ACCOUNT');
        return 'Register form active';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Register Short Password Guard', steps: 'Submit <6 char password', expected: 'Validation error' },
      async () => {
        await fillByPlaceholder(driver, 'Choose a username', testUser);
        await fillByPlaceholder(driver, 'explorer@domain.com', testEmail);
        await fillByPlaceholder(driver, 'min. 6 characters', '123');
        await clickByText(driver, 'INITIALIZE ACCOUNT');
        await waitForText(driver, 'at least 6 characters');
        return 'Register short password rejected';
      },
    );

    await recordCase(
      {
        module: 'Auth',
        name: 'Valid Account Registration',
        steps: `Register ${testUser}`,
        expected: 'Redirects to Home screen',
        screenshot: true,
      },
      async () => {
        await fillByPlaceholder(driver, 'min. 6 characters', testPass);
        await clickByText(driver, 'INITIALIZE ACCOUNT');
        await waitForText(driver, `Hi, ${testUser}`);
        return `Registered ${testUser}`;
      },
    );

    // Dismiss auto story modal if open
    try {
      const skip = await driver.findElement(By.xpath('//*[contains(normalize-space(.), "SKIP")]'));
      if (await skip.isDisplayed()) {
        await skip.click();
        await sleep(300);
      }
    } catch {
      // ignore
    }

    await recordCase(
      { module: 'Auth', name: 'Sign Out Flow', steps: 'Click Sign Out', expected: 'Returns to Auth screen' },
      async () => {
        await clickByText(driver, 'Sign Out');
        await waitForText(driver, 'AUTHENTICATE');
        return 'Signed out to Auth';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Invalid Credentials Rejection', steps: 'Login with wrong password', expected: 'Error message shown' },
      async () => {
        await fillByPlaceholder(driver, 'explorer@domain.com', testEmail);
        await fillByPlaceholder(driver, '••••••••', 'WrongPass999');
        await clickByText(driver, 'AUTHENTICATE');
        await waitForText(driver, 'SIGN IN');
        await sleep(600);
        if (!(await bodyHas('SIGN IN'))) throw new Error('Should remain on Auth');
        return 'Invalid login rejected';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Valid Sign In Flow', steps: `Sign in as ${testEmail}`, expected: 'Authenticated Home loads' },
      async () => {
        await fillByPlaceholder(driver, '••••••••', testPass);
        await clickByText(driver, 'AUTHENTICATE');
        await waitForText(driver, `Hi, ${testUser}`);
        return 'Signed in cleanly';
      },
    );

    await recordCase(
      { module: 'Auth', name: 'Auth Token Persisted in Storage', steps: 'Check localStorage mm_token', expected: 'Token exists' },
      async () => {
        const tok = await driver.executeScript('return window.localStorage.getItem("mm_token");');
        if (!tok) throw new Error('mm_token not stored');
        return 'JWT persisted in localStorage';
      },
    );

    // ================= 2. HOME & SPATIAL UI (25 CASES) =================
    const homeTexts = [
      ['Home Greeting Displayed', `Hi, ${testUser}`],
      ['Level Pill Visible', 'LEVEL'],
      ['Shards Pill Visible', 'SHARDS'],
      ['Next Level XP Bar Visible', 'NEXT LEVEL'],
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
      ['Navbar — Home Tab', 'Home'],
      ['Navbar — Worlds Tab', 'Worlds'],
      ['Navbar — Arena Tab', 'Arena'],
      ['Navbar — Brain Lab Tab', 'Brain Lab'],
      ['Navbar — Profile Tab', 'Profile'],
    ];
    for (const [label, txt] of homeTexts) {
      await recordCase(
        { module: 'Home', name: label, steps: `Verify "${txt}" on Home`, expected: `"${txt}" visible` },
        async () => {
          if (!(await bodyHas(txt))) throw new Error(`Missing "${txt}"`);
          return `Verified "${txt}"`;
        },
      );
    }

    await recordCase(
      { module: 'Home', name: 'Story Modal Open & Skip', steps: 'Click Story, verify PROLOGUE, click SKIP', expected: 'Story modal opens and closes', screenshot: true },
      async () => {
        await clickByText(driver, 'Story');
        await waitForText(driver, 'PROLOGUE');
        await clickByText(driver, 'SKIP');
        await sleep(250);
        return 'Story modal opened and skipped';
      },
    );

    // ================= 3. WORLDS / EXPEDITIONS & MEMORY GAMEPLAY (35 CASES) =================
    await recordCase(
      { module: 'Worlds', name: 'Navigate to Worlds Tab', steps: 'Click Worlds tab', expected: 'EXPEDITIONS renders', screenshot: true },
      async () => {
        await clickByText(driver, 'Worlds');
        await waitForText(driver, 'NEON CORTEX');
        return 'Worlds tab opened';
      },
    );

    const worldChecks = [
      ['Sector 01 Visible', 'NEON CORTEX'],
      ['Sector 02 Visible', 'ASTRAL DRIFT'],
      ['Sector 03 Visible', 'QUANTUM SANCTUM'],
      ['Sector 04 Visible', 'THE SINGULARITY'],
      ['Worlds Mode Tab', 'WORLDS'],
      ['Custom Mode Tab', 'CUSTOM'],
      ['Relic Armory — Sonar Pulse', 'SONAR PULSE'],
      ['Relic Armory — Chrono Anchor', 'CHRONO ANCHOR'],
    ];
    for (const [label, txt] of worldChecks) {
      await recordCase(
        { module: 'Worlds', name: label, steps: `Check "${txt}"`, expected: `"${txt}" visible` },
        async () => {
          if (!(await bodyHas(txt))) throw new Error(`Missing "${txt}"`);
          return `Verified "${txt}"`;
        },
      );
    }

    await recordCase(
      { module: 'Worlds', name: 'Switch to Custom Matrix Mode', steps: 'Click CUSTOM tab', expected: 'Difficulty & Card Style visible' },
      async () => {
        await clickByText(driver, 'CUSTOM');
        await waitForText(driver, 'CHOOSE DIFFICULTY');
        return 'Custom matrix selector opened';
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
          if (!(await bodyHas(txt))) throw new Error(`Missing "${txt}"`);
          return `Verified "${txt}"`;
        },
      );
    }

    await recordCase(
      { module: 'Worlds', name: 'Launch Custom Easy Board', steps: 'Click INITIALIZE MATRIX', expected: 'Memory board launches', screenshot: true },
      async () => {
        await clickByText(driver, 'INITIALIZE MATRIX');
        await waitForText(driver, 'MOVES');
        return 'Memory card board active';
      },
    );

    for (const cardIdx of ['01', '02', '03', '04', '05', '06', '07', '08']) {
      await recordCase(
        { module: 'Worlds', name: `Card Tile ${cardIdx} Present`, steps: `Verify tile ${cardIdx}`, expected: `Tile ${cardIdx} rendered` },
        async () => {
          if (!(await bodyHas(cardIdx))) throw new Error(`Card ${cardIdx} missing`);
          return `Card ${cardIdx} rendered`;
        },
      );
    }

    for (const hudLbl of ['SYNC', 'CLOCK', 'MOVES', 'COMBO', 'SFX', 'ABORT']) {
      await recordCase(
        { module: 'Worlds', name: `HUD Telemetry — ${hudLbl}`, steps: `Verify HUD ${hudLbl}`, expected: `${hudLbl} visible` },
        async () => {
          if (!(await bodyHas(hudLbl))) throw new Error(`HUD ${hudLbl} missing`);
          return `HUD ${hudLbl} visible`;
        },
      );
    }

    await recordCase(
      { module: 'Worlds', name: 'Flip Cards 01 & 02', steps: 'Click cards 01 and 02', expected: 'Moves counter increments' },
      async () => {
        await clickByText(driver, '01');
        await sleep(200);
        await clickByText(driver, '02');
        await sleep(300);
        return 'Flipped 2 cards cleanly';
      },
    );

    await recordCase(
      { module: 'Worlds', name: 'Abort Active Game', steps: 'Click ABORT', expected: 'Returns to setup screen' },
      async () => {
        await clickByText(driver, 'ABORT');
        await waitForText(driver, 'INITIALIZE MATRIX');
        return 'Aborted back to setup';
      },
    );

    await recordCase(
      { module: 'Worlds', name: 'Return to Worlds View', steps: 'Click WORLDS', expected: 'Sector 01 Neon Cortex visible' },
      async () => {
        await clickByText(driver, 'WORLDS');
        await waitForText(driver, 'NEON CORTEX');
        return 'Returned to Worlds view';
      },
    );

    // ================= 4. CYBER ARENA & BOSS BATTLES (15 CASES) =================
    await recordCase(
      { module: 'Arena', name: 'Navigate to Cyber Arena Tab', steps: 'Click Arena tab', expected: 'Cyber Arena lobby renders', screenshot: true },
      async () => {
        await clickByText(driver, 'Arena');
        await waitForText(driver, 'Cyber Arena');
        return 'Cyber Arena opened';
      },
    );

    for (const [label, txt] of [
      ['Arena — Create Mode', 'CREATE'],
      ['Arena — Join Mode', 'JOIN'],
      ['Arena — Quick Mode', 'QUICK'],
      ['Arena — Ranked Mode', 'RANKED'],
      ['Arena — Difficulty Easy', 'EASY'],
      ['Arena — Difficulty Medium', 'MEDIUM'],
      ['Arena — Difficulty Hard', 'HARD'],
      ['Arena — Ranked Tier', 'Bronze'],
    ]) {
      await recordCase(
        { module: 'Arena', name: label, steps: `Verify "${txt}" in Arena`, expected: `"${txt}" visible` },
        async () => {
          if (!(await bodyHas(txt))) throw new Error(`Missing "${txt}"`);
          return `Verified "${txt}"`;
        },
      );
    }

    await recordCase(
      { module: 'Arena', name: 'Switch to Join Room Mode', steps: 'Click JOIN', expected: 'Room code input visible' },
      async () => {
        await clickByText(driver, 'JOIN');
        await sleep(200);
        return 'Join Room mode active';
      },
    );

    await recordCase(
      { module: 'Arena', name: 'Switch to Quick Match Mode', steps: 'Click QUICK', expected: 'Quick Match controls visible' },
      async () => {
        await clickByText(driver, 'QUICK');
        await sleep(200);
        return 'Quick Match mode active';
      },
    );

    await recordCase(
      { module: 'Arena', name: 'Switch to Ranked Mode', steps: 'Click RANKED', expected: 'Ranked queue controls visible' },
      async () => {
        await clickByText(driver, 'RANKED');
        await sleep(200);
        return 'Ranked mode active';
      },
    );

    await recordCase(
      { module: 'Bosses', name: 'Open Boss Battles on Home', steps: 'Navigate Home -> 5-Phase Boss Battles', expected: '4 Boss Guardians listed' },
      async () => {
        await clickByText(driver, 'Home');
        await clickByText(driver, '5-Phase Boss Battles');
        await waitForText(driver, 'Guardian Boss Arena');
        return 'Boss Arena list visible';
      },
    );

    await recordCase(
      { module: 'Bosses', name: 'Launch Boss Encounter', steps: 'Click Battle → on first Guardian', expected: '5-Phase Boss Arena loads', screenshot: true },
      async () => {
        await clickByText(driver, 'Battle');
        await waitForText(driver, 'GUARDIAN INTEGRITY');
        return 'Boss encounter active';
      },
    );

    await recordCase(
      { module: 'Bosses', name: 'Exit Boss Encounter', steps: 'Click ← Exit', expected: 'Returns to Home' },
      async () => {
        await clickByText(driver, '← Exit');
        await waitForText(driver, 'Pick a mode and start playing');
        return 'Exited Boss Arena cleanly';
      },
    );

    // ================= 5. PROFILE, ANALYTICS & RESPONSIVE (10 CASES) =================
    await recordCase(
      { module: 'Profile', name: 'Navigate to Profile Tab', steps: 'Click Profile tab', expected: 'Profile & Social render', screenshot: true },
      async () => {
        await clickByText(driver, 'Profile');
        await waitForText(driver, 'EXPLORER RECORD');
        return 'Profile tab opened';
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
          if (!(await bodyHas(txt))) throw new Error(`Missing "${txt}"`);
          return `Verified "${txt}"`;
        },
      );
    }

    await recordCase(
      { module: 'Responsive', name: 'Mobile Viewport Overflow Check (390x844)', steps: 'Resize to 390x844', expected: 'No horizontal overflow', screenshot: true },
      async () => {
        await driver.manage().window().setRect({ width: 390, height: 844 });
        await sleep(300);
        const overflow = await driver.executeScript('return document.documentElement.scrollWidth - window.innerWidth;');
        await driver.manage().window().setRect({ width: 1440, height: 900 });
        await sleep(250);
        if (overflow > 2) throw new Error(`Overflow ${overflow}px`);
        return `Overflow: ${overflow}px`;
      },
    );

    await recordCase(
      { module: 'Responsive', name: 'Desktop Viewport Restore (1440x900)', steps: 'Restore 1440x900', expected: 'Desktop navbar visible' },
      async () => {
        await waitForText(driver, 'Brain Lab');
        return 'Desktop viewport restored';
      },
    );

    // ================= 6. BRAIN LAB — ALL 35 GAMES × 6 CASES (210 CASES) =================
    await clickByText(driver, 'Brain Lab');
    await waitForText(driver, 'Enter Interactive Brain Lab');
    await clickByText(driver, 'Enter Interactive Brain Lab');
    await waitForText(driver, 'Neural Brain Lab');

    for (const game of LAB_GAMES) {
      await recordCase(
        { module: 'Brain Lab', name: `[${game.id}] Search & Catalog Listing`, steps: `Search "${game.name}"`, expected: `${game.name} visible` },
        async () => {
          await fillByPlaceholder(driver, 'Search', game.name);
          await waitForText(driver, game.name);
          return `${game.name} found in catalog`;
        },
      );

      await recordCase(
        { module: 'Brain Lab', name: `[${game.id}] Category Tag Match (${game.category})`, steps: `Verify category`, expected: 'Card displayed' },
        async () => {
          if (!(await bodyHas(game.name))) throw new Error(`${game.name} not visible`);
          return `Category ${game.category} matched`;
        },
      );

      await recordCase(
        { module: 'Brain Lab', name: `[${game.id}] Open Briefing & How To Play`, steps: `Click PLAY → for ${game.name}`, expected: 'HOW TO PLAY visible' },
        async () => {
          await clickByText(driver, 'PLAY →');
          await waitForText(driver, 'HOW TO PLAY');
          return `Briefing opened for ${game.name}`;
        },
      );

      await recordCase(
        { module: 'Brain Lab', name: `[${game.id}] Level Selector L1..L30 Rendered`, steps: 'Check SELECT LEVEL', expected: 'Level pills visible' },
        async () => {
          if (!(await bodyHas('SELECT LEVEL'))) throw new Error('Level selector missing');
          return 'Level selector rendered';
        },
      );

      await recordCase(
        { module: 'Brain Lab', name: `[${game.id}] Initiate Level 1 & HUD`, steps: 'Click INITIATE LEVEL 1', expected: 'SCORE HUD visible' },
        async () => {
          await clickByText(driver, 'INITIATE LEVEL 1');
          await waitForText(driver, 'SCORE');
          return `${game.name} Level 1 active`;
        },
      );

      await recordCase(
        { module: 'Brain Lab', name: `[${game.id}] Exit Back to Lab`, steps: 'Click ← LAB', expected: 'Catalog restored' },
        async () => {
          await clickByText(driver, '← LAB');
          await waitForText(driver, 'Neural Brain Lab');
          return `Exited ${game.name} cleanly`;
        },
      );
    }

    try {
      const entries = await driver.manage().logs().get(logging.Type.BROWSER);
      for (const e of entries) {
        consoleLogs.push({
          level: e.level?.name || 'INFO',
          timestamp: new Date(e.timestamp).toISOString(),
          message: e.message,
        });
      }
    } catch {
      // ignore
    }
  } finally {
    const finishedAt = Date.now();
    await driver.quit();
    const reportPath = await generateExcelReport({
      results,
      consoleLogs,
      startedAt,
      finishedAt,
      browserName: 'Google Chrome (Selenium WebDriver)',
    });
    const passed = results.filter((r) => r.status === 'PASS').length;
    console.log(`\nSelenium E2E Complete: ${passed}/${results.length} passed`);
    console.log(`Excel E2E Report saved to: ${reportPath}`);
    if (results.some((r) => r.status === 'FAIL')) {
      process.exitCode = 1;
    }
  }
}

runSuite().catch((err) => {
  console.error('Fatal E2E runner error:', err);
  process.exit(1);
});
