import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { CONFIG } from './config.mjs';

export async function generateAndroidExcelReport({ results, deviceLogs, startedAt, finishedAt }) {
  fs.mkdirSync(CONFIG.reportsDir, { recursive: true });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Mind Match Android Appium E2E Suite';
  workbook.created = new Date();

  const total = results.length;
  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  const passRate = total > 0 ? Math.round((passed / total) * 1000) / 10 : 0;
  const totalDurationMs = finishedAt - startedAt;

  // 1. Executive Summary
  const summarySheet = workbook.addWorksheet('Executive Summary');
  summarySheet.columns = [
    { key: 'metric', width: 28 },
    { key: 'value', width: 46 },
  ];

  const titleRow = summarySheet.addRow(['MIND MATCH — ANDROID APPIUM E2E TEST REPORT', '']);
  summarySheet.mergeCells('A1:B1');
  titleRow.font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } };
  titleRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF142622' } };
  titleRow.alignment = { vertical: 'middle', horizontal: 'left' };
  titleRow.height = 34;

  summarySheet.addRow([]);

  const metaRows = [
    ['Platform', 'Android (Appium UiAutomator2)'],
    ['Device Name', CONFIG.capabilities['appium:deviceName']],
    ['App Package / Path', CONFIG.capabilities['appium:appPackage'] || CONFIG.capabilities['appium:app']],
    ['Appium Server', `http://${CONFIG.appiumHost}:${CONFIG.appiumPort}${CONFIG.appiumPath}`],
    ['Run Started', new Date(startedAt).toISOString()],
    ['Run Finished', new Date(finishedAt).toISOString()],
    ['Total Duration (ms)', totalDurationMs],
    ['Total Test Cases', total],
    ['Passed', passed],
    ['Failed', failed],
    ['Pass Rate (%)', `${passRate}%`],
  ];

  for (const [label, val] of metaRows) {
    const r = summarySheet.addRow([label, val]);
    r.getCell(1).font = { bold: true, color: { argb: 'FF1E293B' } };
    r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    r.getCell(2).font = { bold: label === 'Pass Rate (%)' || label === 'Passed' || label === 'Failed' };
    if (label === 'Passed') {
      r.getCell(2).font = { bold: true, color: { argb: 'FF059669' } };
    }
    if (label === 'Failed' && failed > 0) {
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

  // 2. Detailed Test Cases
  const casesSheet = workbook.addWorksheet('Detailed Test Cases');
  casesSheet.columns = [
    { header: 'Test ID', key: 'id', width: 12 },
    { header: 'Module', key: 'module', width: 16 },
    { header: 'Test Name', key: 'name', width: 34 },
    { header: 'Flow / Steps', key: 'steps', width: 44 },
    { header: 'Expected Result', key: 'expected', width: 38 },
    { header: 'Actual Result', key: 'actual', width: 38 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Duration (ms)', key: 'durationMs', width: 15 },
    { header: 'Screenshot', key: 'screenshot', width: 38 },
    { header: 'Error Details', key: 'error', width: 44 },
  ];

  const headerRow = casesSheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF142622' } };
  headerRow.height = 26;

  for (const item of results) {
    const row = casesSheet.addRow({
      id: item.id,
      module: item.module,
      name: item.name,
      steps: item.steps,
      expected: item.expected,
      actual: item.actual,
      status: item.status,
      durationMs: item.durationMs,
      screenshot: item.screenshot ? path.relative(CONFIG.reportsDir, item.screenshot) : '',
      error: item.error || '',
    });

    const statusCell = row.getCell('status');
    statusCell.alignment = { horizontal: 'center', vertical: 'middle' };
    if (item.status === 'PASS') {
      statusCell.font = { bold: true, color: { argb: 'FF065F46' } };
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
    } else {
      statusCell.font = { bold: true, color: { argb: 'FF991B1B' } };
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
    }
    row.alignment = { wrapText: true, vertical: 'top' };
  }

  // 3. Module Analysis
  const modSheet = workbook.addWorksheet('Module Analysis');
  modSheet.columns = [
    { header: 'Module', key: 'module', width: 20 },
    { header: 'Total Tests', key: 'total', width: 14 },
    { header: 'Passed', key: 'passed', width: 12 },
    { header: 'Failed', key: 'failed', width: 12 },
    { header: 'Pass Rate (%)', key: 'rate', width: 16 },
    { header: 'Avg Duration (ms)', key: 'avgMs', width: 20 },
  ];

  const modHeader = modSheet.getRow(1);
  modHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  modHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF142622' } };
  modHeader.height = 26;

  const grouped = new Map();
  for (const r of results) {
    if (!grouped.has(r.module)) grouped.set(r.module, []);
    grouped.get(r.module).push(r);
  }

  for (const [modName, list] of grouped.entries()) {
    const modPassed = list.filter((x) => x.status === 'PASS').length;
    const modFailed = list.length - modPassed;
    const modRate = Math.round((modPassed / list.length) * 1000) / 10;
    const avgMs = Math.round(list.reduce((s, x) => s + x.durationMs, 0) / list.length);
    modSheet.addRow({
      module: modName,
      total: list.length,
      passed: modPassed,
      failed: modFailed,
      rate: `${modRate}%`,
      avgMs,
    });
  }

  // 4. Device & Appium Logs
  const logSheet = workbook.addWorksheet('Device & Appium Logs');
  logSheet.columns = [
    { header: 'Level', key: 'level', width: 14 },
    { header: 'Timestamp', key: 'timestamp', width: 26 },
    { header: 'Message', key: 'message', width: 90 },
  ];
  const logHeader = logSheet.getRow(1);
  logHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  logHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF142622' } };
  logHeader.height = 24;

  if (deviceLogs.length === 0) {
    logSheet.addRow({
      level: 'INFO',
      timestamp: new Date().toISOString(),
      message: 'No critical device/Appium errors recorded.',
    });
  } else {
    for (const entry of deviceLogs) {
      logSheet.addRow(entry);
    }
  }

  await workbook.xlsx.writeFile(CONFIG.reportFile);
  return CONFIG.reportFile;
}
