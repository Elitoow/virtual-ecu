# PaviBus duplicate-delivery regression

## Diagnosis

Before the change, `publish()` sent each cross-tab message through both `BroadcastChannel` and a `localStorage` storage event. The receiver dispatched both copies. The regression was reproduced in real Chromium 158.0.8127.88 with two browser pages: one message was observed twice, and two consecutive messages were observed as `[1, 1, 2, 2]`. A deterministic Node regression also failed before the fix with expected `[1, 2]` and actual `[1, 1, 2, 2]`.

## Change

`pavi_bus.js` now tracks a bounded set of up to 2,048 recent message IDs and ignores a repeated ID. Both transports remain active, local delivery remains, and the `localStorage` fallback continues to work when BroadcastChannel is unavailable. The bound prevents unbounded growth.

## Regression coverage

Node tests cover local delivery, cross-context delivery, state request/unsubscribe, dual transport with consecutive messages, and localStorage-only fallback. A Playwright test uses two pages in a real browser context to assert exactly one cross-tab delivery. This does not imply guaranteed delivery across every browser lifecycle or storage policy.
