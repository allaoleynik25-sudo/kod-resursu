(function (global) {
  'use strict';

  const App = (global.KodResursu = global.KodResursu || {});

  const state = App.Storage.loadState();

  const runtime = {
    currentScreen: 'start',
    quizStep: state.draftStep || 0,
    quizAnswers: state.draftAnswers ? { ...state.draftAnswers } : {},
    currentPracticeId: '1A',
    libraryFilter: 'all',
    promoError: '',
    promoSubmitting: false,
    promoReturnTarget: { screen: 'plan', practiceId: null },
    activePrice: null,
    modalType: null,
    timer: {
      total: 150,
      remaining: 150,
      running: false,
      done: false,
      intervalId: null
    },
    audioCache: {},
    authorPhotoAvailable: false,
    installPromptEvent: null
  };

  const dom = {
    main: null,
    nav: null,
    brandTitle: null,
    toastRoot: null,
    modalRoot: null
  };

  function getT() {
    return App.I18N[state.lang] || App.I18N.uk;
  }

  function showToast(message) {
    if (!dom.toastRoot || !message) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    dom.toastRoot.innerHTML = '';
    dom.toastRoot.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  function stopTimer() {
    if (runtime.timer.intervalId) {
      clearInterval(runtime.timer.intervalId);
      runtime.timer.intervalId = null;
    }
    runtime.timer.running = false;
  }

  function resetTimerForPractice(practiceId) {
    stopTimer();
    const meta = App.PRACTICE_META[practiceId] || App.PRACTICE_META['1A'];
    runtime.timer.total = meta.durationSec;
    runtime.timer.remaining = meta.durationSec;
    runtime.timer.done = false;
  }

  function tickTimerUI() {
    const digitsEl = document.getElementById('timer-digits');
    const labelEl = document.getElementById('timer-state-label');
    const orbEl = document.getElementById('breath-orb');
    const t = getT();
    if (digitsEl) digitsEl.textContent = App.UI.formatTime(runtime.timer.remaining);
    if (orbEl) orbEl.classList.toggle('running', runtime.timer.running);
    if (labelEl) {
      labelEl.textContent = runtime.timer.done
        ? t.practice.timerDone
        : runtime.timer.running
          ? t.practice.timerRunning
          : runtime.timer.remaining < runtime.timer.total
            ? t.practice.timerPaused
            : t.practice.timerReady;
    }
  }

  function toggleTimer() {
    if (runtime.timer.running) {
      stopTimer();
      render();
      return;
    }
    if (runtime.timer.remaining <= 0) {
      runtime.timer.remaining = runtime.timer.total;
      runtime.timer.done = false;
    }
    runtime.timer.running = true;
    runtime.timer.intervalId = setInterval(() => {
      runtime.timer.remaining -= 1;
      if (runtime.timer.remaining <= 0) {
        runtime.timer.remaining = 0;
        runtime.timer.done = true;
        stopTimer();
        render();
        return;
      }
      tickTimerUI();
    }, 1000);
    render();
  }

  function checkOptionalAsset(url) {
    if (!url || !location.protocol.startsWith('http')) {
      return Promise.resolve(false);
    }
    return fetch(url, { method: 'HEAD' })
      .then((res) => res.ok)
      .catch(() => false);
  }

  function ensureAudioChecked(practiceId) {
    if (practiceId in runtime.audioCache) return;
    runtime.audioCache[practiceId] = false;
    const audioUrl = App.CONFIG.practiceAudio && App.CONFIG.practiceAudio[practiceId];
    if (!audioUrl) return;
    checkOptionalAsset(audioUrl).then((exists) => {
      runtime.audioCache[practiceId] = exists;
      if (exists && runtime.currentScreen === 'practice' && runtime.currentPracticeId === practiceId) {
        render();
      }
    });
  }

  function isPracticeAccessible(practiceId) {
    if (state.access.unlocked) return true;
    const latest = state.history[state.history.length - 1];
    return Boolean(latest && latest.recommendedPracticeId === practiceId);
  }

  function navigate(screen, opts) {
    const options = opts || {};
    if (runtime.currentScreen === 'practice' && screen !== 'practice') {
      stopTimer();
    }

    if (screen === 'plan' && !state.access.unlocked) {
      runtime.promoReturnTarget = { screen: 'plan', practiceId: null };
      runtime.promoError = '';
      runtime.currentScreen = 'promo';
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (screen === 'result' && state.history.length === 0) {
      runtime.currentScreen = 'start';
      render();
      return;
    }

    if (screen === 'practice') {
      const targetId = options.practiceId || runtime.currentPracticeId || '1A';
      if (!isPracticeAccessible(targetId)) {
        runtime.promoReturnTarget = { screen: 'practice', practiceId: targetId };
        runtime.promoError = '';
        runtime.currentScreen = 'promo';
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (runtime.currentPracticeId !== targetId || runtime.currentScreen !== 'practice') {
        runtime.currentPracticeId = targetId;
        resetTimerForPractice(targetId);
      }
      ensureAudioChecked(targetId);
    }

    runtime.currentScreen = screen;
    runtime.promoError = '';
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openModal(type) {
    runtime.modalType = type;
    renderModal();
  }

  function closeModal() {
    runtime.modalType = null;
    if (dom.modalRoot) {
      dom.modalRoot.classList.add('hidden');
      dom.modalRoot.innerHTML = '';
    }
  }

  function getInstallState() {
    const ua = navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    return {
      canInstall: Boolean(runtime.installPromptEvent),
      isIosStandaloneHint: isIos && !isStandalone
    };
  }

  function buildCtx() {
    return {
      t: getT(),
      state,
      currentScreen: runtime.currentScreen,
      step: runtime.quizStep,
      answers: runtime.quizAnswers,
      practiceId: runtime.currentPracticeId,
      timerState: runtime.timer,
      audioAvailable: Boolean(runtime.audioCache[runtime.currentPracticeId]),
      libraryFilter: runtime.libraryFilter,
      promoError: runtime.promoError,
      activePrice: runtime.activePrice,
      authorPhotoAvailable: runtime.authorPhotoAvailable,
      installState: getInstallState()
    };
  }

  function renderHeader() {
    const t = getT();
    document.documentElement.lang = state.lang;
    document.title = t.appName;
    if (dom.brandTitle) dom.brandTitle.textContent = t.appName;

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.lang === state.lang));
    });
  }

  function renderModal() {
    if (!dom.modalRoot) return;
    if (!runtime.modalType) {
      dom.modalRoot.classList.add('hidden');
      dom.modalRoot.innerHTML = '';
      return;
    }
    dom.modalRoot.innerHTML = App.UI.renderModal(buildCtx(), runtime.modalType);
    dom.modalRoot.classList.remove('hidden');
  }

  function render() {
    renderHeader();
    const ctx = buildCtx();
    let html = '';

    switch (runtime.currentScreen) {
      case 'quiz':
        html = App.UI.renderQuiz(ctx);
        break;
      case 'result':
        html = App.UI.renderResult(ctx);
        break;
      case 'practice':
        html = App.UI.renderPractice(ctx);
        break;
      case 'promo':
        html = App.UI.renderPromo(ctx);
        break;
      case 'plan':
        html = App.UI.renderPlan(ctx);
        break;
      case 'library':
        html = App.UI.renderLibrary(ctx);
        break;
      case 'about':
        html = App.UI.renderAboutScreen(ctx);
        break;
      default:
        html = App.UI.renderStart(ctx);
    }

    dom.main.innerHTML = html;

    const showNav = state.history.length > 0 && runtime.currentScreen !== 'quiz';
    dom.nav.classList.toggle('hidden', !showNav);
    dom.main.classList.toggle('has-bottom-nav', showNav);
    if (showNav) {
      dom.nav.innerHTML = App.UI.renderBottomNav(ctx);
    }

    if (runtime.modalType) {
      renderModal();
    }
  }

  function verifyPromoCode(cleanedCode) {
    const sb = App.CONFIG && App.CONFIG.supabase;
    if (!sb || !sb.url || !sb.anonKey) {
      return Promise.resolve(App.Scoring.isValidPromo(cleanedCode));
    }
    const endpoint = String(sb.url).replace(/\/+$/, '') + '/rest/v1/rpc/redeem_promo_code';
    const headers = {
      'apikey': sb.anonKey,
      'Content-Type': 'application/json'
    };
    if (String(sb.anonKey).startsWith('eyJ')) {
      headers['Authorization'] = 'Bearer ' + sb.anonKey;
    }
    return fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ input_code: cleanedCode })
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error('Supabase HTTP ' + res.status);
        }
        return res.json();
      })
      .then((result) => result === true)
      .catch(() => App.Scoring.isValidPromo(cleanedCode));
  }

  function unlockWithPromo(cleaned) {
    state.access.unlocked = true;
    state.access.promoCode = cleaned;
    state.access.unlockedAt = new Date().toISOString();
    App.Storage.saveState(state);
    runtime.promoError = '';
    showToast(getT().promo.successToast);
  }

  function handlePromoSubmit(rawCode) {
    if (runtime.promoSubmitting) return;
    const t = getT();
    const cleaned = App.Scoring.normalizePromo(rawCode);
    if (!cleaned) {
      runtime.promoError = t.promo.errorEmpty;
      render();
      return;
    }

    runtime.promoSubmitting = true;
    verifyPromoCode(cleaned)
      .then((isValid) => {
        if (!isValid) {
          runtime.promoError = t.promo.errorInvalid;
          render();
          return;
        }
        unlockWithPromo(cleaned);
        const target = runtime.promoReturnTarget || { screen: 'plan', practiceId: null };
        if (target.screen === 'practice' && target.practiceId) {
          navigate('practice', { practiceId: target.practiceId });
        } else {
          navigate('plan');
        }
      })
      .finally(() => {
        runtime.promoSubmitting = false;
      });
  }

  function checkUrlParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      const promoParam = params.get('promo');
      if (promoParam && !state.access.unlocked) {
        const normalized = App.Scoring.normalizePromo(promoParam);
        if (normalized) {
          verifyPromoCode(normalized).then((isValid) => {
            if (isValid && !state.access.unlocked) {
              unlockWithPromo(normalized);
              render();
            }
          });
        }
      }

      const priceParam = Number(params.get('price'));
      if (
        priceParam &&
        Array.isArray(App.CONFIG.allowedTestPrices) &&
        App.CONFIG.allowedTestPrices.includes(priceParam)
      ) {
        runtime.activePrice = priceParam;
      }

      const langParam = params.get('lang');
      if (langParam === 'uk' || langParam === 'ru') {
        state.lang = langParam;
        App.Storage.saveState(state);
      }
    } catch (_) {
      // ignore invalid URL params
    }
  }

  function bindEvents() {
    document.getElementById('brand-home-btn').addEventListener('click', () => {
      navigate('start');
    });

    document.getElementById('header-info-btn').addEventListener('click', () => {
      openModal('about');
    });

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextLang = btn.dataset.lang;
        if (nextLang && nextLang !== state.lang) {
          state.lang = nextLang;
          App.Storage.saveState(state);
          render();
        }
      });
    });

    // Global delegated clicks
    document.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) {
        if (e.target === dom.modalRoot) closeModal();
        return;
      }

      const action = actionEl.dataset.action;

      switch (action) {
        case 'start-new-quiz':
          runtime.quizStep = 0;
          runtime.quizAnswers = {};
          state.draftStep = 0;
          state.draftAnswers = {};
          App.Storage.saveState(state);
          navigate('quiz');
          break;

        case 'resume-quiz':
          runtime.quizStep = state.draftStep || 0;
          runtime.quizAnswers = state.draftAnswers ? { ...state.draftAnswers } : {};
          navigate('quiz');
          break;

        case 'go-screen':
          navigate(actionEl.dataset.screen);
          break;

        case 'go-screen-close-modal':
          closeModal();
          navigate(actionEl.dataset.screen);
          break;

        case 'select-scale': {
          const q = Number(actionEl.dataset.q);
          const val = Number(actionEl.dataset.val);
          runtime.quizAnswers['q' + q] = val;
          state.draftAnswers = { ...runtime.quizAnswers };
          state.draftStep = runtime.quizStep;
          App.Storage.saveState(state);
          render();
          break;
        }

        case 'toggle-leak': {
          const leakId = actionEl.dataset.leak;
          const list = Array.isArray(runtime.quizAnswers.q9) ? runtime.quizAnswers.q9.slice() : [];
          const idx = list.indexOf(leakId);
          if (idx >= 0) {
            list.splice(idx, 1);
          } else {
            if (list.length >= 2) {
              list.shift();
            }
            list.push(leakId);
          }
          runtime.quizAnswers.q9 = list;
          state.draftAnswers = { ...runtime.quizAnswers };
          state.draftStep = runtime.quizStep;
          App.Storage.saveState(state);
          render();
          break;
        }

        case 'select-mode': {
          runtime.quizAnswers.q10 = actionEl.dataset.mode;
          state.draftAnswers = { ...runtime.quizAnswers };
          state.draftStep = runtime.quizStep;
          App.Storage.saveState(state);
          render();
          break;
        }

        case 'quiz-back':
          if (runtime.quizStep === 0) {
            navigate('start');
          } else {
            runtime.quizStep -= 1;
            state.draftStep = runtime.quizStep;
            App.Storage.saveState(state);
            render();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          break;

        case 'quiz-next':
          if (runtime.quizStep < 9) {
            runtime.quizStep += 1;
            state.draftStep = runtime.quizStep;
            App.Storage.saveState(state);
            render();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            const result = App.Scoring.calculateResult(runtime.quizAnswers);
            state.history.push(result);
            state.draftAnswers = null;
            state.draftStep = 0;
            App.Storage.saveState(state);
            navigate('result');
          }
          break;

        case 'open-practice':
          navigate('practice', { practiceId: actionEl.dataset.practiceId });
          break;

        case 'timer-toggle':
          toggleTimer();
          break;

        case 'timer-reset':
          resetTimerForPractice(runtime.currentPracticeId);
          render();
          break;

        case 'toggle-eft-point': {
          const ptIdx = Number(actionEl.dataset.pointIdx);
          const pts = Array.isArray(state.eftState.checkedPoints)
            ? state.eftState.checkedPoints.slice()
            : [];
          const found = pts.indexOf(ptIdx);
          if (found >= 0) pts.splice(found, 1);
          else pts.push(ptIdx);
          state.eftState.checkedPoints = pts;
          App.Storage.saveState(state);
          render();
          break;
        }

        case 'toggle-day': {
          const dayNum = Number(actionEl.dataset.day);
          state.plan.expandedDay = state.plan.expandedDay === dayNum ? null : dayNum;
          App.Storage.saveState(state);
          render();
          break;
        }

        case 'set-day-status': {
          const dayNum = Number(actionEl.dataset.day);
          const status = actionEl.dataset.status || null;
          if (!state.plan.days[dayNum]) {
            state.plan.days[dayNum] = { status: null, note: '' };
          }
          state.plan.days[dayNum].status = status;
          App.Storage.saveState(state);
          render();
          break;
        }

        case 'filter-library':
          runtime.libraryFilter = actionEl.dataset.filter || 'all';
          render();
          break;

        case 'close-modal':
          closeModal();
          break;

        case 'open-ios-guide':
          openModal('ios');
          break;

        case 'install-pwa':
          if (runtime.installPromptEvent) {
            runtime.installPromptEvent.prompt();
            runtime.installPromptEvent.userChoice.finally(() => {
              runtime.installPromptEvent = null;
              render();
            });
          }
          break;

        case 'clear-all-data': {
          const t = getT();
          if (window.confirm(t.about.clearConfirm)) {
            const keepLang = state.lang;
            const fresh = App.Storage.clearState();
            fresh.lang = keepLang;
            Object.assign(state, fresh);
            App.Storage.saveState(state);
            runtime.quizAnswers = {};
            runtime.quizStep = 0;
            stopTimer();
            closeModal();
            showToast(t.about.clearedToast);
            navigate('start');
          }
          break;
        }

        default:
          break;
      }
    });

    // Promo form submit
    document.addEventListener('submit', (e) => {
      if (e.target && e.target.id === 'promo-form') {
        e.preventDefault();
        const input = document.getElementById('promo-input');
        handlePromoSubmit(input ? input.value : '');
      }
    });

    // Live inputs (notes & EFT sliders)
    document.addEventListener('input', (e) => {
      const target = e.target;
      if (!target) return;

      if (target.dataset.practiceNote) {
        const pid = target.dataset.practiceNote;
        state.practiceNotes[pid] = target.value;
        App.Storage.saveState(state);
      } else if (target.dataset.dayNote) {
        const dayNum = Number(target.dataset.dayNote);
        if (!state.plan.days[dayNum]) {
          state.plan.days[dayNum] = { status: null, note: '' };
        }
        state.plan.days[dayNum].note = target.value;
        App.Storage.saveState(state);
      } else if (target.dataset.eftField) {
        const field = target.dataset.eftField;
        const val = Number(target.value);
        state.eftState[field] = val;
        App.Storage.saveState(state);
        const badge = document.getElementById('eft-' + field + '-val');
        if (badge) badge.textContent = val + ' / 10';
        const summary = document.getElementById('eft-summary-badge');
        if (summary) {
          summary.textContent = App.UI.tpl(getT().practice.eftResult, {
            before: state.eftState.before,
            after: state.eftState.after
          });
        }
      }
    });

    // ESC closes modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && runtime.modalType) {
        closeModal();
      }
    });

    // PWA install prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      runtime.installPromptEvent = e;
      if (runtime.currentScreen === 'start') {
        render();
      }
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {
          // ignore SW registration failure in restricted environments
        });
      });
    }
  }

  function init() {
    dom.main = document.getElementById('app-main');
    dom.nav = document.getElementById('bottom-nav');
    dom.brandTitle = document.getElementById('header-brand-title');
    dom.toastRoot = document.getElementById('toast-root');
    dom.modalRoot = document.getElementById('modal-root');

    checkUrlParams();
    bindEvents();
    registerServiceWorker();

    if (App.CONFIG.author && App.CONFIG.author.photoPath) {
      checkOptionalAsset(App.CONFIG.author.photoPath).then((exists) => {
        runtime.authorPhotoAvailable = exists;
      });
    }

    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
