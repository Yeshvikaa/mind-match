import fs from 'node:fs';
import ExcelJS from 'exceljs';
import { CONFIG } from './config.mjs';

export async function generateLoadExcelReport({
  summary,
  endpointStats,
  timeline,
  startedAt,
  finishedAt,
}) {
  fs.mkdirSync(CONFIG.reportsDir, { recursive: true });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Mind Match Load Testing Suite';
  workbook.created = new Date();

  // 1. Executive Summary
  const sumSheet = workbook.addWorksheet('Executive Summary');
  sumSheet.columns = [
    { key: 'metric', width: 32 },
    { key: 'value', width: 36 },
  ];

  const titleRow = sumSheet.addRow(['MIND MATCH — BASELINE / LOAD TEST REPORT', '']);
  sumSheet.mergeCells('A1:B1');
  titleRow.font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } };
  titleRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF142622' } };
  titleRow.alignment = { vertical: 'middle', horizontal: 'left' };
  titleRow.height = 34;

  sumSheet.addRow([]);

  const rows = [
    ['Target API Base', CONFIG.apiBase],
    ['Virtual Users (Concurrent)', CONFIG.vus],
    ['Test Duration (seconds)', CONFIG.durationSec],
    ['Run Started', new Date(startedAt).toISOString()],
    ['Run Finished', new Date(finishedAt).toISOString()],
    ['Total Requests Sent', summary.totalRequests],
    ['Successful Requests (2xx)', summary.successCount],
    ['Failed Requests', summary.failCount],
    ['Success Rate (%)', `${summary.successRate}%`],
    ['Throughput (Requests / sec)', `${summary.rps} req/sec`],
    ['Response Time — Average (ms)', `${summary.avgMs} ms`],
    ['Response Time — Min (ms)', `${summary.minMs} ms`],
    ['Response Time — Max (ms)', `${summary.maxMs} ms`],
    ['Response Time — P95 (ms)', `${summary.p95Ms} ms`],
    ['Response Time — P99 (ms)', `${summary.p99Ms} ms`],
  ];

  for (const [label, val] of rows) {
    const r = sumSheet.addRow([label, val]);
    r.getCell(1).font = { bold: true, color: { argb: 'FF1E293B' } };
    r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    if (label.includes('Throughput') || label.includes('Average')) {
      r.getCell(2).font = { bold: true, color: { argb: 'FF059669' } };
    }
    if (label === 'Failed Requests' && summary.failCount > 0) {
      r.getCell(2).font = { bold: true, color: { argb: 'FFDC2626' } };
    }
    r.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    });
  }

  // 2. Endpoint Breakdown
  const epSheet = workbook.addWorksheet('Endpoint Breakdown');
  epSheet.columns = [
    { header: 'Endpoint', key: 'name', width: 32 },
    { header: 'Method', key: 'method', width: 10 },
    { header: 'Total Requests', key: 'total', width: 16 },
    { header: 'RPS (req/sec)', key: 'rps', width: 15 },
    { header: 'Success (2xx)', key: 'ok', width: 14 },
    { header: 'Failed', key: 'fail', width: 12 },
    { header: 'Avg (ms)', key: 'avgMs', width: 12 },
    { header: 'Min (ms)', key: 'minMs', width: 12 },
    { header: 'Max (ms)', key: 'maxMs', width: 12 },
    { header: 'P95 (ms)', key: 'p95Ms', width: 12 },
  ];

  const epHeader = epSheet.getRow(1);
  epHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  epHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF142622' } };
  epHeader.height = 26;

  for (const ep of endpointStats) {
    epSheet.addRow(ep);
  }

  // 3. Per-Second Timeline
  const tlSheet = workbook.addWorksheet('Per-Second Timeline');
  tlSheet.columns = [
    { header: 'Second', key: 'second', width: 12 },
    { header: 'Requests (RPS)', key: 'rps', width: 18 },
    { header: 'Errors', key: 'errors', width: 12 },
    { header: 'Avg Response Time (ms)', key: 'avgMs', width: 24 },
    { header: 'Max Response Time (ms)', key: 'maxMs', width: 24 },
  ];

  const tlHeader = tlSheet.getRow(1);
  tlHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  tlHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF142622' } };
  tlHeader.height = 26;

  for (const row of timeline) {
    tlSheet.addRow(row);
  }

  await workbook.xlsx.writeFile(CONFIG.reportFile);
  return CONFIG.reportFile;
}
