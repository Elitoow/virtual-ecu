const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'pavi_bus.js'), 'utf8');

function makeTab(channelHub, storageHub = { tabs: [] }, broadcastAvailable = true) {
  const listeners = {};
  class FakeBroadcastChannel {
    constructor(name) {
      this.name = name;
      this.onmessage = null;
      channelHub.set(name, [...(channelHub.get(name) || []), this]);
    }
    postMessage(data) {
      for (const peer of channelHub.get(this.name) || []) {
        if (peer !== this) peer.onmessage?.({ data });
      }
    }
  }
  const tab = { listeners };
  const context = {
    BroadcastChannel: broadcastAvailable ? FakeBroadcastChannel : undefined,
    window: { addEventListener: (name, fn) => { listeners[name] = fn; } },
    localStorage: {
      setItem(key, value) {
        for (const peer of storageHub.tabs) {
          if (peer !== tab) peer.listeners.storage?.({ key, newValue: value });
        }
      },
      removeItem() {}
    },
    location: { pathname: '/test' },
    Date,
    Math,
    console: broadcastAvailable ? console : { warn() {}, error() {} }
  };
  vm.runInNewContext(source, context);
  tab.bus = context.window.PaviBus;
  storageHub.tabs.push(tab);
  return tab;
}

test('PaviBus delivers local messages with type and payload', () => {
  const { bus } = makeTab(new Map());
  let received;
  bus.subscribe(message => { received = message; });
  const sent = bus.publish('config.update', { rpmLimit: 6400 });
  assert.equal(received.type, 'config.update');
  assert.equal(received.payload.rpmLimit, 6400);
  assert.equal(received.id, sent.id);
  assert.ok(received.sentAt > 0);
});

test('PaviBus relays messages between independent tab contexts', () => {
  const hub = new Map();
  const first = makeTab(hub);
  const second = makeTab(hub);
  let received;
  second.bus.subscribe(message => { received = message; });
  first.bus.publish('telemetry', { rpm: 2200, tps: 25 });
  assert.equal(received.type, 'telemetry');
  assert.equal(received.payload.rpm, 2200);
  assert.equal(received.payload.tps, 25);
});

test('PaviBus supports state requests and listener unsubscribe', () => {
  const { bus } = makeTab(new Map());
  let calls = 0;
  const unsubscribe = bus.subscribe(() => { calls += 1; });
  const request = bus.requestState();
  assert.equal(request.type, 'state.request');
  assert.equal(request.payload.requester, '/test');
  unsubscribe();
  bus.publish('later', {});
  assert.equal(calls, 1);
});

test('PaviBus delivers dual-transport messages once and keeps consecutive messages', () => {
  const channelHub = new Map();
  const storageHub = { tabs: [] };
  const first = makeTab(channelHub, storageHub);
  const second = makeTab(channelHub, storageHub);
  const received = [];
  const local = [];
  second.bus.subscribe(message => received.push(message.payload.sequence));
  first.bus.subscribe(message => local.push(message.payload.sequence));

  first.bus.publish('probe', { sequence: 1 });
  first.bus.publish('probe', { sequence: 2 });

  assert.deepEqual(received, [1, 2]);
  assert.deepEqual(local, [1, 2]);
});

test('PaviBus retains localStorage fallback when BroadcastChannel is unavailable', () => {
  const storageHub = { tabs: [] };
  const first = makeTab(new Map(), storageHub, false);
  const second = makeTab(new Map(), storageHub, false);
  const received = [];
  second.bus.subscribe(message => received.push(message.type));

  first.bus.publish('telemetry', { rpm: 1800 });

  assert.deepEqual(received, ['telemetry']);
});
