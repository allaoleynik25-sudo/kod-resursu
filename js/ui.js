(function (global) {
  'use strict';

  const App = (global.KodResursu = global.KodResursu || {});

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function tpl(str, vars) {
    if (!vars) return str;
    return String(str).replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : ''));
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return String(m).padStart(2, '0') + ':' + String(rem).padStart(2, '0');
  }

  function formatDate(iso, lang) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'uk-UA', {
        day: 'numeric',
        month: 'short'
      });
    } catch (_) {
      return '';
    }
  }

  function formatDelta(val, sameText) {
    if (val > 0) return '+' + val;
    if (val < 0) return String(val);
    return sameText;
  }

  function renderStart(ctx) {
    const { t, state, installState } = ctx;
    const hasHistory = state.history.length > 0;
    const hasDraft = state.draftAnswers && Object.keys(state.draftAnswers).length > 0;

    let installHtml = '';
    if (installState.canInstall) {
      installHtml = `
        <div class="install-banner">
          <div class="install-banner-text">${esc(t.start.installText)}</div>
          <button type="button" class="btn btn-secondary" data-action="install-pwa">${esc(t.start.installBtn)}</button>
        </div>
      `;
    } else if (installState.isIosStandaloneHint) {
      installHtml = `
        <div class="install-banner">
          <div class="install-banner-text">${esc(t.start.installText)}</div>
          <button type="button" class="btn btn-secondary" data-action="open-ios-guide">${esc(t.start.iosInstallBtn)}</button>
        </div>
      `;
    }

    return `
      <section class="screen">
        <div class="card hero-card">
          <img
            class="media-banner"
            src="./assets/images/hero-calm.jpg"
            alt="${esc(t.start.heroAlt)}"
            loading="eager"
            decoding="async"
          />
          <div class="eyebrow">${esc(t.start.eyebrow)}</div>
          <h1 class="screen-title">${esc(t.start.title)}</h1>
          <p class="lead-text">${esc(t.start.lead)}</p>

          <ul class="benefits-list">
            ${t.start.benefits.map((b) => `
              <li>
                <span class="benefit-dot" aria-hidden="true">✓</span>
                <span>${esc(b)}</span>
              </li>
            `).join('')}
          </ul>

          <div class="btn-stack">
            <button type="button" class="btn btn-primary btn-full" data-action="start-new-quiz">
              ${esc(t.start.ctaStart)}
            </button>
            ${hasDraft ? `
              <button type="button" class="btn btn-secondary btn-full" data-action="resume-quiz">
                ${esc(t.start.ctaContinueDraft)}
              </button>
            ` : ''}
            ${hasHistory ? `
              <button type="button" class="btn btn-outline btn-full" data-action="go-screen" data-screen="result">
                ${esc(t.start.ctaContinueMap)}
              </button>
            ` : ''}
            ${hasHistory && state.access.unlocked ? `
              <button type="button" class="btn btn-ghost btn-full" data-action="go-screen" data-screen="plan">
                ${esc(t.start.ctaOpenPlan)} →
              </button>
            ` : ''}
          </div>
        </div>

        ${installHtml}

        <div class="disclaimer-box">
          ${esc(t.start.disclaimer)}
        </div>
      </section>
    `;
  }

  function renderQuiz(ctx) {
    const { t, step, answers } = ctx;
    const qNum = step + 1;
    const percent = Math.round((qNum / 10) * 100);
    const qText = t.quiz.questions[qNum];

    let instruction = t.quiz.instruction1to8;
    let optionsHtml = '';
    let canProceed = false;

    if (qNum <= 8) {
      const currentVal = answers['q' + qNum];
      canProceed = typeof currentVal === 'number';
      optionsHtml = t.quiz.scaleOptions.map((label, idx) => {
        const selected = currentVal === idx;
        return `
          <button type="button" class="option-btn ${selected ? 'selected' : ''}" data-action="select-scale" data-q="${qNum}" data-val="${idx}" aria-pressed="${selected}">
            <span class="option-indicator" aria-hidden="true">${selected ? '✓' : ''}</span>
            <span>${esc(label)}</span>
          </button>
        `;
      }).join('');
    } else if (qNum === 9) {
      instruction = t.quiz.instructionQ9;
      const selectedLeaks = Array.isArray(answers.q9) ? answers.q9 : [];
      canProceed = selectedLeaks.length >= 1 && selectedLeaks.length <= 2;
      optionsHtml = `
        <div class="multi-hint">${esc(tpl(t.quiz.selectedCount, { count: selectedLeaks.length }))}</div>
        ${App.LEAK_IDS.map((leakId) => {
          const selected = selectedLeaks.includes(leakId);
          return `
            <button type="button" class="option-btn ${selected ? 'selected' : ''}" data-action="toggle-leak" data-leak="${leakId}" aria-pressed="${selected}">
              <span class="option-indicator checkbox" aria-hidden="true">${selected ? '✓' : ''}</span>
              <span>${esc(t.quiz.leaks[leakId])}</span>
            </button>
          `;
        }).join('')}
      `;
    } else {
      instruction = t.quiz.instructionQ10;
      const modeVal = answers.q10;
      canProceed = modeVal === 'micro' || modeVal === 'full';
      optionsHtml = ['micro', 'full'].map((modeKey) => {
        const selected = modeVal === modeKey;
        const m = t.quiz.modes[modeKey];
        return `
          <button type="button" class="option-btn ${selected ? 'selected' : ''}" data-action="select-mode" data-mode="${modeKey}" aria-pressed="${selected}">
            <span class="option-indicator" aria-hidden="true">${selected ? '✓' : ''}</span>
            <span>
              <strong>${esc(m.title)}</strong>
              <span class="option-sub">${esc(m.sub)}</span>
            </span>
          </button>
        `;
      }).join('');
    }

    return `
      <section class="screen">
        <div class="progress-header">
          <span>${esc(tpl(t.quiz.progress, { current: qNum }))}</span>
          <span>${percent}%</span>
        </div>
        <div class="progress-track" role="progressbar" aria-valuenow="${qNum}" aria-valuemin="1" aria-valuemax="10">
          <div class="progress-fill" style="width: ${percent}%"></div>
        </div>

        <div class="card">
          <p class="question-instruction">${esc(instruction)}</p>
          <h2 class="question-text">${esc(qText)}</h2>

          <div class="options-list">
            ${optionsHtml}
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-outline" data-action="quiz-back">
              ← ${esc(t.quiz.btnBack)}
            </button>
            <button type="button" class="btn btn-primary" data-action="quiz-next" ${canProceed ? '' : 'disabled'}>
              ${esc(qNum === 10 ? t.quiz.btnFinish : t.quiz.btnNext)} →
            </button>
          </div>
        </div>
      </section>
    `;
  }

  function renderResult(ctx) {
    const { t, state } = ctx;
    const history = state.history;
    const latest = history[history.length - 1];
    if (!latest) return renderStart(ctx);

    const previous = history.length >= 2 ? history[history.length - 2] : null;
    const comparison = previous ? App.Scoring.compareResults(latest, previous) : null;
    const profile = t.profiles[latest.profileKey];
    const recPractice = t.practices[latest.recommendedPracticeId];
    const isUnlocked = state.access.unlocked;

    const tieHtml = latest.tiedMinSpheres && latest.tiedMinSpheres.length > 1
      ? `<div class="card-soft" style="margin-top: 14px; margin-bottom: 0; font-size: 0.88rem; color: var(--text-secondary);">
          ${esc(tpl(t.result.tieNote, {
            names: latest.tiedMinSpheres.map((k) => t.spheres[k].name).join(', '),
            chosen: t.spheres[latest.prioritySphere].name
          }))}
        </div>`
      : '';

    const compareHtml = comparison ? `
      <div class="card-soft">
        <div class="eyebrow" style="margin-bottom: 6px;">${esc(t.result.compareHeading)}</div>
        <p style="margin: 0; font-size: 0.92rem; color: var(--text-main);">
          ${esc(tpl(t.result.compareSub, {
            date: formatDate(comparison.previousDate, state.lang),
            delta: formatDelta(comparison.totalDelta, t.result.deltaSame)
          }))}
        </p>
      </div>
    ` : '';

    const leaksHtml = latest.leaks && latest.leaks.length > 0 ? `
      <div class="card-soft">
        <div class="eyebrow" style="margin-bottom: 4px;">${esc(t.result.leaksHeading)}</div>
        <div class="leak-chips">
          ${latest.leaks.map((id) => `<span class="leak-chip">${esc(t.quiz.leaks[id] || id)}</span>`).join('')}
        </div>
      </div>
    ` : '';

    return `
      <section class="screen">
        <div class="card profile-hero">
          <div class="score-pill-row">
            <span class="eyebrow" style="margin-bottom: 0;">${esc(t.result.eyebrow)}</span>
            <span class="total-index">${esc(tpl(t.result.indexLabel, { total: latest.total }))}</span>
          </div>
          <h1 class="screen-title" style="font-size: 1.85rem;">${esc(profile.title)}</h1>
          <p style="margin: 0; color: var(--text-secondary);">${esc(profile.text)}</p>
        </div>

        ${compareHtml}

        <div class="card">
          <h2 class="section-title">${esc(t.result.spheresHeading)}</h2>
          <p class="muted-text">${esc(t.result.spheresCaption)}</p>

          <div class="sphere-bars">
            ${App.SPHERE_ORDER.map((sphereKey) => {
              const score = latest.scores[sphereKey];
              const pct = Math.round((score / 6) * 100);
              const isPriority = latest.prioritySphere === sphereKey;
              const isLow = score <= 3;
              let deltaBadge = '';
              if (comparison) {
                const d = comparison.sphereDeltas[sphereKey];
                const cls = d > 0 ? 'delta-up' : (d < 0 ? 'delta-down' : 'delta-same');
                const txt = d > 0 ? '+' + d : (d < 0 ? String(d) : '0');
                deltaBadge = `<span class="delta-chip ${cls}">${txt}</span>`;
              }
              return `
                <div class="sphere-row">
                  <div class="sphere-row-head">
                    <span class="sphere-name-wrap">
                      <span>${esc(t.spheres[sphereKey].name)}</span>
                      ${isPriority ? `<span class="sphere-priority-tag">${esc(t.result.priorityBadge)}</span>` : ''}
                    </span>
                    <span class="sphere-score-text">${score} / 6${deltaBadge}</span>
                  </div>
                  <div class="sphere-track" aria-label="${esc(t.spheres[sphereKey].name)}: ${score} з 6">
                    <div class="sphere-fill ${sphereKey}" style="width: ${pct}%"></div>
                  </div>
                  ${isLow ? `<p class="sphere-note">${esc(t.spheres[sphereKey].lowNote)}</p>` : ''}
                </div>
              `;
            }).join('')}
          </div>

          ${tieHtml}
        </div>

        ${leaksHtml}

        <div class="card">
          <div class="btn-stack">
            <button type="button" class="btn btn-primary btn-full" data-action="open-practice" data-practice-id="${latest.recommendedPracticeId}">
              <span>${esc(t.result.ctaPractice)}</span>
            </button>
            <p class="muted-text" style="text-align: center; margin-top: -2px; margin-bottom: 6px;">
              ${esc(tpl(t.result.ctaPracticeSub, { name: recPractice.title, duration: recPractice.durationLabel }))}
            </p>

            <button type="button" class="btn btn-secondary btn-full" data-action="go-screen" data-screen="${isUnlocked ? 'plan' : 'promo'}">
              ${esc(isUnlocked ? t.result.ctaPlanUnlocked : t.result.ctaPlanLocked)}
            </button>

            <div class="btn-row">
              <button type="button" class="btn btn-outline" data-action="go-screen" data-screen="library">
                ${esc(t.result.ctaLibrary)}
              </button>
              <button type="button" class="btn btn-outline" data-action="start-new-quiz">
                ${esc(t.result.ctaRetake)}
              </button>
            </div>
          </div>
        </div>

        <div class="disclaimer-box">
          ${esc(t.start.disclaimer)}
        </div>
      </section>
    `;
  }

  function renderPractice(ctx) {
    const { t, state, practiceId, timerState, audioAvailable } = ctx;
    const meta = App.PRACTICE_META[practiceId] || App.PRACTICE_META['1A'];
    const p = t.practices[practiceId] || t.practices['1A'];
    const sphereName = t.spheres[meta.sphere].name;
    const latest = state.history[state.history.length - 1];
    const isRecommendedFree = latest && latest.recommendedPracticeId === practiceId;
    const altMode = meta.mode === 'micro' ? 'full' : 'micro';
    const altPracticeId = App.Scoring.getPracticeId(meta.sphere, altMode);
    const altModeLabel = altMode === 'full' ? (state.lang === 'ru' ? 'полную (5–7 мин)' : 'повну (5–7 хв)') : (state.lang === 'ru' ? 'короткую (2–3 мин)' : 'коротку (2–3 хв)');

    const timerLabel = timerState.done
      ? t.practice.timerDone
      : timerState.running
        ? t.practice.timerRunning
        : timerState.remaining < timerState.total
          ? t.practice.timerPaused
          : t.practice.timerReady;

    const startPauseBtn = timerState.running
      ? `<button type="button" class="btn btn-secondary" data-action="timer-toggle">${esc(t.practice.btnTimerPause)}</button>`
      : `<button type="button" class="btn btn-primary" data-action="timer-toggle">${esc(timerState.remaining < timerState.total && !timerState.done ? t.practice.btnTimerResume : t.practice.btnTimerStart)}</button>`;

    let eftHtml = '';
    if (meta.hasEft) {
      const eft = state.eftState;
      eftHtml = `
        <div class="eft-box">
          <div class="eyebrow" style="margin-bottom: 10px;">${esc(t.practice.eftHeading)}</div>

          <div class="eft-slider-row">
            <div class="eft-slider-head">
              <label for="eft-before">${esc(t.practice.eftBeforeLabel)}</label>
              <span class="eft-value-badge" id="eft-before-val">${eft.before} / 10</span>
            </div>
            <input type="range" id="eft-before" class="eft-range" min="0" max="10" value="${eft.before}" data-eft-field="before" />
          </div>

          <div style="font-size: 0.88rem; color: var(--text-secondary); font-weight: 600;">
            ${esc(t.practice.eftPointsLabel)}
          </div>
          <div class="eft-points-grid">
            ${t.practice.eftPoints.map((ptName, idx) => {
              const checked = (eft.checkedPoints || []).includes(idx);
              return `
                <button type="button" class="eft-point-btn ${checked ? 'checked' : ''}" data-action="toggle-eft-point" data-point-idx="${idx}" aria-pressed="${checked}">
                  <span class="eft-check" aria-hidden="true">${checked ? '✓' : ''}</span>
                  <span>${esc(ptName)}</span>
                </button>
              `;
            }).join('')}
          </div>

          <div class="eft-slider-row" style="margin-bottom: 8px;">
            <div class="eft-slider-head">
              <label for="eft-after">${esc(t.practice.eftAfterLabel)}</label>
              <span class="eft-value-badge" id="eft-after-val">${eft.after} / 10</span>
            </div>
            <input type="range" id="eft-after" class="eft-range" min="0" max="10" value="${eft.after}" data-eft-field="after" />
          </div>

          <div class="badge badge-sage" id="eft-summary-badge" style="margin-top: 6px;">
            ${esc(tpl(t.practice.eftResult, { before: eft.before, after: eft.after }))}
          </div>
        </div>
      `;
    }

    const audioUrl = App.CONFIG.practiceAudio && App.CONFIG.practiceAudio[practiceId];
    const audioHtml = audioAvailable && audioUrl ? `
      <div class="audio-slot">
        <div class="eyebrow" style="margin-bottom: 6px;">${esc(t.practice.audioTitle)}</div>
        <audio controls preload="none" src="${esc(audioUrl)}"></audio>
      </div>
    ` : '';

    const noteVal = state.practiceNotes[practiceId] || '';

    return `
      <section class="screen">
        <div class="card">
          <div class="practice-meta">
            <span class="badge">${esc(sphereName)}</span>
            <span class="badge badge-rose">${esc(meta.mode === 'full' ? t.practice.modeFull : t.practice.modeMicro)}</span>
            ${isRecommendedFree ? `<span class="badge badge-sage">${esc(t.practice.freeTag)}</span>` : ''}
          </div>

          <h1 class="screen-title" style="font-size: 1.8rem;">${esc(p.title)}</h1>

          <div class="timer-box">
            <div class="breath-orb ${timerState.running ? 'running' : ''}" id="breath-orb">
              <div class="timer-digits" id="timer-digits">${formatTime(timerState.remaining)}</div>
              <div class="timer-state-label" id="timer-state-label">${esc(timerLabel)}</div>
            </div>
            <div class="timer-controls">
              ${startPauseBtn}
              <button type="button" class="btn btn-outline" data-action="timer-reset">${esc(t.practice.btnTimerReset)}</button>
            </div>
          </div>

          ${audioHtml}

          <ol class="steps-list">
            ${p.steps.map((st, idx) => `
              <li class="step-item">
                <span class="step-num" aria-hidden="true">${idx + 1}</span>
                <span>${esc(st)}</span>
              </li>
            `).join('')}
          </ol>

          ${eftHtml}

          <div class="card-soft" style="margin-bottom: 14px;">
            <strong style="display: block; font-size: 0.92rem; margin-bottom: 4px; color: var(--accent-primary);">
              ${esc(p.reflection)}
            </strong>
            <label for="practice-note-input" class="note-label" style="font-weight: 500; font-size: 0.84rem; color: var(--text-muted);">
              ${esc(t.practice.noteLabel)}
            </label>
            <textarea id="practice-note-input" class="note-input" data-practice-note="${practiceId}" placeholder="${esc(t.practice.notePlaceholder)}">${esc(noteVal)}</textarea>
          </div>

          <div class="btn-stack">
            <button type="button" class="btn btn-secondary btn-full" data-action="open-practice" data-practice-id="${altPracticeId}">
              ${esc(tpl(t.practice.btnSwitchMode, { mode: altModeLabel }))}
            </button>
            <div class="btn-row">
              <button type="button" class="btn btn-outline" data-action="go-screen" data-screen="result">
                ← ${esc(t.practice.btnBackToMap)}
              </button>
              <button type="button" class="btn btn-primary" data-action="go-screen" data-screen="${state.access.unlocked ? 'plan' : 'promo'}">
                ${esc(t.practice.btnOpenPlan)} →
              </button>
            </div>
          </div>

          <p class="safety-note">${esc(t.practice.safety)}</p>
        </div>
      </section>
    `;
  }

  function renderPromo(ctx) {
    const { t, promoError, activePrice } = ctx;
    const cfg = App.CONFIG;
    const showPrice = cfg.showPrice || Boolean(activePrice);
    const displayPrice = activePrice || cfg.defaultPriceUah;
    const tgText = encodeURIComponent(
      ctx.state.lang === 'ru'
        ? 'Здравствуйте, Алла! Хочу получить промокод к 7-дневному плану «Код ресурса».'
        : 'Вітаю, Алло! Хочу отримати промокод до 7-денного плану «Код ресурсу».'
    );
    const tgUrl = cfg.author.telegramUrl + '?text=' + tgText;

    return `
      <section class="screen">
        <div class="card promo-card">
          <img
            class="media-banner media-banner-compact"
            src="./assets/images/plan-calm.jpg"
            alt="${esc(t.plan.bannerAlt)}"
            loading="lazy"
            decoding="async"
          />
          <div class="eyebrow">${esc(t.promo.eyebrow)}</div>
          <h1 class="screen-title" style="font-size: 1.85rem;">${esc(t.promo.title)}</h1>
          <p class="lead-text" style="margin-bottom: 16px;">${esc(t.promo.lead)}</p>

          <strong style="display: block; font-size: 0.94rem; margin-bottom: 10px;">
            ${esc(t.promo.includedTitle)}
          </strong>
          <ul class="benefits-list" style="margin-bottom: 18px;">
            ${t.promo.included.map((item) => `
              <li>
                <span class="benefit-dot" aria-hidden="true">✓</span>
                <span>${esc(item)}</span>
              </li>
            `).join('')}
          </ul>

          ${showPrice ? `
            <div class="badge badge-rose" style="margin-bottom: 14px; font-size: 0.88rem; padding: 7px 14px;">
              ${esc(tpl(t.promo.priceNote, { price: displayPrice }))}
            </div>
          ` : ''}

          <form class="promo-form" id="promo-form" novalidate>
            <label for="promo-input" class="note-label" style="margin-bottom: 2px;">${esc(t.promo.inputLabel)}</label>
            <input
              type="text"
              id="promo-input"
              class="text-input"
              autocomplete="off"
              autocapitalize="characters"
              placeholder="${esc(t.promo.inputPlaceholder)}"
            />
            ${promoError ? `<p class="form-error">${esc(promoError)}</p>` : ''}
            <button type="submit" class="btn btn-primary btn-full">
              ${esc(t.promo.btnActivate)}
            </button>
          </form>

          <div style="margin-top: 14px;" class="btn-stack">
            ${showPrice && cfg.paymentUrl ? `
              <a href="${esc(cfg.paymentUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-full">
                ${esc(tpl(t.promo.btnPay, { price: displayPrice }))}
              </a>
            ` : ''}
            <a href="${esc(tgUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-full">
              ${esc(tpl(t.promo.btnGetPromo, { handle: cfg.author.telegramHandle }))}
            </a>
          </div>

          <p class="safety-note">${esc(t.promo.transparency)}</p>
        </div>
      </section>
    `;
  }

  function renderPlan(ctx) {
    const { t, state } = ctx;
    const latest = state.history[state.history.length - 1];
    const planDays = state.plan.days || {};
    const expandedDay = state.plan.expandedDay || 1;
    const doneCount = Object.values(planDays).filter((d) => d && d.status === 'done').length;
    const cfg = App.CONFIG;

    const tgSessionText = encodeURIComponent(
      state.lang === 'ru'
        ? 'Здравствуйте, Алла! Прошла 7-дневный план «Код ресурса», хочу записаться на индивидуальную сессию.'
        : 'Вітаю, Алло! Пройшла 7-денний план «Код ресурсу», хочу записатися на індивідуальну сесію.'
    );
    const tgSessionUrl = cfg.author.telegramUrl + '?text=' + tgSessionText;

    return `
      <section class="screen">
        <div class="card">
          <img
            class="media-banner media-banner-compact"
            src="./assets/images/plan-calm.jpg"
            alt="${esc(t.plan.bannerAlt)}"
            loading="lazy"
            decoding="async"
          />
          <div class="eyebrow">${esc(t.plan.eyebrow)}</div>
          <h1 class="screen-title" style="font-size: 1.85rem;">${esc(t.plan.title)}</h1>
          <p class="muted-text" style="margin-bottom: 14px;">${esc(t.plan.principle)}</p>
          <div class="plan-summary-bar" style="margin-bottom: 0;">
            <span class="badge badge-sage">${esc(tpl(t.plan.progressLabel, { done: doneCount }))}</span>
          </div>
        </div>

        ${t.plan.days.map((dayItem) => {
          const saved = planDays[dayItem.day] || { status: null, note: '' };
          const isExpanded = expandedDay === dayItem.day;
          const statusClass = saved.status === 'done' ? 'status-done' : (saved.status === 'skipped' ? 'status-skipped' : '');

          let personalHtml = '';
          let linkedPracticeIds = dayItem.practices.slice();

          if (dayItem.day === 1 && latest) {
            const pId = latest.priorityMicroPracticeId;
            linkedPracticeIds = [pId];
            personalHtml = `
              <div class="day-personal-callout">
                ${esc(tpl(t.plan.day1Personal, {
                  sphere: t.spheres[latest.prioritySphere].name,
                  practice: t.practices[pId].title
                }))}
              </div>
            `;
          } else if (dayItem.day === 1) {
            linkedPracticeIds = ['1A'];
          }

          if (dayItem.day === 2 && latest && latest.leaks && latest.leaks.length > 0) {
            const leakLabels = latest.leaks.map((id) => t.quiz.leaks[id]).filter(Boolean).join(' • ');
            personalHtml = `
              <div class="day-personal-callout">
                ${esc(tpl(t.plan.day2Personal, { leaks: leakLabels }))}
              </div>
            `;
          }

          const practiceButtons = linkedPracticeIds.map((pid) => {
            const pr = t.practices[pid];
            if (!pr) return '';
            return `
              <button type="button" class="btn btn-secondary" data-action="open-practice" data-practice-id="${pid}">
                ${esc(pr.title)} (${esc(pr.durationLabel)})
              </button>
            `;
          }).join('');

          const repeatBtn = dayItem.isRepeatDay ? `
            <button type="button" class="btn btn-primary" data-action="start-new-quiz">
              ${esc(t.plan.btnRetakeTest)}
            </button>
          ` : '';

          return `
            <article class="day-card ${statusClass} ${isExpanded ? 'expanded' : ''}">
              <button type="button" class="day-header-btn" data-action="toggle-day" data-day="${dayItem.day}" aria-expanded="${isExpanded}">
                <div class="day-header-left">
                  <span class="day-num-circle">${saved.status === 'done' ? '✓' : dayItem.day}</span>
                  <div class="day-title-group">
                    <div class="day-label">
                      ${esc(tpl(t.plan.dayPrefix, { n: dayItem.day }))}
                      ${saved.status === 'done' ? ' • ' + esc(t.plan.statusDone) : (saved.status === 'skipped' ? ' • ' + esc(t.plan.statusSkipped) : '')}
                    </div>
                    <div class="day-title">${esc(dayItem.title)}</div>
                  </div>
                </div>
                <svg class="day-chevron" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>

              ${isExpanded ? `
                <div class="day-body">
                  <p class="day-desc">${esc(dayItem.desc)}</p>
                  ${personalHtml}

                  ${(practiceButtons || repeatBtn) ? `
                    <div class="day-actions">
                      ${practiceButtons}
                      ${repeatBtn}
                    </div>
                  ` : ''}

                  <div class="day-actions">
                    <button type="button" class="btn ${saved.status === 'done' ? 'btn-outline' : 'btn-primary'}" data-action="set-day-status" data-day="${dayItem.day}" data-status="${saved.status === 'done' ? '' : 'done'}">
                      ${esc(saved.status === 'done' ? t.plan.btnUnmark : t.plan.btnMarkDone)}
                    </button>
                    ${saved.status !== 'done' ? `
                      <button type="button" class="btn btn-ghost" data-action="set-day-status" data-day="${dayItem.day}" data-status="${saved.status === 'skipped' ? '' : 'skipped'}">
                        ${esc(saved.status === 'skipped' ? t.plan.btnUnmark : t.plan.btnSkip)}
                      </button>
                    ` : ''}
                  </div>

                  <label for="day-note-${dayItem.day}" class="note-label" style="font-size: 0.84rem; color: var(--text-muted); font-weight: 500;">
                    ${esc(t.plan.noteLabel)}
                  </label>
                  <textarea id="day-note-${dayItem.day}" class="note-input" style="min-height: 66px;" data-day-note="${dayItem.day}" placeholder="${esc(t.plan.notePlaceholder)}">${esc(saved.note || '')}</textarea>
                </div>
              ` : ''}
            </article>
          `;
        }).join('')}

        <div class="card profile-hero" style="margin-top: 18px;">
          <h2 class="section-title">${esc(t.plan.bridgeTitle)}</h2>
          <p style="margin: 0 0 16px; color: var(--text-secondary); font-size: 0.95rem;">
            ${esc(t.plan.bridgeText)}
          </p>
          <a href="${esc(tgSessionUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-full">
            ${esc(t.plan.bridgeBtn)}
          </a>
        </div>
      </section>
    `;
  }

  function renderLibrary(ctx) {
    const { t, state, libraryFilter } = ctx;
    const latest = state.history[state.history.length - 1];
    const freeId = latest ? latest.recommendedPracticeId : null;
    const isUnlocked = state.access.unlocked;

    const ids = Object.keys(App.PRACTICE_META).filter((id) => {
      if (libraryFilter === 'all') return true;
      return App.PRACTICE_META[id].sphere === libraryFilter;
    });

    return `
      <section class="screen">
        <div class="card">
          <div class="eyebrow">${esc(t.library.eyebrow)}</div>
          <h1 class="screen-title" style="font-size: 1.85rem;">${esc(t.library.title)}</h1>
          <p class="muted-text">${esc(t.library.lead)}</p>
        </div>

        <div class="sphere-filter-row" role="tablist">
          <button type="button" class="filter-pill ${libraryFilter === 'all' ? 'active' : ''}" data-action="filter-library" data-filter="all">
            ${esc(t.library.filterAll)}
          </button>
          ${App.SPHERE_ORDER.map((s) => `
            <button type="button" class="filter-pill ${libraryFilter === s ? 'active' : ''}" data-action="filter-library" data-filter="${s}">
              ${esc(t.spheres[s].name)}
            </button>
          `).join('')}
        </div>

        ${ids.map((id) => {
          const meta = App.PRACTICE_META[id];
          const pr = t.practices[id];
          const canOpen = isUnlocked || id === freeId;
          return `
            <button type="button" class="practice-list-card ${canOpen ? '' : 'locked'}" data-action="open-practice" data-practice-id="${id}">
              <div class="practice-list-head">
                <span class="badge">${esc(t.spheres[meta.sphere].name)}</span>
                <span class="badge ${canOpen ? 'badge-rose' : ''}">
                  ${canOpen ? esc(pr.durationLabel) : '🔒 ' + esc(pr.durationLabel)}
                </span>
              </div>
              <div class="practice-list-title">${esc(pr.title)}</div>
              ${!canOpen ? `<span class="muted-text" style="font-size: 0.82rem;">${esc(t.library.lockedHint)}</span>` : ''}
            </button>
          `;
        }).join('')}

        ${!isUnlocked ? `
          <div class="card-soft" style="margin-top: 14px; text-align: center;">
            <button type="button" class="btn btn-primary btn-full" data-action="go-screen" data-screen="promo">
              ${esc(t.library.btnUnlock)}
            </button>
          </div>
        ` : ''}
      </section>
    `;
  }

  function renderAboutContent(ctx) {
    const { t, state, authorPhotoAvailable } = ctx;
    const cfg = App.CONFIG;
    const authorName = state.lang === 'ru' ? cfg.author.nameRu : cfg.author.nameUk;

    return `
      <div class="author-header">
        <div class="author-avatar">
          ${authorPhotoAvailable
            ? `<img src="${esc(cfg.author.photoPath)}" alt="${esc(authorName)}" />`
            : esc(cfg.author.initials)}
        </div>
        <div>
          <div class="eyebrow" style="margin-bottom: 2px;">${esc(t.about.role)}</div>
          <h2 class="section-title" style="margin-bottom: 0;">${esc(authorName)}</h2>
        </div>
      </div>

      <p style="margin: 0 0 14px; font-size: 0.95rem; color: var(--text-secondary);">
        ${esc(t.about.bio)}
      </p>

      <div class="contact-links">
        <a href="${esc(cfg.author.telegramUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-full">
          ${esc(tpl(t.about.telegramBtn, { handle: cfg.author.telegramHandle }))}
        </a>
        <a href="${esc(cfg.author.instagramUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-full">
          ${esc(tpl(t.about.instagramBtn, { handle: cfg.author.instagramHandle }))}
        </a>
      </div>

      <div class="card-soft" style="margin-top: 18px; margin-bottom: 14px;">
        <div class="eyebrow" style="margin-bottom: 6px;">${esc(t.about.accessTitle)}</div>
        <p style="margin: 0 0 10px; font-size: 0.9rem; color: var(--text-main);">
          ${state.access.unlocked
            ? esc(tpl(t.about.accessActive, { code: state.access.promoCode || 'OPEN' }))
            : esc(t.about.accessFree)}
        </p>
        ${!state.access.unlocked ? `
          <button type="button" class="btn btn-secondary btn-full" data-action="go-screen-close-modal" data-screen="promo">
            ${esc(t.about.btnEnterPromo)}
          </button>
        ` : ''}
      </div>

      <div class="card-soft" style="margin-bottom: 14px;">
        <div class="eyebrow" style="margin-bottom: 6px;">${esc(t.about.privacyTitle)}</div>
        <p style="margin: 0 0 8px; font-size: 0.88rem; color: var(--text-secondary);">
          ${esc(t.about.privacyText)}
        </p>
        <p style="margin: 0 0 12px; font-size: 0.86rem; font-weight: 600; color: var(--text-main);">
          ${esc(tpl(t.about.historyCount, { count: state.history.length }))}
        </p>
        <button type="button" class="btn btn-danger-soft btn-full" data-action="clear-all-data">
          ${esc(t.about.btnClearData)}
        </button>
      </div>
    `;
  }

  function renderAboutScreen(ctx) {
    return `
      <section class="screen">
        <div class="card">
          ${renderAboutContent(ctx)}
        </div>
      </section>
    `;
  }

  function renderModal(ctx, type) {
    const { t } = ctx;
    if (type === 'ios') {
      return `
        <div class="modal-sheet">
          <div class="modal-header">
            <h2 class="section-title" id="modal-title" style="margin: 0;">${esc(t.about.iosTitle)}</h2>
            <button type="button" class="icon-btn" data-action="close-modal" aria-label="${esc(t.about.btnClose)}">✕</button>
          </div>
          <ol class="steps-list" style="margin-top: 12px;">
            ${t.about.iosSteps.map((s, idx) => `
              <li class="step-item">
                <span class="step-num">${idx + 1}</span>
                <span>${esc(s)}</span>
              </li>
            `).join('')}
          </ol>
          <button type="button" class="btn btn-primary btn-full" data-action="close-modal">${esc(t.about.btnClose)}</button>
        </div>
      `;
    }

    return `
      <div class="modal-sheet">
        <div class="modal-header">
          <h2 class="section-title" id="modal-title" style="margin: 0;">${esc(t.about.title)}</h2>
          <button type="button" class="icon-btn" data-action="close-modal" aria-label="${esc(t.about.btnClose)}">✕</button>
        </div>
        ${renderAboutContent(ctx)}
        <button type="button" class="btn btn-outline btn-full" data-action="close-modal">${esc(t.about.btnClose)}</button>
      </div>
    `;
  }

  function renderBottomNav(ctx) {
    const { t, currentScreen, state } = ctx;
    const items = [
      {
        id: 'result',
        label: t.nav.map,
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v9l6 3"/></svg>'
      },
      {
        id: 'library',
        label: t.nav.practices,
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21c-4.5-3.5-8-7-8-11a5 5 0 0 1 8-4 5 5 0 0 1 8 4c0 4-3.5 7.5-8 11z"/></svg>'
      },
      {
        id: state.access.unlocked ? 'plan' : 'promo',
        match: ['plan', 'promo'],
        label: t.nav.plan,
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'
      },
      {
        id: 'about',
        label: t.nav.info,
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
      }
    ];

    return items.map((item) => {
      const isActive = item.match ? item.match.includes(currentScreen) : (
        currentScreen === item.id || (item.id === 'library' && currentScreen === 'practice')
      );
      return `
        <button type="button" class="nav-tab ${isActive ? 'active' : ''}" data-action="go-screen" data-screen="${item.id}" aria-current="${isActive ? 'page' : 'false'}">
          ${item.icon}
          <span>${esc(item.label)}</span>
        </button>
      `;
    }).join('');
  }

  App.UI = {
    esc,
    tpl,
    formatTime,
    renderStart,
    renderQuiz,
    renderResult,
    renderPractice,
    renderPromo,
    renderPlan,
    renderLibrary,
    renderAboutScreen,
    renderModal,
    renderBottomNav
  };
})(window);
