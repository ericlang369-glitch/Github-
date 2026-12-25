/* =========================================================
   传播学原理复习 — Main Bootstrap & Event Controller
   ========================================================= */
(() => {
  'use strict';

  const App = (window.CommApp = window.CommApp || {});
  const { state } = App;

  let lastRenderedTab = null;

  // ---------- Header Controls & Settings Popover ----------
  function updateThemeButton() {
    const btn = document.getElementById('theme-toggle-btn');
    if (!btn) return;
    const isDark = App.getEffectiveTheme() === 'dark';
    btn.innerHTML = isDark ? App.ICONS.sun : App.ICONS.moon;
    btn.setAttribute('title', isDark ? '切换为浅色' : '切换为暗色');
    btn.setAttribute('aria-label', isDark ? '切换为浅色主题' : '切换为暗色主题');
  }

  function updateSoundButton() {
    const btn = document.getElementById('sound-toggle-btn');
    if (!btn) return;
    const on = state.prefs.soundEffects !== false;
    btn.innerHTML = on ? App.ICONS.volume2 : App.ICONS.volumeX;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.classList.toggle('is-muted', !on);
  }

  function renderPrefsPopover() {
    const pop = document.getElementById('prefs-popover');
    const trigger = document.getElementById('prefs-settings-btn');
    if (!pop) return;
    if (!state.prefsMenuOpen) {
      pop.classList.add('hidden');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
      return;
    }
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    const p = state.prefs;
    pop.classList.remove('hidden');
    pop.innerHTML = `
      <div class="popover-section">
        <div class="popover-label">外观主题</div>
        <div class="popover-pills">
          ${[
            { k: 'system', lbl: '跟随系统' },
            { k: 'light', lbl: '冷白' },
            { k: 'dark', lbl: '深空黑' }
          ]
            .map((x) => `<button type="button" class="popover-pill${p.theme === x.k ? ' active' : ''}" data-pref-theme="${x.k}">${x.lbl}</button>`)
            .join('')}
        </div>
      </div>
      <div class="popover-section">
        <div class="popover-label">默认背诵遮罩档位</div>
        <div class="popover-pills">
          ${[
            { k: 0, lbl: '全显' },
            { k: 1, lbl: '挖空' },
            { k: 2, lbl: '盲背' }
          ]
            .map((x) => `<button type="button" class="popover-pill${Number(p.defaultMaskLevel) === x.k ? ' active' : ''}" data-pref-mask="${x.k}">${x.lbl}</button>`)
            .join('')}
        </div>
      </div>
      <div class="popover-section">
        <div class="popover-label">中文朗读语速</div>
        <div class="popover-pills">
          ${[0.9, 1.05, 1.25]
            .map((rt) => `<button type="button" class="popover-pill${Math.abs(p.ttsRate - rt) < 0.05 ? ' active' : ''}" data-pref-rate="${rt}">${rt}×</button>`)
            .join('')}
        </div>
      </div>
      <div class="popover-section">
        <div class="popover-toggle-list">
          <label class="popover-toggle"><span>标记后自动切下一张</span><input type="checkbox" id="pref-auto-next"${p.autoNext ? ' checked' : ''}></label>
          <label class="popover-toggle"><span>测验答对自动跳题</span><input type="checkbox" id="pref-quiz-auto"${p.quizAutoNext ? ' checked' : ''}></label>
          <label class="popover-toggle"><span>微音效与触感反馈</span><input type="checkbox" id="pref-sfx"${p.soundEffects !== false ? ' checked' : ''}></label>
        </div>
      </div>
    `;
  }

  function updateNavActive() {
    document.querySelectorAll('.bottom-nav .nav-btn').forEach((btn) => {
      const isAct = btn.dataset.tab === state.tab;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-current', isAct ? 'page' : 'false');
    });
  }

  // ---------- Main Render ----------
  function render() {
    const main = document.getElementById('app-main');
    if (!main) return;
    if (!state.loaded) {
      if (state.loadError) {
        main.innerHTML = `<div class="empty-box" role="alert">${App.escapeHtml(state.loadError)}<div style="margin-top:12px;"><button type="button" class="btn-ghost btn-sm" id="retry-load-btn">重新加载</button></div></div>`;
      }
      return;
    }

    updateNavActive();
    updateThemeButton();
    updateSoundButton();
    App.updateHeaderProgress();

    let html = '';
    if (state.tab === 'flashcard') html = App.renderFlashcardView();
    else if (state.tab === 'recite') html = App.renderReciteView();
    else if (state.tab === 'practice') html = App.renderPracticeHubView();
    else if (state.tab === 'atlas') html = App.renderAtlasView();
    else if (state.tab === 'progress') html = App.renderProgressView();

    const switched = lastRenderedTab !== state.tab;
    main.innerHTML = html;
    if (switched) {
      main.classList.remove('view-enter');
      void main.offsetWidth;
      main.classList.add('view-enter');
      lastRenderedTab = state.tab;
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    if (state.tab === 'flashcard') {
      App.attachFlashcardSwipe();
    }
    App.renderModals();
  }

  // ---------- Import Helpers ----------
  function clearSyncHash() {
    try {
      if (window.location.hash && window.location.hash.toLowerCase().includes('#comm-sync=')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch {
      // Ignore
    }
  }

  function parseTextToPreview(rawText) {
    state.importError = '';
    state.importSuccess = '';
    try {
      const decoded = App.decodeProgressString(rawText);
      state.importPreview = App.buildImportPreview(decoded);
    } catch (err) {
      state.importPreview = null;
      state.importError = err && err.message ? err.message : '解析失败';
    }
    render();
  }

  function readFileToPreview(file) {
    if (!file) return;
    state.importFileMeta = { name: file.name, size: file.size };
    const reader = new FileReader();
    reader.onload = () => {
      state.importDraft = String(reader.result || '');
      parseTextToPreview(state.importDraft);
    };
    reader.onerror = () => {
      state.importError = '读取文件失败，请重试';
      render();
    };
    reader.readAsText(file, 'utf-8');
  }

  async function copyToClipboard(text, btn, okMsg) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      if (btn) App.flashButtonDone(btn, '已复制');
      App.showToast(okMsg);
    } catch {
      App.showToast('复制失败，请展开同步码手动复制');
    }
  }

  function applyImportedAndRefresh(decoded, mode) {
    App.applyImportedProgress(decoded, mode);
    state.importPreview = null;
    state.pendingSyncModal = null;
    state.importError = '';
    state.importSuccess = mode === 'overwrite' ? '已覆盖同步进度' : '已成功合并学习进度';
    clearSyncHash();
    App.playSfx('complete');
    App.showToast(state.importSuccess);
    render();
  }

  function switchTab(nextTab) {
    if (!['flashcard', 'recite', 'practice', 'atlas', 'progress'].includes(nextTab)) return;
    if (nextTab === state.tab) return;
    App.clearFlashcardTimers();
    App.clearPracticeTimers();
    App.stopSpeaking();
    state.prefsMenuOpen = false;
    renderPrefsPopover();
    state.tab = nextTab;
    render();
  }

  // ---------- Event Wiring ----------
  function bindEvents() {
    // Bottom dock
    document.querySelectorAll('.bottom-nav .nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchTab(btn.dataset.tab);
      });
    });

    // Header buttons
    const soundBtn = document.getElementById('sound-toggle-btn');
    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        state.prefs.soundEffects = !state.prefs.soundEffects;
        App.savePrefs();
        updateSoundButton();
        if (state.prefs.soundEffects) App.playSfx('tick');
        App.showToast(state.prefs.soundEffects ? '已开启微音效' : '已静音');
      });
    }

    const prefsBtn = document.getElementById('prefs-settings-btn');
    if (prefsBtn) {
      prefsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.prefsMenuOpen = !state.prefsMenuOpen;
        renderPrefsPopover();
      });
    }

    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        App.toggleTheme();
        updateThemeButton();
        if (state.prefsMenuOpen) renderPrefsPopover();
      });
    }

    const popover = document.getElementById('prefs-popover');
    if (popover) {
      popover.addEventListener('click', (e) => {
        const themePill = e.target.closest('[data-pref-theme]');
        if (themePill) {
          state.prefs.theme = themePill.dataset.prefTheme;
          App.savePrefs();
          App.applyTheme();
          updateThemeButton();
          renderPrefsPopover();
          return;
        }
        const maskPill = e.target.closest('[data-pref-mask]');
        if (maskPill) {
          state.prefs.defaultMaskLevel = Number(maskPill.dataset.prefMask);
          state.recite.maskLevel = state.prefs.defaultMaskLevel;
          App.savePrefs();
          App.saveReciteState();
          renderPrefsPopover();
          if (state.tab === 'recite') render();
          return;
        }
        const ratePill = e.target.closest('[data-pref-rate]');
        if (ratePill) {
          state.prefs.ttsRate = Number(ratePill.dataset.prefRate);
          App.savePrefs();
          renderPrefsPopover();
          App.showToast(`朗读语速已设为 ${state.prefs.ttsRate}×`);
        }
      });
      popover.addEventListener('change', (e) => {
        if (e.target.id === 'pref-auto-next') {
          state.prefs.autoNext = e.target.checked;
          App.savePrefs();
        } else if (e.target.id === 'pref-quiz-auto') {
          state.prefs.quizAutoNext = e.target.checked;
          App.savePrefs();
        } else if (e.target.id === 'pref-sfx') {
          state.prefs.soundEffects = e.target.checked;
          App.savePrefs();
          updateSoundButton();
        }
      });
    }

    document.addEventListener('click', (e) => {
      if (state.prefsMenuOpen && !e.target.closest('#prefs-popover') && !e.target.closest('#prefs-settings-btn')) {
        state.prefsMenuOpen = false;
        renderPrefsPopover();
      }
    });

    // Global modal clicks
    const modalRoot = document.getElementById('sync-modal-root');
    if (modalRoot) {
      modalRoot.addEventListener('click', (e) => {
        if (e.target.closest('#sync-modal-merge-btn') && state.pendingSyncModal) {
          applyImportedAndRefresh(state.pendingSyncModal.decoded, 'merge');
        } else if (e.target.closest('#sync-modal-overwrite-btn') && state.pendingSyncModal) {
          applyImportedAndRefresh(state.pendingSyncModal.decoded, 'overwrite');
        } else if (e.target.closest('#sync-modal-x-btn') || e.target.closest('#sync-modal-close-btn') || e.target.id === 'sync-modal-backdrop') {
          state.pendingSyncModal = null;
          clearSyncHash();
          App.renderModals();
        } else if (e.target.closest('#reset-modal-confirm-btn')) {
          App.resetAllProgress();
          state.pendingResetModal = false;
          App.rebuildFlashcardDeck(false);
          App.rebuildReciteOrder();
          App.rebuildMcqPool(false);
          App.rebuildMatchPool();
          App.rebuildEssayPool();
          App.showToast('已重置全部学习进度');
          render();
        } else if (e.target.closest('#reset-modal-cancel-btn') || e.target.closest('#reset-modal-cancel-btn-2') || e.target.id === 'reset-modal-backdrop') {
          state.pendingResetModal = false;
          App.renderModals();
        }
      });
    }

    // Delegated main click handler
    const main = document.getElementById('app-main');
    if (!main) return;

    main.addEventListener('click', (e) => {
      const target = e.target;

      if (target.closest('#retry-load-btn')) {
        bootstrap();
        return;
      }

      // 1. Speech Synthesis trigger
      const speakBtn = target.closest('[data-speak-topic]');
      if (speakBtn) {
        e.stopPropagation();
        const topic = state.topicMap.get(speakBtn.dataset.speakTopic);
        if (topic) App.speakChinese(App.buildTopicSpeechText(topic), speakBtn);
        return;
      }

      // 2. Cycle S -> A -> B tier badge (in-place update!)
      const cycleBtn = target.closest('[data-cycle-tier]');
      if (cycleBtn) {
        e.stopPropagation();
        const tid = cycleBtn.dataset.cycleTier;
        const next = App.cycleTopicTier(tid);
        if (next) {
          const meta = App.TIER_META[next];
          cycleBtn.className = `tier-badge ${meta.cls}`;
          cycleBtn.textContent = meta.short;
          App.playSfx('tick');
          App.showToast(`已调整为「${meta.label}」`);
        }
        return;
      }

      // 3. Direct jump to recite / flashcard topic
      const jumpRecite = target.closest('[data-jump-recite-topic]');
      if (jumpRecite) {
        e.stopPropagation();
        App.jumpToReciteTopic(jumpRecite.dataset.jumpReciteTopic);
        return;
      }
      const jumpFc = target.closest('[data-jump-fc-topic]');
      if (jumpFc) {
        e.stopPropagation();
        const tid = jumpFc.dataset.jumpFcTopic;
        const topic = state.topicMap.get(tid);
        if (topic) {
          state.flashcard.chapter = topic.chapterId;
          state.flashcard.tier = 'all';
          state.flashcard.mastery = 'all';
          App.rebuildFlashcardDeck(false);
          const idx = state.flashcard.order.indexOf(tid);
          if (idx >= 0) state.flashcard.index = idx;
          state.flashcard.flipped = false;
          App.saveFlashcardState();
          state.tab = 'flashcard';
          render();
        }
        return;
      }

      // 4. Interactive cloze blank (in-place toggle)
      const clozeBtn = target.closest('.cloze-blank');
      if (clozeBtn) {
        e.stopPropagation();
        const cid = clozeBtn.dataset.clozeId;
        const next = !clozeBtn.classList.contains('is-revealed');
        clozeBtn.classList.toggle('is-revealed', next);
        clozeBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
        if (next) state.recite.revealedCloze[cid] = true;
        else delete state.recite.revealedCloze[cid];
        App.playSfx('tick');
        return;
      }

      // 5. Blind recite point item (in-place toggle)
      const blindItem = target.closest('[data-blind-pt]');
      if (blindItem) {
        const key = blindItem.dataset.blindPt;
        const next = !blindItem.classList.contains('is-blind-revealed');
        blindItem.classList.toggle('is-blind-revealed', next);
        blindItem.setAttribute('aria-expanded', next ? 'true' : 'false');
        if (next) state.recite.revealedPoints[key] = true;
        else delete state.recite.revealedPoints[key];
        App.playSfx('tick');
        return;
      }

      // 6. Flashcard Controls
      const fcCh = target.closest('[data-fc-chapter]');
      if (fcCh) {
        state.flashcard.chapter = fcCh.dataset.fcChapter;
        App.rebuildFlashcardDeck(false);
        render();
        return;
      }
      if (target.closest('#fc-toggle-filters-btn')) {
        state.flashcard.filtersExpanded = !state.flashcard.filtersExpanded;
        const drawer = document.getElementById('fc-filter-drawer');
        const btn = document.getElementById('fc-toggle-filters-btn');
        if (drawer) drawer.classList.toggle('is-open', state.flashcard.filtersExpanded);
        if (btn) btn.setAttribute('aria-expanded', state.flashcard.filtersExpanded ? 'true' : 'false');
        return;
      }
      if (target.closest('#fc-smart-toggle-btn')) {
        state.flashcard.smartMode = !state.flashcard.smartMode;
        App.rebuildFlashcardDeck(true);
        App.showToast(state.flashcard.smartMode ? '已开启智能排序（优先未熟与 S 级）' : '已恢复章节顺序');
        render();
        return;
      }
      if (target.closest('#fc-shuffle-btn')) {
        App.shuffleFlashcardDeck();
        return;
      }
      const fcRate = target.closest('[data-fc-rate]');
      if (fcRate) {
        App.rateFlashcard(fcRate.dataset.fcRate);
        return;
      }
      if (target.closest('#fc-prev-btn')) {
        App.prevFlashcard();
        return;
      }
      if (target.closest('#fc-next-btn')) {
        App.nextFlashcard();
        return;
      }
      if (target.closest('#fc-undo-btn')) {
        App.undoLastFlashcardRating();
        return;
      }
      if (target.closest('#fc-retry-weak-btn')) {
        App.restartFlashcardWeakRound();
        return;
      }
      if (target.closest('#fc-restart-round-btn')) {
        state.flashcard.sessionRated = { known: 0, fuzzy: 0, unknown: 0 };
        state.flashcard.sessionWeakIds = [];
        App.rebuildFlashcardDeck(false);
        render();
        return;
      }
      if (target.closest('#fc-reset-filters-btn')) {
        state.flashcard.chapter = 'all';
        state.flashcard.tier = 'all';
        state.flashcard.mastery = 'all';
        App.rebuildFlashcardDeck(false);
        render();
        return;
      }

      // 7. Recite Controls
      const rTier = target.closest('[data-recite-tier]');
      if (rTier) {
        state.recite.tier = rTier.dataset.reciteTier;
        App.rebuildReciteOrder();
        render();
        return;
      }
      const rMask = target.closest('[data-recite-mask]');
      if (rMask) {
        state.recite.maskLevel = Number(rMask.dataset.reciteMask);
        state.recite.allRevealed = false;
        App.saveReciteState();
        render();
        return;
      }
      if (target.closest('#recite-reveal-all-btn')) {
        state.recite.allRevealed = !state.recite.allRevealed;
        if (!state.recite.allRevealed) {
          state.recite.revealedCloze = {};
          state.recite.revealedPoints = {};
        }
        render();
        return;
      }
      const diagToggle = target.closest('[data-recite-toggle-diagram]');
      if (diagToggle) {
        const tid = diagToggle.dataset.reciteToggleDiagram;
        const next = !state.recite.diagramRevealed[tid];
        if (next) state.recite.diagramRevealed[tid] = true;
        else delete state.recite.diagramRevealed[tid];
        render();
        return;
      }
      if (target.closest('#recite-prev-btn')) {
        if (state.recite.index > 0) {
          state.recite.index -= 1;
          state.recite.allRevealed = false;
          App.saveReciteState();
          render();
        }
        return;
      }
      if (target.closest('#recite-next-btn')) {
        if (state.recite.index < state.recite.order.length - 1) {
          state.recite.index += 1;
          state.recite.allRevealed = false;
          App.saveReciteState();
          render();
        }
        return;
      }
      const rRate = target.closest('[data-recite-rate]');
      if (rRate) {
        App.rateCurrentRecite(rRate.dataset.reciteRate);
        return;
      }

      // 8. Practice Sub-tabs & Modes
      const pSub = target.closest('[data-practice-sub]');
      if (pSub) {
        App.clearPracticeTimers();
        state.practiceSubTab = pSub.dataset.practiceSub;
        render();
        return;
      }
      const mcqOpt = target.closest('[data-mcq-opt]');
      if (mcqOpt) {
        App.answerMcqOption(Number(mcqOpt.dataset.mcqOpt));
        return;
      }
      if (target.closest('#mcq-next-btn')) {
        App.nextMcqQuestion();
        return;
      }
      if (target.closest('#mcq-wrong-toggle-btn')) {
        state.mcq.wrongOnly = !state.mcq.wrongOnly;
        App.rebuildMcqPool(state.mcq.wrongOnly);
        render();
        return;
      }
      if (target.closest('#mcq-retry-wrong-btn')) {
        state.mcq.pool = App.cryptoShuffle(state.mcq.sessionWrongIds.slice());
        state.mcq.index = 0;
        state.mcq.selectedIndex = null;
        state.mcq.lastFeedback = '';
        state.mcq.sessionTotal = state.mcq.pool.length;
        state.mcq.sessionCorrect = 0;
        state.mcq.sessionWrongIds = [];
        state.mcq.roundDone = false;
        render();
        return;
      }
      if (target.closest('#mcq-restart-btn')) {
        App.rebuildMcqPool(state.mcq.wrongOnly);
        render();
        return;
      }

      const mDir = target.closest('[data-match-dir]');
      if (mDir) {
        state.match.direction = mDir.dataset.matchDir;
        App.rebuildMatchPool();
        render();
        return;
      }
      const mOpt = target.closest('[data-match-opt]');
      if (mOpt) {
        App.answerMatchOption(Number(mOpt.dataset.matchOpt));
        return;
      }
      if (target.closest('#match-next-btn')) {
        App.nextMatchQuestion();
        return;
      }
      if (target.closest('#match-restart-btn') || target.closest('#match-restart-top-btn')) {
        App.rebuildMatchPool();
        render();
        return;
      }

      const eMode = target.closest('[data-essay-mode]');
      if (eMode) {
        state.essay.mode = eMode.dataset.essayMode;
        App.rebuildEssayPool();
        render();
        return;
      }
      if (target.closest('#essay-reshuffle-btn')) {
        App.rebuildEssayPool();
        render();
        return;
      }
      if (target.closest('#essay-reveal-btn')) {
        state.essay.revealed = true;
        render();
        return;
      }
      const eSubmit = target.closest('[data-essay-submit]');
      if (eSubmit) {
        App.submitEssaySelfScore(eSubmit.dataset.essaySubmit);
        return;
      }
      if (target.closest('#essay-prev-btn')) {
        if (state.essay.index > 0) {
          state.essay.index -= 1;
          state.essay.revealed = false;
          render();
        }
        return;
      }
      if (target.closest('#essay-next-btn')) {
        if (state.essay.index < state.essay.pool.length - 1) {
          state.essay.index += 1;
          state.essay.revealed = false;
          render();
        }
        return;
      }

      // 9. Atlas Controls
      const atlasCh = target.closest('[data-atlas-chapter]');
      if (atlasCh) {
        state.atlas.chapter = atlasCh.dataset.atlasChapter;
        if (state.atlas.chapter !== 'all') state.atlas.expandedChapters[state.atlas.chapter] = true;
        render();
        return;
      }
      const atlasTier = target.closest('[data-atlas-tier]');
      if (atlasTier) {
        state.atlas.tier = atlasTier.dataset.atlasTier;
        document.querySelectorAll('[data-atlas-tier]').forEach((b) => b.classList.toggle('active', b.dataset.atlasTier === state.atlas.tier));
        App.updateAtlasResultsOnly();
        return;
      }
      const toggleCh = target.closest('[data-atlas-toggle-ch]');
      if (toggleCh) {
        const cid = toggleCh.dataset.atlasToggleCh;
        state.atlas.expandedChapters[cid] = !state.atlas.expandedChapters[cid];
        App.updateAtlasResultsOnly();
        return;
      }
      const toggleTopic = target.closest('[data-atlas-toggle-topic]');
      if (toggleTopic) {
        const tid = toggleTopic.dataset.atlasToggleTopic;
        state.atlas.expandedTopics[tid] = !state.atlas.expandedTopics[tid];
        App.updateAtlasResultsOnly();
        return;
      }
      const setTierBtn = target.closest('[data-set-tier]');
      if (setTierBtn) {
        const [tid, tier] = setTierBtn.dataset.setTier.split(':');
        App.setTierOverride(tid, tier);
        App.patchAtlasTopicTier(tid, tier);
        App.playSfx('tick');
        App.showToast(`已设为 ${App.TIER_META[tier].label}`);
        return;
      }
      if (target.closest('#atlas-clear-search')) {
        state.atlas.search = '';
        const inp = document.getElementById('atlas-search-input');
        if (inp) {
          inp.value = '';
          inp.focus();
        }
        target.closest('#atlas-clear-search').classList.add('hidden');
        App.updateAtlasResultsOnly();
        return;
      }

      // 10. Progress & Sync Controls
      const jumpChFc = target.closest('[data-jump-ch-fc]');
      if (jumpChFc) {
        state.flashcard.chapter = jumpChFc.dataset.jumpChFc;
        state.flashcard.tier = 'all';
        state.flashcard.mastery = 'all';
        App.rebuildFlashcardDeck(false);
        state.tab = 'flashcard';
        render();
        return;
      }
      const jumpChRecite = target.closest('[data-jump-ch-recite]');
      if (jumpChRecite) {
        state.recite.chapter = jumpChRecite.dataset.jumpChRecite;
        state.recite.tier = 'all';
        App.rebuildReciteOrder();
        state.tab = 'recite';
        render();
        return;
      }
      const progSub = target.closest('[data-progress-sub]');
      if (progSub) {
        state.progressSubTab = progSub.dataset.progressSub;
        state.importError = '';
        state.importSuccess = '';
        render();
        return;
      }
      if (target.closest('#copy-sync-link-btn')) {
        copyToClipboard(App.buildSyncUrl(), target.closest('#copy-sync-link-btn'), '已复制一键同步链接');
        return;
      }
      if (target.closest('#copy-export-btn')) {
        copyToClipboard(App.encodeProgressString(), target.closest('#copy-export-btn'), '已复制 COMM1 同步码');
        return;
      }
      if (target.closest('#download-json-btn')) {
        App.exportProgressJsonFile();
        App.showToast('已开始下载 JSON 备份');
        return;
      }
      if (target.closest('#import-dropzone')) {
        const fi = document.getElementById('import-file-input');
        if (fi) fi.click();
        return;
      }
      if (target.closest('#clear-import-file-btn')) {
        state.importFileMeta = null;
        state.importDraft = '';
        state.importPreview = null;
        state.importError = '';
        render();
        return;
      }
      if (target.closest('#paste-clipboard-btn')) {
        if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
          navigator.clipboard
            .readText()
            .then((txt) => {
              state.importDraft = txt || '';
              parseTextToPreview(state.importDraft);
            })
            .catch(() => App.showToast('无法读取剪贴板，请长按粘贴'));
        } else {
          App.showToast('当前环境不支持自动读取，请直接粘贴');
        }
        return;
      }
      if (target.closest('#parse-import-btn')) {
        parseTextToPreview(state.importDraft);
        return;
      }
      if (target.closest('#import-merge-btn')) {
        if (state.importPreview) applyImportedAndRefresh(state.importPreview.decoded, 'merge');
        else parseTextToPreview(state.importDraft);
        return;
      }
      if (target.closest('#import-overwrite-btn')) {
        if (state.importPreview) applyImportedAndRefresh(state.importPreview.decoded, 'overwrite');
        else parseTextToPreview(state.importDraft);
        return;
      }
      if (target.closest('#import-clear-preview-btn')) {
        state.importPreview = null;
        render();
        return;
      }
      if (target.closest('#open-reset-modal-btn')) {
        state.pendingResetModal = true;
        App.renderModals();
      }
    });

    // Drag & drop import
    main.addEventListener('dragover', (e) => {
      const dz = e.target.closest('#import-dropzone');
      if (!dz) return;
      e.preventDefault();
      dz.classList.add('is-dragover');
    });
    main.addEventListener('dragleave', (e) => {
      const dz = e.target.closest('#import-dropzone');
      if (dz) dz.classList.remove('is-dragover');
    });
    main.addEventListener('drop', (e) => {
      const dz = e.target.closest('#import-dropzone');
      if (!dz) return;
      e.preventDefault();
      dz.classList.remove('is-dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        readFileToPreview(e.dataTransfer.files[0]);
      }
    });

    // Change events (selects, file input, essay checkboxes)
    main.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'fc-tier-select') {
        state.flashcard.tier = t.value;
        App.rebuildFlashcardDeck(false);
        render();
      } else if (t.id === 'fc-mastery-select') {
        state.flashcard.mastery = t.value;
        App.rebuildFlashcardDeck(false);
        render();
      } else if (t.id === 'recite-chapter-select') {
        state.recite.chapter = t.value;
        App.rebuildReciteOrder();
        render();
      } else if (t.id === 'mcq-chapter-select') {
        state.mcq.chapter = t.value;
        App.rebuildMcqPool(state.mcq.wrongOnly);
        render();
      } else if (t.id === 'mcq-tier-select') {
        state.mcq.tier = t.value;
        App.rebuildMcqPool(state.mcq.wrongOnly);
        render();
      } else if (t.id === 'match-chapter-select') {
        state.match.chapter = t.value;
        App.rebuildMatchPool();
        render();
      } else if (t.id === 'essay-chapter-select') {
        state.essay.chapter = t.value;
        App.rebuildEssayPool();
        render();
      } else if (t.id === 'import-file-input' && t.files && t.files[0]) {
        readFileToPreview(t.files[0]);
      } else if (t.dataset && t.dataset.essayCheck) {
        const [qId, idxStr] = t.dataset.essayCheck.split(':');
        const idx = Number(idxStr);
        state.essay.checked[qId] = state.essay.checked[qId] || {};
        state.essay.checked[qId][idx] = t.checked;
        const lbl = t.closest('.essay-check-item');
        if (lbl) lbl.classList.toggle('is-checked', t.checked);
        // Live score update in place
        const item = state.essay.pool.find((x) => x.id === qId);
        if (item) {
          const total = Math.max(1, (item.scoringPoints || []).length);
          const hits = (item.scoringPoints || []).filter((_, i) => state.essay.checked[qId][i]).length;
          const pct = Math.round((hits / total) * 100);
          const grade = pct >= 90 ? '优秀' : pct >= 80 ? '良好' : pct >= 65 ? '中等' : pct >= 50 ? '及格' : '需强化';
          const numEl = document.getElementById('essay-checked-num');
          const pctEl = document.getElementById('essay-live-pct');
          const grdEl = document.getElementById('essay-live-grade');
          if (numEl) numEl.textContent = String(hits);
          if (pctEl) pctEl.textContent = String(pct);
          if (grdEl) grdEl.textContent = grade;
        }
      }
    });

    // IME-safe 120ms debounced search for Atlas
    let isComposing = false;
    let searchTimer = null;

    main.addEventListener('compositionstart', (e) => {
      if (e.target && e.target.id === 'atlas-search-input') isComposing = true;
    });
    main.addEventListener('compositionend', (e) => {
      if (e.target && e.target.id === 'atlas-search-input') {
        isComposing = false;
        clearTimeout(searchTimer);
        state.atlas.search = e.target.value;
        const clr = document.getElementById('atlas-clear-search');
        if (clr) clr.classList.toggle('hidden', !state.atlas.search);
        App.updateAtlasResultsOnly();
      }
    });
    main.addEventListener('input', (e) => {
      const t = e.target;
      if (t.id === 'atlas-search-input') {
        if (e.isComposing || isComposing) return;
        state.atlas.search = t.value;
        const clr = document.getElementById('atlas-clear-search');
        if (clr) clr.classList.toggle('hidden', !state.atlas.search);
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => App.updateAtlasResultsOnly(), 120);
      } else if (t.id === 'import-textarea') {
        state.importDraft = t.value;
      }
    });

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (state.pendingSyncModal || state.pendingResetModal) {
        if (e.key === 'Escape') {
          state.pendingSyncModal = null;
          state.pendingResetModal = false;
          clearSyncHash();
          App.renderModals();
        }
        return;
      }
      if (e.key === 'Escape' && state.prefsMenuOpen) {
        state.prefsMenuOpen = false;
        renderPrefsPopover();
        return;
      }
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) {
        return;
      }

      if ((e.key === 'Enter' || e.code === 'Space') && e.target) {
        if (e.target.id === 'import-dropzone') {
          e.preventDefault();
          const fi = document.getElementById('import-file-input');
          if (fi) fi.click();
          return;
        }
        const blindTarget = e.target.closest && e.target.closest('[data-blind-pt]');
        if (blindTarget) {
          e.preventDefault();
          blindTarget.click();
          return;
        }
      }

      if (state.tab === 'flashcard' && state.flashcard.order.length > 0 && !state.flashcard.roundDone) {
        if (e.code === 'Space') {
          e.preventDefault();
          App.toggleFlashcardFlip();
        } else if (e.key === '1' || e.key === 'ArrowLeft') {
          e.preventDefault();
          App.rateFlashcard('unknown');
        } else if (e.key === '2' || e.key === 'ArrowUp') {
          e.preventDefault();
          App.rateFlashcard('fuzzy');
        } else if (e.key === '3' || e.key === 'ArrowRight') {
          e.preventDefault();
          App.rateFlashcard('known');
        } else if (e.key === 's' || e.key === 'S') {
          e.preventDefault();
          const t = state.topicMap.get(state.flashcard.order[state.flashcard.index]);
          if (t) App.speakChinese(App.buildTopicSpeechText(t), document.querySelector('#fc-card [data-speak-topic]'));
        } else if (e.key === 'z' || e.key === 'Z') {
          e.preventDefault();
          App.undoLastFlashcardRating();
        }
      }
    });
  }

  // ---------- PWA & Offline Badge ----------
  function setupPWA() {
    const badge = document.getElementById('offline-badge');
    const syncOnline = () => {
      if (badge) badge.classList.toggle('hidden', navigator.onLine !== false);
    };
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    syncOnline();

    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  // ---------- Bootstrap ----------
  let eventsBound = false;
  async function bootstrap() {
    App.loadPrefs();
    App.applyTheme();
    App.loadProgress();
    if (!eventsBound) {
      bindEvents();
      setupPWA();
      eventsBound = true;
    }

    try {
      await App.loadAllData();
      App.restoreFlashcardState();
      if (!state.flashcard.order.length) App.rebuildFlashcardDeck(false);
      App.restoreReciteState();
      App.rebuildReciteOrder();
      App.rebuildMcqPool(false);
      App.rebuildMatchPool();
      App.rebuildEssayPool();
      if (state.chapters[0]) {
        state.atlas.expandedChapters[state.chapters[0].id] = true;
      }
      App.checkIncomingSyncHash();
      render();
    } catch (err) {
      state.loadError = err && err.message ? err.message : '考点数据加载失败，请确认 ./data/*.json 已就绪。';
      render();
    }
  }

  App.render = render;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
