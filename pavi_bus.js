
(() => {
  'use strict';

  const CHANNEL = 'pavi-virtual-ecu-lab-v1';
  const STORAGE_KEY = 'pavi-virtual-ecu-lab-event';
  const listeners = new Set();
  const recentMessageIds = new Set();
  const MAX_RECENT_MESSAGE_IDS = 2048;
  let channel = null;

  const now = () => Date.now();

  function dispatch(message) {
    if (message && message.id) {
      if (recentMessageIds.has(message.id)) return;
      recentMessageIds.add(message.id);
      if (recentMessageIds.size > MAX_RECENT_MESSAGE_IDS) {
        recentMessageIds.delete(recentMessageIds.values().next().value);
      }
    }
    listeners.forEach(fn => {
      try { fn(message); } catch (err) { console.error('[PaviBus listener]', err); }
    });
  }

  try {
    channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = event => dispatch(event.data);
  } catch (err) {
    console.warn('BroadcastChannel indisponível; usando fallback localStorage.', err);
  }

  window.addEventListener('storage', event => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try { dispatch(JSON.parse(event.newValue)); } catch (_) {}
  });

  window.PaviBus = {
    publish(type, payload = {}) {
      const message = {
        id: `${now()}-${Math.random().toString(16).slice(2)}`,
        type,
        payload,
        sentAt: now()
      };
      if (channel) channel.postMessage(message);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(message));
        localStorage.removeItem(STORAGE_KEY);
      } catch (_) {}
      dispatch(message);
      return message;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    requestState() {
      return this.publish('state.request', { requester: location.pathname });
    }
  };
})();
