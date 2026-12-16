import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const CONFIG = {
  appUrl: process.env.APP_URL || 'http://localhost:5173',
  apiUrl: process.env.API_URL || 'http://localhost:5001/api',
  headless: process.env.HEADLESS === 'true',
  timeoutMs: Number(process.env.TIMEOUT_MS || 15000),
  reportsDir: path.join(__dirname, 'reports'),
  screenshotsDir: path.join(__dirname, 'reports', 'screenshots'),
  reportFile: path.join(__dirname, 'reports', 'mind-match-e2e-report.xlsx'),
};
