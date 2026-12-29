(function (global) {
  'use strict';

  const App = (global.KodResursu = global.KodResursu || {});

  const STORAGE_KEY = 'kod_resursu_state_v1';

  const memoryFallback = {};

  function safeGetItem(key) {
    try {
      return global.localStorage.getItem(key);
    } catch (_) {
      return memoryFallback[key] || null;
    }
  }

  function safeSetItem(key, value) {
    try {
      global.localStorage.setItem(key, value);
    } catch (_) {
      memoryFallback[key] = value;
    }
  }

  function safeRemoveItem(key) {
    try {
      global.localStorage.removeItem(key);
    } catch (_) {
      delete memoryFallback[key];
    }
  }

  function createEmptyState() {
    const defaultLang = (App.CONFIG && App.CONFIG.defaultLang) || 'uk';
    return {
      lang: defaultLang,
      draftAnswers: null,
      draftStep: 0,
      history: [],
      access: {
        unlocked: App.CONFIG && App.CONFIG.accessMode === 'open',
        promoCode: null,
        unlockedAt: null
      },
      plan: {
        days: {}, // { 1: { status: 'done'|'skipped'|null, note: '' } }
        expandedDay: 1
      },
      practiceNotes: {}, // { '1A': '...' }
      eftState: {
        before: 6,
        after: 4,
        checkedPoints: []
      }
    };
  }

  function loadState() {
    const raw = safeGetItem(STORAGE_KEY);
    const base = createEmptyState();
    if (!raw) return base;
    try {
      const parsed = JSON.parse(raw);
      return {
        ...base,
        ...parsed,
        access: {
          ...base.access,
          ...(parsed.access || {}),
          unlocked: Boolean(
            (App.CONFIG && App.CONFIG.accessMode === 'open') ||
            (parsed.access && parsed.access.unlocked)
          )
        },
        plan: {
          ...base.plan,
          ...(parsed.plan || {}),
          days: { ...(parsed.plan && parsed.plan.days ? parsed.plan.days : {}) }
        },
        practiceNotes: { ...(parsed.practiceNotes || {}) },
        eftState: {
          ...base.eftState,
          ...(parsed.eftState || {})
        },
        history: Array.isArray(parsed.history) ? parsed.history : []
      };
    } catch (_) {
      return base;
    }
  }

  function saveState(state) {
    try {
      safeSetItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // ignore storage quota errors gracefully
    }
  }

  function clearState() {
    safeRemoveItem(STORAGE_KEY);
    return createEmptyState();
  }

  App.Storage = {
    STORAGE_KEY,
    createEmptyState,
    loadState,
    saveState,
    clearState
  };
})(window);
