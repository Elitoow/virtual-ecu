# VirtualECU

> **Live demo:** [https://elitoow.github.io/virtual-ecu/](https://elitoow.github.io/virtual-ecu/)

![VirtualECU Interface](docs/virtual-ecu-desktop.png)

**Interactive virtual ECU laboratory featuring engine simulation, live telemetry, fuel and ignition mapping, and procedural engine audio.**

VirtualECU is an experimental browser project in the **Beyond Systems** portfolio. It includes an illustrative engine model, virtual sensor and actuator outputs, telemetry, calibration-map editing, and optional procedural sound.

> This is an experimental software simulator. It is not a real ECU or validated automotive firmware. It has not been validated on a physical engine, vehicle, test bench, or dynamometer. Its physical model is simplified.

## Features

- Six virtual vehicle profiles with generalized public names.
- Browser-side engine model with RPM, throttle, MAP/boost estimate, temperatures, virtual fuel injection and ignition outputs.
- Integrated simulator, dashboard, and Tune editor connected by the PaviBus same-origin/cross-tab message layer.
- 16 × 16 virtual fuel and ignition maps, local browser persistence, and a live datalog chart.
- Optional procedural Web Audio synthesis; no recorded audio or external dataset is included.

These features describe behavior in this software model only. Map values and outputs are not real calibration values or hardware commands.

## Run locally

The application is static HTML, CSS, JavaScript, and SVG. Python 3 is needed only for the optional local static-file server; the server uses the standard library and is not an application backend.

On Windows, run `START-VIRTUALECU.bat` or `START-VIRTUALECU.ps1`. The launcher binds to `127.0.0.1`, uses port 8765 by default, and can select an available alternative. Stop the instance it started with `STOP-VIRTUALECU.bat` or `STOP-VIRTUALECU.ps1`.

On macOS or Linux:

```sh
python3 server.py start --port 8765 --page lab.html
# Stop the server instance started by this launcher:
python3 server.py stop
```

Then open the local URL shown by the launcher. No external service or audio download is required.

## GitHub Pages

The site is static and uses relative asset paths. It can be served from a repository subpath such as `/virtual-ecu/` without a Python backend. The Python launcher is only for local serving. The published demonstration is available at [GitHub Pages](https://elitoow.github.io/virtual-ecu/).

## Tests

Requirements: Node.js, Python 3, and Chromium for Playwright. From the repository root:

```sh
npm ci
npx playwright install chromium
npm test
```

The suite includes Node.js PaviBus tests, Python launcher tests, and Chromium browser tests. CI also runs unit and launcher checks on Linux and Windows. These tests cover software behavior and do not establish physical accuracy, ECU compatibility, or safety.

## Architecture

See [architecture notes](docs/ARCHITECTURE.md), [test guide](docs/TESTING.md), [provenance notes](docs/PROVENANCE.md), and the [PaviBus regression report](docs/PAVIBUS_REGRESSION.md). The historical recovered project name was **PAVI Virtual ECU Lab**.

## Known limitations

- This is an experimental simulator, not a real ECU or validated automotive firmware.
- It has not been validated on a physical engine, vehicle, dynamometer, or hardware ECU. The model is simplified.
- Fuel and ignition tables affect only the software model.
- Tune settings persist in the current browser origin using `localStorage`; they are not synced or backed up.
- Datalog is displayed in a chart and kept in memory; CSV export is not implemented.
- Procedural audio requires a user gesture and Web Audio support. Automated tests check initialization, not perceived sound quality.
- The public candidate does not claim equivalence with Calibra Studio or integration with EngineLogic Lab.

## Provenance, AI assistance, and license

The owner reports that the historical project was developed predominantly by Codex under their direction. The available recovery material does not establish a complete line-by-line authorship history. AI assistance does not remove third-party rights. The public candidate excludes the historical dataset bridge and downloader, dataset contents, downloaded audio, sample-bank catalog/downloader, and uncleared third-party media. See [provenance and scope](docs/PROVENANCE.md).

The MIT license applies to the candidate material whose redistribution was reviewed and authorized by the owner; it does not grant rights to excluded third-party materials.

## Project History

- **Public release:** repository created 2026-11-30.
- **Lineage:** The public project derives from the recovered PAVI Virtual ECU Lab (reported from July 2026, date not verified). No source Git history exists for it.
- **Last verified push:** 2026-12-16. Status: experimental.
- **Development and AI assistance:** Most code was generated with AI coding assistants (including Codex, ChatGPT and Claude) under the owner's direction; some parts were written by the owner. Line-by-line authorship is not claimed. Owner's contribution: requirements, technical direction, domain knowledge, testing, quality evaluation, integration and decisions.
- **Limits:** Experimental; limitations and negative results are kept in the docs.

## License

MIT. See [LICENSE](LICENSE).

## Languages

[Português brasileiro](README.pt-BR.md).
