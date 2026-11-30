# Validation guide

## Local

Install the lockfile-pinned test dependency and browser, then execute the complete suite:

```sh
npm ci
npx playwright install chromium
npm test
```

The suite includes Node.js tests for PaviBus, Python launcher tests, and Chromium end-to-end tests. The browser suite checks the integrated frames, simulator start/stop and restart, throttle/RPM/MAP, virtual sensor faults, telemetry, 16 × 16 maps, calibration persistence, datalog chart, procedural Web Audio initialization, relative asset loading, browser errors, and 60-second session stability. The PaviBus regression suite also exercises cross-tab duplicate delivery and consecutive messages.

To exercise the Pages subpath locally, serve the repository parent directory and set `VIRTUAL_ECU_BASE_URL` to `http://127.0.0.1:<port>/virtual-ecu/`. To select installed stable Chrome on Windows, set `PLAYWRIGHT_CHANNEL=chrome`.

Tests do not assess perceived sound quality, physical engine behavior, ECU compatibility, or safety. CI workflows are separate: `ci.yml` runs validation; `pages.yml` deploys static files only when manually dispatched.
