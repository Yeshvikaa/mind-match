import { performance } from 'node:perf_hooks';
import { CONFIG } from './config.mjs';
import { generateLoadExcelReport } from './reportGenerator.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const percentile = (sorted, p) => {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Math.round(sorted[idx] * 10) / 10;
};

async function obtainLoadToken() {
  const email = `loadtest_${Date.now()}@mindmatch.test`;
  const username = `loadtest_${Date.now()}`;
  const password = 'LoadTestPassword123!';
  try {
    const res = await fetch(`${CONFIG.apiBase}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password }),
    });
    const data = await res.json();
    if (data?.token) return data.token;
  } catch {
    // fallback to unauthenticated-only endpoints if auth register unavailable
  }
  return null;
}

async function runLoadTest() {
  console.log(`\n🚀 Starting Mind Match Baseline / Load Test`);
  console.log(`   Target API : ${CONFIG.apiBase}`);
  console.log(`   Virtual Users: ${CONFIG.vus}`);
  console.log(`   Duration     : ${CONFIG.durationSec}s\n`);

  const token = await obtainLoadToken();
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const endpoints = [
    { name: '/game/leaderboard', method: 'GET', headers: {} },
    { name: '/health', method: 'GET', headers: {}, rootLevel: true },
    ...(token
      ? [
          { name: '/auth/profile', method: 'GET', headers: authHeaders },
          { name: '/odyssey/state', method: 'GET', headers: authHeaders },
          { name: '/odyssey/lab/catalog', method: 'GET', headers: authHeaders },
          { name: '/expeditions', method: 'GET', headers: authHeaders },
          { name: '/challenges', method: 'GET', headers: authHeaders },
          { name: '/game/stats', method: 'GET', headers: authHeaders },
        ]
      : []),
  ];

  const apiRoot = CONFIG.apiBase.replace(/\/api\/?$/, '');
  const startedAt = Date.now();
  const deadline = startedAt + CONFIG.durationSec * 1000;

  const allLatencies = [];
  let successCount = 0;
  let failCount = 0;

  const perEndpoint = new Map();
  for (const ep of endpoints) {
    perEndpoint.set(ep.name, { name: ep.name, method: ep.method, latencies: [], ok: 0, fail: 0 });
  }

  const perSecond = new Map();

  const progressTimer = setInterval(() => {
    const elapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const total = successCount + failCount;
    const rps = Math.round((total / elapsedSec) * 10) / 10;
    const recent = allLatencies.slice(-200);
    const avg = recent.length
      ? Math.round((recent.reduce((a, b) => a + b, 0) / recent.length) * 10) / 10
      : 0;
    console.log(`   [${elapsedSec}s/${CONFIG.durationSec}s] ${rps} req/sec | recent avg: ${avg}ms | ok: ${successCount} | fail: ${failCount}`);
  }, 5000);

  async function virtualUser(vuIndex) {
    let step = vuIndex;
    while (Date.now() < deadline) {
      const ep = endpoints[step % endpoints.length];
      step += 1;
      const url = ep.rootLevel ? `${apiRoot}${ep.name}` : `${CONFIG.apiBase}${ep.name}`;
      const t0 = performance.now();
      let ok = false;

      try {
        const res = await fetch(url, { method: ep.method, headers: ep.headers });
        await res.arrayBuffer();
        ok = res.status >= 200 && res.status < 400;
      } catch {
        ok = false;
      }

      const dt = performance.now() - t0;
      allLatencies.push(dt);

      const epStat = perEndpoint.get(ep.name);
      epStat.latencies.push(dt);
      if (ok) {
        successCount += 1;
        epStat.ok += 1;
      } else {
        failCount += 1;
        epStat.fail += 1;
      }

      const secBucket = Math.min(CONFIG.durationSec, Math.max(1, Math.ceil((Date.now() - startedAt) / 1000)));
      if (!perSecond.has(secBucket)) {
        perSecond.set(secBucket, { sum: 0, count: 0, errors: 0, max: 0 });
      }
      const b = perSecond.get(secBucket);
      b.sum += dt;
      b.count += 1;
      if (!ok) b.errors += 1;
      if (dt > b.max) b.max = dt;

      if (CONFIG.thinkTimeMs > 0) {
        await sleep(CONFIG.thinkTimeMs);
      }
    }
  }

  await Promise.all(Array.from({ length: CONFIG.vus }, (_, i) => virtualUser(i)));
  clearInterval(progressTimer);

  const finishedAt = Date.now();
  const actualDurationSec = Math.max(0.1, (finishedAt - startedAt) / 1000);
  const totalRequests = successCount + failCount;
  const sorted = [...allLatencies].sort((a, b) => a - b);

  const summary = {
    totalRequests,
    successCount,
    failCount,
    successRate: totalRequests > 0 ? Math.round((successCount / totalRequests) * 1000) / 10 : 0,
    rps: Math.round((totalRequests / actualDurationSec) * 10) / 10,
    avgMs: sorted.length
      ? Math.round((sorted.reduce((a, b) => a + b, 0) / sorted.length) * 10) / 10
      : 0,
    minMs: sorted.length ? Math.round(sorted[0] * 10) / 10 : 0,
    maxMs: sorted.length ? Math.round(sorted[sorted.length - 1] * 10) / 10 : 0,
    p95Ms: percentile(sorted, 95),
    p99Ms: percentile(sorted, 99),
  };

  const endpointStats = Array.from(perEndpoint.values()).map((ep) => {
    const s = [...ep.latencies].sort((a, b) => a - b);
    const total = ep.ok + ep.fail;
    return {
      name: ep.name,
      method: ep.method,
      total,
      rps: Math.round((total / actualDurationSec) * 10) / 10,
      ok: ep.ok,
      fail: ep.fail,
      avgMs: s.length ? Math.round((s.reduce((a, b) => a + b, 0) / s.length) * 10) / 10 : 0,
      minMs: s.length ? Math.round(s[0] * 10) / 10 : 0,
      maxMs: s.length ? Math.round(s[s.length - 1] * 10) / 10 : 0,
      p95Ms: percentile(s, 95),
    };
  });

  const timeline = [];
  for (let sec = 1; sec <= CONFIG.durationSec; sec += 1) {
    const b = perSecond.get(sec) || { sum: 0, count: 0, errors: 0, max: 0 };
    timeline.push({
      second: sec,
      rps: b.count,
      errors: b.errors,
      avgMs: b.count > 0 ? Math.round((b.sum / b.count) * 10) / 10 : 0,
      maxMs: Math.round(b.max * 10) / 10,
    });
  }

  console.log('\n========================================');
  console.log('📊 BASELINE / LOAD TEST RESULTS');
  console.log('========================================');
  console.log(`Requests per second (RPS) : ${summary.rps} req/sec`);
  console.log(`Total Requests            : ${summary.totalRequests} (${summary.successCount} ok, ${summary.failCount} failed)`);
  console.log(`Success Rate              : ${summary.successRate}%`);
  console.log(`Response Time (Average)   : ${summary.avgMs} ms`);
  console.log(`Response Time (Min)       : ${summary.minMs} ms`);
  console.log(`Response Time (Max)       : ${summary.maxMs} ms`);
  console.log(`Response Time (P95 / P99) : ${summary.p95Ms} ms / ${summary.p99Ms} ms`);
  console.log('========================================\n');

  const reportPath = await generateLoadExcelReport({
    summary,
    endpointStats,
    timeline,
    startedAt,
    finishedAt,
  });
  console.log(`Excel Load Test Report saved to: ${reportPath}`);
}

runLoadTest().catch((err) => {
  console.error('Load test failed:', err);
  process.exit(1);
});
