# Phase 01-C.02 changelog

## 0.1.0-experimental candidate

- Prepared a clean, independent publication candidate under the VirtualECU identity.
- Retained the browser-side simulator, Tune editor, PaviBus, local storage and procedural Web Audio path.
- Excluded optional dataset bridge, dataset downloader, sample bank, external audio and related optional integration code from the candidate.
- Added static landing page, bilingual guides, architecture/provenance/test documents, local validation suite and CI workflow proposal.
- Preserved the historical project name and version lineage in the private archaeology archive; no historical snapshot was edited.

## Verified candidate fixes

- Forwarded throttle telemetry under the `tps` field consumed by the dashboard and Tune UI. Before the correction the simulator showed changing throttle while the receiving UI remained at zero; the regression test observes 55% across PaviBus after the fix.
- Changed the integrated layout breakpoint so that the Tune editor uses a full-width stacked panel at a 1600 px viewport. Before correction, its frame measured about 714 px and was too narrow; the browser test requires more than 1000 px.
- Added the owner-created SVG favicon and references on all app pages; the browser test verifies the resource returns HTTP 200.

No model equations were changed. See the Phase 01-C.02 reports for test commands, evidence, and limitations.
