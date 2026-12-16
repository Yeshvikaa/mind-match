# Mind Match — Baseline / Load Testing (100 Virtual Users · 1 Minute)

Standalone Node.js baseline load-testing suite that simulates **100 concurrent virtual users** running continuously for **1 minute (60 seconds)** against the Mind Match backend API and generates a multi-sheet **Excel (`.xlsx`) analysis report**.

## Setup

```bash
cd /Users/lokeshkumar/Desktop/mind-match/load-testing
npm install
```

## Run Load Test

Make sure the Mind Match backend is running (`http://localhost:5001`), then run:

```bash
npm test
```

For a quick 25-user / 10-second smoke test:
```bash
npm run test:quick
```

Optional environment variables:
- `API_BASE` (default: `http://localhost:5001/api`)
- `VUS` (default: `100`)
- `DURATION_SEC` (default: `60`)
- `THINK_TIME_MS` (default: `50`)

## Output

- **Excel Report**: `reports/mind-match-load-test-report.xlsx`
  - **Executive Summary**: RPS (`req/sec`), Average / Min / Max / P95 / P99 response times (`ms`), total requests, and success rate
  - **Endpoint Breakdown**: Per-endpoint RPS and latency metrics
  - **Per-Second Timeline**: Second-by-second RPS and response time progression over the 60s window
