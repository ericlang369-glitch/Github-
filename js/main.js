/* =========================================================
   Vocab App v4 — Main Controller, Event Wiring & Bootstrap
   Classic static script loaded last after core, views-study, views-hub
   ========================================================= */
(function () {
  'use strict';

  const App = (window.VocabApp = window.VocabApp || {});

  let lastRenderedTab = null;
  let isApplyingImport = false;

  // ---------- Header Theme & Audio Popover ----------
  function updateThemeButton() {
    const btn = document.getElementById('theme-toggle-btn');
    if (!btn || !App.ICONS) return;
    const isDark = document.documentElement.dataset.theme === 'dark';
    btn.innerHTML = isDark ? App.ICONS.sun : App.ICONS.moon;
    const label = isDark ? '切换到浅色模式' : '切换到深色模式';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
  }

  function updateSoundButton() {
    const btn = document.getElementById('sound-toggle-btn');
    if (!btn || !App.ICONS) return;
    const enabled = !(App.state.prefs && App.state.prefs.soundEffects === false);
    btn.innerHTML = enabled ? App.ICONS.volume2 : App.ICONS.volumeX;
    btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    btn.setAttribute('aria-label', enabled ? '微音效已开启（点击静音）' : '微音效已静音（点击开启）');
    btn.setAttribute('title', enabled ? '静音微音效' : '开启微音效');
    btn.classList.toggle('is-muted', !enabled);
  }

  function renderAudioPopover() {
    const { state } = App;
    const popover = document.getElementById('audio-popover');
    const trigger = document.getElementById('audio-settings-btn');
    if (!popover) return;

    const isOpen = Boolean(state.audioMenuOpen);
    popover.classList.toggle('hidden', !isOpen);
    if (trigger) {
      trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      trigger.classList.toggle('active', isOpen);
    }

    if (!isOpen) return;

    const prefs = state.prefs || {
      accent: 'en-US',
      rate: 1.0,
      autoSpeak: false,
      soundEffects: true,
      quizAutoNext: true
    };
    const rate = Number(prefs.rate) || 1.0;

    popover.innerHTML = `
      <div class="popover-section">
        <div class="popover-label">发音口音（真人词典优先）</div>
        <div class="popover-pills">
          <button type="button" class="popover-pill ${prefs.accent === 'en-US' ? 'active' : ''}" data-pref-accent="en-US">美音 US</button>
          <button type="button" class="popover-pill ${prefs.accent === 'en-GB' ? 'active' : ''}" data-pref-accent="en-GB">英音 UK</button>
        </div>
      </div>
      <div class="popover-section">
        <div class="popover-label">朗读语速</div>
        <div class="popover-pills">
          <button type="button" class="popover-pill ${Math.abs(rate - 0.75) < 0.01 ? 'active' : ''}" data-pref-rate="0.75">0.75x</button>
          <button type="button" class="popover-pill ${Math.abs(rate - 1.0) < 0.01 ? 'active' : ''}" data-pref-rate="1">1.0x</button>
          <button type="button" class="popover-pill ${Math.abs(rate - 1.2) < 0.01 ? 'active' : ''}" data-pref-rate="1.2">1.2x</button>
        </div>
      </div>
      <div class="popover-section popover-toggle-list">
        <label class="popover-toggle" for="pref-autospeak-checkbox">
          <span>翻面时自动朗读</span>
          <input type="checkbox" id="pref-autospeak-checkbox" ${prefs.autoSpeak ? 'checked' : ''}>
        </label>
        <label class="popover-toggle" for="pref-sfx-checkbox">
          <span>微音效与触感反馈</span>
          <input type="checkbox" id="pref-sfx-checkbox" ${prefs.soundEffects !== false ? 'checked' : ''}>
        </label>
        <label class="popover-toggle" for="pref-quiz-autonext-checkbox">
          <span>答对自动切下一题</span>
          <input type="checkbox" id="pref-quiz-autonext-checkbox" ${prefs.quizAutoNext !== false ? 'checked' : ''}>
        </label>
      </div>
    `;
  }

  // ---------- Main Render ----------
  function render(options) {
    const { state } = App;
    const main = document.getElementById('app-main');
    if (!main) return;

    const opts = options && typeof options === 'object' ? options : {};
    const isTabSwitch =
      Boolean(opts.animate) || (lastRenderedTab !== null && lastRenderedTab !== state.tab);
    lastRenderedTab = state.tab;

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === state.tab);
    });

    updateThemeButton();
    updateSoundButton();
    renderAudioPopover();

    if (state.tab === 'flashcard') {
      main.innerHTML = App.renderFlashcardView();
      App.attachFlashcardSwipe();
    } else if (state.tab === 'practice') {
      main.innerHTML = App.renderPracticeHubView();
    } else if (state.tab === 'sentence') {
      main.innerHTML = App.renderSentenceView();
    } else if (state.tab === 'browse') {
      main.innerHTML = App.renderBrowseView();
    } else if (state.tab === 'progress') {
      main.innerHTML = App.renderProgressView();
    } else {
      state.tab = 'flashcard';
      lastRenderedTab = 'flashcard';
      main.innerHTML = App.renderFlashcardView();
      App.attachFlashcardSwipe();
    }

    if (isTabSwitch) {
      main.classList.remove('view-enter');
      void main.offsetWidth;
      main.classList.add('view-enter');
    } else {
      main.classList.remove('view-enter');
    }

    if (typeof App.renderSyncModal === 'function') {
      App.renderSyncModal();
    }
  }

  // ---------- Progress Preview & Import Helpers ----------
  function buildPreviewSafe(decoded) {
    if (typeof App.buildImportPreview === 'function') {
      return App.buildImportPreview(decoded);
    }
    const imported = (decoded && decoded.imported) || {};
    let known = 0;
    let fuzzy = 0;
    let unknown = 0;
    for (const st of Object.values(imported)) {
      if (st === 'known') known++;
      else if (st === 'fuzzy') fuzzy++;
      else if (st === 'unknown') unknown++;
    }
    const currentKnown = App.state.data.words.filter(
      (w) => App.getWordMastery(w.id) === 'known'
    ).length;
    return {
      decoded,
      counts: {
        known,
        fuzzy,
        unknown,
        totalWords: known + fuzzy + unknown,
        sentenceEdits: (decoded && decoded.editsCount) || 0,
        sentenceMastery: (decoded && decoded.smCount) || 0,
        days: Object.keys((decoded && decoded.importedDailyLog) || {}).length
      },
      mergeDiff: {
        currentKnown,
        afterMergeKnown: Math.max(currentKnown, known),
        addedKnown: Math.max(0, known - currentKnown),
        upgradedWords: 0,
        addedEdits: (decoded && decoded.editsCount) || 0
      },
      overwriteDiff: {
        currentKnown,
        afterOverwriteKnown: known
      }
    };
  }

  function parseTextToPreview(rawText, opts) {
    const { state } = App;
    const options = opts && typeof opts === 'object' ? opts : {};
    state.importDraft = String(rawText || '');
    try {
      const decoded = App.decodeProgressString(state.importDraft);
      state.importPreview = buildPreviewSafe(decoded);
      state.importError = '';
      state.importSuccess = '';
      render();
      if (options.showToastOnSuccess) {
        App.showToast('已识别备份进度，请确认导入方式');
      }
      return true;
    } catch (err) {
      state.importPreview = null;
      state.importSuccess = '';
      state.importError = err && err.message ? err.message : '导入失败，请检查文本或文件格式';
      render();
      return false;
    }
  }

  function readFileToPreview(file) {
    const { state } = App;
    if (!file) return;
    state.importFileMeta = {
      name: file.name || '备份文件',
      size: Number(file.size) || 0
    };
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      parseTextToPreview(text, { showToastOnSuccess: true });
    };
    reader.onerror = () => {
      state.importPreview = null;
      state.importSuccess = '';
      state.importError = '读取文件失败，请重试或改为粘贴文本导入。';
      render();
    };
    reader.readAsText(file, 'utf-8');
  }

  function applyDecodedWithSpinner(decoded, mode, triggerBtn, opts) {
    const { state } = App;
    if (isApplyingImport) return;
    isApplyingImport = true;

    const options = opts && typeof opts === 'object' ? opts : {};
    const finish = () => {
      try {
        const summary = App.applyImportedProgress(decoded, mode);
        App.rebuildFlashcardDeck();
        App.rebuildQuizPool();
        App.rebuildSpellPool();
        App.rebuildSentencePool();
        App.updateHeaderProgress();

        state.importPreview = null;
        state.importDraft = '';
        state.importFileMeta = null;
        state.importError = '';
        state.importSuccess =
          summary || (mode === 'merge' ? '已合并导入学习进度。' : '已覆盖导入学习进度。');
        if (options.fromModal) {
          state.pendingSyncModal = null;
        }
        isApplyingImport = false;
        render();
        App.showToast(mode === 'merge' ? '进度已合并导入' : '进度已覆盖导入');
      } catch (err) {
        isApplyingImport = false;
        state.importSuccess = '';
        state.importError = err && err.message ? err.message : '导入失败，请重试';
        if (options.fromModal) {
          state.pendingSyncModal = null;
        }
        render();
        App.showToast(state.importError);
      }
    };

    if (triggerBtn) {
      triggerBtn.disabled = true;
      const spinnerHtml =
        typeof App.renderBarsSpinner === 'function' ? App.renderBarsSpinner(15) : '';
      triggerBtn.innerHTML = `${spinnerHtml} 导入中...`;
      setTimeout(finish, 120);
    } else {
      finish();
    }
  }

  function handleImportAction(mode, triggerBtn) {
    const { state } = App;
    if (state.importPreview && state.importPreview.decoded) {
      applyDecodedWithSpinner(state.importPreview.decoded, mode, triggerBtn, { fromModal: false });
      return;
    }

    const ta = document.getElementById('import-textarea');
    const rawText = ta ? ta.value : state.importDraft;
    state.importDraft = String(rawText || '');
    try {
      const decoded = App.decodeProgressString(state.importDraft);
      applyDecodedWithSpinner(decoded, mode, triggerBtn, { fromModal: false });
    } catch (err) {
      state.importPreview = null;
      state.importSuccess = '';
      state.importError = err && err.message ? err.message : '导入失败，请检查文本或文件格式';
      render();
    }
  }

  function closeSyncModal() {
    if (!App.state.pendingSyncModal) return;
    App.state.pendingSyncModal = null;
    if (typeof App.renderSyncModal === 'function') {
      App.renderSyncModal();
    }
  }

  // ---------- Event Wiring ----------
  function bindEvents() {
    const { state } = App;

    // Header: quick SFX mute toggle
    const soundBtn = document.getElementById('sound-toggle-btn');
    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        state.prefs.soundEffects = state.prefs.soundEffects === false;
        App.savePrefs();
        updateSoundButton();
        if (state.prefs.soundEffects && typeof App.playSfx === 'function') {
          App.playSfx('tick');
        }
        renderAudioPopover();
        App.showToast(state.prefs.soundEffects ? '已开启微音效与触感' : '已静音微音效');
      });
    }

    // Header: theme toggle
    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        App.toggleTheme();
        updateThemeButton();
        const isDark = document.documentElement.dataset.theme === 'dark';
        App.showToast(isDark ? '已切换为深色模式' : '已切换为浅色模式');
      });
    }

    // Header: audio popover trigger
    const audioBtn = document.getElementById('audio-settings-btn');
    if (audioBtn) {
      audioBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.audioMenuOpen = !state.audioMenuOpen;
        renderAudioPopover();
      });
    }

    // Header: audio popover controls
    const audioPopover = document.getElementById('audio-popover');
    if (audioPopover) {
      audioPopover.addEventListener('click', (e) => {
        e.stopPropagation();
        const accentBtn = e.target.closest('[data-pref-accent]');
        if (accentBtn) {
          state.prefs.accent = accentBtn.dataset.prefAccent;
          App.savePrefs();
          renderAudioPopover();
          App.showToast(state.prefs.accent === 'en-GB' ? '已切换为英音 (UK)' : '已切换为美音 (US)');
          return;
        }
        const rateBtn = e.target.closest('[data-pref-rate]');
        if (rateBtn) {
          const val = Number(rateBtn.dataset.prefRate);
          if (!Number.isNaN(val)) {
            state.prefs.rate = val;
            App.savePrefs();
            renderAudioPopover();
            App.showToast(`朗读语速已设为 ${val === 1 ? '1.0' : val}x`);
          }
          return;
        }
      });

      audioPopover.addEventListener('change', (e) => {
        if (e.target && e.target.id === 'pref-autospeak-checkbox') {
          state.prefs.autoSpeak = Boolean(e.target.checked);
          App.savePrefs();
          renderAudioPopover();
          App.showToast(state.prefs.autoSpeak ? '已开启翻面自动朗读' : '已关闭自动朗读');
        } else if (e.target && e.target.id === 'pref-sfx-checkbox') {
          state.prefs.soundEffects = Boolean(e.target.checked);
          App.savePrefs();
          updateSoundButton();
          renderAudioPopover();
          if (state.prefs.soundEffects && typeof App.playSfx === 'function') {
            App.playSfx('tick');
          }
          App.showToast(state.prefs.soundEffects ? '已开启微音效与触感' : '已静音微音效');
        } else if (e.target && e.target.id === 'pref-quiz-autonext-checkbox') {
          state.prefs.quizAutoNext = Boolean(e.target.checked);
          App.savePrefs();
          renderAudioPopover();
          App.showToast(state.prefs.quizAutoNext ? '答对后自动切下一题' : '已改为手动切换下一题');
        }
      });
    }

    // Close audio popover when clicking outside
    document.addEventListener('click', (e) => {
      if (!state.audioMenuOpen) return;
      if (e.target.closest('#audio-popover') || e.target.closest('#audio-settings-btn')) return;
      state.audioMenuOpen = false;
      renderAudioPopover();
    });

    // Sync system theme preference changes if user left theme on 'system'
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onSystemThemeChange = () => {
        if (state.prefs && state.prefs.theme === 'system') {
          App.applyTheme();
          updateThemeButton();
        }
      };
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', onSystemThemeChange);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(onSystemThemeChange);
      }
    }

    // Bottom 5-tab navigation
    const bottomNav = document.querySelector('.bottom-nav');
    if (bottomNav) {
      bottomNav.addEventListener('click', (e) => {
        const btn = e.target.closest('.nav-btn');
        if (!btn || !btn.dataset.tab) return;
        const nextTab = btn.dataset.tab;
        const switched = nextTab !== state.tab;
        if (typeof App.clearFlashcardTimers === 'function') {
          App.clearFlashcardTimers();
        }
        state.audioMenuOpen = false;
        state.tab = nextTab;
        state.importError = '';
        state.importSuccess = '';
        render({ animate: switched });
        window.scrollTo({ top: 0 });
      });
    }

    // Incoming Sync Modal delegated events (#sync-modal-root)
    const syncModalRoot = document.getElementById('sync-modal-root');
    if (syncModalRoot) {
      syncModalRoot.addEventListener('click', (e) => {
        const mergeBtn = e.target.closest('#sync-modal-merge-btn');
        if (mergeBtn) {
          if (state.pendingSyncModal && state.pendingSyncModal.decoded) {
            applyDecodedWithSpinner(state.pendingSyncModal.decoded, 'merge', mergeBtn, {
              fromModal: true
            });
          }
          return;
        }

        const overwriteBtn = e.target.closest('#sync-modal-overwrite-btn');
        if (overwriteBtn) {
          if (state.pendingSyncModal && state.pendingSyncModal.decoded) {
            applyDecodedWithSpinner(state.pendingSyncModal.decoded, 'overwrite', overwriteBtn, {
              fromModal: true
            });
          }
          return;
        }

        if (e.target.closest('#sync-modal-close-btn') || e.target.closest('#sync-modal-x-btn')) {
          closeSyncModal();
          return;
        }

        if (e.target && e.target.classList && e.target.classList.contains('sync-modal-backdrop')) {
          closeSyncModal();
        }
      });
    }

    // Listen to live hash changes (e.g. clicking a #sync=... link while already open)
    window.addEventListener('hashchange', () => {
      if (typeof App.checkIncomingSyncHash === 'function' && App.checkIncomingSyncHash()) {
        if (typeof App.renderSyncModal === 'function') {
          App.renderSyncModal();
        }
      }
    });

    const main = document.getElementById('app-main');
    if (!main) return;

    // ---------- Delegated Click Events ----------
    main.addEventListener('click', (e) => {
      // Speaker button (TTS)
      const speakBtn = e.target.closest('.speak-btn');
      if (speakBtn) {
        e.stopPropagation();
        const text = speakBtn.dataset.speak;
        if (text) App.speakEnglish(text, speakBtn);
        return;
      }

      // Practice Hub segmented control
      const practiceSubBtn = e.target.closest('[data-practice-sub]');
      if (practiceSubBtn) {
        const sub = practiceSubBtn.dataset.practiceSub;
        if (sub && sub !== state.practiceSubTab) {
          state.practiceSubTab = sub;
          render();
        }
        return;
      }

      // Progress Backup/Sync Slide Tabs switcher
      const progressSubBtn = e.target.closest('[data-progress-sub]');
      if (progressSubBtn) {
        const sub = progressSubBtn.dataset.progressSub;
        if ((sub === 'sync' || sub === 'manual') && sub !== state.progressSubTab) {
          state.progressSubTab = sub;
          state.importError = '';
          state.importSuccess = '';
          render();
        }
        return;
      }

      // ---- Flashcard Controls ----
      const fcUnit = e.target.closest('[data-fc-unit]');
      if (fcUnit) {
        state.flashcard.unit = fcUnit.dataset.fcUnit;
        App.rebuildFlashcardDeck();
        App.saveFlashcardState();
        render();
        return;
      }
      if (e.target.closest('#fc-unmastered-toggle')) {
        state.flashcard.mastery = state.flashcard.mastery === 'unmastered' ? 'all' : 'unmastered';
        App.rebuildFlashcardDeck();
        App.saveFlashcardState();
        render();
        App.showToast(state.flashcard.mastery === 'unmastered' ? '已聚焦：只刷未掌握词' : '已恢复全部状态');
        return;
      }
      if (e.target.closest('#fc-filter-drawer-btn')) {
        state.flashcard.filtersExpanded = !state.flashcard.filtersExpanded;
        render();
        return;
      }
      if (e.target.closest('#fc-reset-filters-btn')) {
        state.flashcard.type = 'all';
        state.flashcard.mastery = 'all';
        App.rebuildFlashcardDeck();
        App.saveFlashcardState();
        render();
        return;
      }
      if (e.target.closest('#fc-shuffle-btn')) {
        App.shuffleFlashcardDeck();
        return;
      }
      if (e.target.closest('#fc-smart-toggle')) {
        state.flashcard.smartMode = !state.flashcard.smartMode;
        App.rebuildFlashcardDeck(true);
        App.saveFlashcardState();
        render();
        App.showToast(state.flashcard.smartMode ? '已开启智能复习排序' : '已切换为标准顺序');
        return;
      }
      if (e.target.closest('#fc-undo-btn')) {
        App.undoLastFlashcardRating();
        return;
      }
      if (e.target.closest('#fc-retry-weak-btn')) {
        if (typeof App.restartFlashcardWeakRound === 'function') App.restartFlashcardWeakRound();
        return;
      }
      if (e.target.closest('#fc-restart-round-btn')) {
        App.shuffleFlashcardDeck();
        return;
      }
      const rateBtn = e.target.closest('[data-rate]');
      if (rateBtn) {
        App.rateFlashcard(rateBtn.dataset.rate);
        return;
      }

      // ---- Quiz Controls ----
      const quizUnit = e.target.closest('[data-quiz-unit]');
      if (quizUnit) {
        state.quiz.unit = quizUnit.dataset.quizUnit;
        App.rebuildQuizPool();
        render();
        return;
      }
      if (e.target.closest('#quiz-unmastered-toggle')) {
        state.quiz.mastery = state.quiz.mastery === 'unmastered' ? 'all' : 'unmastered';
        App.rebuildQuizPool();
        render();
        return;
      }
      if (e.target.closest('#quiz-filter-drawer-btn')) {
        state.quiz.filtersExpanded = !state.quiz.filtersExpanded;
        render();
        return;
      }
      if (e.target.closest('#quiz-smart-toggle')) {
        state.quiz.smartMode = !state.quiz.smartMode;
        App.rebuildQuizPool();
        render();
        App.showToast(state.quiz.smartMode ? '四选一：已开启智能出题' : '四选一：已切换随机出题');
        return;
      }
      if (e.target.closest('#quiz-wrong-retry-btn') || e.target.closest('#quiz-retry-wrong-btn')) {
        if (typeof App.retryQuizWrongWords === 'function') App.retryQuizWrongWords();
        return;
      }
      if (e.target.closest('#quiz-restart-btn') || e.target.closest('#quiz-shuffle-btn')) {
        App.rebuildQuizPool();
        render();
        if (e.target.closest('#quiz-shuffle-btn')) App.showToast('已重新洗牌题目');
        return;
      }
      const quizOpt = e.target.closest('[data-quiz-opt]');
      if (quizOpt && state.quiz.selectedIndex === null) {
        App.answerQuizOption(Number(quizOpt.dataset.quizOpt));
        return;
      }
      if (e.target.closest('#quiz-next-btn')) {
        App.nextQuizQuestion();
        return;
      }

      // ---- Spell / Dictation Controls ----
      const spellUnit = e.target.closest('[data-spell-unit]');
      if (spellUnit) {
        state.spell.unit = spellUnit.dataset.spellUnit;
        App.rebuildSpellPool();
        render();
        return;
      }
      if (e.target.closest('#spell-unmastered-toggle')) {
        state.spell.mastery = state.spell.mastery === 'unmastered' ? 'all' : 'unmastered';
        App.rebuildSpellPool();
        render();
        return;
      }
      if (e.target.closest('#spell-smart-toggle')) {
        state.spell.smartMode = !state.spell.smartMode;
        App.rebuildSpellPool();
        render();
        return;
      }
      if (e.target.closest('#spell-filter-drawer-btn')) {
        state.spell.filtersExpanded = !state.spell.filtersExpanded;
        render();
        return;
      }
      if (e.target.closest('#spell-wrong-retry-btn') || e.target.closest('#spell-retry-wrong-btn')) {
        if (typeof App.retrySpellWrongWords === 'function') App.retrySpellWrongWords();
        return;
      }
      if (e.target.closest('#spell-restart-btn') || e.target.closest('#spell-shuffle-btn')) {
        App.rebuildSpellPool();
        render();
        if (e.target.closest('#spell-shuffle-btn')) App.showToast('已重新洗牌听写词表');
        return;
      }
      if (e.target.closest('#spell-dictation-toggle')) {
        state.spell.dictationOnly = !state.spell.dictationOnly;
        render();
        App.showToast(state.spell.dictationOnly ? '已开启听写模式（隐藏中文）' : '已关闭听写模式');
        if (state.spell.dictationOnly && state.spell.pool.length > 0 && !state.spell.submitted) {
          const w = state.wordMap.get(state.spell.pool[state.spell.index]);
          if (w) App.speakEnglish(w.en, document.querySelector('.spell-card .speak-btn'));
        }
        return;
      }
      if (e.target.closest('#spell-hint-btn')) {
        if (!state.spell.submitted) {
          state.spell.hintLevel = Math.min(2, (state.spell.hintLevel || 0) + 1);
          render();
          const inputEl = document.getElementById('spell-input');
          if (inputEl) inputEl.focus();
        }
        return;
      }
      if (e.target.closest('#spell-submit-btn')) {
        App.submitSpellAnswer();
        return;
      }
      if (e.target.closest('#spell-skip-btn')) {
        if (typeof App.skipSpellQuestion === 'function') {
          App.skipSpellQuestion();
        } else if (!state.spell.submitted) {
          const inputEl = document.getElementById('spell-input');
          if (inputEl) inputEl.value = '';
          state.spell.input = '';
          App.submitSpellAnswer();
        } else {
          App.nextSpellQuestion();
        }
        return;
      }
      if (e.target.closest('#spell-next-btn')) {
        App.nextSpellQuestion();
        return;
      }

      // ---- Mock Exam Controls ----
      const examScope = e.target.closest('[data-exam-scope]');
      if (examScope) {
        state.exam.scope = examScope.dataset.examScope;
        render();
        return;
      }
      const examCount = e.target.closest('[data-exam-count]');
      if (examCount) {
        state.exam.wordCount = Number(examCount.dataset.examCount) || 20;
        render();
        return;
      }
      if (e.target.closest('#exam-start-btn')) {
        App.startMockExam();
        return;
      }
      const examWordBtn = e.target.closest('[data-exam-word]');
      if (examWordBtn) {
        const wId = examWordBtn.dataset.examWord;
        const optIdx = Number(examWordBtn.dataset.examOpt);
        state.exam.wordAnswers[wId] = optIdx;
        // In-place selection update without scroll jump
        const qCard = examWordBtn.closest('.exam-q-card');
        if (qCard) {
          qCard.querySelectorAll(`[data-exam-word="${wId}"]`).forEach((btn) => {
            btn.classList.toggle('selected', Number(btn.dataset.examOpt) === optIdx);
          });
        }
        const barStrong = document.querySelector('.exam-sticky-bar span strong');
        if (barStrong) {
          const aw = Object.keys(state.exam.wordAnswers).length;
          const as = state.exam.sentenceQuestions.filter(
            (s) => (state.exam.sentenceInputs[s.id] || '').trim().length > 0
          ).length;
          barStrong.textContent = String(aw + as);
        }
        if (typeof App.playSfx === 'function') App.playSfx('tick');
        return;
      }
      if (e.target.closest('#exam-submit-btn') || e.target.closest('#exam-submit-bottom-btn')) {
        const unanswered =
          state.exam.wordQuestions.length - Object.keys(state.exam.wordAnswers).length;
        if (unanswered > 0 && !window.confirm(`还有 ${unanswered} 道单词题未选，确定现在交卷吗？`)) {
          return;
        }
        state.exam.phase = 'result';
        let wRight = 0;
        for (const q of state.exam.wordQuestions) {
          const sel = state.exam.wordAnswers[q.word.id];
          if (sel !== undefined && q.options[sel] && q.options[sel].isCorrect) wRight++;
        }
        if (typeof App.playSfx === 'function') App.playSfx('complete');
        render();
        window.scrollTo(0, 0);
        if (
          state.exam.wordQuestions.length > 0 &&
          wRight / state.exam.wordQuestions.length >= 0.85 &&
          typeof App.launchCelebration === 'function'
        ) {
          App.launchCelebration();
        }
        return;
      }
      if (e.target.closest('#exam-send-wrong-btn')) {
        const wrongIds = [];
        for (const q of state.exam.wordQuestions) {
          const sel = state.exam.wordAnswers[q.word.id];
          if (!(sel !== undefined && q.options[sel] && q.options[sel].isCorrect)) {
            wrongIds.push(q.word.id);
          }
        }
        if (typeof App.loadCustomFlashcardDeck === 'function') {
          App.loadCustomFlashcardDeck(wrongIds, `已载入 ${wrongIds.length} 个模拟考错词`);
        }
        return;
      }
      const gradeBtn = e.target.closest('[data-grade-s]');
      if (gradeBtn) {
        state.exam.sentenceGrades[gradeBtn.dataset.gradeS] = gradeBtn.dataset.gradeVal;
        render();
        return;
      }
      if (e.target.closest('#exam-restart-btn')) {
        state.exam.phase = 'setup';
        render();
        return;
      }

      // ---- Jump from Progress Unit Card to Flashcard ----
      const jumpUnit = e.target.closest('[data-jump-unit]');
      if (jumpUnit) {
        state.flashcard.unit = jumpUnit.dataset.jumpUnit;
        state.flashcard.mastery = 'all';
        state.flashcard.type = 'all';
        App.rebuildFlashcardDeck();
        App.saveFlashcardState();
        state.tab = 'flashcard';
        render({ animate: true });
        window.scrollTo({ top: 0 });
        return;
      }

      // ---- Sentence Practice Controls ----
      if (e.target.closest('#sp-show-all-btn')) {
        state.sentencePractice.unit = 'all';
        state.sentencePractice.mastery = 'all';
        App.rebuildSentencePool();
        render();
        return;
      }
      const spUnit = e.target.closest('[data-sp-unit]');
      if (spUnit) {
        state.sentencePractice.unit = spUnit.dataset.spUnit;
        App.rebuildSentencePool();
        render();
        return;
      }
      if (e.target.closest('#sp-shuffle-btn')) {
        const sp = state.sentencePractice;
        const prevFirst = sp.order.length > 0 ? sp.order[0] : null;
        App.rebuildSentencePool();
        sp.order = App.cryptoShuffle(sp.order, prevFirst);
        sp.index = 0;
        sp.revealed = false;
        sp.editingId = null;
        render();
        App.showToast(`已随机打乱句子顺序（共 ${sp.order.length} 句）`);
        return;
      }
      if (e.target.closest('#sp-toggle-answer-btn') || e.target.closest('[data-sp-quick-answer]')) {
        state.sentencePractice.revealed = !state.sentencePractice.revealed;
        state.sentencePractice.editingId = null;
        render();
        return;
      }
      if (e.target.closest('#sp-clear-draft-btn')) {
        const curId = state.sentencePractice.order[state.sentencePractice.index];
        if (curId) delete state.sentencePractice.drafts[curId];
        render();
        return;
      }
      if (e.target.closest('#sp-prev-btn')) {
        const len = state.sentencePractice.order.length;
        if (len > 0) {
          state.sentencePractice.index = (state.sentencePractice.index - 1 + len) % len;
          state.sentencePractice.revealed = false;
          state.sentencePractice.editingId = null;
          render();
        }
        return;
      }
      if (e.target.closest('#sp-next-btn')) {
        const len = state.sentencePractice.order.length;
        if (len > 0) {
          state.sentencePractice.index = (state.sentencePractice.index + 1) % len;
          state.sentencePractice.revealed = false;
          state.sentencePractice.editingId = null;
          render();
        }
        return;
      }
      const spRateBtn = e.target.closest('[data-sp-rate]');
      if (spRateBtn) {
        const sid = spRateBtn.dataset.spRate;
        const st = spRateBtn.dataset.spStatus;
        const nextSt = App.getSentenceMastery(sid) === st ? 'unlearned' : st;
        App.setSentenceMastery(sid, nextSt);
        if (nextSt !== 'unlearned' && typeof App.recordStudyActivity === 'function') {
          App.recordStudyActivity();
        }
        render();
        return;
      }
      const spEditBtn = e.target.closest('[data-sp-edit]');
      if (spEditBtn) {
        const sid = spEditBtn.dataset.spEdit;
        if (state.sentencePractice.editingId === sid) {
          state.sentencePractice.editingId = null;
        } else {
          const s = state.data.sentences.find((x) => x.id === sid);
          state.sentencePractice.editingId = sid;
          state.sentencePractice.editDraft = s ? App.getSentenceAnswer(s) : '';
        }
        render();
        return;
      }
      const spSaveBtn = e.target.closest('[data-sp-save]');
      if (spSaveBtn) {
        const sid = spSaveBtn.dataset.spSave;
        const ta = document.getElementById('sp-edit-textarea');
        const val = ta ? ta.value : state.sentencePractice.editDraft;
        if (!App.setSentenceEdit(sid, val)) {
          App.showToast('标准答案不能为空');
          return;
        }
        state.sentencePractice.editingId = null;
        render();
        App.showToast('标准答案已保存');
        return;
      }
      if (e.target.closest('[data-sp-cancel]')) {
        state.sentencePractice.editingId = null;
        render();
        return;
      }
      const spResetBtn = e.target.closest('[data-sp-reset]');
      if (spResetBtn) {
        App.resetSentenceEdit(spResetBtn.dataset.spReset);
        state.sentencePractice.editingId = null;
        render();
        App.showToast('已恢复默认标准答案');
        return;
      }

      // ---- Browse Controls ----
      const browseUnit = e.target.closest('[data-browse-unit]');
      if (browseUnit) {
        state.browse.unit = browseUnit.dataset.browseUnit;
        state.browse.limit = 80;
        render();
        return;
      }
      if (e.target.closest('#browse-toggle-ans')) {
        state.browse.showAnswers = !state.browse.showAnswers;
        if (state.browse.showAnswers && state.browse.revealedIds) {
          state.browse.revealedIds.clear();
        }
        render();
        return;
      }
      if (e.target.closest('#browse-clear-search')) {
        state.browse.search = '';
        state.browse.limit = 80;
        render();
        const searchEl = document.getElementById('browse-search-input');
        if (searchEl) searchEl.focus();
        return;
      }
      if (e.target.closest('#browse-load-more')) {
        state.browse.limit = (Number(state.browse.limit) || 80) + 80;
        App.updateBrowseResultsOnly();
        return;
      }
      const revealEl = e.target.closest('[data-reveal-id]');
      if (revealEl) {
        state.browse.revealedIds.add(revealEl.dataset.revealId);
        App.updateBrowseResultsOnly();
        return;
      }
      const browseExToggle = e.target.closest('[data-browse-ex-toggle]');
      if (browseExToggle) {
        const wid = browseExToggle.dataset.browseExToggle;
        if (!state.browse.expandedExamplesIds) state.browse.expandedExamplesIds = new Set();
        if (state.browse.expandedExamplesIds.has(wid)) {
          state.browse.expandedExamplesIds.delete(wid);
        } else {
          state.browse.expandedExamplesIds.add(wid);
        }
        // In-place re-render of only this browse card's example wrap
        const card = browseExToggle.closest('.browse-item');
        const wordObj = state.wordMap.get(wid);
        if (card && wordObj) {
          const wrap = browseExToggle.closest('.browse-examples-wrap');
          const expanded = state.browse.expandedExamplesIds.has(wid);
          const list = Array.isArray(wordObj.examples)
            ? wordObj.examples.filter((x) => typeof x === 'string' && x.trim())
            : [];
          if (wrap && list.length > 0) {
            wrap.innerHTML = `
              <button type="button" class="browse-ex-toggle" data-browse-ex-toggle="${App.escapeHtml(wid)}" aria-expanded="${expanded ? 'true' : 'false'}">
                ${App.ICONS.bookOpen || ''}
                <span>${expanded ? '收起例句' : `原书例句 (${list.length})`}</span>
                ${expanded ? (App.ICONS.chevronUp || '') : (App.ICONS.chevronDown || '')}
              </button>
              ${
                expanded
                  ? `<div class="examples-box browse-examples-box">
                      ${list
                        .map(
                          (ex) => `
                        <div class="example-item">
                          <span class="example-text">${App.escapeHtml(ex)}</span>
                          ${App.renderSpeakButton(ex, '', '朗读例句').replace('class="speak-btn"', 'class="speak-btn speak-btn-xs"')}
                        </div>
                      `
                        )
                        .join('')}
                    </div>`
                  : ''
              }
            `;
          }
        } else {
          App.updateBrowseResultsOnly();
        }
        return;
      }
      const browseRate = e.target.closest('[data-browse-rate]');
      if (browseRate) {
        const id = browseRate.dataset.browseRate;
        const st = browseRate.dataset.status;
        const current = App.getWordMastery(id);
        const nextSt = current === st ? 'unlearned' : st;
        App.setWordMastery(id, nextSt === 'unlearned' ? null : nextSt);
        if (typeof App.playSfx === 'function') App.playSfx('tick');
        if (typeof App.patchBrowseWordCard === 'function') {
          App.patchBrowseWordCard(id, nextSt);
        } else {
          App.updateBrowseResultsOnly();
        }
        return;
      }
      const brEditBtn = e.target.closest('[data-browse-edit]');
      if (brEditBtn) {
        const sid = brEditBtn.dataset.browseEdit;
        if (state.browse.editingSentenceId === sid) {
          state.browse.editingSentenceId = null;
        } else {
          const s = state.data.sentences.find((x) => x.id === sid);
          state.browse.editingSentenceId = sid;
          state.browse.editDraft = s ? App.getSentenceAnswer(s) : '';
        }
        App.updateBrowseResultsOnly();
        return;
      }
      const brSaveBtn = e.target.closest('[data-browse-save]');
      if (brSaveBtn) {
        const sid = brSaveBtn.dataset.browseSave;
        const ta = document.getElementById('browse-edit-textarea');
        const val = ta ? ta.value : state.browse.editDraft;
        if (!App.setSentenceEdit(sid, val)) {
          App.showToast('标准答案不能为空');
          return;
        }
        state.browse.editingSentenceId = null;
        App.updateBrowseResultsOnly();
        App.showToast('标准答案已保存');
        return;
      }
      if (e.target.closest('[data-browse-cancel]')) {
        state.browse.editingSentenceId = null;
        App.updateBrowseResultsOnly();
        return;
      }
      const brResetBtn = e.target.closest('[data-browse-reset]');
      if (brResetBtn) {
        App.resetSentenceEdit(brResetBtn.dataset.browseReset);
        state.browse.editingSentenceId = null;
        App.updateBrowseResultsOnly();
        App.showToast('已恢复默认标准答案');
        return;
      }

      // ---- Progress & Seamless Sync Controls ----
      const copySyncBtn = e.target.closest('#copy-sync-link-btn');
      if (copySyncBtn) {
        const syncUrl =
          typeof App.buildSyncUrl === 'function'
            ? App.buildSyncUrl()
            : `${window.location.origin}${window.location.pathname}#sync=${App.encodeProgressString()}`;
        Promise.resolve(App.copyTextReliable(syncUrl)).then((ok) => {
          if (ok) {
            if (typeof App.flashButtonDone === 'function') {
              App.flashButtonDone(copySyncBtn, '链接已复制');
            }
            App.showToast('同步链接已复制，发到微信或浏览器点开即可合并');
          } else {
            App.showToast('复制受限，请改用下方「复制进度码」或下载 .json 备份');
          }
        });
        return;
      }

      const copyExportBtn = e.target.closest('#copy-export-btn');
      if (copyExportBtn) {
        const ta = document.getElementById('export-textarea');
        const code = App.encodeProgressString();
        Promise.resolve(App.copyTextReliable(code, ta)).then((ok) => {
          if (ok) {
            if (typeof App.flashButtonDone === 'function') {
              App.flashButtonDone(copyExportBtn, '进度码已复制');
            }
            App.showToast('已复制进度码');
          } else {
            App.showToast('复制受限，请展开下方进度码长按全选复制');
          }
        });
        return;
      }

      const downloadJsonBtn = e.target.closest('#download-json-btn');
      if (downloadJsonBtn) {
        App.exportProgressJsonFile();
        if (typeof App.flashButtonDone === 'function') {
          App.flashButtonDone(downloadJsonBtn, '已开始下载');
        }
        App.showToast('已开始下载 .json 备份文件');
        return;
      }

      const pasteClipBtn = e.target.closest('#paste-clipboard-btn');
      if (pasteClipBtn) {
        if (
          typeof navigator === 'undefined' ||
          !navigator.clipboard ||
          typeof navigator.clipboard.readText !== 'function'
        ) {
          App.showToast('当前浏览器不支持自动读取剪贴板，请长按下方输入框手动粘贴');
          const ta = document.getElementById('import-textarea');
          if (ta) ta.focus();
          return;
        }
        navigator.clipboard
          .readText()
          .then((clipText) => {
            if (!clipText || !clipText.trim()) {
              App.showToast('剪贴板里还没有内容，请先复制同步链接或进度码');
              return;
            }
            parseTextToPreview(clipText, { showToastOnSuccess: true });
          })
          .catch(() => {
            App.showToast('浏览器未授权读取剪贴板，请长按下方输入框手动粘贴');
            const ta = document.getElementById('import-textarea');
            if (ta) ta.focus();
          });
        return;
      }

      if (e.target.closest('#parse-import-btn')) {
        const ta = document.getElementById('import-textarea');
        const raw = ta ? ta.value : state.importDraft;
        parseTextToPreview(raw, { showToastOnSuccess: true });
        return;
      }

      if (e.target.closest('#import-dropzone') || e.target.closest('#import-file-btn')) {
        const fileInput = document.getElementById('import-file-input');
        if (fileInput) fileInput.click();
        return;
      }

      if (e.target.closest('#clear-import-file-btn')) {
        state.importFileMeta = null;
        state.importPreview = null;
        state.importDraft = '';
        state.importError = '';
        state.importSuccess = '';
        render();
        return;
      }

      if (e.target.closest('#import-clear-preview-btn')) {
        state.importPreview = null;
        state.importError = '';
        render();
        return;
      }

      const importMergeBtn = e.target.closest('#import-merge-btn');
      if (importMergeBtn) {
        handleImportAction('merge', importMergeBtn);
        return;
      }

      const importOverwriteBtn = e.target.closest('#import-overwrite-btn');
      if (importOverwriteBtn) {
        handleImportAction('overwrite', importOverwriteBtn);
        return;
      }

      if (e.target.closest('#reset-progress-btn')) {
        if (window.confirm('确定要清空所有本地学习进度吗？此操作不可撤销。')) {
          state.progress.mastery = {};
          state.progress.sentenceEdits = {};
          state.progress.sentenceMastery = {};
          state.progress.wordStats = {};
          state.progress.dailyLog = {};
          App.saveProgress();
          App.clearFlashcardState();
          state.flashcard.unit = 'all';
          state.flashcard.type = 'all';
          state.flashcard.mastery = 'all';
          state.flashcard.lastUndo = null;
          state.importPreview = null;
          state.importDraft = '';
          state.importFileMeta = null;
          App.rebuildFlashcardDeck();
          App.rebuildQuizPool();
          App.rebuildSpellPool();
          App.rebuildSentencePool();
          App.updateHeaderProgress();
          state.importError = '';
          state.importSuccess = '已清空本地进度。';
          render();
          App.showToast('本地进度已清空');
        }
        return;
      }
    });

    // ---------- Delegated Drag & Drop + Keyboard for Import Dropzone ----------
    main.addEventListener('dragenter', (e) => {
      const dz = e.target.closest && e.target.closest('#import-dropzone');
      if (!dz) return;
      e.preventDefault();
      dz.classList.add('is-dragover');
    });

    main.addEventListener('dragover', (e) => {
      const dz = e.target.closest && e.target.closest('#import-dropzone');
      if (!dz) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
      dz.classList.add('is-dragover');
    });

    main.addEventListener('dragleave', (e) => {
      const dz = e.target.closest && e.target.closest('#import-dropzone');
      if (!dz) return;
      if (e.relatedTarget && dz.contains(e.relatedTarget)) return;
      dz.classList.remove('is-dragover');
    });

    main.addEventListener('drop', (e) => {
      const dz = e.target.closest && e.target.closest('#import-dropzone');
      if (!dz) return;
      e.preventDefault();
      dz.classList.remove('is-dragover');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!file) return;
      readFileToPreview(file);
    });

    main.addEventListener('keydown', (e) => {
      if (e.target && e.target.id === 'import-dropzone' && (e.key === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        const fileInput = document.getElementById('import-file-input');
        if (fileInput) fileInput.click();
      }
    });

    // ---------- Delegated Change Events ----------
    main.addEventListener('change', (e) => {
      const target = e.target;
      if (!target) return;

      if (target.id === 'fc-autonext-checkbox') {
        state.flashcard.autoNext = Boolean(target.checked);
        App.saveFlashcardState();
        render();
      } else if (target.id === 'fc-type-select') {
        state.flashcard.type = target.value;
        App.rebuildFlashcardDeck();
        App.saveFlashcardState();
        render();
      } else if (target.id === 'fc-mastery-select') {
        state.flashcard.mastery = target.value;
        App.rebuildFlashcardDeck();
        App.saveFlashcardState();
        render();
      } else if (target.id === 'quiz-type-select') {
        state.quiz.type = target.value;
        App.rebuildQuizPool();
        render();
      } else if (target.id === 'quiz-mastery-select') {
        state.quiz.mastery = target.value;
        App.rebuildQuizPool();
        render();
      } else if (target.id === 'spell-type-select') {
        state.spell.type = target.value;
        App.rebuildSpellPool();
        render();
      } else if (target.id === 'spell-mastery-select') {
        state.spell.mastery = target.value;
        App.rebuildSpellPool();
        render();
      } else if (target.id === 'sp-mastery-select') {
        state.sentencePractice.mastery = target.value;
        App.rebuildSentencePool();
        render();
      } else if (target.id === 'browse-type-select') {
        state.browse.type = target.value;
        state.browse.limit = 80;
        render();
      } else if (target.id === 'browse-mastery-select') {
        state.browse.mastery = target.value;
        state.browse.limit = 80;
        render();
      } else if (target.id === 'import-file-input') {
        const file = target.files && target.files[0];
        target.value = '';
        if (!file) return;
        readFileToPreview(file);
      }
    });

    // ---------- iOS IME-safe Composition & Debounced Input Events ----------
    let isComposing = false;
    let searchDebounceTimer = null;

    main.addEventListener('compositionstart', (e) => {
      if (e.target && e.target.id === 'browse-search-input') {
        isComposing = true;
      }
    });

    main.addEventListener('compositionend', (e) => {
      if (e.target && e.target.id === 'browse-search-input') {
        isComposing = false;
        clearTimeout(searchDebounceTimer);
        state.browse.search = e.target.value;
        state.browse.limit = 80;
        App.updateBrowseResultsOnly();
      }
    });

    main.addEventListener('input', (e) => {
      const target = e.target;
      if (!target) return;

      if (target.id === 'browse-search-input') {
        if (e.isComposing || isComposing) return;
        state.browse.search = target.value;
        state.browse.limit = 80;
        clearTimeout(searchDebounceTimer);
        const clearEl = document.getElementById('browse-clear-search');
        if (clearEl) clearEl.classList.toggle('hidden', !state.browse.search);
        searchDebounceTimer = setTimeout(() => {
          App.updateBrowseResultsOnly();
        }, 120);
      } else if (target.id === 'spell-input') {
        state.spell.input = target.value;
      } else if (target.id === 'import-textarea') {
        state.importDraft = target.value;
      } else if (target.dataset && target.dataset.examSentence) {
        state.exam.sentenceInputs[target.dataset.examSentence] = target.value;
        const bar = document.querySelector('.exam-sticky-bar span strong');
        if (bar) {
          const answeredWords = Object.keys(state.exam.wordAnswers).length;
          const answeredSentences = state.exam.sentenceQuestions.filter(
            (s) => (state.exam.sentenceInputs[s.id] || '').trim().length > 0
          ).length;
          bar.textContent = String(answeredWords + answeredSentences);
        }
      } else if (target.dataset && target.dataset.spDraft) {
        state.sentencePractice.drafts[target.dataset.spDraft] = target.value;
      } else if (target.id === 'sp-edit-textarea') {
        state.sentencePractice.editDraft = target.value;
      } else if (target.id === 'browse-edit-textarea') {
        state.browse.editDraft = target.value;
      }
    });

    // ---------- Global Keyboard Shortcuts ----------
    document.addEventListener('keydown', (e) => {
      if (state.pendingSyncModal) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeSyncModal();
        }
        return;
      }

      if (e.target && e.target.id === 'spell-input') {
        if (e.key === 'Enter' && !e.isComposing) {
          e.preventDefault();
          if (!state.spell.submitted) {
            App.submitSpellAnswer();
          } else {
            App.nextSpellQuestion();
          }
        }
        return;
      }

      if (e.key === 'Escape' && state.audioMenuOpen) {
        state.audioMenuOpen = false;
        renderAudioPopover();
        return;
      }

      const tagName = (e.target && e.target.tagName) || '';
      if (
        tagName === 'INPUT' ||
        tagName === 'TEXTAREA' ||
        tagName === 'SELECT' ||
        (e.target && e.target.isContentEditable)
      ) {
        return;
      }

      if (state.tab === 'flashcard' && state.flashcard.order.length > 0 && !state.flashcard.roundDone) {
        if (e.code === 'Space' || e.key === 'Enter') {
          e.preventDefault();
          App.toggleFlashcardFlip();
        } else if (e.key === '1' || e.key === 'ArrowLeft') {
          e.preventDefault();
          App.rateFlashcard('unknown');
        } else if (e.key === '2' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          App.rateFlashcard('fuzzy');
        } else if (e.key === '3' || e.key === 'ArrowRight') {
          e.preventDefault();
          App.rateFlashcard('known');
        } else if (e.key === 'p' || e.key === 'P' || e.key === 'Backspace') {
          e.preventDefault();
          App.prevFlashcard();
        } else if ((e.key === 'z' || e.key === 'Z') && state.flashcard.undoStack && state.flashcard.undoStack.length > 0) {
          e.preventDefault();
          App.undoLastFlashcardRating();
        } else if (e.key === 'e' || e.key === 'E') {
          const word = state.wordMap.get(state.flashcard.order[state.flashcard.index]);
          if (word && Array.isArray(word.examples) && word.examples.length > 0) {
            App.speakEnglish(
              word.examples[0],
              document.querySelector('.flashcard-back .example-item .speak-btn')
            );
          }
        } else if (e.key === 's' || e.key === 'S' || e.key === 'r' || e.key === 'R') {
          const word = state.wordMap.get(state.flashcard.order[state.flashcard.index]);
          if (word) {
            const btnSelector = state.flashcard.flipped
              ? '.flashcard-back .fc-top .speak-btn'
              : '.flashcard-front .fc-top .speak-btn';
            App.speakEnglish(
              word.en,
              document.querySelector(btnSelector) || document.querySelector('.flashcard-card .speak-btn')
            );
          }
        }
      } else if (state.tab === 'practice' && state.practiceSubTab === 'quiz' && state.quiz.pool.length > 0) {
        const keyMap = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, A: 0, b: 1, B: 1, c: 2, C: 2, d: 3, D: 3 };
        if (state.quiz.selectedIndex === null && keyMap[e.key] !== undefined) {
          const idx = keyMap[e.key];
          if (idx < state.quiz.currentOptions.length) {
            e.preventDefault();
            App.answerQuizOption(idx);
          }
        } else if (state.quiz.selectedIndex !== null && (e.key === 'Enter' || e.code === 'Space')) {
          e.preventDefault();
          App.nextQuizQuestion();
        } else if (e.key === 's' || e.key === 'S') {
          const word = state.wordMap.get(state.quiz.pool[state.quiz.index]);
          if (word) App.speakEnglish(word.en, document.querySelector('.quiz-card .speak-btn'));
        }
      } else if (state.tab === 'practice' && state.practiceSubTab === 'spell' && state.spell.pool.length > 0) {
        if (state.spell.submitted && (e.key === 'Enter' || e.code === 'Space')) {
          e.preventDefault();
          App.nextSpellQuestion();
        } else if (e.key === 's' || e.key === 'S') {
          const word = state.wordMap.get(state.spell.pool[state.spell.index]);
          if (word) App.speakEnglish(word.en, document.querySelector('.spell-card .speak-btn'));
        }
      }
    });
  }

  // ---------- Offline Badge & Service Worker ----------
  function setupPWA() {
    const offlineBadge = document.getElementById('offline-badge');
    const syncOnline = () => {
      if (offlineBadge) offlineBadge.classList.toggle('hidden', navigator.onLine);
    };
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    syncOnline();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('./sw.js')
        .then((reg) => {
          reg.addEventListener('updatefound', () => {
            const nw = reg.installing;
            if (!nw) return;
            nw.addEventListener('statechange', () => {
              if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                App.showToast('发现新版本，下拉刷新或重启即可更新');
              }
            });
          });
        })
        .catch(() => {
          // Ignore registration error in unsupported contexts (e.g. file://)
        });
    }
  }

  // ---------- Bootstrap ----------
  async function init() {
    const { state } = App;

    App.loadPrefs();
    App.applyTheme();
    updateThemeButton();
    updateSoundButton();
    setupPWA();
    bindEvents();
    App.loadProgress();

    try {
      const loaded = await App.loadUnitsData();
      state.units = loaded.units;
      state.data = {
        words: loaded.words,
        sentences: loaded.sentences
      };
      state.wordMap = new Map(state.data.words.map((w) => [w.id, w]));

      App.updateHeaderProgress();
      if (!App.restoreFlashcardState()) {
        App.rebuildFlashcardDeck();
      }
      App.rebuildQuizPool();
      App.rebuildSpellPool();
      App.rebuildSentencePool();

      if (typeof App.checkIncomingSyncHash === 'function') {
        App.checkIncomingSyncHash();
      }

      render();
    } catch (err) {
      const main = document.getElementById('app-main');
      if (main) {
        main.innerHTML = `<div class="empty-box">词库加载失败：${App.escapeHtml(
          err && err.message ? err.message : '未知错误'
        )}</div>`;
      }
    }
  }

  Object.assign(App, {
    render,
    renderAudioPopover,
    updateThemeButton,
    updateSoundButton
  });

  init();
})();
