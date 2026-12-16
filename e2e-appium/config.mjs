import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const CONFIG = {
  appiumHost: process.env.APPIUM_HOST || '127.0.0.1',
  appiumPort: Number(process.env.APPIUM_PORT || 4723),
  appiumPath: process.env.APPIUM_PATH || '/',
  timeoutMs: Number(process.env.TIMEOUT_MS || 20000),
  reportsDir: path.join(__dirname, 'reports'),
  screenshotsDir: path.join(__dirname, 'reports', 'screenshots'),
  reportFile: path.join(__dirname, 'reports', 'mind-match-android-e2e-report.xlsx'),
  capabilities: {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': process.env.ANDROID_DEVICE || 'Android Emulator',
    ...(process.env.APP_PATH
      ? { 'appium:app': process.env.APP_PATH }
      : {
          'appium:appPackage': process.env.APP_PACKAGE || 'com.mindmatch',
          'appium:appActivity': process.env.APP_ACTIVITY || '.MainActivity',
        }),
    'appium:noReset': false,
    'appium:newCommandTimeout': 180,
  },
};
