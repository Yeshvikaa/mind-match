import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const CONFIG = {
  apiBase: process.env.API_BASE || 'http://localhost:5001/api',
  vus: Number(process.env.VUS || 100),
  durationSec: Number(process.env.DURATION_SEC || 60),
  thinkTimeMs: Number(process.env.THINK_TIME_MS || 50),
  reportsDir: path.join(__dirname, 'reports'),
  reportFile: path.join(__dirname, 'reports', 'mind-match-load-test-report.xlsx'),
};
