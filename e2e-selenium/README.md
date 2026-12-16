# Mind Match — Selenium End-to-End Test Suite & Excel Report

Standalone Node.js Selenium WebDriver test suite for **Mind Match** that tests all core flows end-to-end and generates a multi-sheet Excel analysis report (`.xlsx`).

## Setup

```bash
cd /Users/lokeshkumar/Desktop/mind-match/e2e-selenium
npm install
```

## Run End-to-End Tests

Make sure the backend (`http://localhost:5001`) and frontend (`http://localhost:5173`) are running, then run:

```bash
npm test
```

Or run headless:

```bash
npm run test:headless
```

## Output

- **Excel Report**: `reports/mind-match-e2e-report.xlsx`
  - **Executive Summary**: Pass/Fail counts, Pass Rate %, duration, environment metadata
  - **Detailed Test Cases**: Step-by-step expected vs actual results, color-coded `PASS`/`FAIL`, duration, screenshot path, and errors
  - **Module Analysis**: Per-module breakdown (`Auth`, `Home`, `Worlds`, `Arena`, `Brain Lab`, `Profile`, `Responsive`)
  - **Browser Console Logs**: Captured warnings/errors during the run
- **Screenshots**: `reports/screenshots/*.png`
