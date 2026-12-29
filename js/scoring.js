(function (global) {
  'use strict';

  const App = (global.KodResursu = global.KodResursu || {});

  /**
   * Конвертує індекс обраного варіанта (0..3) у бали (0..3)
   * з урахуванням прямого чи зворотного формулювання запитання.
   */
  function scoreQuestion(questionId, optionIndex) {
    const meta = App.QUESTIONS_META.find((q) => q.id === questionId);
    if (!meta || typeof optionIndex !== 'number' || optionIndex < 0 || optionIndex > 3) {
      return 0;
    }
    if (meta.direction === 'direct') {
      return 3 - optionIndex; // 0->3, 1->2, 2->1, 3->0
    }
    return optionIndex; // reverse: 0->0, 1->1, 2->2, 3->3
  }

  /**
   * Повертає ключ профілю для загального індексу 0..24.
   */
  function getProfileKey(total) {
    if (total >= 19) return 'steady';
    if (total >= 13) return 'slowdown';
    if (total >= 7) return 'recovery';
    return 'pause';
  }

  /**
   * Повертає ID практики (1A..4B) за сферою та режимом часу ('micro' | 'full').
   */
  function getPracticeId(sphere, mode) {
    const sphereNum = { body: '1', emotions: '2', focus: '3', support: '4' }[sphere] || '1';
    const suffix = mode === 'full' ? 'B' : 'A';
    return sphereNum + suffix;
  }

  /**
   * Розраховує повний результат анкети.
   * answers: { q1..q8: 0..3, q9: string[], q10: 'micro' | 'full' }
   */
  function calculateResult(answers) {
    const scores = { body: 0, emotions: 0, focus: 0, support: 0 };

    App.QUESTIONS_META.forEach((meta) => {
      const val = answers['q' + meta.id];
      scores[meta.sphere] += scoreQuestion(meta.id, val);
    });

    const total = App.SPHERE_ORDER.reduce((sum, key) => sum + scores[key], 0);
    const profileKey = getProfileKey(total);

    // Пошук мінімального балу; при рівності порядок пріоритету: body -> emotions -> focus -> support
    let minScore = Infinity;
    App.SPHERE_ORDER.forEach((key) => {
      if (scores[key] < minScore) {
        minScore = scores[key];
      }
    });

    const tiedMinSpheres = App.SPHERE_ORDER.filter((key) => scores[key] === minScore);
    const prioritySphere = tiedMinSpheres[0];

    const lowSpheres = App.SPHERE_ORDER.filter((key) => scores[key] <= 3);
    const mode = answers.q10 === 'full' ? 'full' : 'micro';
    const recommendedPracticeId = getPracticeId(prioritySphere, mode);
    const priorityMicroPracticeId = getPracticeId(prioritySphere, 'micro');

    return {
      createdAt: new Date().toISOString(),
      scores,
      total,
      profileKey,
      prioritySphere,
      tiedMinSpheres,
      lowSpheres,
      leaks: Array.isArray(answers.q9) ? answers.q9.slice(0, 2) : [],
      mode,
      recommendedPracticeId,
      priorityMicroPracticeId
    };
  }

  /**
   * Розраховує різницю «Було / Стало» між поточним та попереднім заміром.
   */
  function compareResults(current, previous) {
    if (!current || !previous) return null;
    const sphereDeltas = {};
    App.SPHERE_ORDER.forEach((key) => {
      sphereDeltas[key] = current.scores[key] - previous.scores[key];
    });
    return {
      previousDate: previous.createdAt,
      totalDelta: current.total - previous.total,
      sphereDeltas
    };
  }

  /**
   * Перевіряє валідність промокоду без урахування регістру та пробілів.
   */
  function normalizePromo(raw) {
    return String(raw || '').trim().toUpperCase();
  }

  function isValidPromo(raw) {
    const code = normalizePromo(raw);
    if (!code) return false;
    const list = (App.CONFIG && Array.isArray(App.CONFIG.promoCodes))
      ? App.CONFIG.promoCodes.map(normalizePromo)
      : [];
    return list.includes(code);
  }

  App.Scoring = {
    scoreQuestion,
    getProfileKey,
    getPracticeId,
    calculateResult,
    compareResults,
    normalizePromo,
    isValidPromo
  };
})(window);
