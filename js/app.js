// js/app.js
// 主控制器：串接 CadEngine、CommandManager、DemoPlayer（虛擬滑鼠＋語音解說）、4 大關卡單元與變更設計 X / Y 切換

(function () {
  'use strict';

  const LESSONS = {
    'lesson-0-0': window.Lesson00,
    'lesson-0-1': window.Lesson01,
    'lesson-0-2': window.Lesson02,
    'lesson-0-3': window.Lesson03,
    'lesson-0': window.Lesson0,
    'lesson-113301-1': window.Lesson113301,
    'lesson-113301-left': window.Lesson113301Left,
    'lesson-113301-front': window.Lesson113301Front
  };

  const LESSON_ORDER = [
    'lesson-0-0', 'lesson-0-1', 'lesson-0-2', 'lesson-0-3',
    'lesson-0', 'lesson-113301-1', 'lesson-113301-left', 'lesson-113301-front'
  ];

  const canvas = document.getElementById('cadCanvas');
  const engine = new window.CadEngine(canvas);

  const elLessonSelect = document.getElementById('lessonSelect');
  const elVariantGroup = document.getElementById('variantGroup');
  const elVariantX = document.getElementById('variantX');
  const elVariantYGroup = document.getElementById('variantYGroup');
  const elVariantY = document.getElementById('variantY');
  const elModeToggle = document.getElementById('modeToggle');
  const elBtnVoiceToggle = document.getElementById('btnVoiceToggle');
  const elVoiceSelect = document.getElementById('voiceSelect');
  const elSpeechRate = document.getElementById('speechRate');

  const elCmdLog = document.getElementById('cmdLog');
  const elCmdForm = document.getElementById('cmdForm');
  const elCmdInput = document.getElementById('cmdInput');
  const elCmdPrompt = document.getElementById('cmdPrompt');
  const elBtnCancel = document.getElementById('btnCancelCmd');
  const elCoordReadout = document.getElementById('coordReadout');
  const elLayerIndicator = document.getElementById('layerIndicator');
  const elToast = document.getElementById('canvasToast');

  const elStepCounter = document.getElementById('stepCounter');
  const elLessonBadge = document.getElementById('lessonBadge');
  const elStepSlider = document.getElementById('stepSlider');
  const elStepTicks = document.getElementById('stepTicks');
  const elStepTitle = document.getElementById('stepTitle');
  const elStepGoal = document.getElementById('stepGoal');
  const elStepActions = document.getElementById('stepActions');
  const elStepTip = document.getElementById('stepTip');
  const elFeedbackBox = document.getElementById('feedbackBox');
  const elFeedbackTitle = document.getElementById('feedbackTitle');
  const elFeedbackText = document.getElementById('feedbackText');
  const elRubricCard = document.getElementById('rubricCard');
  const elRubricList = document.getElementById('rubricList');

  const elBtnAutoStep = document.getElementById('btnAutoStep');
  const elBtnResetStep = document.getElementById('btnResetStep');
  const elBtnNextStep = document.getElementById('btnNextStep');

  const elBtnStopDemo = document.getElementById('btnStopDemo');
  const elBtnPracticeMyself = document.getElementById('btnPracticeMyself');
  const elBtnKeepAndNext = document.getElementById('btnKeepAndNext');
  const elStepQuickWrap = document.getElementById('stepQuickWrap');
  const elBtnStepQuickDialog = document.getElementById('btnStepQuickDialog');
  const elAcadDialogLayer = document.getElementById('acadDialogLayer');

  const state = {
    lessonId: 'lesson-0',
    stepIndex: 0,
    mode: 'guided', // 'guided' (Lv.1) | 'hint' (Lv.2)
    variantX: 12,
    variantY: 3,
    stepPassed: false,
    stepFlags: {} // 記錄對話框完成旗標（跨「保留／清除示範」與兩階段步驟如 dimstyle + dimfit）
  };

  function getLesson() {
    return LESSONS[state.lessonId];
  }

  function getStep() {
    return getLesson().steps[state.stepIndex];
  }

  function getCtx() {
    return { variantX: state.variantX, variantY: state.variantY, stepFlags: state.stepFlags };
  }

  function appendLog(msg, type) {
    const line = document.createElement('div');
    line.className = 'log-line log-' + (type || 'info');
    line.textContent = msg;
    elCmdLog.appendChild(line);
    elCmdLog.scrollTop = elCmdLog.scrollHeight;
  }

  let toastTimer = null;
  function showToast(msg) {
    elToast.textContent = msg;
    elToast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { elToast.hidden = true; }, 2600);
  }

  function updateLayerPill(cmdName) {
    let text = '目前圖層：AM_0 粗實線';
    let color = '#f1f5f9';
    if (cmdName === 'AMCENTLINE') {
      text = '目前圖層：AM_7 中心線 (自動)';
      color = '#f87171';
    } else if (cmdName === 'AMHIDDEN') {
      text = '目前圖層：AM_3 隱藏線 (自動)';
      color = '#38bdf8';
    } else if (cmdName === 'BHATCH') {
      text = '目前圖層：AM_8 剖面線 (自動)';
      color = '#94a3b8';
    } else if (cmdName === 'AMPOWERDIM') {
      text = '目前圖層：AM_5 標註 (自動)';
      color = '#4ade80';
    } else if (cmdName === 'AMSURFSYM') {
      text = '目前圖層：AM_5 表面織構 (自動)';
      color = '#facc15';
    } else if (cmdName === 'AMHOLE') {
      text = '目前圖層：AM_0 + 螺紋細實線 (自動)';
      color = '#fbbf24';
    }
    elLayerIndicator.querySelector('.layer-dot').style.background = color;
    elLayerIndicator.querySelector('span:last-child').textContent = text;
  }

  const dialogMgr = new window.AcadDialogManager(elAcadDialogLayer, {
    log: appendLog,
    onAction: (action) => {
      // 記錄對話框完成狀態，即使正在播放老師示範也記錄起來讓播完能順利驗收
      if (action && action.type) {
        state.stepFlags[action.type] = action;
      }
      if (!demoPlayer.isPlaying) {
        evaluateCurrentStep(action);
      }
    }
  });

  const cmdMgr = new window.CommandManager(engine, {
    log: appendLog,
    openDialog: (dialogId, opts) => {
      const step = getStep();
      const merged = Object.assign({}, (step && step.quickDialog && step.quickDialog.opts) || {}, opts || {});
      dialogMgr.open(dialogId, merged);
    },
    onCommandStateChange: (active) => {
      document.querySelectorAll('.tool-btn').forEach(btn => {
        btn.classList.toggle('active', Boolean(active && btn.dataset.cmd === active.name));
      });
      elCmdPrompt.textContent = active ? `${active.name}:` : '指令:';
      updateLayerPill(active ? active.name : null);
    },
    onAction: (action) => {
      if (action && action.type) {
        state.stepFlags[action.type] = action;
      }
      // 若正在播放虛擬老師示範，不提前彈出干擾性 toast，待播完由選擇列處理
      if (!demoPlayer.isPlaying) {
        evaluateCurrentStep(action);
      }
    }
  });

  function populateVoiceSelect(list) {
    if (!elVoiceSelect || !list || !list.length) return;
    const prev = elVoiceSelect.value;
    elVoiceSelect.innerHTML = '';
    list.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item.key;
      opt.textContent = item.label;
      elVoiceSelect.appendChild(opt);
    });
    if (list.some(i => i.key === prev)) {
      elVoiceSelect.value = prev;
    } else {
      elVoiceSelect.value = list[0].key;
      demoPlayer.setVoice(list[0].key);
    }
  }

  const demoPlayer = new window.DemoPlayer({
    engine,
    cmdMgr,
    dialogMgr,
    cmdInput: elCmdInput,
    cursorEl: document.getElementById('demoCursor'),
    rippleEl: document.getElementById('demoRipple'),
    subtitleBar: document.getElementById('demoSubtitle'),
    subtitleText: document.getElementById('demoSubtitleText'),
    choiceBar: document.getElementById('demoChoiceBar'),
    onVoicesReady: populateVoiceSelect,
    onStateChange: (playing) => {
      elBtnAutoStep.textContent = playing ? '⏹ 停止示範' : '▶ 語音示範';
      elBtnStopDemo.hidden = !playing;
    },
    onFinish: () => {
      evaluateCurrentStep(null, true);
    }
  });
  populateVoiceSelect(demoPlayer.getAvailableVoices());

  function getNextLessonId() {
    const idx = LESSON_ORDER.indexOf(state.lessonId);
    return idx >= 0 && idx < LESSON_ORDER.length - 1 ? LESSON_ORDER[idx + 1] : null;
  }

  function updateNextButtonLabel() {
    const isLast = state.stepIndex >= getLesson().steps.length - 1;
    if (!isLast) {
      elBtnNextStep.textContent = '下一步 →';
      return;
    }
    const nextId = getNextLessonId();
    if (nextId) {
      const nextLesson = LESSONS[nextId];
      elBtnNextStep.textContent = `進入 ${nextLesson.badge} →`;
    } else {
      elBtnNextStep.textContent = '全單元已完成 ✓';
    }
  }

  function evaluateCurrentStep(lastAction, silentToast) {
    const step = getStep();
    const res = step.check(engine, getCtx(), lastAction);
    if (res.feedbackText) {
      elFeedbackBox.hidden = false;
      elFeedbackBox.className = 'feedback-box ' + (res.feedbackType || 'ok');
      elFeedbackTitle.textContent = res.feedbackTitle || '提示';
      elFeedbackText.textContent = res.feedbackText;
    }
    const isLast = state.stepIndex >= getLesson().steps.length - 1;
    if (res.passed && !state.stepPassed) {
      state.stepPassed = true;
      elBtnNextStep.disabled = false;
      updateNextButtonLabel();
      if (!silentToast) {
        if (isLast) {
          showToast('🏆 本單元已全部完成！');
        } else {
          showToast('✓ 這一步已完成！請按上方「下一步」');
        }
      }
      updateProgressBar();
    } else if (!res.passed) {
      state.stepPassed = false;
      elBtnNextStep.disabled = true;
    }
  }

  function updateProgressBar() {
    const total = getLesson().steps.length;
    if (elStepSlider) {
      elStepSlider.min = '1';
      elStepSlider.max = String(total);
      elStepSlider.value = String(state.stepIndex + 1);
      const pct = total > 1 ? Math.round((state.stepIndex / (total - 1)) * 100) : 100;
      elStepSlider.style.setProperty('--pct', pct + '%');
    }
    if (elStepTicks) {
      elStepTicks.innerHTML = '';
      for (let i = 0; i < total; i++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'step-tick' + (i === state.stepIndex ? ' active' : (i < state.stepIndex ? ' done' : ''));
        btn.textContent = String(i + 1);
        btn.title = getLesson().steps[i].title;
        btn.addEventListener('click', () => jumpToStep(i));
        elStepTicks.appendChild(btn);
      }
    }
  }

  // 透過滑桿或步驟數字自由跳轉，並自動同步前序步驟的標準畫布狀態
  function jumpToStep(targetIndex) {
    const lesson = getLesson();
    const clamped = Math.max(0, Math.min(lesson.steps.length - 1, targetIndex));
    if (clamped === state.stepIndex && !demoPlayer.isPlaying && !dialogMgr.isOpen()) return;

    demoPlayer.stop();
    dialogMgr.close();
    cmdMgr.cancel(true);

    engine.entities = [];
    engine.undoStack = [];
    engine.previewEntities = [];
    state.stepFlags = {};
    state.stepPassed = false;
    engine.fitView(lesson.initialBounds);

    const ctx = getCtx();
    for (let i = 0; i < clamped; i++) {
      const prevStep = lesson.steps[i];
      if (typeof prevStep.onEnter === 'function') prevStep.onEnter(engine, ctx);
      if (typeof prevStep.autoComplete === 'function') prevStep.autoComplete(engine, ctx);
    }

    state.stepIndex = clamped;
    renderStepUI();
    appendLog(`已切換至「步驟 ${clamped + 1} / ${lesson.steps.length}：${getStep().title}」${clamped > 0 ? '（已自動補齊前序圖形）' : ''}`, 'cmd');
  }

  function renderStepUI() {
    const lesson = getLesson();
    const step = getStep();
    const ctx = getCtx();

    elStepCounter.textContent = `步驟 ${state.stepIndex + 1} / ${lesson.steps.length}`;
    elLessonBadge.textContent = lesson.badge;
    elVariantGroup.style.display = lesson.showVariant ? 'flex' : 'none';
    elVariantYGroup.style.display = lesson.showVariantY ? 'flex' : 'none';

    elStepTitle.textContent = step.title;
    elStepGoal.textContent = step.goal;
    elStepTip.textContent = typeof step.tip === 'function' ? step.tip(ctx) : step.tip;

    elStepActions.innerHTML = '';
    for (const html of step.actions(ctx)) {
      const li = document.createElement('li');
      li.innerHTML = html;
      elStepActions.appendChild(li);
    }

    // 該步驟若有對應的仿真 AutoCAD 設定視窗，顯示一鍵開啟按鈕
    if (step.quickDialog) {
      elStepQuickWrap.hidden = false;
      elBtnStepQuickDialog.textContent = step.quickDialog.label || '⚙ 開啟本步驟 AutoCAD 設定視窗';
    } else {
      elStepQuickWrap.hidden = true;
    }

    if (lesson.rubric && lesson.rubric.length) {
      elRubricCard.hidden = false;
      elRubricList.innerHTML = '';
      for (const r of lesson.rubric) {
        const li = document.createElement('li');
        li.textContent = r;
        elRubricList.appendChild(li);
      }
    } else {
      elRubricCard.hidden = true;
    }

    // 幽靈引導圖元、目標點與剖面區
    if (typeof step.onEnter === 'function') {
      step.onEnter(engine, ctx);
    }
    const guide = step.guides(ctx);
    engine.guideEntities = guide.entities || [];
    engine.guideTargets = guide.targets || [];
    engine.hatchZones = guide.hatchZones || [];
    engine.forbiddenHatchZones = guide.forbiddenHatchZones || [];
    engine.showGuides = state.mode === 'guided';
    engine.render();

    // 高亮推薦指令按鈕（僅 Lv.1）
    document.querySelectorAll('.tool-btn').forEach(btn => {
      const isRec = state.mode === 'guided' && step.recommendedCmd && btn.dataset.cmd === step.recommendedCmd;
      btn.classList.toggle('recommended', Boolean(isRec));
    });

    // 最後通關步沒有示範腳本時停用示範鈕
    const hasDemo = Boolean(window.getDemoScript(step.id, ctx));
    elBtnAutoStep.disabled = !hasDemo;

    elFeedbackBox.hidden = true;
    state.stepPassed = false;
    elBtnNextStep.disabled = true;
    updateNextButtonLabel();

    evaluateCurrentStep(null, true);
    updateProgressBar();
  }

  function loadLesson(lessonId) {
    demoPlayer.stop();
    dialogMgr.close();
    state.lessonId = lessonId;
    state.stepIndex = 0;
    state.stepPassed = false;
    state.stepFlags = {};
    elLessonSelect.value = lessonId;
    cmdMgr.cancel(true);
    engine.entities = [];
    engine.undoStack = [];
    elCmdLog.innerHTML = '';
    const lesson = getLesson();
    appendLog(`=== 已載入 ${lesson.title} ===`, 'cmd');
    appendLog('提示：點上方「▶ 語音示範」可看老師滑鼠移動＋語音一步步帶你畫！', 'muted');
    renderStepUI();
    engine.fitView(lesson.initialBounds);
  }

  // 工具列按鈕
  document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (demoPlayer.isPlaying) demoPlayer.stop();
      cmdMgr.start(btn.dataset.cmd);
      elCmdInput.focus();
    });
  });

  // 指令列送出
  elCmdForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (demoPlayer.isPlaying) demoPlayer.stop();
    const val = elCmdInput.value;
    elCmdInput.value = '';
    cmdMgr.handleTextInput(val);
    elCmdInput.focus();
  });

  elBtnCancel.addEventListener('click', () => {
    if (demoPlayer.isPlaying) demoPlayer.stop();
    cmdMgr.cancel();
    elCmdInput.focus();
  });

  // 畫布按右鍵：若本步驟有右鍵快顯設定視窗，直接彈出仿真 AutoCAD 繪圖區右鍵選單
  canvas.addEventListener('contextmenu', (e) => {
    const step = getStep();
    if (step && step.quickDialog && step.quickDialog.id === 'right_click_setup') {
      e.preventDefault();
      if (demoPlayer.isPlaying) demoPlayer.stop();
      dialogMgr.open('right_click_setup', { view: 'context' });
      appendLog('已開啟繪圖區滑鼠右鍵快顯功能表！請點選最下方的「選項(O)...」。', 'info');
    }
  });

  // 右側面板快捷開啟本步驟 AutoCAD 對話框按鈕
  elBtnStepQuickDialog.addEventListener('click', () => {
    const step = getStep();
    if (!step || !step.quickDialog) return;
    if (demoPlayer.isPlaying) demoPlayer.stop();
    dialogMgr.open(step.quickDialog.id, step.quickDialog.opts || {});
  });

  // 鍵盤全域快捷鍵
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (demoPlayer.isPlaying) demoPlayer.stop();
      if (dialogMgr.isOpen()) { dialogMgr.close(); return; }
      cmdMgr.cancel();
      return;
    }
    if (e.key === 'F3') { e.preventDefault(); toggleStatus('osnap'); return; }
    if (e.key === 'F7') { e.preventDefault(); toggleStatus('grid'); return; }
    if (e.key === 'F8') { e.preventDefault(); toggleStatus('ortho'); return; }
    const tag = document.activeElement && document.activeElement.tagName;
    if (!demoPlayer.isPlaying && !dialogMgr.isOpen() && tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA' && e.key.length === 1 && /^[a-zA-Z0-9@\-,.]$/.test(e.key) && !e.ctrlKey && !e.altKey) {
      elCmdInput.focus();
    }
  });

  // 座標即時顯示
  canvas.addEventListener('mousemove', () => {
    const p = engine.activeSnap || engine.mouseWorld;
    const snapTag = engine.activeSnap ? ` [${engine.activeSnap.label}]` : '';
    elCoordReadout.textContent = `座標：${p.x.toFixed(1)}, ${p.y.toFixed(1)} mm${snapTag}`;
  });

  // 底部狀態開關
  const btnGrid = document.getElementById('toggleGrid');
  const btnOrtho = document.getElementById('toggleOrtho');
  const btnOsnap = document.getElementById('toggleOsnap');

  function toggleStatus(which) {
    if (which === 'grid') {
      engine.showGrid = !engine.showGrid;
      btnGrid.classList.toggle('on', engine.showGrid);
      appendLog(`格線 (F7)：${engine.showGrid ? '開啟' : '關閉'}`, 'muted');
    } else if (which === 'ortho') {
      engine.ortho = !engine.ortho;
      btnOrtho.classList.toggle('on', engine.ortho);
      appendLog(`正交模式 (F8)：${engine.ortho ? '開啟' : '關閉'}`, 'muted');
    } else if (which === 'osnap') {
      engine.osnapEnabled = !engine.osnapEnabled;
      btnOsnap.classList.toggle('on', engine.osnapEnabled);
      appendLog(`物件鎖點 (F3)：${engine.osnapEnabled ? '開啟' : '關閉'}`, 'muted');
    }
    engine.render();
  }

  btnGrid.addEventListener('click', () => toggleStatus('grid'));
  btnOrtho.addEventListener('click', () => toggleStatus('ortho'));
  btnOsnap.addEventListener('click', () => toggleStatus('osnap'));

  // 語音開關、角色選單與語速
  elBtnVoiceToggle.addEventListener('click', () => {
    const next = !demoPlayer.voiceEnabled;
    demoPlayer.setVoiceEnabled(next);
    elBtnVoiceToggle.classList.toggle('on', next);
    elBtnVoiceToggle.textContent = next ? '🔊 語音開' : '🔇 靜音';
  });

  if (elVoiceSelect) {
    elVoiceSelect.addEventListener('change', () => {
      demoPlayer.setVoice(elVoiceSelect.value);
      const label = elVoiceSelect.options[elVoiceSelect.selectedIndex]?.textContent || '';
      appendLog(`已切換教學語音：${label}`, 'info');
      demoPlayer.previewVoice();
    });
  }

  elSpeechRate.addEventListener('change', () => {
    demoPlayer.setSpeechRate(Number(elSpeechRate.value));
  });

  // 步驟滑桿即時拖曳切換
  if (elStepSlider) {
    elStepSlider.addEventListener('input', () => {
      jumpToStep(Number(elStepSlider.value) - 1);
    });
  }

  // 單元切換、變更設計 X / Y 切換、引導模式切換
  elLessonSelect.addEventListener('change', () => loadLesson(elLessonSelect.value));

  elVariantX.addEventListener('change', () => {
    demoPlayer.stop();
    state.variantX = Number(elVariantX.value);
    const qVal = (40 - state.variantX) / 2 - 2;
    appendLog(`已切換變更設計 X = ${state.variantX} mm（半寬 = ${state.variantX / 2} mm，左視 ? = ${qVal} mm）`, 'cmd');
    renderStepUI();
  });

  elVariantY.addEventListener('change', () => {
    demoPlayer.stop();
    state.variantY = Number(elVariantY.value);
    appendLog(`已切換變更設計 Y = ${state.variantY} 個（PCD Ø50 等分 M5 螺絲孔）`, 'cmd');
    renderStepUI();
  });

  elModeToggle.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      elModeToggle.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
      appendLog(`切換引導模式：${state.mode === 'guided' ? 'Lv.1 手把手引導' : 'Lv.2 獨立練習（隱藏引導線）'}`, 'info');
      renderStepUI();
    });
  });

  // ▶ 語音示範（逐步動畫＋語音解說）
  elBtnAutoStep.addEventListener('click', () => {
    if (demoPlayer.isPlaying) {
      demoPlayer.stop();
      appendLog('已停止語音示範。', 'muted');
      return;
    }
    const step = getStep();
    const ctx = getCtx();
    const script = window.getDemoScript(step.id, ctx);
    if (!script) return;
    appendLog(`【開始語音示範】${step.title}`, 'cmd');
    demoPlayer.play(script, step, ctx);
  });

  elBtnStopDemo.addEventListener('click', () => {
    demoPlayer.stop();
    appendLog('已手動停止示範。', 'muted');
  });

  // 示範播完後選項 A：清除示範，換我親手畫一次！
  elBtnPracticeMyself.addEventListener('click', () => {
    demoPlayer.restoreBeforeDemo();
    state.stepFlags = {};
    state.stepPassed = false;
    elBtnNextStep.disabled = true;
    elFeedbackBox.hidden = false;
    elFeedbackBox.className = 'feedback-box ok';
    elFeedbackTitle.textContent = '輪到你動手囉！';
    elFeedbackText.textContent = '已清除剛才的示範成果，照著剛剛老師的滑鼠操作步驟親手做一遍吧！';
    appendLog('已清除示範，現在換你親手操作！', 'info');
    updateProgressBar();
  });

  // 示範播完後選項 B：保留成果，繼續下一步
  elBtnKeepAndNext.addEventListener('click', () => {
    demoPlayer.keepDemoResult();
    evaluateCurrentStep(null, true);
    if (state.stepIndex < getLesson().steps.length - 1) {
      cmdMgr.cancel(true);
      state.stepFlags = {};
      state.stepIndex++;
      renderStepUI();
    }
  });

  elBtnResetStep.addEventListener('click', () => {
    loadLesson(state.lessonId);
  });

  elBtnNextStep.addEventListener('click', () => {
    demoPlayer.stop();
    dialogMgr.close();
    const lesson = getLesson();
    if (state.stepIndex < lesson.steps.length - 1) {
      cmdMgr.cancel(true);
      state.stepFlags = {};
      state.stepIndex++;
      renderStepUI();
    } else {
      const nextId = getNextLessonId();
      if (nextId) loadLesson(nextId);
    }
  });

  // 啟動預設載入單元 0-0（陳添財老師前置作業起點）
  loadLesson('lesson-0-0');
})();
