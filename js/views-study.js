/* =========================================================
   Vocab App v5 — Study Views (Anki/Tinder Flashcard, Quiz, Spell, Mock Exam)
   Apple Craft zero-flicker interactions & tight review loops
   ========================================================= */
(function () {
  'use strict';

  const App = (window.VocabApp = window.VocabApp || {});

  function callRender() {
    if (typeof App.render === 'function') {
      App.render();
    }
  }

  function shuffleArray(arr, avoidFirstItem) {
    if (typeof App.cryptoShuffle === 'function') {
      return App.cryptoShuffle(arr, avoidFirstItem);
    }
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function playSfx(kind) {
    if (typeof App.playSfx === 'function') App.playSfx(kind);
  }

  function triggerHaptic(pattern) {
    if (typeof App.triggerHaptic === 'function') App.triggerHaptic(pattern);
  }

  function launchCelebration() {
    if (typeof App.launchCelebration === 'function') App.launchCelebration();
  }

  function renderWordExtrasHtml(word, opts) {
    if (!word) return '';
    const options = opts || {};
    const bits = [];
    if (word.forms) {
      bits.push(`<span class="meta-pill meta-forms">${App.escapeHtml(word.forms)}</span>`);
    }
    if (word.note && !options.hideNote) {
      bits.push(`<span class="meta-pill meta-note">${App.escapeHtml(word.note)}</span>`);
    }
    return bits.length > 0 ? `<div class="word-meta-pills">${bits.join('')}</div>` : '';
  }

  function renderExamplesBoxHtml(word, limit) {
    const list = Array.isArray(word && word.examples)
      ? word.examples.filter((x) => typeof x === 'string' && x.trim())
      : [];
    if (list.length === 0) return '';
    const sliced = limit ? list.slice(0, limit) : list;
    return `
      <div class="examples-box">
        ${sliced
          .map(
            (ex) => `
          <div class="example-item">
            <span class="example-text">${App.escapeHtml(ex)}</span>
            ${App.renderSpeakButton(ex, '', '朗读例句').replace('class="speak-btn"', 'class="speak-btn speak-btn-xs"')}
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  function countExtraActiveFilters(obj) {
    let n = 0;
    if (obj.type && obj.type !== 'all') n++;
    if (obj.mastery && obj.mastery !== 'all' && obj.mastery !== 'unmastered') n++;
    return n;
  }

  // ---------- Shared 4-Choice Distractor Builder ----------
  function buildWordOptions(targetWord) {
    const words = App.state.data.words || [];
    const seenZh = new Set([targetWord.zh]);
    const uniquePool = [];

    const pickFrom = (candidates) => {
      if (uniquePool.length >= 3) return;
      for (const candidate of shuffleArray(candidates)) {
        if (!seenZh.has(candidate.zh)) {
          seenZh.add(candidate.zh);
          uniquePool.push(candidate);
        }
        if (uniquePool.length === 3) break;
      }
    };

    // Pass 1: same unit + same type
    pickFrom(
      words.filter(
        (w) =>
          w.unit === targetWord.unit &&
          w.type === targetWord.type &&
          w.id !== targetWord.id &&
          w.zh !== targetWord.zh
      )
    );

    // Pass 2: fallback to same unit (any type)
    if (uniquePool.length < 3) {
      pickFrom(
        words.filter(
          (w) =>
            w.unit === targetWord.unit &&
            w.id !== targetWord.id &&
            !seenZh.has(w.zh)
        )
      );
    }

    // Pass 3: fallback to global pool
    if (uniquePool.length < 3) {
      pickFrom(
        words.filter((w) => w.id !== targetWord.id && !seenZh.has(w.zh))
      );
    }

    const options = [
      { id: targetWord.id, zh: targetWord.zh, isCorrect: true },
      ...uniquePool.map((d) => ({ id: d.id, zh: d.zh, isCorrect: false }))
    ];
    return shuffleArray(options);
  }

  // ---------- Timers ----------
  let fcFlyOutTimer = null;
  let quizAutoNextTimer = null;
  let spellAutoNextTimer = null;
  let fcIsAnimating = false;

  function clearFlashcardTimers() {
    if (fcFlyOutTimer) {
      clearTimeout(fcFlyOutTimer);
      fcFlyOutTimer = null;
    }
    if (quizAutoNextTimer) {
      clearTimeout(quizAutoNextTimer);
      quizAutoNextTimer = null;
    }
    if (spellAutoNextTimer) {
      clearTimeout(spellAutoNextTimer);
      spellAutoNextTimer = null;
    }
    fcIsAnimating = false;
  }

  function clearPracticeTimers() {
    if (quizAutoNextTimer) {
      clearTimeout(quizAutoNextTimer);
      quizAutoNextTimer = null;
    }
    if (spellAutoNextTimer) {
      clearTimeout(spellAutoNextTimer);
      spellAutoNextTimer = null;
    }
  }

  function prefetchNextFlashcard() {
    const fc = App.state.flashcard;
    if (!fc.order.length || typeof App.prefetchWordAudio !== 'function') return;
    const nextIdx = fc.index + 1;
    if (nextIdx < fc.order.length) {
      const nextWord = App.state.wordMap.get(fc.order[nextIdx]);
      if (nextWord && nextWord.en) App.prefetchWordAudio(nextWord.en);
    }
  }

  function maybeAutoSpeakCurrentCard() {
    const state = App.state;
    if (!state.prefs || !state.prefs.autoSpeak) return;
    const fc = state.flashcard;
    if (fc.roundDone || !fc.order.length) return;
    const word = state.wordMap.get(fc.order[fc.index]);
    if (word && word.en && typeof App.speakEnglish === 'function') {
      App.speakEnglish(word.en);
    }
  }

  // ---------- Flashcard Deck Management ----------
  function rebuildFlashcardDeck(keepCurrentId = false) {
    const fc = App.state.flashcard;
    const prevId = keepCurrentId && fc.order.length > 0 ? fc.order[fc.index] : null;
    let list = App.filterWords(fc.unit, fc.type, fc.mastery);
    if (fc.smartMode && typeof App.smartSortWords === 'function') {
      list = App.smartSortWords(list);
    }
    fc.order = list.map((w) => w.id);
    fc.flipped = false;
    fc.roundDone = false;
    fc.sessionRated = { known: 0, fuzzy: 0, unknown: 0 };
    fc.sessionWeakIds = [];
    fc.undoStack = [];
    fc.lastUndo = null;
    if (prevId && fc.order.includes(prevId)) {
      fc.index = fc.order.indexOf(prevId);
    } else {
      fc.index = 0;
    }
    prefetchNextFlashcard();
  }

  function shuffleFlashcardDeck() {
    clearFlashcardTimers();
    const fc = App.state.flashcard;
    const prevFirst = fc.order.length > 0 ? fc.order[fc.index] : null;
    let freshIds = App.filterWords(fc.unit, fc.type, fc.mastery).map((w) => w.id);
    if (freshIds.length === 0) {
      fc.order = [];
      fc.index = 0;
      fc.flipped = false;
      fc.roundDone = false;
      App.saveFlashcardState();
      updateFlashcardDeckOnly();
      App.showToast('当前筛选条件下没有词条');
      return;
    }
    freshIds = shuffleArray(freshIds, prevFirst);
    fc.order = freshIds;
    fc.index = 0;
    fc.flipped = false;
    fc.roundDone = false;
    fc.sessionRated = { known: 0, fuzzy: 0, unknown: 0 };
    fc.sessionWeakIds = [];
    fc.undoStack = [];
    fc.lastUndo = null;
    App.saveFlashcardState();
    updateFlashcardDeckOnly();
    prefetchNextFlashcard();
    playSfx('tick');
    App.showToast(`已打乱 ${freshIds.length} 张卡片`);
  }

  function loadCustomFlashcardDeck(wordIds, toastMsg) {
    clearFlashcardTimers();
    const fc = App.state.flashcard;
    const valid = (wordIds || []).filter((id) => App.state.wordMap.has(id));
    if (valid.length === 0) {
      App.showToast('没有需要重刷的词条');
      return;
    }
    const dedup = Array.from(new Set(valid));
    fc.order = shuffleArray(dedup);
    fc.index = 0;
    fc.flipped = false;
    fc.roundDone = false;
    fc.sessionRated = { known: 0, fuzzy: 0, unknown: 0 };
    fc.sessionWeakIds = [];
    fc.undoStack = [];
    fc.lastUndo = null;
    App.state.tab = 'flashcard';
    App.saveFlashcardState();
    callRender();
    window.scrollTo({ top: 0 });
    prefetchNextFlashcard();
    if (toastMsg) App.showToast(toastMsg);
  }

  function restartFlashcardWeakRound() {
    const fc = App.state.flashcard;
    const weak = Array.from(new Set(fc.sessionWeakIds || []));
    if (weak.length === 0) {
      shuffleFlashcardDeck();
      return;
    }
    loadCustomFlashcardDeck(weak, `开始重刷本轮 ${weak.length} 个未熟词`);
  }

  // ---------- Flashcard Card Rendering ----------
  function renderCardInnerHtml(word, flipped) {
    if (!word) return '';
    const status = App.getWordMastery(word.id);
    const badgesHtml = `
      <span class="badge badge-unit">U${App.escapeHtml(word.unit)}</span>
      ${App.renderTypeBadge(word.type)}
      ${App.renderMasteryBadge(status)}
    `;
    const extrasHtml = renderWordExtrasHtml(word);
    const examplesHtml = renderExamplesBoxHtml(word);
    const icons = App.ICONS || {};

    return `
      <div class="swipe-stamp swipe-stamp-known" aria-hidden="true">${icons.check || ''} 认识</div>
      <div class="swipe-stamp swipe-stamp-unknown" aria-hidden="true">${icons.x || ''} 不认识</div>
      <div class="swipe-stamp swipe-stamp-fuzzy" aria-hidden="true">${icons.arrowUp || ''} 模糊</div>
      <div class="fc-flip-inner">
        <div class="flashcard-front">
          <div class="fc-top">
            <div class="fc-badges">${badgesHtml}</div>
            ${App.renderSpeakButton(word.en, '读')}
          </div>

          <div class="fc-center">
            <h2 class="fc-word">${App.escapeHtml(word.en)}</h2>
            ${word.ipa ? `<div class="ipa-text fc-ipa">${App.escapeHtml(word.ipa)}</div>` : ''}
            ${word.pos ? `<div class="fc-pos">${App.escapeHtml(word.pos)}</div>` : ''}
            ${extrasHtml}
          </div>

          <div class="fc-hint-line">轻触翻面 · 右滑认识 · 左滑不认识 · 上滑模糊</div>
        </div>

        <div class="flashcard-back">
          <div class="fc-top">
            <div class="fc-badges">${badgesHtml}</div>
            ${App.renderSpeakButton(word.en, '读')}
          </div>

          <div class="fc-back-scroll">
            <div class="fc-back-head">
              <h2 class="fc-word fc-word-back">${App.escapeHtml(word.en)}</h2>
              <div class="fc-back-subline">
                ${word.ipa ? `<span class="ipa-text">${App.escapeHtml(word.ipa)}</span>` : ''}
                ${word.pos ? `<span class="fc-pos-inline">${App.escapeHtml(word.pos)}</span>` : ''}
              </div>
              ${extrasHtml}
            </div>

            <div class="fc-back-box">
              <div class="fc-zh">${App.escapeHtml(word.zh)}</div>
            </div>

            ${examplesHtml}
          </div>

          <div class="fc-hint-line">右滑认识 · 左滑不认识 · 上滑模糊</div>
        </div>
      </div>
    `;
  }

  function renderUnderCardHtml(word) {
    if (!word) return '';
    const status = App.getWordMastery(word.id);
    return `
      <div class="fc-card-under" id="fc-card-under" aria-hidden="true">
        <div class="flashcard-front is-under-face">
          <div class="fc-top">
            <div class="fc-badges">
              <span class="badge badge-unit">U${App.escapeHtml(word.unit)}</span>
              ${App.renderTypeBadge(word.type)}
              ${App.renderMasteryBadge(status)}
            </div>
          </div>
          <div class="fc-center">
            <h2 class="fc-word">${App.escapeHtml(word.en)}</h2>
            ${word.ipa ? `<div class="ipa-text fc-ipa">${App.escapeHtml(word.ipa)}</div>` : ''}
            ${word.pos ? `<div class="fc-pos">${App.escapeHtml(word.pos)}</div>` : ''}
          </div>
          <div class="fc-hint-line">下一张</div>
        </div>
      </div>
    `;
  }

  function renderFlashcardRoundDoneHtml() {
    const fc = App.state.flashcard;
    const rated = fc.sessionRated || { known: 0, fuzzy: 0, unknown: 0 };
    const weakCount = Array.from(new Set(fc.sessionWeakIds || [])).length;
    const icons = App.ICONS || {};

    return `
      <div class="round-done-card" role="status">
        <div class="round-done-ring" aria-hidden="true">
          <svg viewBox="0 0 64 64" width="64" height="64" fill="none">
            <circle cx="32" cy="32" r="28" stroke="var(--success-soft)" stroke-width="4" />
            <circle class="done-circle-stroke" cx="32" cy="32" r="28" stroke="var(--success)" stroke-width="4" stroke-linecap="round" />
            <path class="done-check-stroke" d="M21 33.5L28.5 41L43.5 24" stroke="var(--success)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>
        <h2 class="round-done-title">本轮 ${fc.order.length} 张刷完</h2>
        <p class="round-done-sub">保持节奏，趁热巩固未熟词条效果最好。</p>
        <div class="round-done-stats">
          <div class="rd-stat">
            <span class="rd-num" style="color:var(--success);">${rated.known}</span>
            <span class="rd-lbl">认识</span>
          </div>
          <div class="rd-stat">
            <span class="rd-num" style="color:var(--warning);">${rated.fuzzy}</span>
            <span class="rd-lbl">模糊</span>
          </div>
          <div class="rd-stat">
            <span class="rd-num" style="color:var(--danger);">${rated.unknown}</span>
            <span class="rd-lbl">不认识</span>
          </div>
        </div>
        <div class="round-done-actions">
          ${
            weakCount > 0
              ? `<button type="button" id="fc-retry-weak-btn" class="btn-primary">${icons.zap || ''} 只刷本轮未熟词 (${weakCount})</button>`
              : `<button type="button" id="fc-restart-round-btn" class="btn-primary">${icons.rotateCcw || ''} 打乱再来一轮</button>`
          }
          ${
            weakCount > 0
              ? `<button type="button" id="fc-restart-round-btn" class="btn-ghost">${icons.rotateCcw || ''} 打乱再来一轮</button>`
              : ''
          }
        </div>
      </div>
    `;
  }

  function renderFlashcardDeckHtml() {
    const state = App.state;
    const fc = state.flashcard;
    const total = fc.order.length;

    if (total === 0) {
      return `
        <div class="empty-box">
          <div>当前筛选条件下没有卡片。</div>
          ${
            fc.mastery !== 'all' || fc.type !== 'all'
              ? `<button type="button" id="fc-reset-filters-btn" class="btn-ghost" style="margin-top:12px;">重置筛选查看全部</button>`
              : ''
          }
        </div>
      `;
    }

    if (fc.roundDone) {
      return renderFlashcardRoundDoneHtml();
    }

    if (fc.index < 0 || fc.index >= total) fc.index = 0;

    const currentWord = state.wordMap.get(fc.order[fc.index]);
    const nextWord = fc.index + 1 < total ? state.wordMap.get(fc.order[fc.index + 1]) : null;
    const progressPct = Math.round(((fc.index + 1) / total) * 100);
    const undoCount = Array.isArray(fc.undoStack) ? fc.undoStack.length : 0;
    const icons = App.ICONS || {};

    return `
      <div class="fc-progress-wrap">
        <div class="fc-meta-bar">
          <span id="fc-counter-text"><strong>${fc.index + 1}</strong> / ${total}${fc.smartMode ? ' · 智能' : ''}</span>
          <div class="fc-session-mini" id="fc-session-mini">
            <span class="mini-dot is-known">${(fc.sessionRated && fc.sessionRated.known) || 0}</span>
            <span class="mini-dot is-fuzzy">${(fc.sessionRated && fc.sessionRated.fuzzy) || 0}</span>
            <span class="mini-dot is-unknown">${(fc.sessionRated && fc.sessionRated.unknown) || 0}</span>
          </div>
        </div>
        <div class="fc-thin-progress"><div id="fc-thin-bar" class="fc-thin-progress-fill" style="width:${progressPct}%;"></div></div>
      </div>

      <div class="flashcard-stage" id="fc-stage">
        <div class="fc-deck-stack" id="fc-deck-stack">
          ${renderUnderCardHtml(nextWord)}
          <div id="fc-card" class="flashcard-card ${fc.flipped ? 'is-flipped' : ''}" tabindex="0" role="button" aria-label="闪卡，轻触翻面">
            ${renderCardInnerHtml(currentWord, fc.flipped)}
          </div>
        </div>
      </div>

      <div class="fc-actions">
        <button type="button" class="action-btn btn-unknown" data-rate="unknown" aria-label="不认识（左滑或按1）">
          <span class="action-btn-glyph">${icons.x || ''}</span>
          <span class="action-btn-label">不认识</span>
        </button>
        <button type="button" class="action-btn btn-fuzzy" data-rate="fuzzy" aria-label="模糊（上滑或按2）">
          <span class="action-btn-glyph">${icons.arrowUp || ''}</span>
          <span class="action-btn-label">模糊</span>
        </button>
        <button type="button" class="action-btn btn-known" data-rate="known" aria-label="认识（右滑或按3）">
          <span class="action-btn-glyph">${icons.check || ''}</span>
          <span class="action-btn-label">认识</span>
        </button>
      </div>

      <div class="fc-sub-actions">
        <button type="button" id="fc-undo-btn" class="undo-bar ${undoCount > 0 ? '' : 'is-disabled'}" ${undoCount > 0 ? '' : 'disabled'}>
          ${icons.undo || ''} 撤回${undoCount > 0 ? ` (${undoCount})` : ''}
        </button>
        <span class="kbd-tip">空格翻面 · ←/↑/→ 标记 · S 读词 · E 读例句 · Z 撤回</span>
      </div>
    `;
  }

  function updateFlashcardMetaDom() {
    const fc = App.state.flashcard;
    const total = fc.order.length;
    const counter = document.getElementById('fc-counter-text');
    if (counter && total > 0) {
      counter.innerHTML = `<strong>${fc.index + 1}</strong> / ${total}${fc.smartMode ? ' · 智能' : ''}`;
    }
    const bar = document.getElementById('fc-thin-bar');
    if (bar && total > 0) {
      bar.style.width = `${Math.round(((fc.index + 1) / total) * 100)}%`;
    }
    const mini = document.getElementById('fc-session-mini');
    if (mini && fc.sessionRated) {
      mini.innerHTML = `
        <span class="mini-dot is-known">${fc.sessionRated.known || 0}</span>
        <span class="mini-dot is-fuzzy">${fc.sessionRated.fuzzy || 0}</span>
        <span class="mini-dot is-unknown">${fc.sessionRated.unknown || 0}</span>
      `;
    }
    const undoBtn = document.getElementById('fc-undo-btn');
    if (undoBtn) {
      const cnt = Array.isArray(fc.undoStack) ? fc.undoStack.length : 0;
      undoBtn.disabled = cnt === 0;
      undoBtn.classList.toggle('is-disabled', cnt === 0);
      const icons = App.ICONS || {};
      undoBtn.innerHTML = `${icons.undo || ''} 撤回${cnt > 0 ? ` (${cnt})` : ''}`;
    }
  }

  function swapFlashcardInPlace() {
    const fc = App.state.flashcard;
    const stack = document.getElementById('fc-deck-stack');
    if (fc.roundDone || !stack || fc.order.length === 0) {
      updateFlashcardDeckOnly();
      return;
    }

    const currentWord = App.state.wordMap.get(fc.order[fc.index]);
    const nextWord =
      fc.index + 1 < fc.order.length ? App.state.wordMap.get(fc.order[fc.index + 1]) : null;

    stack.innerHTML = `
      ${renderUnderCardHtml(nextWord)}
      <div id="fc-card" class="flashcard-card is-entering" tabindex="0" role="button" aria-label="闪卡，轻触翻面">
        ${renderCardInnerHtml(currentWord, false)}
      </div>
    `;

    updateFlashcardMetaDom();
    attachFlashcardSwipe();

    const newCard = document.getElementById('fc-card');
    if (newCard) {
      requestAnimationFrame(() => {
        newCard.classList.remove('is-entering');
      });
    }

    prefetchNextFlashcard();
    maybeAutoSpeakCurrentCard();
  }

  function updateFlashcardDeckOnly() {
    const deckEl = document.getElementById('fc-deck-area');
    if (deckEl && App.state.tab === 'flashcard') {
      deckEl.innerHTML = renderFlashcardDeckHtml();
      if (!App.state.flashcard.roundDone) {
        attachFlashcardSwipe();
      }
    } else {
      callRender();
    }
  }

  function renderCompactFilterPanel(prefix, obj, opts) {
    const icons = App.ICONS || {};
    const options = opts || {};
    const isUnmastered = obj.mastery === 'unmastered';
    const extraCount = countExtraActiveFilters(obj);
    const expanded = Boolean(obj.filtersExpanded);

    return `
      <section class="filter-panel is-compact">
        <div class="filter-row filter-row-units">
          <div class="unit-pills">${App.renderUnitChips(obj.unit, `${prefix}-unit`)}</div>
        </div>
        <div class="filter-row filter-row-tools">
          <button type="button" id="${prefix}-unmastered-toggle" class="tool-pill ${isUnmastered ? 'active' : ''}" aria-pressed="${isUnmastered ? 'true' : 'false'}">
            ${icons.zap || ''} 只刷未掌握
          </button>
          ${
            options.showSmart !== false
              ? `<button type="button" id="${prefix}-smart-toggle" class="tool-pill ${obj.smartMode ? 'active' : ''}" aria-pressed="${obj.smartMode ? 'true' : 'false'}">${icons.spark || ''} ${options.smartLabel || '智能'}</button>`
              : ''
          }
          ${
            options.showDictation
              ? `<button type="button" id="spell-dictation-toggle" class="tool-pill ${obj.dictationOnly ? 'active' : ''}" aria-pressed="${obj.dictationOnly ? 'true' : 'false'}">${icons.speaker || ''} 听写</button>`
              : ''
          }
          <button type="button" id="${prefix}-filter-drawer-btn" class="tool-pill tool-pill-ghost ${expanded || extraCount > 0 ? 'has-active' : ''}" aria-expanded="${expanded ? 'true' : 'false'}">
            ${icons.filter || ''} 筛选${extraCount > 0 ? `<span class="filter-count-dot">${extraCount}</span>` : ''}
          </button>
          ${
            options.showShuffle
              ? `<button type="button" id="${prefix}-shuffle-btn" class="tool-pill tool-pill-icon" aria-label="打乱顺序" title="打乱顺序">${icons.shuffle || ''}</button>`
              : ''
          }
        </div>
        <div class="filter-drawer ${expanded ? 'is-open' : ''}" aria-hidden="${expanded ? 'false' : 'true'}">
          <div class="filter-drawer-inner">
            <select id="${prefix}-type-select" class="select-sm" aria-label="按词型筛选">
              <option value="all" ${obj.type === 'all' ? 'selected' : ''}>全部词型</option>
              <option value="star" ${obj.type === 'star' ? 'selected' : ''}>★ 重点词</option>
              <option value="plain" ${obj.type === 'plain' ? 'selected' : ''}>无星词</option>
              <option value="phrase" ${obj.type === 'phrase' ? 'selected' : ''}>短语</option>
            </select>
            <select id="${prefix}-mastery-select" class="select-sm" aria-label="按掌握状态筛选">
              <option value="all" ${obj.mastery === 'all' ? 'selected' : ''}>全部状态</option>
              <option value="unmastered" ${obj.mastery === 'unmastered' ? 'selected' : ''}>未掌握（含模糊/不认识）</option>
              <option value="weak" ${obj.mastery === 'weak' ? 'selected' : ''}>仅生词与模糊</option>
              <option value="unlearned" ${obj.mastery === 'unlearned' ? 'selected' : ''}>未学</option>
              <option value="unknown" ${obj.mastery === 'unknown' ? 'selected' : ''}>不认识</option>
              <option value="fuzzy" ${obj.mastery === 'fuzzy' ? 'selected' : ''}>模糊</option>
              <option value="known" ${obj.mastery === 'known' ? 'selected' : ''}>认识</option>
            </select>
          </div>
        </div>
      </section>
    `;
  }

  function renderFlashcardView() {
    const fc = App.state.flashcard;
    return `
      ${renderCompactFilterPanel('fc', fc, {
        showSmart: true,
        smartLabel: '智能',
        showShuffle: true
      })}
      <div id="fc-deck-area">${renderFlashcardDeckHtml()}</div>
    `;
  }

  // ---------- Zero-Flicker Rating & Tinder Fly-Out ----------
  function commitFlashcardRating(status, fromGesture) {
    const fc = App.state.flashcard;
    if (fc.roundDone || fc.order.length === 0) return;

    const wordId = fc.order[fc.index];
    const prevStatus = App.getWordMastery(wordId);

    if (!Array.isArray(fc.undoStack)) fc.undoStack = [];
    fc.undoStack.push({
      wordId,
      prevStatus,
      index: fc.index,
      rating: status
    });
    if (fc.undoStack.length > 20) fc.undoStack.shift();
    fc.lastUndo = fc.undoStack[fc.undoStack.length - 1];

    if (!fc.sessionRated) fc.sessionRated = { known: 0, fuzzy: 0, unknown: 0 };
    fc.sessionRated[status] = (fc.sessionRated[status] || 0) + 1;
    if (!Array.isArray(fc.sessionWeakIds)) fc.sessionWeakIds = [];
    if (status === 'unknown' || status === 'fuzzy') {
      if (!fc.sessionWeakIds.includes(wordId)) fc.sessionWeakIds.push(wordId);
    }

    App.setWordMastery(wordId, status);
    if (typeof App.recordStudyActivity === 'function') {
      App.recordStudyActivity();
    }

    const isLast = fc.index + 1 >= fc.order.length;
    if (isLast) {
      fc.roundDone = true;
      fc.flipped = false;
      App.saveFlashcardState();
      playSfx('complete');
      triggerHaptic([12, 40, 18]);
      updateFlashcardDeckOnly();
      launchCelebration();
      return;
    }

    fc.index += 1;
    fc.flipped = false;
    App.saveFlashcardState();

    if (fromGesture) {
      swapFlashcardInPlace();
    } else {
      swapFlashcardInPlace();
    }
  }

  function rateFlashcard(status) {
    const fc = App.state.flashcard;
    if (fcIsAnimating || fc.roundDone || fc.order.length === 0) return;

    playSfx(status);
    triggerHaptic(status === 'known' ? 12 : status === 'fuzzy' ? 8 : [10, 20]);

    const card = document.getElementById('fc-card');
    const under = document.getElementById('fc-card-under');
    if (!card || App.state.tab !== 'flashcard') {
      commitFlashcardRating(status, false);
      return;
    }

    fcIsAnimating = true;
    clearTimeout(fcFlyOutTimer);

    const vw = Math.max(window.innerWidth || 390, 360);
    const tx = status === 'known' ? vw * 1.15 : status === 'unknown' ? -vw * 1.15 : 0;
    const ty = status === 'fuzzy' ? -Math.max(window.innerHeight || 640, 520) * 0.72 : 24;
    const rot = status === 'known' ? 16 : status === 'unknown' ? -16 : 0;

    card.classList.remove('is-dragging');
    card.classList.add('is-flying');
    card.classList.toggle('show-stamp-known', status === 'known');
    card.classList.toggle('show-stamp-unknown', status === 'unknown');
    card.classList.toggle('show-stamp-fuzzy', status === 'fuzzy');
    card.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg)`;
    card.style.opacity = '0';

    if (under) {
      under.classList.add('is-promoting');
      under.style.transform = 'translate3d(0, 0, 0) scale(1)';
      under.style.opacity = '1';
    }

    fcFlyOutTimer = setTimeout(() => {
      fcFlyOutTimer = null;
      fcIsAnimating = false;
      commitFlashcardRating(status, false);
    }, 235);
  }

  function prevFlashcard() {
    const fc = App.state.flashcard;
    if (fcIsAnimating || fc.order.length === 0) return;
    fc.roundDone = false;
    fc.index = (fc.index - 1 + fc.order.length) % fc.order.length;
    fc.flipped = false;
    App.saveFlashcardState();
    playSfx('tick');
    updateFlashcardDeckOnly();
    maybeAutoSpeakCurrentCard();
  }

  function nextFlashcard() {
    const fc = App.state.flashcard;
    if (fcIsAnimating || fc.order.length === 0) return;
    fc.roundDone = false;
    fc.index = (fc.index + 1) % fc.order.length;
    fc.flipped = false;
    App.saveFlashcardState();
    playSfx('tick');
    updateFlashcardDeckOnly();
    maybeAutoSpeakCurrentCard();
  }

  function undoLastFlashcardRating() {
    const fc = App.state.flashcard;
    if (fcIsAnimating) return;
    if (!Array.isArray(fc.undoStack) || fc.undoStack.length === 0) return;

    clearTimeout(fcFlyOutTimer);
    fcFlyOutTimer = null;

    const entry = fc.undoStack.pop();
    fc.lastUndo = fc.undoStack.length > 0 ? fc.undoStack[fc.undoStack.length - 1] : null;

    App.setWordMastery(
      entry.wordId,
      !entry.prevStatus || entry.prevStatus === 'unlearned' ? null : entry.prevStatus
    );

    if (fc.sessionRated && entry.rating && fc.sessionRated[entry.rating] > 0) {
      fc.sessionRated[entry.rating] -= 1;
    }

    if (fc.order[entry.index] === entry.wordId) {
      fc.index = entry.index;
    } else {
      const found = fc.order.indexOf(entry.wordId);
      if (found !== -1) fc.index = found;
    }

    fc.flipped = false;
    fc.roundDone = false;
    App.saveFlashcardState();
    playSfx('tick');
    triggerHaptic(6);
    updateFlashcardDeckOnly();
    App.showToast('已撤回上次标记');
  }

  function toggleFlashcardFlip() {
    const fc = App.state.flashcard;
    if (fcIsAnimating || fc.roundDone || fc.order.length === 0) return;
    fc.flipped = !fc.flipped;
    const card = document.getElementById('fc-card');
    if (card) {
      card.classList.toggle('is-flipped', fc.flipped);
    } else {
      callRender();
    }
    playSfx('flip');
    if (fc.flipped) {
      maybeAutoSpeakCurrentCard();
    }
  }

  // ---------- rAF Tinder/Anki Gesture Controller ----------
  function attachFlashcardSwipe() {
    const card = document.getElementById('fc-card');
    const under = document.getElementById('fc-card-under');
    if (!card) return;

    const stampKnown = card.querySelector('.swipe-stamp-known');
    const stampUnknown = card.querySelector('.swipe-stamp-unknown');
    const stampFuzzy = card.querySelector('.swipe-stamp-fuzzy');

    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let dx = 0;
    let dy = 0;
    let tracking = false;
    let dragMode = null; // null | 'card' | 'scroll'
    let scrollEl = null;
    let moved = false;
    let rafId = null;
    let crossedThreshold = false;

    const applyVisuals = () => {
      rafId = null;
      if (!tracking || dragMode !== 'card') return;

      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      const rot = Math.max(-18, Math.min(18, dx * 0.048));

      card.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg)`;

      // Compute stamp intensities
      let knownA = 0;
      let unknownA = 0;
      let fuzzyA = 0;
      if (dy < -18 && absY > absX * 1.15) {
        fuzzyA = Math.min(1, (absY - 18) / 62);
      } else if (dx > 14) {
        knownA = Math.min(1, (dx - 14) / 66);
      } else if (dx < -14) {
        unknownA = Math.min(1, (absX - 14) / 66);
      }

      if (stampKnown) stampKnown.style.opacity = String(knownA.toFixed(2));
      if (stampUnknown) stampUnknown.style.opacity = String(unknownA.toFixed(2));
      if (stampFuzzy) stampFuzzy.style.opacity = String(fuzzyA.toFixed(2));

      const progress = Math.min(1, Math.max(absX / 110, dy < 0 ? absY / 100 : 0));
      if (under) {
        const s = 0.94 + progress * 0.06;
        const ty = 12 - progress * 12;
        const op = 0.62 + progress * 0.38;
        under.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
        under.style.opacity = String(op.toFixed(2));
      }

      const nowCrossed =
        dx > 76 ||
        dx < -76 ||
        (dy < -72 && absY > absX * 1.3);
      if (nowCrossed && !crossedThreshold) {
        crossedThreshold = true;
        playSfx('tick');
        triggerHaptic(8);
      } else if (!nowCrossed && crossedThreshold) {
        crossedThreshold = false;
      }
    };

    const resetVisuals = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (stampKnown) stampKnown.style.opacity = '0';
      if (stampUnknown) stampUnknown.style.opacity = '0';
      if (stampFuzzy) stampFuzzy.style.opacity = '0';
      card.classList.remove('is-dragging');
      card.style.transform = '';
      if (under) {
        under.style.transform = '';
        under.style.opacity = '';
      }
    };

    card.addEventListener('pointerdown', (e) => {
      if (fcIsAnimating || e.button > 0) return;
      if (e.target.closest('.speak-btn')) return;

      tracking = true;
      moved = false;
      dragMode = null;
      crossedThreshold = false;
      startX = e.clientX;
      startY = e.clientY;
      startTime = performance.now();
      dx = 0;
      dy = 0;

      const candidate = e.target.closest('.fc-back-scroll');
      scrollEl =
        App.state.flashcard.flipped &&
        candidate &&
        candidate.scrollHeight > candidate.clientHeight + 2
          ? candidate
          : null;

      card.classList.remove('is-flying');
      card.classList.add('is-dragging');
    });

    card.addEventListener('pointermove', (e) => {
      if (!tracking || fcIsAnimating) return;
      dx = e.clientX - startX;
      dy = e.clientY - startY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (!dragMode) {
        if (absX < 6 && absY < 6) return;
        moved = true;
        if (scrollEl && absY > absX * 1.15) {
          const atTop = scrollEl.scrollTop <= 1;
          const atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 2;
          // Allow native scroll inside example box unless pulling upward past bottom
          if (dy > 0 || !atBottom) {
            if (!(atTop && dy > 0 && absY > 60)) {
              dragMode = 'scroll';
              card.classList.remove('is-dragging');
              return;
            }
          }
        }
        dragMode = 'card';
        try {
          card.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors
        }
      }

      if (dragMode !== 'card') return;
      if (!rafId) {
        rafId = requestAnimationFrame(applyVisuals);
      }
    });

    const finishDrag = (e) => {
      if (!tracking || fcIsAnimating) return;
      tracking = false;

      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }

      try {
        if (e && typeof e.pointerId === 'number' && card.hasPointerCapture(e.pointerId)) {
          card.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }

      if (dragMode === 'scroll') {
        card.classList.remove('is-dragging');
        dragMode = null;
        return;
      }

      const dt = Math.max(1, performance.now() - startTime);
      const vx = dx / dt;
      const vy = dy / dt;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (!moved || (absX < 8 && absY < 8)) {
        resetVisuals();
        dragMode = null;
        toggleFlashcardFlip();
        return;
      }

      let decision = null;
      if (dx > 76 || (dx > 28 && vx > 0.42)) {
        decision = 'known';
      } else if (dx < -76 || (dx < -28 && vx < -0.42)) {
        decision = 'unknown';
      } else if ((dy < -72 && absY > absX * 1.3) || (dy < -36 && vy < -0.45 && absY > absX * 1.25)) {
        decision = 'fuzzy';
      }

      if (decision) {
        fcIsAnimating = true;
        playSfx(decision);
        triggerHaptic(decision === 'known' ? 12 : decision === 'fuzzy' ? 8 : [10, 20]);

        const vw = Math.max(window.innerWidth || 390, 360);
        const tx = decision === 'known' ? vw * 1.18 : decision === 'unknown' ? -vw * 1.18 : dx * 1.3;
        const ty =
          decision === 'fuzzy'
            ? -Math.max(window.innerHeight || 640, 520) * 0.78
            : dy + 40;
        const rot = decision === 'known' ? 18 : decision === 'unknown' ? -18 : dx * 0.04;

        card.classList.remove('is-dragging');
        card.classList.add('is-flying');
        card.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg)`;
        card.style.opacity = '0';

        if (under) {
          under.classList.add('is-promoting');
          under.style.transform = 'translate3d(0, 0, 0) scale(1)';
          under.style.opacity = '1';
        }

        clearTimeout(fcFlyOutTimer);
        fcFlyOutTimer = setTimeout(() => {
          fcFlyOutTimer = null;
          fcIsAnimating = false;
          commitFlashcardRating(decision, true);
        }, 215);
      } else {
        card.classList.remove('is-dragging');
        card.classList.add('is-snapping');
        card.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
        if (stampKnown) stampKnown.style.opacity = '0';
        if (stampUnknown) stampUnknown.style.opacity = '0';
        if (stampFuzzy) stampFuzzy.style.opacity = '0';
        if (under) {
          under.style.transform = '';
          under.style.opacity = '';
        }
        setTimeout(() => {
          card.classList.remove('is-snapping');
          card.style.transform = '';
        }, 220);
      }

      dragMode = null;
    };

    card.addEventListener('pointerup', finishDrag);
    card.addEventListener('pointercancel', (e) => {
      tracking = false;
      dragMode = null;
      try {
        if (e && typeof e.pointerId === 'number' && card.hasPointerCapture(e.pointerId)) {
          card.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      resetVisuals();
    });
  }

  // ---------- Practice Hub (Segmented Control) ----------
  function renderPracticeHubView() {
    const sub = App.state.practiceSubTab || 'quiz';
    const activeIdx = sub === 'spell' ? 1 : sub === 'exam' ? 2 : 0;
    let bodyHtml = '';
    if (sub === 'spell') {
      bodyHtml = renderSpellView();
    } else if (sub === 'exam') {
      bodyHtml = renderExamView();
    } else {
      bodyHtml = renderQuizView();
    }

    return `
      <div class="seg-control" style="--seg-count:3;--seg-idx:${activeIdx}" role="tablist" aria-label="测验模式">
        <span class="seg-indicator" aria-hidden="true"></span>
        <button type="button" class="seg-btn ${sub === 'quiz' ? 'active' : ''}" data-practice-sub="quiz" role="tab" aria-selected="${sub === 'quiz' ? 'true' : 'false'}">四选一</button>
        <button type="button" class="seg-btn ${sub === 'spell' ? 'active' : ''}" data-practice-sub="spell" role="tab" aria-selected="${sub === 'spell' ? 'true' : 'false'}">拼写听写</button>
        <button type="button" class="seg-btn ${sub === 'exam' ? 'active' : ''}" data-practice-sub="exam" role="tab" aria-selected="${sub === 'exam' ? 'true' : 'false'}">模拟考试</button>
      </div>
      ${bodyHtml}
    `;
  }

  // ---------- Quiz Mode (In-Place Update + Wrong Retry Loop) ----------
  function rebuildQuizPool(customIds) {
    clearPracticeTimers();
    const q = App.state.quiz;
    let list;
    if (Array.isArray(customIds) && customIds.length > 0) {
      list = shuffleArray(
        customIds.map((id) => App.state.wordMap.get(id)).filter(Boolean)
      );
    } else {
      list = App.filterWords(q.unit, q.type, q.mastery);
      if (q.smartMode && typeof App.smartSortWords === 'function') {
        list = App.smartSortWords(list);
      } else {
        list = shuffleArray(list);
      }
    }
    q.pool = list.map((w) => w.id);
    q.index = 0;
    q.selectedIndex = null;
    q.lastFeedback = '';
    q.sessionWrongIds = [];
    q.sessionTotal = 0;
    q.sessionCorrect = 0;
    q.roundDone = false;
    prepareQuizQuestion();
  }

  function prepareQuizQuestion() {
    const q = App.state.quiz;
    if (q.pool.length === 0) {
      q.currentOptions = [];
      q.selectedIndex = null;
      q.lastFeedback = '';
      return;
    }
    if (q.index < 0 || q.index >= q.pool.length) q.index = 0;
    const word = App.state.wordMap.get(q.pool[q.index]);
    q.currentOptions = word ? buildWordOptions(word) : [];
    q.selectedIndex = null;
    q.lastFeedback = '';
    if (q.index + 1 < q.pool.length && typeof App.prefetchWordAudio === 'function') {
      const nextWord = App.state.wordMap.get(q.pool[q.index + 1]);
      if (nextWord && nextWord.en) App.prefetchWordAudio(nextWord.en);
    }
  }

  function getFeedbackPillClass(feedback) {
    if (!feedback) return '';
    // Check downgrade/unknown BEFORE '认识' because '不认识' contains '认识'!
    if (
      feedback.includes('不认识') ||
      feedback.includes('错题') ||
      feedback.includes('回炉') ||
      feedback.includes('降级')
    ) {
      return 'is-downgrade';
    }
    if (feedback.includes('模糊')) return 'is-warning';
    if (feedback.includes('升级') || feedback.includes('提升') || feedback.includes('认识')) return 'is-upgrade';
    return '';
  }

  function answerQuizOption(optIdx) {
    const q = App.state.quiz;
    if (q.selectedIndex !== null || q.roundDone) return;
    const idx = Number(optIdx);
    const opt = q.currentOptions[idx];
    if (!opt) return;
    const word = App.state.wordMap.get(q.pool[q.index]);
    if (!word) return;

    const isCorrect = Boolean(opt.isCorrect);
    q.selectedIndex = idx;
    q.sessionTotal = (q.sessionTotal || 0) + 1;
    if (isCorrect) {
      q.sessionCorrect = (q.sessionCorrect || 0) + 1;
    } else {
      if (!Array.isArray(q.sessionWrongIds)) q.sessionWrongIds = [];
      if (!q.sessionWrongIds.includes(word.id)) q.sessionWrongIds.push(word.id);
    }

    const feedback =
      typeof App.recordPracticeOutcome === 'function'
        ? App.recordPracticeOutcome(word.id, isCorrect)
        : '';
    q.lastFeedback = feedback || '';

    playSfx(isCorrect ? 'known' : 'unknown');
    triggerHaptic(isCorrect ? 10 : [14, 24, 14]);

    // In-place DOM update: never rebuild filter panel or scroll page
    const card = document.querySelector('.quiz-card');
    if (card) {
      card.querySelectorAll('[data-quiz-opt]').forEach((btn) => {
        const bi = Number(btn.dataset.quizOpt);
        const o = q.currentOptions[bi];
        btn.disabled = true;
        if (o && o.isCorrect) {
          btn.classList.add('correct');
          if (bi === idx) btn.classList.add('opt-pop');
        } else if (bi === idx) {
          btn.classList.add('wrong', 'opt-shake');
        }
      });

      const extraSlot = card.querySelector('#quiz-answer-extra');
      if (extraSlot) {
        const hasEx = Array.isArray(word.examples) && word.examples.length > 0;
        if (word.forms || hasEx) {
          extraSlot.innerHTML = `${renderWordExtrasHtml(word)}${hasEx ? renderExamplesBoxHtml(word, 1) : ''}`;
          extraSlot.classList.add('is-revealed');
        }
      }

      const footer = card.querySelector('.quiz-footer');
      if (footer) {
        const icons = App.ICONS || {};
        footer.innerHTML = `
          ${
            q.lastFeedback
              ? `<div class="auto-feedback-pill ${getFeedbackPillClass(q.lastFeedback)}">${App.escapeHtml(q.lastFeedback)}</div>`
              : ''
          }
          <button type="button" id="quiz-next-btn" class="btn-primary">${
            q.index + 1 >= q.pool.length ? '查看本轮总结' : `下一题 ${icons.arrowRight || ''}`
          }</button>
        `;
      }

      const wrongBadge = document.getElementById('quiz-wrong-retry-btn');
      if (wrongBadge && q.sessionWrongIds.length > 0) {
        wrongBadge.classList.remove('hidden');
        wrongBadge.textContent = `错题 (${q.sessionWrongIds.length}) · 重刷`;
      }
    } else {
      callRender();
    }

    if (isCorrect && App.state.prefs && App.state.prefs.quizAutoNext !== false) {
      clearTimeout(quizAutoNextTimer);
      quizAutoNextTimer = setTimeout(() => {
        quizAutoNextTimer = null;
        if (App.state.tab === 'practice' && App.state.practiceSubTab === 'quiz') {
          nextQuizQuestion();
        }
      }, 680);
    }
  }

  function nextQuizQuestion() {
    clearPracticeTimers();
    const q = App.state.quiz;
    if (q.pool.length === 0) return;
    if (q.index + 1 >= q.pool.length) {
      q.roundDone = true;
      playSfx('complete');
      callRender();
      if (q.sessionTotal > 0 && q.sessionCorrect / q.sessionTotal >= 0.85) {
        launchCelebration();
      }
      return;
    }
    q.index += 1;
    prepareQuizQuestion();
    callRender();
  }

  function retryQuizWrongWords() {
    const q = App.state.quiz;
    if (!q.sessionWrongIds || q.sessionWrongIds.length === 0) return;
    const wrong = q.sessionWrongIds.slice();
    rebuildQuizPool(wrong);
    callRender();
    App.showToast(`开始重刷 ${wrong.length} 道错题`);
  }

  function renderQuizView() {
    const q = App.state.quiz;
    const icons = App.ICONS || {};
    const wrongCount = Array.isArray(q.sessionWrongIds) ? q.sessionWrongIds.length : 0;

    if (q.roundDone) {
      const acc = q.sessionTotal > 0 ? Math.round((q.sessionCorrect / q.sessionTotal) * 100) : 0;
      return `
        ${renderCompactFilterPanel('quiz', q, { showSmart: true, smartLabel: '智能' })}
        <div class="round-done-card">
          <div class="round-done-ring" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="64" height="64" fill="none">
              <circle cx="32" cy="32" r="28" stroke="var(--primary-soft)" stroke-width="4" />
              <circle class="done-circle-stroke" cx="32" cy="32" r="28" stroke="var(--primary)" stroke-width="4" stroke-linecap="round" />
              <path class="done-check-stroke" d="M21 33.5L28.5 41L43.5 24" stroke="var(--primary)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
          <h2 class="round-done-title">四选一正确率 ${acc}%</h2>
          <p class="round-done-sub">答对 ${q.sessionCorrect} / ${q.sessionTotal} 题</p>
          <div class="round-done-actions">
            ${
              wrongCount > 0
                ? `<button type="button" id="quiz-retry-wrong-btn" class="btn-primary">${icons.zap || ''} 重刷本次错题 (${wrongCount})</button>`
                : ''
            }
            <button type="button" id="quiz-restart-btn" class="${wrongCount > 0 ? 'btn-ghost' : 'btn-primary'}">${icons.rotateCcw || ''} 再刷一轮</button>
          </div>
        </div>
      `;
    }

    const word = q.pool.length > 0 ? App.state.wordMap.get(q.pool[q.index]) : null;
    const answered = q.selectedIndex !== null;
    const letters = ['A', 'B', 'C', 'D'];
    const status = word ? App.getWordMastery(word.id) : 'unlearned';

    return `
      ${renderCompactFilterPanel('quiz', q, { showSmart: true, smartLabel: '智能', showShuffle: true })}

      ${
        !word
          ? `<div class="empty-box">当前筛选条件下没有题目，请调整筛选条件。</div>`
          : `
        <div class="quiz-progress-meta">
          <span>第 <strong>${q.index + 1}</strong> / ${q.pool.length} 题</span>
          <button type="button" id="quiz-wrong-retry-btn" class="mini-retry-btn ${wrongCount > 0 ? '' : 'hidden'}">错题 (${wrongCount}) · 重刷</button>
        </div>
        <div class="quiz-card">
          <div class="fc-top">
            <div class="fc-badges">
              <span class="badge badge-unit">U${App.escapeHtml(word.unit)}</span>
              ${App.renderTypeBadge(word.type)}
              ${App.renderMasteryBadge(status)}
            </div>
            <div class="card-top-right">
              ${App.renderSpeakButton(word.en, '读')}
            </div>
          </div>

          <div class="quiz-prompt-row">
            <div>
              <h2 class="quiz-word">${App.escapeHtml(word.en)}</h2>
              <div class="quiz-subline">
                ${word.ipa ? `<span class="ipa-text">${App.escapeHtml(word.ipa)}</span>` : ''}
                ${word.pos ? `<span class="quiz-pos">${App.escapeHtml(word.pos)}</span>` : ''}
              </div>
            </div>
          </div>

          <div class="option-list">
            ${q.currentOptions
              .map((opt, idx) => {
                let cls = '';
                if (answered) {
                  if (opt.isCorrect) {
                    cls = idx === q.selectedIndex ? 'correct opt-pop' : 'correct';
                  } else if (idx === q.selectedIndex) {
                    cls = 'wrong opt-shake';
                  }
                }
                return `
                  <button type="button" class="option-btn ${cls}" data-quiz-opt="${idx}" ${answered ? 'disabled' : ''}>
                    <span class="option-key">${letters[idx]}</span>
                    <span>${App.escapeHtml(opt.zh)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>

          <div id="quiz-answer-extra" class="quiz-answer-extra ${answered && (word.forms || (word.examples && word.examples.length > 0)) ? 'is-revealed' : ''}">
            ${answered ? `${renderWordExtrasHtml(word)}${renderExamplesBoxHtml(word, 1)}` : ''}
          </div>

          <div class="quiz-footer">
            ${
              answered && q.lastFeedback
                ? `<div class="auto-feedback-pill ${getFeedbackPillClass(q.lastFeedback)}">${App.escapeHtml(q.lastFeedback)}</div>`
                : ''
            }
            ${
              answered
                ? `<button type="button" id="quiz-next-btn" class="btn-primary">${
                    q.index + 1 >= q.pool.length ? '查看本轮总结' : `下一题 ${icons.arrowRight || ''}`
                  }</button>`
                : `<div class="kbd-tip">快捷键：1–4 / A–D 作答 · S 朗读 · 回车下一题</div>`
            }
          </div>
        </div>
      `
      }
    `;
  }

  // ---------- Spelling & Dictation Mode ----------
  function normalizeSpellText(str) {
    return String(str || '')
      .replace(/[\u2018\u2019]/g, "'")
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
  }

  function collapseSpellDisplay(str) {
    return String(str || '')
      .replace(/[\u2018\u2019]/g, "'")
      .trim()
      .replace(/\s+/g, ' ');
  }

  function rebuildSpellPool(customIds) {
    clearPracticeTimers();
    const sp = App.state.spell;
    let list;
    if (Array.isArray(customIds) && customIds.length > 0) {
      list = shuffleArray(
        customIds.map((id) => App.state.wordMap.get(id)).filter(Boolean)
      );
    } else {
      list = App.filterWords(sp.unit, sp.type, sp.mastery);
      if (sp.smartMode && typeof App.smartSortWords === 'function') {
        list = App.smartSortWords(list);
      } else {
        list = shuffleArray(list);
      }
    }
    sp.pool = list.map((w) => w.id);
    sp.index = 0;
    sp.input = '';
    sp.hintLevel = 0;
    sp.submitted = false;
    sp.isCorrect = false;
    sp.lastFeedback = '';
    sp.sessionWrongIds = [];
    sp.sessionTotal = 0;
    sp.sessionCorrect = 0;
    sp.roundDone = false;
  }

  function getSpellHintText(en, level) {
    const lvl = Number(level) || 0;
    if (lvl <= 0 || !en) return '';
    const tokens = collapseSpellDisplay(en).split(' ');
    const maskedTokens = tokens.map((token) => {
      const chars = Array.from(token);
      const len = chars.length;
      if (len === 0) return '';
      if (len === 1) return lvl >= 2 ? chars[0] : '_';
      if (len === 2) return `${chars[0]} _`;
      return chars
        .map((ch, idx) => {
          if (!/[a-zA-Z]/.test(ch)) return ch;
          if (idx === 0 || idx === len - 1) return ch;
          if (lvl >= 2 && idx % 2 === 0) return ch;
          return '_';
        })
        .join(' ');
    });
    return maskedTokens.join('   ');
  }

  function buildSpellDiffHtml(userInput, expectedEn) {
    const uStr = collapseSpellDisplay(userInput);
    const eStr = collapseSpellDisplay(expectedEn);
    const uChars = Array.from(uStr);
    const eChars = Array.from(eStr);
    const m = uChars.length;
    const n = eChars.length;

    const formatChar = (ch) => (ch === ' ' ? '&nbsp;' : App.escapeHtml(ch));

    if (m === 0) {
      return `<div class="spell-diff" aria-label="拼写对比">${eChars
        .map((ch) => `<span class="diff-miss">${formatChar(ch)}</span>`)
        .join('')}</div>`;
    }

    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;

    for (let i = 1; i <= m; i++) {
      const uc = uChars[i - 1].toLowerCase();
      for (let j = 1; j <= n; j++) {
        const ec = eChars[j - 1].toLowerCase();
        if (uc === ec) {
          dp[i][j] = dp[i - 1][j - 1];
        } else {
          dp[i][j] = Math.min(
            dp[i - 1][j - 1] + 1,
            dp[i - 1][j] + 1,
            dp[i][j - 1] + 1
          );
        }
      }
    }

    const parts = [];
    let i = m;
    let j = n;
    while (i > 0 || j > 0) {
      if (
        i > 0 &&
        j > 0 &&
        uChars[i - 1].toLowerCase() === eChars[j - 1].toLowerCase() &&
        dp[i][j] === dp[i - 1][j - 1]
      ) {
        parts.push(`<span class="diff-ok">${formatChar(uChars[i - 1])}</span>`);
        i--;
        j--;
      } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
        parts.push(`<span class="diff-err">${formatChar(uChars[i - 1])}</span>`);
        i--;
        j--;
      } else if (j > 0 && dp[i][j] === dp[i][j - 1] + 1) {
        parts.push(`<span class="diff-miss">${formatChar(eChars[j - 1])}</span>`);
        j--;
      } else {
        parts.push(`<span class="diff-err">${formatChar(uChars[i - 1])}</span>`);
        i--;
      }
    }

    parts.reverse();
    return `<div class="spell-diff" aria-label="拼写对比">${parts.join('')}</div>`;
  }

  function submitSpellAnswer() {
    const sp = App.state.spell;
    if (sp.pool.length === 0 || sp.submitted || sp.roundDone) return;
    const word = App.state.wordMap.get(sp.pool[sp.index]);
    if (!word) return;

    const inputEl = document.getElementById('spell-input');
    if (inputEl) sp.input = inputEl.value;

    const isCorrect = normalizeSpellText(sp.input) === normalizeSpellText(word.en);
    sp.submitted = true;
    sp.isCorrect = isCorrect;
    sp.sessionTotal = (sp.sessionTotal || 0) + 1;
    if (isCorrect) {
      sp.sessionCorrect = (sp.sessionCorrect || 0) + 1;
    } else {
      if (!Array.isArray(sp.sessionWrongIds)) sp.sessionWrongIds = [];
      if (!sp.sessionWrongIds.includes(word.id)) sp.sessionWrongIds.push(word.id);
    }

    const feedback =
      typeof App.recordPracticeOutcome === 'function'
        ? App.recordPracticeOutcome(word.id, isCorrect)
        : '';
    sp.lastFeedback = feedback || '';

    playSfx(isCorrect ? 'known' : 'unknown');
    triggerHaptic(isCorrect ? 10 : [14, 24, 14]);
    callRender();

    if (App.state.prefs && App.state.prefs.autoSpeak && typeof App.speakEnglish === 'function') {
      App.speakEnglish(word.en);
    }

    if (isCorrect && App.state.prefs && App.state.prefs.quizAutoNext !== false) {
      clearTimeout(spellAutoNextTimer);
      spellAutoNextTimer = setTimeout(() => {
        spellAutoNextTimer = null;
        if (App.state.tab === 'practice' && App.state.practiceSubTab === 'spell') {
          nextSpellQuestion();
        }
      }, 900);
    }
  }

  function skipSpellQuestion() {
    const sp = App.state.spell;
    if (sp.pool.length === 0 || sp.roundDone) return;
    if (sp.submitted) {
      nextSpellQuestion();
      return;
    }
    const word = App.state.wordMap.get(sp.pool[sp.index]);
    if (!word) return;

    sp.input = '';
    sp.submitted = true;
    sp.isCorrect = false;
    sp.sessionTotal = (sp.sessionTotal || 0) + 1;
    if (!Array.isArray(sp.sessionWrongIds)) sp.sessionWrongIds = [];
    if (!sp.sessionWrongIds.includes(word.id)) sp.sessionWrongIds.push(word.id);

    const feedback =
      typeof App.recordPracticeOutcome === 'function'
        ? App.recordPracticeOutcome(word.id, false)
        : '';
    sp.lastFeedback = feedback || '';

    playSfx('unknown');
    callRender();

    if (App.state.prefs && App.state.prefs.autoSpeak && typeof App.speakEnglish === 'function') {
      App.speakEnglish(word.en);
    }
  }

  function nextSpellQuestion() {
    clearPracticeTimers();
    const sp = App.state.spell;
    if (sp.pool.length === 0) return;
    if (sp.index + 1 >= sp.pool.length) {
      sp.roundDone = true;
      playSfx('complete');
      callRender();
      if (sp.sessionTotal > 0 && sp.sessionCorrect / sp.sessionTotal >= 0.85) {
        launchCelebration();
      }
      return;
    }
    sp.index += 1;
    sp.input = '';
    sp.hintLevel = 0;
    sp.submitted = false;
    sp.isCorrect = false;
    sp.lastFeedback = '';
    callRender();

    const nextWord = App.state.wordMap.get(sp.pool[sp.index]);
    if (
      nextWord &&
      (sp.dictationOnly || (App.state.prefs && App.state.prefs.autoSpeak)) &&
      typeof App.speakEnglish === 'function'
    ) {
      App.speakEnglish(nextWord.en);
    }

    const inputEl = document.getElementById('spell-input');
    if (inputEl && !('ontouchstart' in window)) {
      try {
        inputEl.focus();
      } catch {
        // Ignore
      }
    }
  }

  function retrySpellWrongWords() {
    const sp = App.state.spell;
    if (!sp.sessionWrongIds || sp.sessionWrongIds.length === 0) return;
    const wrong = sp.sessionWrongIds.slice();
    rebuildSpellPool(wrong);
    callRender();
    App.showToast(`开始重刷 ${wrong.length} 道拼写错题`);
  }

  function renderSpellView() {
    const sp = App.state.spell;
    const icons = App.ICONS || {};
    const wrongCount = Array.isArray(sp.sessionWrongIds) ? sp.sessionWrongIds.length : 0;

    if (sp.roundDone) {
      const acc = sp.sessionTotal > 0 ? Math.round((sp.sessionCorrect / sp.sessionTotal) * 100) : 0;
      return `
        ${renderCompactFilterPanel('spell', sp, { showSmart: true, smartLabel: '智能', showDictation: true })}
        <div class="round-done-card">
          <div class="round-done-ring" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="64" height="64" fill="none">
              <circle cx="32" cy="32" r="28" stroke="var(--primary-soft)" stroke-width="4" />
              <circle class="done-circle-stroke" cx="32" cy="32" r="28" stroke="var(--primary)" stroke-width="4" stroke-linecap="round" />
              <path class="done-check-stroke" d="M21 33.5L28.5 41L43.5 24" stroke="var(--primary)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
          <h2 class="round-done-title">拼写正确率 ${acc}%</h2>
          <p class="round-done-sub">拼对 ${sp.sessionCorrect} / ${sp.sessionTotal} 词</p>
          <div class="round-done-actions">
            ${
              wrongCount > 0
                ? `<button type="button" id="spell-retry-wrong-btn" class="btn-primary">${icons.zap || ''} 重刷本次错题 (${wrongCount})</button>`
                : ''
            }
            <button type="button" id="spell-restart-btn" class="${wrongCount > 0 ? 'btn-ghost' : 'btn-primary'}">${icons.rotateCcw || ''} 再练一轮</button>
          </div>
        </div>
      `;
    }

    if (sp.pool.length > 0 && (sp.index < 0 || sp.index >= sp.pool.length)) sp.index = 0;
    const word = sp.pool.length > 0 ? App.state.wordMap.get(sp.pool[sp.index]) : null;
    const status = word ? App.getWordMastery(word.id) : 'unlearned';

    const showMeaning = word && (!sp.dictationOnly || sp.submitted || sp.hintLevel >= 1);
    const showIpa = word && word.ipa && (sp.submitted || sp.hintLevel >= 2);
    const hintText = word && !sp.submitted && sp.hintLevel > 0 ? getSpellHintText(word.en, sp.hintLevel) : '';

    return `
      ${renderCompactFilterPanel('spell', sp, { showSmart: true, smartLabel: '智能', showDictation: true, showShuffle: true })}

      ${
        !word
          ? `<div class="empty-box">当前筛选条件下没有可拼写的词条，请调整筛选条件。</div>`
          : `
        <div class="quiz-progress-meta">
          <span>第 <strong>${sp.index + 1}</strong> / ${sp.pool.length} 词</span>
          ${
            wrongCount > 0
              ? `<button type="button" id="spell-wrong-retry-btn" class="mini-retry-btn">错题 (${wrongCount}) · 重刷</button>`
              : ''
          }
        </div>
        <div class="spell-card">
          <div class="fc-top">
            <div class="fc-badges">
              <span class="badge badge-unit">U${App.escapeHtml(word.unit)}</span>
              ${App.renderTypeBadge(word.type)}
              ${App.renderMasteryBadge(status)}
            </div>
            <div class="card-top-right">
              ${App.renderSpeakButton(word.en, sp.dictationOnly ? '听' : '读', '朗读当前单词')}
            </div>
          </div>

          <div class="spell-prompt-row">
            <div style="width:100%;">
              ${
                showMeaning
                  ? `<h2 class="spell-zh">${App.escapeHtml(word.zh)}</h2>`
                  : `<p class="spell-dictation-tip">${icons.speaker || ''} 听写模式：点右上角听发音拼写，需要帮助可点「提示」</p>`
              }
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:6px;">
                ${word.pos ? `<span class="spell-pos" style="margin-top:0;">${App.escapeHtml(word.pos)}</span>` : ''}
                ${showIpa ? `<span class="ipa-text">${App.escapeHtml(word.ipa)}</span>` : ''}
              </div>
            </div>
          </div>

          ${hintText ? `<div class="spell-hint-mask">${App.escapeHtml(hintText)}</div>` : ''}

          <input
            type="text"
            id="spell-input"
            class="spell-input ${sp.submitted ? (sp.isCorrect ? 'is-correct' : 'is-wrong') : ''}"
            value="${App.escapeHtml(sp.input)}"
            placeholder="${sp.dictationOnly ? '听发音输入英文拼写...' : '输入对应的英文单词或短语...'}"
            autocomplete="off"
            autocorrect="off"
            autocapitalize="off"
            spellcheck="false"
            ${sp.submitted ? 'readonly' : ''}
          />

          ${
            !sp.submitted
              ? `
            <div class="spell-actions">
              <button type="button" id="spell-submit-btn" class="btn-primary">检查拼写</button>
              <button type="button" id="spell-hint-btn" class="btn-ghost" ${sp.hintLevel >= 2 ? 'disabled' : ''}>${
                sp.hintLevel === 0 ? '提示' : sp.hintLevel === 1 ? '更多提示' : '已全提示'
              }</button>
              <button type="button" id="spell-skip-btn" class="btn-ghost">跳过</button>
            </div>
            <div class="kbd-tip">快捷键：回车提交 · S 朗读</div>
          `
              : `
            <div class="spell-result ${sp.isCorrect ? 'is-correct' : 'is-wrong'}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <span class="badge ${sp.isCorrect ? 'badge-known' : 'badge-unknown'}">${sp.isCorrect ? '拼写正确' : '拼写有误'}</span>
                <span style="font-size:12px;color:var(--text-muted);">绿=正确 · 红=错字 · 灰=漏字</span>
              </div>
              ${buildSpellDiffHtml(sp.input, word.en)}
              <div class="spell-expected">
                <span style="font-size:13px;font-weight:500;color:var(--text-muted);">正解：</span>
                <span>${App.escapeHtml(word.en)}</span>
                ${word.ipa ? `<span class="ipa-text">${App.escapeHtml(word.ipa)}</span>` : ''}
              </div>
              ${renderWordExtrasHtml(word)}
              ${renderExamplesBoxHtml(word, 1)}
              ${
                sp.lastFeedback
                  ? `<div class="auto-feedback-pill ${getFeedbackPillClass(sp.lastFeedback)}">${App.escapeHtml(sp.lastFeedback)}</div>`
                  : ''
              }
            </div>

            <button type="button" id="spell-next-btn" class="btn-primary">${
              sp.index + 1 >= sp.pool.length ? '查看本轮总结' : `下一题 ${icons.arrowRight || ''}`
            }</button>
            <div class="kbd-tip">快捷键：回车下一题 · S 朗读</div>
          `
          }
        </div>
      `
      }
    `;
  }

  // ---------- Mock Exam Mode (Auto-adapts to No-Sentence Units + Count Selector) ----------
  function examScopeFilter(scope) {
    return (item) => {
      if (typeof App.matchesUnitFilter === 'function') {
        return App.matchesUnitFilter(item.unit, scope);
      }
      return scope === 'all' || String(item.unit) === String(scope);
    };
  }

  function startMockExam() {
    clearPracticeTimers();
    const state = App.state;
    const scope = state.exam.scope;
    const desiredCount = [20, 30, 50].includes(Number(state.exam.wordCount))
      ? Number(state.exam.wordCount)
      : 20;
    const unitFilter = examScopeFilter(scope);

    const unitWords = state.data.words.filter(unitFilter);
    const starTarget = Math.round(desiredCount * 0.75);
    const otherTarget = Math.max(0, desiredCount - starTarget);

    const starWords = shuffleArray(unitWords.filter((w) => w.type === 'star'));
    const otherWords = shuffleArray(unitWords.filter((w) => w.type !== 'star'));

    const chosenStar = starWords.slice(0, starTarget);
    const chosenOther = otherWords.slice(0, otherTarget);
    const chosenSet = new Set([...chosenStar, ...chosenOther].map((w) => w.id));

    if (chosenSet.size < Math.min(desiredCount, unitWords.length)) {
      const remaining = shuffleArray(unitWords.filter((w) => !chosenSet.has(w.id)));
      for (const w of remaining) {
        if (chosenSet.size >= desiredCount) break;
        chosenSet.add(w.id);
      }
    }

    const finalWords = shuffleArray(unitWords.filter((w) => chosenSet.has(w.id)));
    const wordQuestions = finalWords.map((w) => ({
      word: w,
      options: buildWordOptions(w)
    }));

    const availableSentences = state.data.sentences.filter(unitFilter);
    const unitSentences = availableSentences.length > 0
      ? shuffleArray(availableSentences).slice(0, 2)
      : [];

    state.exam.phase = 'taking';
    state.exam.wordQuestions = wordQuestions;
    state.exam.sentenceQuestions = unitSentences;
    state.exam.wordAnswers = {};
    state.exam.sentenceInputs = {};
    state.exam.sentenceGrades = {};
    callRender();
    window.scrollTo(0, 0);
  }

  function renderExamView() {
    const state = App.state;
    const ex = state.exam;
    const icons = App.ICONS || {};

    if (ex.phase === 'setup') {
      const hasNew = state.units.some((u) => u && u.isNew);
      const newLabel =
        typeof App.getNewUnitChipLabel === 'function' ? App.getNewUnitChipLabel() : '最新单元';
      const scopeButtons = [
        { v: 'all', label: '全部范围' },
        ...(hasNew ? [{ v: 'new', label: newLabel, isNew: true }] : []),
        ...state.units.map((u) => ({
          v: String(u.id),
          label: u.title || `Unit ${u.id}`
        }))
      ];
      const unitFilter = examScopeFilter(ex.scope);
      const availWords = state.data.words.filter(unitFilter).length;
      const availSentences = state.data.sentences.filter(unitFilter).length;
      const countVal = [20, 30, 50].includes(Number(ex.wordCount)) ? Number(ex.wordCount) : 20;
      const actualWords = Math.min(countVal, availWords);
      const countIdx = countVal === 30 ? 1 : countVal === 50 ? 2 : 0;

      return `
        <div class="exam-setup-card">
          <h2 class="exam-setup-title">模拟考试</h2>
          <p class="exam-desc">
            ${
              availSentences > 0
                ? `抽取 <strong>${actualWords} 道单词题</strong>（约 75% 重点词 + 25% 普通词/短语）+ <strong>${Math.min(2, availSentences)} 道中译英</strong>（交卷后自评）。`
                : `当前范围无中译英句，自动生成 <strong>${actualWords} 道纯词汇模拟卷</strong>（约 75% 重点词 + 25% 普通词/短语，自动判分）。`
            }
          </p>

          <div class="exam-label">考试范围</div>
          <div class="scope-grid">
            ${scopeButtons
              .map(
                (s) =>
                  `<button type="button" class="scope-btn ${s.isNew ? 'is-new-chip ' : ''}${ex.scope === s.v ? 'active' : ''}" data-exam-scope="${App.escapeHtml(s.v)}">${s.isNew ? '<span class="new-dot" aria-hidden="true"></span>' : ''}${App.escapeHtml(s.label)}</button>`
              )
              .join('')}
          </div>

          <div class="exam-label" style="margin-top:16px;">词汇题量</div>
          <div class="seg-control exam-count-seg" style="--seg-count:3;--seg-idx:${countIdx}" role="radiogroup" aria-label="词汇题量">
            <span class="seg-indicator" aria-hidden="true"></span>
            ${[20, 30, 50]
              .map(
                (n) =>
                  `<button type="button" class="seg-btn ${countVal === n ? 'active' : ''}" data-exam-count="${n}" role="radio" aria-checked="${countVal === n ? 'true' : 'false'}">${n} 词</button>`
              )
              .join('')}
          </div>

          <button type="button" id="exam-start-btn" class="btn-primary" ${actualWords === 0 ? 'disabled' : ''}>开始模拟考试（${actualWords} 词${availSentences > 0 ? ` + ${Math.min(2, availSentences)} 句` : ''}）</button>
        </div>
      `;
    }

    const letters = ['A', 'B', 'C', 'D'];
    if (ex.phase === 'taking') {
      const answeredWords = Object.keys(ex.wordAnswers).length;
      const answeredSentences = ex.sentenceQuestions.filter(
        (s) => (ex.sentenceInputs[s.id] || '').trim().length > 0
      ).length;
      const totalQ = ex.wordQuestions.length + ex.sentenceQuestions.length;

      return `
        <div class="exam-sticky-bar">
          <span>已答 <strong>${answeredWords + answeredSentences}</strong> / ${totalQ} 题</span>
          <button type="button" id="exam-submit-btn" class="btn-primary">交卷评分</button>
        </div>

        ${ex.wordQuestions
          .map(
            (q, qi) => `
          <div class="exam-q-card">
            <div class="fc-top">
              <div class="fc-badges">
                <span class="badge badge-unit">第 ${qi + 1} 题</span>
                <span class="badge badge-plain">U${App.escapeHtml(q.word.unit)}</span>
                ${App.renderTypeBadge(q.word.type)}
              </div>
              ${App.renderSpeakButton(q.word.en)}
            </div>
            <div class="quiz-prompt-row" style="margin:10px 0 12px;">
              <div>
                <div class="quiz-word" style="font-size:22px;">${App.escapeHtml(q.word.en)}</div>
                <div class="quiz-subline">
                  ${q.word.ipa ? `<span class="ipa-text">${App.escapeHtml(q.word.ipa)}</span>` : ''}
                  ${q.word.pos ? `<span class="quiz-pos">${App.escapeHtml(q.word.pos)}</span>` : ''}
                </div>
              </div>
            </div>
            <div class="option-list">
              ${q.options
                .map(
                  (opt, oi) => `
                <button type="button" class="option-btn ${ex.wordAnswers[q.word.id] === oi ? 'selected' : ''}" data-exam-word="${App.escapeHtml(q.word.id)}" data-exam-opt="${oi}">
                  <span class="option-key">${letters[oi]}</span>
                  <span>${App.escapeHtml(opt.zh)}</span>
                </button>
              `
                )
                .join('')}
            </div>
          </div>
        `
          )
          .join('')}

        ${ex.sentenceQuestions
          .map(
            (s, si) => `
          <div class="exam-q-card">
            <div class="fc-badges" style="margin-bottom:8px;">
              <span class="badge badge-sentence">中译英 ${si + 1}</span>
              <span class="badge badge-unit">U${App.escapeHtml(s.unit)}</span>
            </div>
            <div style="font-size:16px;font-weight:700;line-height:1.5;">${App.escapeHtml(s.zh)}</div>
            <div class="hint-box">提示词：${App.escapeHtml(s.hint)}</div>
            <textarea class="sentence-textarea" data-exam-sentence="${App.escapeHtml(s.id)}" placeholder="请输入英文翻译，注意使用提示词...">${App.escapeHtml(ex.sentenceInputs[s.id] || '')}</textarea>
          </div>
        `
          )
          .join('')}

        <button type="button" id="exam-submit-bottom-btn" class="btn-primary">交卷评分</button>
      `;
    }

    // Result phase
    let wordScore = 0;
    const wrongWordIds = [];
    for (const q of ex.wordQuestions) {
      const sel = ex.wordAnswers[q.word.id];
      if (sel !== undefined && q.options[sel] && q.options[sel].isCorrect) {
        wordScore += 1;
      } else {
        wrongWordIds.push(q.word.id);
      }
    }

    let sentenceScore = 0;
    for (const s of ex.sentenceQuestions) {
      const g = ex.sentenceGrades[s.id];
      if (g === 'right') sentenceScore += 1;
      else if (g === 'partial') sentenceScore += 0.5;
    }

    const hasSentences = ex.sentenceQuestions.length > 0;
    const maxScore = ex.wordQuestions.length + ex.sentenceQuestions.length;
    const totalScore = wordScore + sentenceScore;

    return `
      <div class="exam-summary-card">
        <div class="exam-summary-top">
          <div>
            <div style="font-size:12.5px;color:var(--text-muted);">${hasSentences ? '模拟考成绩（句子自评后自动更新）' : '纯词汇模拟考成绩'}</div>
            <div class="score-big">${totalScore} / ${maxScore}</div>
            <div style="font-size:13px;color:var(--text-muted);margin-top:4px;">
              单词正确：${wordScore} / ${ex.wordQuestions.length}${hasSentences ? ` · 句子自评：${sentenceScore} / ${ex.sentenceQuestions.length}` : ''}
            </div>
          </div>
          <button type="button" id="exam-restart-btn" class="btn-ghost">再考一次</button>
        </div>
        ${
          wrongWordIds.length > 0
            ? `<button type="button" id="exam-send-wrong-btn" class="btn-primary" style="margin-top:14px;">${icons.zap || ''} 将 ${wrongWordIds.length} 个错词送去闪卡重刷</button>`
            : `<div class="auto-feedback-pill is-upgrade" style="margin-top:12px;">全部词汇作答正确</div>`
        }
      </div>

      ${ex.sentenceQuestions
        .map((s, si) => {
          const g = ex.sentenceGrades[s.id];
          const userAns = (ex.sentenceInputs[s.id] || '').trim();
          const refAns = App.getSentenceAnswer(s);
          return `
          <div class="exam-q-card">
            <div class="fc-top" style="margin-bottom:8px;">
              <div class="fc-badges">
                <span class="badge badge-sentence">中译英 ${si + 1}</span>
                <span class="badge badge-unit">U${App.escapeHtml(s.unit)}</span>
              </div>
              ${App.renderSpeakButton(refAns, '读', '朗读参考答案')}
            </div>
            <div style="font-size:15px;font-weight:700;margin-bottom:6px;">${App.escapeHtml(s.zh)}</div>
            <div class="hint-box">提示词：${App.escapeHtml(s.hint)}</div>

            <div style="margin-top:10px;font-size:13px;color:var(--text-muted);">你的作答：</div>
            <div style="padding:8px 10px;border-radius:10px;background:var(--surface-subtle);margin-top:4px;font-size:14px;">
              ${userAns ? App.escapeHtml(userAns) : '<em>（未作答）</em>'}
            </div>

            <div style="margin-top:10px;font-size:13px;color:var(--text-muted);">参考答案（已高亮提示词）：</div>
            <div style="padding:10px 12px;border-radius:10px;background:var(--success-soft);margin-top:4px;font-size:15px;line-height:1.55;">
              ${App.highlightHints(refAns, s.hint)}
            </div>

            ${
              Array.isArray(s.pitfalls) && s.pitfalls.length > 0
                ? `<div class="pitfalls-box">
                    <strong>易错点：</strong>
                    <ul>${s.pitfalls.map((p) => `<li>${App.escapeHtml(p)}</li>`).join('')}</ul>
                  </div>`
                : ''
            }

            <div class="self-grade-row">
              <button type="button" class="grade-btn ${g === 'right' ? 'active-right' : ''}" data-grade-s="${App.escapeHtml(s.id)}" data-grade-val="right">对 (1分)</button>
              <button type="button" class="grade-btn ${g === 'partial' ? 'active-partial' : ''}" data-grade-s="${App.escapeHtml(s.id)}" data-grade-val="partial">部分对 (0.5分)</button>
              <button type="button" class="grade-btn ${g === 'wrong' ? 'active-wrong' : ''}" data-grade-s="${App.escapeHtml(s.id)}" data-grade-val="wrong">错 (0分)</button>
            </div>
          </div>
        `;
        })
        .join('')}

      ${ex.wordQuestions
        .map((q, qi) => {
          const sel = ex.wordAnswers[q.word.id];
          const isRight = sel !== undefined && q.options[sel] && q.options[sel].isCorrect;
          return `
          <div class="exam-q-card">
            <div class="fc-top" style="margin-bottom:8px;">
              <div class="fc-badges">
                <span class="badge ${isRight ? 'badge-known' : 'badge-unknown'}">第 ${qi + 1} 题 · ${isRight ? '正确' : '错误'}</span>
                <span class="badge badge-unit">U${App.escapeHtml(q.word.unit)}</span>
              </div>
              ${App.renderSpeakButton(q.word.en)}
            </div>
            <div style="font-size:18px;font-weight:700;margin-bottom:8px;">
              ${App.escapeHtml(q.word.en)} ${q.word.ipa ? `<span class="ipa-text" style="margin-left:6px;font-size:13px;">${App.escapeHtml(q.word.ipa)}</span>` : ''} <span style="font-size:13px;color:var(--text-muted);font-weight:500;">${App.escapeHtml(q.word.pos || '')}</span>
            </div>
            <div class="option-list">
              ${q.options
                .map((opt, oi) => {
                  let cls = '';
                  if (opt.isCorrect) cls = 'correct';
                  else if (oi === sel) cls = 'wrong';
                  return `
                    <div class="option-btn ${cls}" style="cursor:default;">
                      <span class="option-key">${letters[oi]}</span>
                      <span>${App.escapeHtml(opt.zh)}</span>
                    </div>
                  `;
                })
                .join('')}
            </div>
            ${!isRight ? renderExamplesBoxHtml(q.word, 1) : ''}
          </div>
        `;
        })
        .join('')}
    `;
  }

  Object.assign(App, {
    buildWordOptions,
    renderWordExtrasHtml,
    renderExamplesBoxHtml,
    clearFlashcardTimers,
    clearPracticeTimers,
    rebuildFlashcardDeck,
    shuffleFlashcardDeck,
    loadCustomFlashcardDeck,
    restartFlashcardWeakRound,
    prevFlashcard,
    nextFlashcard,
    rateFlashcard,
    undoLastFlashcardRating,
    toggleFlashcardFlip,
    renderFlashcardDeckHtml,
    updateFlashcardDeckOnly,
    renderFlashcardView,
    attachFlashcardSwipe,
    renderPracticeHubView,
    rebuildQuizPool,
    prepareQuizQuestion,
    answerQuizOption,
    nextQuizQuestion,
    retryQuizWrongWords,
    renderQuizView,
    rebuildSpellPool,
    buildSpellDiffHtml,
    getSpellHintText,
    submitSpellAnswer,
    skipSpellQuestion,
    nextSpellQuestion,
    retrySpellWrongWords,
    renderSpellView,
    startMockExam,
    renderExamView
  });
})();
