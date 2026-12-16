# Mind Match — Android Appium End-to-End Test Suite & Excel Report

Standalone Node.js **Appium (UiAutomator2)** test suite for the **Mind Match Android** application that executes all end-to-end flows and generates a multi-sheet Excel analysis report (`.xlsx`).

## Prerequisites

1. **Appium 2** with the **UiAutomator2** driver installed:
   ```bash
   npm install -g appium
   appium driver install uiautomator2
   ```
2. An Android emulator running (`adb devices`) with Mind Match installed (`com.mindmatch`), or pass `APP_PATH=/path/to/app.apk`.
3. Mind Match backend running and reachable from the Android emulator (`http://10.0.2.2:5001/api`).

## Setup & Run

```bash
cd /Users/lokeshkumar/Desktop/mind-match/e2e-appium
npm install
```

Start Appium in one terminal:
```bash
appium
```

Run the Android E2E suite in another terminal:
```bash
cd /Users/lokeshkumar/Desktop/mind-match/e2e-appium
npm test
```

Optional environment variables:
- `ANDROID_DEVICE` (default: `Android Emulator`)
- `APP_PACKAGE` (default: `com.mindmatch`)
- `APP_ACTIVITY` (default: `.MainActivity`)
- `APP_PATH` (optional `.apk` path)
- `APPIUM_HOST` / `APPIUM_PORT` (default: `127.0.0.1:4723`)

## Output

- **Excel Report**: `reports/mind-match-android-e2e-report.xlsx`
  - **Executive Summary**: Device, package, pass/fail counts, pass rate %, duration
  - **Detailed Test Cases**: Expected vs actual results, color-coded `PASS`/`FAIL`, duration, screenshot path, errors
  - **Module Analysis**: Per-module breakdown (`Auth`, `Home`, `Worlds`, `Arena`, `Brain Lab`, `Profile`, `Stability`)
  - **Device & Appium Logs**: Filtered `logcat` errors if any occur
- **Screenshots**: `reports/screenshots/*.png`
