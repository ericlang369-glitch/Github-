/* =========================================================
   传播学原理复习 — Study Views
   Flashcard (Stacked 3D Flip + Safe Tinder Swipe + 20-step Undo)
   Practice Hub (MCQ / Bidirectional Match / Essay & 10-Q Mock Exam)
   ========================================================= */
(() => {
  'use strict';

  const App = (window.CommApp = window.CommApp || {});

  let fcFlyOutTimer = null;
  let mcqAutoNextTimer = null;
  let matchAutoNextTimer = null;
  let fcIsAnimating = false;

  function clearFlashcardTimers() {
    if (fcFlyOutTimer) {
      clearTimeout(fcFlyOutTimer);
      fcFlyOutTimer = null;
    }
    fcIsAnimating = false;
  }

  function clearPracticeTimers() {
    if (mcqAutoNextTimer) {
      clearTimeout(mcqAutoNextTimer);
      mcqAutoNextTimer = null;
    }
    if (matchAutoNextTimer) {
      clearTimeout(matchAutoNextTimer);
      matchAutoNextTimer = null;
    }
  }

  function renderDoneRingSvg(color = 'var(--success)') {
    return `
      <div class="round-done-ring">
        <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="none" stroke="var(--border)" stroke-width="4.5"></circle>
          <circle class="done-circle-stroke" cx="32" cy="32" r="28" fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round"></circle>
          <path class="done-check-stroke" d="M20 33l8 8 16-16" fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"></path>
        </svg>
      </div>
    `;
  }

  // =========================================================
  // 1. FLASHCARD VIEW
  // =========================================================
  function rebuildFlashcardDeck(keepCurrentId = false) {
    const fc = App.state.flashcard;
    const prevId = keepCurrentId && fc.order.length > 0 ? fc.order[fc.index] : null;
    let list = App.filterTopics(fc.chapter, fc.tier, fc.mastery);
    if (fc.smartMode) {
      list = App.smartSortTopics(list);
    }
    fc.order = list.map((t) => t.id);
    if (prevId && fc.order.includes(prevId)) {
      fc.index = fc.order.indexOf(prevId);
    } else {
      fc.index = 0;
    }
    fc.flipped = false;
    fc.roundDone = false;
    App.saveFlashcardState();
  }

  function shuffleFlashcardDeck() {
    const fc = App.state.flashcard;
    if (fc.order.length <= 1) return;
    const curr = fc.order[fc.index];
    fc.order = App.cryptoShuffle(fc.order, curr);
    fc.index = 0;
    fc.flipped = false;
    fc.roundDone = false;
    App.saveFlashcardState();
    App.playSfx('tick');
    App.showToast('已随机打乱当前卡组');
    updateFlashcardDeckOnly();
  }

  function loadCustomFlashcardDeck(topicIds, toastMsg) {
    const valid = (topicIds || []).filter((id) => App.state.topicMap.has(id));
    if (valid.length === 0) {
      App.showToast('当前没有可复习的卡片');
      return;
    }
    const fc = App.state.flashcard;
    fc.order = valid;
    fc.index = 0;
    fc.flipped = false;
    fc.roundDone = false;
    fc.sessionRated = { known: 0, fuzzy: 0, unknown: 0 };
    fc.sessionWeakIds = [];
    App.saveFlashcardState();
    if (toastMsg) App.showToast(toastMsg);
    if (typeof App.render === 'function') App.render();
  }

  function restartFlashcardWeakRound() {
    const weak = Array.from(new Set(App.state.flashcard.sessionWeakIds || []));
    if (weak.length === 0) {
      rebuildFlashcardDeck(false);
      App.state.flashcard.sessionRated = { known: 0, fuzzy: 0, unknown: 0 };
      if (typeof App.render === 'function') App.render();
      return;
    }
    loadCustomFlashcardDeck(weak, `已加载本轮 ${weak.length} 个未熟考点`);
  }

  function renderCardInnerHtml(topic) {
    const { ICONS, escapeHtml, getEffectiveTier, renderTierBadge, getChapterShortTitle, formatSlides, renderDiagramHtml, renderFrameworkHtml, renderAidDrawerHtml, renderSpeakButton } = App;
    const tier = getEffectiveTier(topic);
    const chLabel = getChapterShortTitle(topic.chapterId);
    const slideText = formatSlides(topic.slides);
    const examTypes = Array.isArray(topic.examTypes) ? topic.examTypes : [];
    const diagramHtml = renderDiagramHtml(topic.diagram);
    const fwHtml = renderFrameworkHtml(topic, { maskLevel: 0 });
    const aidHtml = renderAidDrawerHtml(topic, false);
    const mastery = App.getTopicMastery(topic.id);

    return `
      <div class="swipe-stamp swipe-stamp-known" aria-hidden="true">${ICONS.check} 已掌握</div>
      <div class="swipe-stamp swipe-stamp-unknown" aria-hidden="true">${ICONS.x} 没背熟</div>
      <div class="swipe-stamp swipe-stamp-fuzzy" aria-hidden="true">${ICONS.help} 模糊</div>

      <div class="fc-flip-inner">
        <div class="flashcard-front">
          <div class="fc-top">
            <div class="fc-badges">
              <span class="badge badge-chapter">${escapeHtml(chLabel)}</span>
              ${slideText ? `<span class="badge badge-slide">${escapeHtml(slideText)}</span>` : ''}
              ${renderTierBadge(tier, { interactive: true, topicId: topic.id, short: true })}
              ${mastery !== 'unlearned' ? `<span class="badge badge-mastery-${mastery}">${escapeHtml(App.MASTERY_LABELS[mastery])}</span>` : ''}
            </div>
            <div class="card-top-right">
              ${renderSpeakButton(topic.id, '')}
            </div>
          </div>

          <div class="fc-center">
            <h2 class="fc-title-front">${escapeHtml(topic.title)}</h2>
            ${topic.enTitle ? `<div class="fc-en-sub">${escapeHtml(topic.enTitle)}</div>` : ''}
            ${topic.scholar ? `<div class="fc-scholar-pill">${escapeHtml(topic.scholar)}</div>` : ''}
            ${topic.prompt ? `<div class="fc-prompt-box">${escapeHtml(topic.prompt)}</div>` : ''}
            ${examTypes.length ? `<div class="fc-badges" style="justify-content:center;margin-top:4px;">${examTypes.map((et) => `<span class="badge badge-type">${escapeHtml(et)}</span>`).join('')}</div>` : ''}
          </div>

          <div class="fc-hint-line">轻点翻面查看框架与图示 · 右滑已掌握 · 左滑没背熟 · 上滑模糊</div>
        </div>

        <div class="flashcard-back">
          <div class="fc-top">
            <div style="min-width:0;flex:1;">
              <h3 class="fc-title-back">${escapeHtml(topic.title)}</h3>
            </div>
            <div class="card-top-right">
              ${renderTierBadge(tier, { interactive: true, topicId: topic.id, short: true })}
              ${renderSpeakButton(topic.id, '')}
            </div>
          </div>

          <div class="fc-back-scroll">
            ${topic.summary ? `<div class="fc-summary-box">${escapeHtml(topic.summary)}</div>` : ''}
            ${diagramHtml}
            ${fwHtml}
            ${aidHtml}
            <div class="fc-back-foot-actions">
              <button type="button" class="btn-ghost btn-sm" data-jump-recite-topic="${escapeHtml(topic.id)}">${ICONS.bookOpen} 去精背此卡</button>
            </div>
          </div>

          <div class="fc-hint-line">上下滑动浏览长文 · 左右轻滑切换掌握状态 · 点标题区翻回</div>
        </div>
      </div>
    `;
  }

  function renderUnderCardHtml(topic) {
    if (!topic) return '';
    const tier = App.getEffectiveTier(topic);
    return `
      <div class="is-under-face">
        <div class="fc-top">
          <div class="fc-badges">
            <span class="badge badge-chapter">${App.escapeHtml(App.getChapterShortTitle(topic.chapterId))}</span>
            ${App.renderTierBadge(tier, { short: true })}
          </div>
        </div>
        <div class="fc-center">
          <div class="fc-title-front" style="font-size:22px;opacity:0.7;">${App.escapeHtml(topic.title)}</div>
        </div>
        <div class="fc-hint-line" style="opacity:0.4;">下一张</div>
      </div>
    `;
  }

  function renderFlashcardRoundDoneHtml() {
    const fc = App.state.flashcard;
    const rated = fc.sessionRated || { known: 0, fuzzy: 0, unknown: 0 };
    const weakCount = new Set(fc.sessionWeakIds || []).size;
    return `
      <div class="round-done-card">
        ${renderDoneRingSvg('var(--success)')}
        <h2 class="round-done-title">本轮闪卡已完成</h2>
        <p class="round-done-sub">共复习 ${rated.known + rated.fuzzy + rated.unknown} 个核心考点，继续保持节奏。</p>
        <div class="round-done-stats">
          <div class="rd-stat"><span class="rd-num" style="color:var(--success);">${rated.known}</span><span class="rd-lbl">已掌握</span></div>
          <div class="rd-stat"><span class="rd-num" style="color:var(--warning);">${rated.fuzzy}</span><span class="rd-lbl">模糊</span></div>
          <div class="rd-stat"><span class="rd-num" style="color:var(--danger);">${rated.unknown}</span><span class="rd-lbl">没背熟</span></div>
        </div>
        <div class="round-done-actions">
          ${weakCount > 0 ? `<button type="button" class="btn-primary" id="fc-retry-weak-btn">${App.ICONS.rotateCcw} 一键重刷本轮未熟项（${weakCount}）</button>` : `<button type="button" class="btn-primary" id="fc-restart-round-btn">${App.ICONS.rotateCcw} 再刷一轮</button>`}
          ${weakCount > 0 ? `<button type="button" class="btn-ghost" id="fc-restart-round-btn">重刷全部筛选结果</button>` : ''}
        </div>
      </div>
    `;
  }

  function renderFlashcardDeckHtml() {
    const fc = App.state.flashcard;
    if (!fc.order.length) {
      return `
        <div class="empty-box">
          当前筛选条件下没有匹配的考点卡片。
          <div style="margin-top:12px;">
            <button type="button" class="btn-ghost btn-sm" id="fc-reset-filters-btn">重置筛选</button>
          </div>
        </div>
      `;
    }
    if (fc.roundDone) {
      return renderFlashcardRoundDoneHtml();
    }

    const total = fc.order.length;
    const idx = Math.min(fc.index, total - 1);
    const topic = App.state.topicMap.get(fc.order[idx]);
    const nextTopic = idx + 1 < total ? App.state.topicMap.get(fc.order[idx + 1]) : null;
    if (!topic) return '<div class="empty-box">卡片数据缺失</div>';

    const pct = Math.round(((idx + 1) / total) * 100);
    const rated = fc.sessionRated || { known: 0, fuzzy: 0, unknown: 0 };

    return `
      <div class="fc-progress-wrap">
        <div class="fc-meta-bar">
          <span>第 <strong id="fc-pos-now">${idx + 1}</strong> / <span id="fc-pos-total">${total}</span> 张</span>
          <span class="fc-session-mini">
            <span class="mini-dot is-known" id="fc-mini-known">${rated.known}</span>
            <span class="mini-dot is-fuzzy" id="fc-mini-fuzzy">${rated.fuzzy}</span>
            <span class="mini-dot is-unknown" id="fc-mini-unknown">${rated.unknown}</span>
          </span>
        </div>
        <div class="fc-thin-progress"><div class="fc-thin-progress-fill" id="fc-thin-fill" style="width:${pct}%;"></div></div>
      </div>

      <div class="flashcard-stage">
        <div class="fc-deck-stack">
          ${nextTopic ? `<div class="fc-card-under" id="fc-card-under">${renderUnderCardHtml(nextTopic)}</div>` : ''}
          <div class="flashcard-card${fc.flipped ? ' is-flipped' : ''}" id="fc-card" tabindex="0" role="button" aria-label="传播学闪卡，按空格或点击翻面">
            ${renderCardInnerHtml(topic)}
          </div>
        </div>
      </div>

      <div class="fc-actions">
        <button type="button" class="action-btn btn-unknown" data-fc-rate="unknown">
          <span class="action-btn-glyph">${App.ICONS.x}</span>
          <span class="action-btn-label">没背熟</span>
        </button>
        <button type="button" class="action-btn btn-fuzzy" data-fc-rate="fuzzy">
          <span class="action-btn-glyph">${App.ICONS.help}</span>
          <span class="action-btn-label">模糊</span>
        </button>
        <button type="button" class="action-btn btn-known" data-fc-rate="known">
          <span class="action-btn-glyph">${App.ICONS.check}</span>
          <span class="action-btn-label">已掌握</span>
        </button>
      </div>

      <div class="fc-sub-actions">
        <div class="fc-nav-group">
          <button type="button" class="btn-ghost btn-sm" id="fc-prev-btn"${idx <= 0 ? ' disabled' : ''}>${App.ICONS.arrowLeft} 上一张</button>
          <button type="button" class="btn-ghost btn-sm" id="fc-next-btn"${idx >= total - 1 ? ' disabled' : ''}>下一张 ${App.ICONS.arrowRight}</button>
        </div>
        <button type="button" class="btn-ghost btn-sm" id="fc-undo-btn"${fc.undoStack.length === 0 ? ' disabled' : ''}>${App.ICONS.undo} 撤回</button>
      </div>

      <div class="kbd-tip"><kbd>Space</kbd> 翻面 · <kbd>1</kbd>/<kbd>←</kbd> 没背熟 · <kbd>2</kbd>/<kbd>↑</kbd> 模糊 · <kbd>3</kbd>/<kbd>→</kbd> 已掌握 · <kbd>S</kbd> 朗读 · <kbd>Z</kbd> 撤回</div>
    `;
  }

  function renderFlashcardView() {
    const fc = App.state.flashcard;
    const extraCount = (fc.tier !== 'all' ? 1 : 0) + (fc.mastery !== 'all' ? 1 : 0);

    return `
      <div class="filter-panel is-compact">
        <div class="filter-row filter-row-units">
          ${App.renderChapterChips(fc.chapter, 'fc-chapter', true)}
        </div>
        <div class="filter-row filter-row-tools">
          <button type="button" class="tool-pill tool-pill-ghost${extraCount > 0 || fc.filtersExpanded ? ' has-active' : ''}" id="fc-toggle-filters-btn" aria-expanded="${fc.filtersExpanded ? 'true' : 'false'}">
            ${App.ICONS.filter} 筛选 ${extraCount > 0 ? `<span class="filter-count-dot">${extraCount}</span>` : ''}
          </button>
          <button type="button" class="tool-pill${fc.smartMode ? ' active' : ''}" id="fc-smart-toggle-btn" aria-pressed="${fc.smartMode ? 'true' : 'false'}">
            ${App.ICONS.spark} 智能排序
          </button>
          <button type="button" class="tool-pill tool-pill-icon" id="fc-shuffle-btn" aria-label="随机洗牌" title="随机洗牌">
            ${App.ICONS.shuffle}
          </button>
        </div>
        <div class="filter-drawer${fc.filtersExpanded ? ' is-open' : ''}" id="fc-filter-drawer">
          <div class="filter-drawer-inner">
            <select id="fc-tier-select" class="select-sm" aria-label="按等级筛选">
              <option value="all"${fc.tier === 'all' ? ' selected' : ''}>全部等级</option>
              <option value="SA"${fc.tier === 'SA' ? ' selected' : ''}>S+A 必背要点</option>
              <option value="S"${fc.tier === 'S' ? ' selected' : ''}>仅 S 级全篇必背</option>
              <option value="A"${fc.tier === 'A' ? ' selected' : ''}>仅 A 级框架要点</option>
              <option value="B"${fc.tier === 'B' ? ' selected' : ''}>仅 B 级理解辨析</option>
            </select>
            <select id="fc-mastery-select" class="select-sm" aria-label="按掌握度筛选">
              <option value="all"${fc.mastery === 'all' ? ' selected' : ''}>全部状态</option>
              <option value="unmastered"${fc.mastery === 'unmastered' ? ' selected' : ''}>未掌握</option>
              <option value="unknown"${fc.mastery === 'unknown' ? ' selected' : ''}>没背熟</option>
              <option value="fuzzy"${fc.mastery === 'fuzzy' ? ' selected' : ''}>模糊</option>
              <option value="known"${fc.mastery === 'known' ? ' selected' : ''}>已掌握</option>
            </select>
          </div>
        </div>
      </div>

      <div id="fc-deck-container">${renderFlashcardDeckHtml()}</div>
    `;
  }

  function updateFlashcardDeckOnly() {
    const host = document.getElementById('fc-deck-container');
    if (!host) {
      if (typeof App.render === 'function') App.render();
      return;
    }
    host.innerHTML = renderFlashcardDeckHtml();
    attachFlashcardSwipe();
  }

  function updateFlashcardMetaDom() {
    const fc = App.state.flashcard;
    const total = fc.order.length;
    const idx = Math.min(fc.index, Math.max(0, total - 1));
    const nowEl = document.getElementById('fc-pos-now');
    const totEl = document.getElementById('fc-pos-total');
    const fill = document.getElementById('fc-thin-fill');
    const mk = document.getElementById('fc-mini-known');
    const mf = document.getElementById('fc-mini-fuzzy');
    const mu = document.getElementById('fc-mini-unknown');
    if (nowEl) nowEl.textContent = String(idx + 1);
    if (totEl) totEl.textContent = String(total);
    if (fill) fill.style.width = `${total > 0 ? Math.round(((idx + 1) / total) * 100) : 0}%`;
    if (mk) mk.textContent = String(fc.sessionRated.known);
    if (mf) mf.textContent = String(fc.sessionRated.fuzzy);
    if (mu) mu.textContent = String(fc.sessionRated.unknown);
    const prevBtn = document.getElementById('fc-prev-btn');
    const nextBtn = document.getElementById('fc-next-btn');
    const undoBtn = document.getElementById('fc-undo-btn');
    if (prevBtn) prevBtn.disabled = idx <= 0;
    if (nextBtn) nextBtn.disabled = idx >= total - 1;
    if (undoBtn) undoBtn.disabled = fc.undoStack.length === 0;
  }

  function swapFlashcardInPlace() {
    const fc = App.state.flashcard;
    if (fc.roundDone) {
      updateFlashcardDeckOnly();
      return;
    }
    const card = document.getElementById('fc-card');
    if (!card) {
      updateFlashcardDeckOnly();
      return;
    }
    const topic = App.state.topicMap.get(fc.order[fc.index]);
    if (!topic) {
      updateFlashcardDeckOnly();
      return;
    }
    const nextTopic = fc.index + 1 < fc.order.length ? App.state.topicMap.get(fc.order[fc.index + 1]) : null;
    const stack = card.parentElement;
    let under = document.getElementById('fc-card-under');
    if (nextTopic) {
      if (!under && stack) {
        under = document.createElement('div');
        under.id = 'fc-card-under';
        under.className = 'fc-card-under';
        stack.insertBefore(under, card);
      }
      if (under) {
        under.classList.remove('is-promoting');
        under.style.transform = '';
        under.style.opacity = '';
        under.innerHTML = renderUnderCardHtml(nextTopic);
      }
    } else if (under) {
      under.remove();
    }

    card.classList.remove('is-flipped', 'is-flying', 'is-dragging', 'is-snapping');
    card.style.transform = '';
    card.style.opacity = '';
    card.classList.add('is-entering');
    card.innerHTML = renderCardInnerHtml(topic);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        card.classList.remove('is-entering');
      });
    });
    updateFlashcardMetaDom();
  }

  function commitFlashcardRating(status) {
    const fc = App.state.flashcard;
    if (!fc.order.length || fc.roundDone) return;
    const topicId = fc.order[fc.index];
    const prevStatus = App.getTopicMastery(topicId);

    fc.undoStack.push({ topicId, prevStatus, index: fc.index, rating: status });
    if (fc.undoStack.length > 20) fc.undoStack.shift();

    App.setTopicMastery(topicId, status);
    fc.sessionRated[status] = (fc.sessionRated[status] || 0) + 1;
    if (status === 'unknown' || status === 'fuzzy') {
      if (!fc.sessionWeakIds.includes(topicId)) fc.sessionWeakIds.push(topicId);
    } else {
      fc.sessionWeakIds = fc.sessionWeakIds.filter((id) => id !== topicId);
    }

    if (App.state.prefs.autoNext) {
      if (fc.index < fc.order.length - 1) {
        fc.index += 1;
        fc.flipped = false;
      } else {
        fc.roundDone = true;
        App.playSfx('complete');
        App.launchCelebration();
      }
    }
    App.saveFlashcardState();
    fcIsAnimating = false;
    swapFlashcardInPlace();
  }

  function rateFlashcard(status) {
    if (fcIsAnimating) return;
    const fc = App.state.flashcard;
    if (!fc.order.length || fc.roundDone) return;
    const card = document.getElementById('fc-card');
    App.playSfx(status);
    App.triggerHaptic(status === 'known' ? 12 : status === 'fuzzy' ? 8 : [10, 20]);

    if (!card || !App.state.prefs.autoNext) {
      commitFlashcardRating(status);
      return;
    }

    fcIsAnimating = true;
    const vw = Math.max(window.innerWidth || 390, 360);
    const tx = status === 'known' ? vw * 1.1 : status === 'unknown' ? -vw * 1.1 : 0;
    const ty = status === 'fuzzy' ? -240 : 28;
    const rot = status === 'known' ? 14 : status === 'unknown' ? -14 : 0;
    const stampSel = `.swipe-stamp-${status}`;
    const stamp = card.querySelector(stampSel);
    if (stamp) stamp.style.opacity = '1';

    const under = document.getElementById('fc-card-under');
    if (under) {
      under.classList.add('is-promoting');
      under.style.transform = 'translate3d(0,0,0) scale(1)';
      under.style.opacity = '1';
    }

    card.classList.add('is-flying');
    card.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg)`;
    card.style.opacity = '0';

    clearTimeout(fcFlyOutTimer);
    fcFlyOutTimer = setTimeout(() => {
      fcFlyOutTimer = null;
      commitFlashcardRating(status);
    }, 220);
  }

  function undoLastFlashcardRating() {
    const fc = App.state.flashcard;
    if (!fc.undoStack.length) return;
    clearFlashcardTimers();
    const last = fc.undoStack.pop();
    App.setTopicMastery(last.topicId, last.prevStatus, { silentActivity: true });
    if (fc.sessionRated[last.rating] > 0) fc.sessionRated[last.rating] -= 1;
    fc.roundDone = false;
    fc.index = Math.min(last.index, Math.max(0, fc.order.length - 1));
    fc.flipped = false;
    App.saveFlashcardState();
    App.playSfx('tick');
    App.showToast('已撤回上一张标记');
    updateFlashcardDeckOnly();
  }

  function prevFlashcard() {
    const fc = App.state.flashcard;
    if (fc.index <= 0 || fc.roundDone) return;
    clearFlashcardTimers();
    fc.index -= 1;
    fc.flipped = false;
    App.saveFlashcardState();
    swapFlashcardInPlace();
  }

  function nextFlashcard() {
    const fc = App.state.flashcard;
    if (fc.index >= fc.order.length - 1 || fc.roundDone) return;
    clearFlashcardTimers();
    fc.index += 1;
    fc.flipped = false;
    App.saveFlashcardState();
    swapFlashcardInPlace();
  }

  function toggleFlashcardFlip() {
    const fc = App.state.flashcard;
    if (!fc.order.length || fc.roundDone || fcIsAnimating) return;
    fc.flipped = !fc.flipped;
    const card = document.getElementById('fc-card');
    if (card) card.classList.toggle('is-flipped', fc.flipped);
    App.playSfx('flip');
  }

  // ---------- Safe rAF Swipe Gesture Controller ----------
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
      const rot = Math.max(-16, Math.min(16, dx * 0.045));
      card.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg)`;

      let knownA = 0;
      let unknownA = 0;
      let fuzzyA = 0;
      if (!App.state.flashcard.flipped && dy < -18 && absY > absX * 1.25) {
        fuzzyA = Math.min(1, (absY - 18) / 62);
      } else if (dx > 14) {
        knownA = Math.min(1, (dx - 14) / 66);
      } else if (dx < -14) {
        unknownA = Math.min(1, (absX - 14) / 66);
      }
      if (stampKnown) stampKnown.style.opacity = String(knownA.toFixed(2));
      if (stampUnknown) stampUnknown.style.opacity = String(unknownA.toFixed(2));
      if (stampFuzzy) stampFuzzy.style.opacity = String(fuzzyA.toFixed(2));

      const progress = Math.min(1, Math.max(absX / 110, !App.state.flashcard.flipped && dy < 0 ? absY / 100 : 0));
      if (under) {
        const s = 0.945 + progress * 0.055;
        const ty = 12 - progress * 12;
        const op = 0.62 + progress * 0.38;
        under.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
        under.style.opacity = String(op.toFixed(2));
      }

      const nowCrossed = dx > 76 || dx < -76 || (!App.state.flashcard.flipped && dy < -72 && absY > absX * 1.35);
      if (nowCrossed && !crossedThreshold) {
        crossedThreshold = true;
        App.playSfx('tick');
        App.triggerHaptic(8);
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
      if (e.target.closest('button, summary, details, a, input, textarea, select, .cloze-blank, .speak-btn, .tier-badge')) return;
      tracking = true;
      moved = false;
      dragMode = null;
      crossedThreshold = false;
      startX = e.clientX;
      startY = e.clientY;
      startTime = performance.now();
      dx = 0;
      dy = 0;
      const cand = e.target.closest('.fc-back-scroll');
      scrollEl = App.state.flashcard.flipped && cand ? cand : null;
      card.classList.remove('is-flying');
    });

    card.addEventListener('pointermove', (e) => {
      if (!tracking || fcIsAnimating) return;
      dx = e.clientX - startX;
      dy = e.clientY - startY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (!dragMode) {
        if (absX < 7 && absY < 7) return;
        moved = true;
        // Strict horizontal dominance guard for long scrollable back content
        if (absX > 10 && absX > absY * 1.35) {
          dragMode = 'card';
          card.classList.add('is-dragging');
          try {
            card.setPointerCapture(e.pointerId);
          } catch {
            // Ignore
          }
        } else if (scrollEl) {
          dragMode = 'scroll';
          return;
        } else if (!App.state.flashcard.flipped && dy < -12 && absY > absX * 1.35) {
          dragMode = 'card';
          card.classList.add('is-dragging');
          try {
            card.setPointerCapture(e.pointerId);
          } catch {
            // Ignore
          }
        } else if (absY > 10) {
          dragMode = 'scroll';
          return;
        } else {
          return;
        }
      }

      if (dragMode !== 'card') return;
      if (!rafId) rafId = requestAnimationFrame(applyVisuals);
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
        const sel = typeof window.getSelection === 'function' ? String(window.getSelection()) : '';
        if (!sel) {
          toggleFlashcardFlip();
        }
        return;
      }

      let decision = null;
      if (absX > absY * 1.2 && (dx > 76 || (dx > 28 && vx > 0.42))) {
        decision = 'known';
      } else if (absX > absY * 1.2 && (dx < -76 || (dx < -28 && vx < -0.42))) {
        decision = 'unknown';
      } else if (!App.state.flashcard.flipped && ((dy < -72 && absY > absX * 1.35) || (dy < -36 && vy < -0.45 && absY > absX * 1.3))) {
        decision = 'fuzzy';
      }

      dragMode = null;
      if (decision) {
        fcIsAnimating = true;
        App.playSfx(decision);
        App.triggerHaptic(decision === 'known' ? 12 : decision === 'fuzzy' ? 8 : [10, 20]);
        const vw = Math.max(window.innerWidth || 390, 360);
        const tx = decision === 'known' ? vw * 1.15 : decision === 'unknown' ? -vw * 1.15 : dx * 1.2;
        const ty = decision === 'fuzzy' ? -260 : dy * 0.5 + 24;
        const rot = decision === 'known' ? 15 : decision === 'unknown' ? -15 : 0;
        if (under) {
          under.classList.add('is-promoting');
          under.style.transform = 'translate3d(0,0,0) scale(1)';
          under.style.opacity = '1';
        }
        card.classList.remove('is-dragging');
        card.classList.add('is-flying');
        card.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg)`;
        card.style.opacity = '0';
        clearTimeout(fcFlyOutTimer);
        fcFlyOutTimer = setTimeout(() => {
          fcFlyOutTimer = null;
          commitFlashcardRating(decision);
        }, 220);
      } else {
        card.classList.remove('is-dragging');
        card.classList.add('is-snapping');
        resetVisuals();
        setTimeout(() => card.classList.remove('is-snapping'), 230);
      }
    };

    card.addEventListener('pointerup', finishDrag);
    card.addEventListener('pointercancel', finishDrag);
  }

  // =========================================================
  // 2. PRACTICE HUB (MCQ / MATCH / ESSAY)
  // =========================================================
  function renderPracticeHubView() {
    const sub = App.state.practiceSubTab || 'mcq';
    const subIdx = sub === 'match' ? 1 : sub === 'essay' ? 2 : 0;

    let body = '';
    if (sub === 'match') body = renderMatchView();
    else if (sub === 'essay') body = renderEssayView();
    else body = renderMcqView();

    return `
      <div class="seg-control" style="--seg-count:3;--seg-idx:${subIdx};" role="tablist" aria-label="测验模式">
        <div class="seg-indicator" aria-hidden="true"></div>
        <button type="button" class="seg-btn${sub === 'mcq' ? ' active' : ''}" data-practice-sub="mcq" role="tab" aria-selected="${sub === 'mcq'}">概念辨析</button>
        <button type="button" class="seg-btn${sub === 'match' ? ' active' : ''}" data-practice-sub="match" role="tab" aria-selected="${sub === 'match'}">学者速配</button>
        <button type="button" class="seg-btn${sub === 'essay' ? ' active' : ''}" data-practice-sub="essay" role="tab" aria-selected="${sub === 'essay'}">主观模拟</button>
      </div>
      ${body}
    `;
  }

  // ---------- 2A. MCQ ----------
  function rebuildMcqPool(wrongOnlyMode = false) {
    const m = App.state.mcq;
    const all = App.state.quizzes.mcq || [];
    const wrongSet = new Set(App.state.progress.quizWrongIds || []);
    let list = all.filter((q) => {
      if (wrongOnlyMode || m.wrongOnly) {
        if (!wrongSet.has(q.id)) return false;
      }
      if (m.chapter !== 'all' && q.chapterId !== m.chapter) return false;
      if (m.tier !== 'all') {
        const qt = q.tier || (App.state.topicMap.get(q.topicId) ? App.getEffectiveTier(App.state.topicMap.get(q.topicId)) : 'B');
        if (m.tier === 'SA') {
          if (qt !== 'S' && qt !== 'A') return false;
        } else if (qt !== m.tier) {
          return false;
        }
      }
      return true;
    });
    m.pool = App.cryptoShuffle(list.map((q) => q.id));
    m.index = 0;
    m.selectedIndex = null;
    m.lastFeedback = '';
    m.sessionWrongIds = [];
    m.sessionCorrect = 0;
    m.sessionTotal = m.pool.length;
    m.roundDone = false;
  }

  function findMcqById(id) {
    return (App.state.quizzes.mcq || []).find((q) => q.id === id) || null;
  }

  function answerMcqOption(optIdx) {
    const m = App.state.mcq;
    if (m.selectedIndex !== null || m.roundDone) return;
    const q = findMcqById(m.pool[m.index]);
    if (!q) return;

    m.selectedIndex = optIdx;
    const isCorrect = optIdx === q.answerIndex;
    if (isCorrect) {
      m.sessionCorrect += 1;
      App.playSfx('known');
      App.triggerHaptic(10);
      App.state.progress.quizWrongIds = (App.state.progress.quizWrongIds || []).filter((id) => id !== q.id);
      m.lastFeedback = '回答正确';
    } else {
      m.sessionWrongIds.push(q.id);
      App.playSfx('unknown');
      App.triggerHaptic([12, 24]);
      const set = new Set(App.state.progress.quizWrongIds || []);
      set.add(q.id);
      App.state.progress.quizWrongIds = Array.from(set);
      m.lastFeedback = '已加入错题本，建议重看解析';
    }
    App.recordTopicOutcome(q.topicId, isCorrect);

    // In-place DOM update for crisp optPop / optShake
    const buttons = document.querySelectorAll('.mcq-opt-btn');
    buttons.forEach((btn, i) => {
      btn.disabled = true;
      if (i === q.answerIndex) {
        btn.classList.add('is-correct');
        if (isCorrect && i === optIdx) btn.classList.add('opt-pop');
      } else if (i === optIdx && !isCorrect) {
        btn.classList.add('is-wrong', 'opt-shake');
      }
    });
    const extra = document.getElementById('mcq-answer-extra');
    if (extra) extra.classList.add('is-revealed');
    const fb = document.getElementById('mcq-feedback-pill');
    if (fb) {
      fb.className = `auto-feedback-pill ${isCorrect ? 'is-upgrade' : 'is-downgrade'}`;
      fb.textContent = m.lastFeedback;
      fb.classList.remove('hidden');
    }
    const nextBtn = document.getElementById('mcq-next-btn');
    if (nextBtn) nextBtn.classList.remove('hidden');

    if (App.state.prefs.quizAutoNext && isCorrect) {
      clearTimeout(mcqAutoNextTimer);
      mcqAutoNextTimer = setTimeout(() => {
        mcqAutoNextTimer = null;
        if (App.state.tab === 'practice' && App.state.practiceSubTab === 'mcq') {
          nextMcqQuestion();
        }
      }, 900);
    }
  }

  function nextMcqQuestion() {
    clearPracticeTimers();
    const m = App.state.mcq;
    if (m.index < m.pool.length - 1) {
      m.index += 1;
      m.selectedIndex = null;
      m.lastFeedback = '';
    } else {
      m.roundDone = true;
      App.playSfx('complete');
      App.launchCelebration();
    }
    if (typeof App.render === 'function') App.render();
  }

  function renderMcqView() {
    const m = App.state.mcq;
    const wrongCount = (App.state.progress.quizWrongIds || []).length;
    const filterHtml = `
      <div class="filter-panel is-compact">
        <div class="filter-row">
          <select id="mcq-chapter-select" class="select-sm" aria-label="选择题章节">
            <option value="all"${m.chapter === 'all' ? ' selected' : ''}>全部章节</option>
            ${App.state.chapters.map((c) => `<option value="${App.escapeHtml(c.id)}"${m.chapter === c.id ? ' selected' : ''}>${String(c.order).padStart(2, '0')} ${App.escapeHtml(c.shortTitle || c.title)}</option>`).join('')}
          </select>
          <select id="mcq-tier-select" class="select-sm" aria-label="选择题等级">
            <option value="all"${m.tier === 'all' ? ' selected' : ''}>全部等级</option>
            <option value="SA"${m.tier === 'SA' ? ' selected' : ''}>S+A 必背</option>
            <option value="S"${m.tier === 'S' ? ' selected' : ''}>仅 S 级</option>
            <option value="A"${m.tier === 'A' ? ' selected' : ''}>仅 A 级</option>
            <option value="B"${m.tier === 'B' ? ' selected' : ''}>仅 B 级</option>
          </select>
          <button type="button" class="tool-pill${m.wrongOnly ? ' active' : ''}" id="mcq-wrong-toggle-btn">
            错题本 (${wrongCount})
          </button>
        </div>
      </div>
    `;

    if (!m.pool.length) {
      return `${filterHtml}<div class="empty-box">${m.wrongOnly ? '太棒了，错题本目前是空的！' : '当前筛选下暂无选择题。'}</div>`;
    }

    if (m.roundDone) {
      const acc = m.sessionTotal > 0 ? Math.round((m.sessionCorrect / m.sessionTotal) * 100) : 0;
      return `
        ${filterHtml}
        <div class="round-done-card">
          ${renderDoneRingSvg(acc >= 80 ? 'var(--success)' : 'var(--primary)')}
          <h2 class="round-done-title">概念辨析结算</h2>
          <p class="round-done-sub">答对 ${m.sessionCorrect} / ${m.sessionTotal} 题，正确率 ${acc}%</p>
          <div class="round-done-stats">
            <div class="rd-stat"><span class="rd-num" style="color:var(--success);">${m.sessionCorrect}</span><span class="rd-lbl">答对</span></div>
            <div class="rd-stat"><span class="rd-num" style="color:var(--danger);">${m.sessionWrongIds.length}</span><span class="rd-lbl">答错</span></div>
            <div class="rd-stat"><span class="rd-num" style="color:var(--primary);">${acc}%</span><span class="rd-lbl">正确率</span></div>
          </div>
          <div class="round-done-actions">
            ${m.sessionWrongIds.length > 0 ? `<button type="button" class="btn-primary" id="mcq-retry-wrong-btn">${App.ICONS.rotateCcw} 重刷本轮错题（${m.sessionWrongIds.length}）</button>` : ''}
            <button type="button" class="btn-ghost" id="mcq-restart-btn">重新开始本组测验</button>
          </div>
        </div>
      `;
    }

    const q = findMcqById(m.pool[m.index]);
    if (!q) return `${filterHtml}<div class="empty-box">题目数据缺失</div>`;
    const letters = ['A', 'B', 'C', 'D'];
    const revealed = m.selectedIndex !== null;

    return `
      ${filterHtml}
      <div class="quiz-card">
        <div class="quiz-progress-meta">
          <span>第 <strong>${m.index + 1}</strong> / ${m.pool.length} 题 · ${App.escapeHtml(App.getChapterShortTitle(q.chapterId))}</span>
          <span>${q.tier ? App.renderTierBadge(q.tier, { short: true }) : ''}</span>
        </div>
        <div class="quiz-question-text">${App.escapeHtml(q.question)}</div>
        <div class="options-list">
          ${(q.options || [])
            .map((opt, i) => {
              let cls = 'option-btn mcq-opt-btn';
              if (revealed) {
                if (i === q.answerIndex) cls += ' is-correct';
                else if (i === m.selectedIndex) cls += ' is-wrong';
              }
              return `<button type="button" class="${cls}" data-mcq-opt="${i}"${revealed ? ' disabled' : ''}><span class="option-letter">${letters[i] || i + 1}</span><span>${App.escapeHtml(opt)}</span></button>`;
            })
            .join('')}
        </div>
        <div id="mcq-answer-extra" class="quiz-answer-extra${revealed ? ' is-revealed' : ''}">
          <strong>解析：</strong>${App.escapeHtml(q.explanation || '请结合核心框架核对。')}
        </div>
        <div class="quiz-footer">
          <div id="mcq-feedback-pill" class="auto-feedback-pill${revealed ? (m.selectedIndex === q.answerIndex ? ' is-upgrade' : ' is-downgrade') : ' hidden'}">${App.escapeHtml(m.lastFeedback)}</div>
          <button type="button" id="mcq-next-btn" class="btn-primary${revealed ? '' : ' hidden'}">${m.index < m.pool.length - 1 ? '下一题' : '查看结算'}</button>
        </div>
      </div>
    `;
  }

  // ---------- 2B. Bidirectional Scholar ↔ Theory Match ----------
  function rebuildMatchPool() {
    const mt = App.state.match;
    const all = App.state.quizzes.match || [];
    const filtered = all.filter((item) => mt.chapter === 'all' || item.chapterId === mt.chapter);
    mt.pool = App.cryptoShuffle(filtered.map((item) => item.id));
    mt.index = 0;
    mt.selectedIndex = null;
    mt.streak = 0;
    mt.sessionCorrect = 0;
    mt.sessionWrong = [];
    mt.roundDone = false;
    prepareMatchOptions();
  }

  function findMatchById(id) {
    return (App.state.quizzes.match || []).find((x) => x.id === id) || null;
  }

  function prepareMatchOptions() {
    const mt = App.state.match;
    if (!mt.pool.length || mt.index >= mt.pool.length) {
      mt.currentOptions = [];
      return;
    }
    const target = findMatchById(mt.pool[mt.index]);
    if (!target) {
      mt.currentOptions = [];
      return;
    }
    const all = App.state.quizzes.match || [];
    const field = mt.direction === 's2t' ? 'theory' : 'scholar';
    const seen = new Set([target[field]]);
    const distractors = [];
    for (const cand of App.cryptoShuffle(all)) {
      if (cand.id !== target.id && !seen.has(cand[field])) {
        seen.add(cand[field]);
        distractors.push({ id: cand.id, text: cand[field], isCorrect: false });
      }
      if (distractors.length === 3) break;
    }
    mt.currentOptions = App.cryptoShuffle([{ id: target.id, text: target[field], isCorrect: true }, ...distractors]);
  }

  function answerMatchOption(optIdx) {
    const mt = App.state.match;
    if (mt.selectedIndex !== null || mt.roundDone) return;
    const target = findMatchById(mt.pool[mt.index]);
    const picked = mt.currentOptions[optIdx];
    if (!target || !picked) return;

    mt.selectedIndex = optIdx;
    const isCorrect = Boolean(picked.isCorrect);
    if (isCorrect) {
      mt.sessionCorrect += 1;
      mt.streak += 1;
      App.playSfx('known');
      App.triggerHaptic(10);
    } else {
      mt.streak = 0;
      mt.sessionWrong.push({ scholar: target.scholar, theory: target.theory, tag: target.tag });
      App.playSfx('unknown');
      App.triggerHaptic([12, 20]);
    }
    App.recordTopicOutcome(target.topicId, isCorrect);

    const buttons = document.querySelectorAll('.match-opt-btn');
    buttons.forEach((btn, i) => {
      btn.disabled = true;
      const opt = mt.currentOptions[i];
      if (opt && opt.isCorrect) {
        btn.classList.add('is-correct');
        if (isCorrect && i === optIdx) btn.classList.add('opt-pop');
      } else if (i === optIdx && !isCorrect) {
        btn.classList.add('is-wrong', 'opt-shake');
      }
    });
    const nextBtn = document.getElementById('match-next-btn');
    if (nextBtn) nextBtn.classList.remove('hidden');

    if (App.state.prefs.quizAutoNext && isCorrect) {
      clearTimeout(matchAutoNextTimer);
      matchAutoNextTimer = setTimeout(() => {
        matchAutoNextTimer = null;
        if (App.state.tab === 'practice' && App.state.practiceSubTab === 'match') {
          nextMatchQuestion();
        }
      }, 720);
    }
  }

  function nextMatchQuestion() {
    clearPracticeTimers();
    const mt = App.state.match;
    if (mt.index < mt.pool.length - 1) {
      mt.index += 1;
      mt.selectedIndex = null;
      prepareMatchOptions();
    } else {
      mt.roundDone = true;
      App.playSfx('complete');
      App.launchCelebration();
    }
    if (typeof App.render === 'function') App.render();
  }

  function renderMatchView() {
    const mt = App.state.match;
    const dirIdx = mt.direction === 't2s' ? 1 : 0;
    const controls = `
      <div class="filter-panel is-compact">
        <div class="filter-row" style="margin-bottom:7px;">
          <div class="seg-control seg-control-sm" style="--seg-count:2;--seg-idx:${dirIdx};width:100%;">
            <div class="seg-indicator" aria-hidden="true"></div>
            <button type="button" class="seg-btn${mt.direction === 's2t' ? ' active' : ''}" data-match-dir="s2t">给学者选理论</button>
            <button type="button" class="seg-btn${mt.direction === 't2s' ? ' active' : ''}" data-match-dir="t2s">给理论选学者</button>
          </div>
        </div>
        <div class="filter-row">
          <select id="match-chapter-select" class="select-sm" aria-label="速配章节">
            <option value="all"${mt.chapter === 'all' ? ' selected' : ''}>全部章节 (${(App.state.quizzes.match || []).length} 组)</option>
            ${App.state.chapters.map((c) => `<option value="${App.escapeHtml(c.id)}"${mt.chapter === c.id ? ' selected' : ''}>${String(c.order).padStart(2, '0')} ${App.escapeHtml(c.shortTitle || c.title)}</option>`).join('')}
          </select>
          <button type="button" class="tool-pill" id="match-restart-top-btn">${App.ICONS.rotateCcw} 重来</button>
        </div>
      </div>
    `;

    if (!mt.pool.length) {
      return `${controls}<div class="empty-box">该章节暂无学者速配项，可切换到「全部章节」。</div>`;
    }

    if (mt.roundDone) {
      const total = mt.pool.length;
      const acc = total > 0 ? Math.round((mt.sessionCorrect / total) * 100) : 0;
      return `
        ${controls}
        <div class="round-done-card">
          ${renderDoneRingSvg(acc >= 80 ? 'var(--success)' : 'var(--primary)')}
          <h2 class="round-done-title">速配完成</h2>
          <p class="round-done-sub">命中 ${mt.sessionCorrect} / ${total} 组，正确率 ${acc}%</p>
          ${mt.sessionWrong.length > 0 ? `
            <div class="wrong-review-list">
              ${mt.sessionWrong.map((w) => `<div class="wrong-review-item"><strong>${App.escapeHtml(w.scholar)}</strong> ↔ ${App.escapeHtml(w.theory)}</div>`).join('')}
            </div>
          ` : ''}
          <div class="round-done-actions" style="margin-top:16px;">
            <button type="button" class="btn-primary" id="match-restart-btn">${App.ICONS.rotateCcw} 再来一轮速配</button>
          </div>
        </div>
      `;
    }

    const target = findMatchById(mt.pool[mt.index]);
    if (!target) return `${controls}<div class="empty-box">数据缺失</div>`;
    const revealed = mt.selectedIndex !== null;
    const promptKicker = mt.direction === 's2t' ? '这位学者提出了哪项理论 / 模式？' : '这项理论 / 模式的代表学者是？';
    const promptMain = mt.direction === 's2t' ? target.scholar : target.theory;

    return `
      ${controls}
      <div class="match-card">
        <div class="quiz-progress-meta">
          <span>第 <strong>${mt.index + 1}</strong> / ${mt.pool.length} 组</span>
          <span>连对 <strong>${mt.streak}</strong> · 得分 ${mt.sessionCorrect}</span>
        </div>
        <div class="match-prompt-box">
          <div class="match-prompt-kicker">${promptKicker}</div>
          <div class="match-prompt-main">${App.escapeHtml(promptMain)}</div>
          ${target.tag ? `<div class="match-prompt-tag">${App.escapeHtml(target.tag)}</div>` : ''}
        </div>
        <div class="options-list">
          ${mt.currentOptions
            .map((opt, i) => {
              let cls = 'option-btn match-opt-btn';
              if (revealed) {
                if (opt.isCorrect) cls += ' is-correct';
                else if (i === mt.selectedIndex) cls += ' is-wrong';
              }
              return `<button type="button" class="${cls}" data-match-opt="${i}"${revealed ? ' disabled' : ''}><span class="option-letter">${['A', 'B', 'C', 'D'][i]}</span><span>${App.escapeHtml(opt.text)}</span></button>`;
            })
            .join('')}
        </div>
        <div class="quiz-footer">
          <button type="button" id="match-next-btn" class="btn-primary${revealed ? '' : ' hidden'}">${mt.index < mt.pool.length - 1 ? '下一组' : '查看错项回顾'}</button>
        </div>
      </div>
    `;
  }

  // ---------- 2C. Essay & 10-Question Mock Exam ----------
  function topicToEssayItem(topic, forcedType) {
    const types = Array.isArray(topic.examTypes) && topic.examTypes.length ? topic.examTypes : ['简答'];
    const type = forcedType || types[0];
    const refLines = [];
    if (topic.summary) refLines.push(topic.summary);
    for (const g of topic.framework || []) {
      refLines.push(`【${g.heading}】`);
      for (const p of g.points || []) refLines.push(`• ${App.stripClozeMarkers(p)}`);
    }
    return {
      id: `topic-e-${topic.id}`,
      type,
      chapterId: topic.chapterId,
      topicIds: [topic.id],
      question: topic.prompt || `请结合框架阐释：${topic.title}`,
      title: topic.title,
      hint: (topic.framework || []).map((g) => g.heading).join(' → '),
      scoringPoints: Array.isArray(topic.scoringPoints) && topic.scoringPoints.length ? topic.scoringPoints : [topic.summary || topic.title],
      reference: refLines.join('\n')
    };
  }

  function extraToEssayItem(extra) {
    const firstTopic = (extra.topicIds || []).map((id) => App.state.topicMap.get(id)).find(Boolean);
    return {
      id: extra.id,
      type: extra.type || '简答',
      chapterId: extra.chapterId,
      topicIds: Array.isArray(extra.topicIds) ? extra.topicIds : [],
      question: extra.question,
      title: firstTopic ? firstTopic.title : '',
      hint: firstTopic && firstTopic.framework ? firstTopic.framework.map((g) => g.heading).join(' → ') : '',
      scoringPoints: Array.isArray(extra.scoringPoints) ? extra.scoringPoints : [],
      reference: extra.reference || ''
    };
  }

  function rebuildEssayPool() {
    const e = App.state.essay;
    const extras = (App.state.quizzes.essayExtras || []).map(extraToEssayItem);
    const topicItems = App.state.topics.map((t) => topicToEssayItem(t));

    if (e.mode === 'exam') {
      // 4 名词解释 + 4 简答 + 2 论述
      const usedTopicKeys = new Set();
      const pickBucket = (targetType, count) => {
        const result = [];
        const fromExtras = App.cryptoShuffle(extras.filter((x) => x.type.includes(targetType)));
        for (const x of fromExtras) {
          if (result.length >= count) break;
          result.push(x);
          (x.topicIds || []).forEach((id) => usedTopicKeys.add(id));
        }
        if (result.length < count) {
          const fromTopics = App.cryptoShuffle(
            App.state.topics.filter((t) => !usedTopicKeys.has(t.id) && (t.examTypes || []).some((et) => et.includes(targetType)))
          );
          for (const t of fromTopics) {
            if (result.length >= count) break;
            result.push(topicToEssayItem(t, targetType));
            usedTopicKeys.add(t.id);
          }
        }
        if (result.length < count) {
          const fallback = App.cryptoShuffle(App.state.topics.filter((t) => !usedTopicKeys.has(t.id)));
          for (const t of fallback) {
            if (result.length >= count) break;
            result.push(topicToEssayItem(t, targetType));
            usedTopicKeys.add(t.id);
          }
        }
        return result;
      };
      e.pool = [...pickBucket('名词解释', 4), ...pickBucket('简答', 4), ...pickBucket('论述', 2)];
    } else {
      const ch = e.chapter;
      const merged = [
        ...extras.filter((x) => ch === 'all' || x.chapterId === ch),
        ...topicItems.filter((x) => ch === 'all' || x.chapterId === ch)
      ];
      e.pool = merged;
    }
    e.index = 0;
    e.revealed = false;
  }

  function calcEssayGrade(pct) {
    if (pct >= 90) return { label: '优秀', status: 'known' };
    if (pct >= 80) return { label: '良好', status: 'known' };
    if (pct >= 65) return { label: '中等', status: 'fuzzy' };
    if (pct >= 50) return { label: '及格', status: 'fuzzy' };
    return { label: '需强化', status: 'unknown' };
  }

  function submitEssaySelfScore(qId) {
    const e = App.state.essay;
    const item = e.pool.find((x) => x.id === qId);
    if (!item) return;
    const total = Math.max(1, (item.scoringPoints || []).length);
    const map = e.checked[qId] || {};
    let hits = 0;
    for (let i = 0; i < total; i++) {
      if (map[i]) hits += 1;
    }
    const pct = Math.round((hits / total) * 100);
    const grade = calcEssayGrade(pct);
    e.submitted[qId] = { pct, grade: grade.label, status: grade.status };
    for (const tid of item.topicIds || []) {
      if (App.state.topicMap.has(tid)) {
        App.setTopicMastery(tid, grade.status);
      }
    }
    if ((item.topicIds || []).length === 0) App.recordStudyActivity();
    App.playSfx(grade.status);
    App.showToast(`自评 ${pct}%（${grade.label}），已记为「${App.MASTERY_LABELS[grade.status]}」`);
    if (typeof App.render === 'function') App.render();
  }

  function renderEssayView() {
    const e = App.state.essay;
    const modeIdx = e.mode === 'exam' ? 1 : 0;
    const header = `
      <div class="filter-panel is-compact">
        <div class="filter-row" style="margin-bottom:7px;">
          <div class="seg-control seg-control-sm" style="--seg-count:2;--seg-idx:${modeIdx};width:100%;">
            <div class="seg-indicator" aria-hidden="true"></div>
            <button type="button" class="seg-btn${e.mode === 'chapter' ? ' active' : ''}" data-essay-mode="chapter">按章练习</button>
            <button type="button" class="seg-btn${e.mode === 'exam' ? ' active' : ''}" data-essay-mode="exam">期末模拟小卷（10题）</button>
          </div>
        </div>
        <div class="filter-row">
          ${e.mode === 'chapter' ? `
            <select id="essay-chapter-select" class="select-sm" aria-label="主观题章节">
              <option value="all"${e.chapter === 'all' ? ' selected' : ''}>全部章节</option>
              ${App.state.chapters.map((c) => `<option value="${App.escapeHtml(c.id)}"${e.chapter === c.id ? ' selected' : ''}>${String(c.order).padStart(2, '0')} ${App.escapeHtml(c.shortTitle || c.title)}</option>`).join('')}
            </select>
          ` : '<span style="font-size:12px;color:var(--text-muted);flex:1;">题型配比：4 名解 + 4 简答 + 2 论述</span>'}
          <button type="button" class="tool-pill" id="essay-reshuffle-btn">${App.ICONS.shuffle} 换一组</button>
        </div>
      </div>
    `;

    if (!e.pool.length) {
      return `${header}<div class="empty-box">暂无主观模拟题。</div>`;
    }

    const item = e.pool[Math.min(e.index, e.pool.length - 1)];
    const pts = item.scoringPoints || [];
    const checkedMap = e.checked[item.id] || {};
    const checkedCount = pts.filter((_, i) => checkedMap[i]).length;
    const livePct = pts.length > 0 ? Math.round((checkedCount / pts.length) * 100) : 0;
    const liveGrade = calcEssayGrade(livePct);
    const sub = e.submitted[item.id];

    return `
      ${header}
      <div class="essay-card">
        <div class="quiz-progress-meta">
          <span>第 <strong>${e.index + 1}</strong> / ${e.pool.length} 题 · ${App.escapeHtml(App.getChapterShortTitle(item.chapterId))}</span>
          <span class="badge badge-type">${App.escapeHtml(item.type)}</span>
        </div>
        <div class="quiz-question-text">${App.escapeHtml(item.question)}</div>
        ${item.hint ? `
          <details class="aid-drawer" style="margin-bottom:10px;">
            <summary>看考点纲要提示</summary>
            <div class="aid-body">${App.escapeHtml(item.hint)}</div>
          </details>
        ` : ''}

        ${!e.revealed ? `
          <button type="button" class="btn-primary" id="essay-reveal-btn">${App.ICONS.eye} 展开参考答案与采分点</button>
        ` : `
          <div class="essay-score-bar" id="essay-score-bar">
            <span>已勾选 <strong id="essay-checked-num">${checkedCount}</strong> / ${pts.length} 个采分点</span>
            <span class="essay-score-num"><span id="essay-live-pct">${livePct}</span>% · <span id="essay-live-grade">${liveGrade.label}</span></span>
          </div>
          <div class="essay-checklist">
            ${pts
              .map(
                (pt, i) => `
              <label class="essay-check-item${checkedMap[i] ? ' is-checked' : ''}">
                <input type="checkbox" data-essay-check="${App.escapeHtml(item.id)}:${i}"${checkedMap[i] ? ' checked' : ''}>
                <span>${App.escapeHtml(pt)}</span>
              </label>
            `
              )
              .join('')}
          </div>
          ${item.reference ? `<div class="essay-ref-box"><strong>参考要点：</strong>\n${App.escapeHtml(item.reference)}</div>` : ''}
          <div class="quiz-footer">
            ${sub ? `<div class="auto-feedback-pill ${sub.status === 'known' ? 'is-upgrade' : sub.status === 'fuzzy' ? 'is-warning' : 'is-downgrade'}">已提交自评：${sub.pct}%（${sub.grade}）→ ${App.MASTERY_LABELS[sub.status]}</div>` : ''}
            <button type="button" class="btn-primary" data-essay-submit="${App.escapeHtml(item.id)}">${App.ICONS.check} 提交自评并联动掌握度</button>
          </div>
        `}

        <div class="recite-nav-bar" style="margin-top:14px;">
          <button type="button" class="btn-ghost btn-sm" id="essay-prev-btn"${e.index <= 0 ? ' disabled' : ''}>${App.ICONS.arrowLeft} 上一题</button>
          <button type="button" class="btn-ghost btn-sm" id="essay-next-btn"${e.index >= e.pool.length - 1 ? ' disabled' : ''}>下一题 ${App.ICONS.arrowRight}</button>
        </div>
      </div>
    `;
  }

  Object.assign(App, {
    clearFlashcardTimers,
    clearPracticeTimers,
    rebuildFlashcardDeck,
    shuffleFlashcardDeck,
    loadCustomFlashcardDeck,
    restartFlashcardWeakRound,
    renderFlashcardView,
    updateFlashcardDeckOnly,
    rateFlashcard,
    undoLastFlashcardRating,
    prevFlashcard,
    nextFlashcard,
    toggleFlashcardFlip,
    attachFlashcardSwipe,
    renderPracticeHubView,
    rebuildMcqPool,
    answerMcqOption,
    nextMcqQuestion,
    rebuildMatchPool,
    answerMatchOption,
    nextMatchQuestion,
    rebuildEssayPool,
    submitEssaySelfScore
  });
})();
