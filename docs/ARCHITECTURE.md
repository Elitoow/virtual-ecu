# Architecture

## Runtime

The application is static HTML, CSS, JavaScript, and SVG. `index.html` is the entry point; `lab.html` composes `module.html`, `simulator.html`, and `tune.html` in same-origin frames. The simulator owns the illustrative engine state loop and telemetry. `pavi_bus.js` connects components using local dispatch and cross-context messaging. `tune.html` renders 16 × 16 virtual fuel and ignition tables, stores calibration settings in browser `localStorage`, and draws the datalog chart. `audio_engine.js` synthesizes sound procedurally through Web Audio; no audio files or dataset are required.

`vehicle_profiles.js` defines six virtual configurations. Public display labels are generalized; internal IDs and parameters remain compatible with stored configurations.

`server.py` is an optional static-file server using only Python's standard library. It does not calculate the simulation or provide an application backend. Any static web server can host the application, including GitHub Pages.

## PaviBus

PaviBus assigns each published message an ID and distributes it through `BroadcastChannel`, with a `localStorage` storage-event fallback, as well as to local subscribers. Because both cross-tab transports can deliver the same message, receiver-side deduplication uses a bounded set of recent IDs. See [PaviBus regression](PAVIBUS_REGRESSION.md).

## Data and limits

Calibration persists per browser origin and is not synchronized or backed up. The datalog chart is in-memory; CSV export is not implemented. Simulation values are illustrative, not validated physical measurements or hardware commands. Audio API initialization has been tested, but perceived quality was not evaluated.
