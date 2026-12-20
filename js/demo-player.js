// js/demo-player.js
// 虛擬老師逐步示範播放器：平滑虛擬滑鼠移動 + 點擊水波紋 + 觸發真實鎖點預覽 + 指令列逐字打字 + Web Speech API 繁中語音與同步字幕

(function (global) {
  'use strict';

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  class DemoPlayer {
    constructor(opts) {
      this.engine = opts.engine;
      this.cmdMgr = opts.cmdMgr;
      this.dialogMgr = opts.dialogMgr || null;
      this.cmdInput = opts.cmdInput;
      this.cursorEl = opts.cursorEl;
      this.rippleEl = opts.rippleEl;
      this.subtitleBar = opts.subtitleBar;
      this.subtitleText = opts.subtitleText;
      this.choiceBar = opts.choiceBar;
      this.onFinish = opts.onFinish || (() => {});
      this.onStateChange = opts.onStateChange || (() => {});

      this.voiceEnabled = true;
      this.speechRate = 1.0; // 標準自然語速
      this.selectedVoiceKey = 'mp3:hsiaochen'; // 預設使用預錄微軟曉臻自然女聲 MP3（離線／全瀏覽器通用）
      this.isPlaying = false;
      this.runToken = 0;
      this.cursorPos = { x: window.innerWidth * 0.4, y: window.innerHeight * 0.45 };
      this.preDemoSnapshot = null;
      this._currentAudio = null;
      this._voices = [];
      this._preferredVoice = null;
      this.onVoicesReady = opts.onVoicesReady || (() => {});
      this._initVoices();
    }

    _scoreVoice(v) {
      const n = v.name || '';
      const lang = v.lang || '';
      if (/HsiaoChen/i.test(n)) return 100; // Microsoft 曉臻 Neural (Edge)
      if (/HsiaoYu/i.test(n)) return 92;    // Microsoft 曉雨 Neural (Edge)
      if (/YunJhe/i.test(n)) return 88;     // Microsoft 雲哲 Neural (Edge)
      if (/zh[-_]TW/i.test(lang) && /Google/i.test(n)) return 85; // Chrome 雲端台灣女聲
      if (/zh[-_]TW/i.test(lang) && v.localService === false) return 80;
      if (/zh[-_]TW/i.test(lang) && /Yating/i.test(n)) return 50;
      if (/zh[-_]TW/i.test(lang) && /Hanhan/i.test(n)) return 45;
      if (/zh[-_]TW/i.test(lang)) return 40;
      if (/^zh/i.test(lang)) return 20;
      return 0;
    }

    _initVoices() {
      const pick = () => {
        const all = ('speechSynthesis' in window) ? (window.speechSynthesis.getVoices() || []) : [];
        this._voices = all
          .filter(v => /^zh/i.test(v.lang || ''))
          .sort((a, b) => this._scoreVoice(b) - this._scoreVoice(a));
        this._preferredVoice = this._voices[0] || null;
        this.onVoicesReady(this.getAvailableVoices());
      };
      pick();
      if ('speechSynthesis' in window && window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = pick;
      }
    }

    getAvailableVoices() {
      const list = [];
      const hasMp3 = Boolean(global.HSIAOCHEN_AUDIO_MAP && Object.keys(global.HSIAOCHEN_AUDIO_MAP).length > 0);
      if (hasMp3) {
        list.push({ key: 'mp3:hsiaochen', label: '曉臻 (微軟自然女聲・離線)' });
      }
      this._voices.forEach(v => {
        const clean = (v.name || '')
          .replace(/ - Chinese \(Traditional, Taiwan\)/i, '')
          .replace(/Online \(Natural\)/i, '自然');
        list.push({ key: 'web:' + v.name, label: clean });
      });
      return list;
    }

    setVoice(key) {
      this.selectedVoiceKey = key || 'mp3:hsiaochen';
    }

    previewVoice() {
      if (!this.voiceEnabled) return;
      const sample = '你好，我是曉臻老師！準備好一起學 AutoCAD 了嗎？';
      const token = this.runToken;
      this.speak(sample, token, true);
    }

    setVoiceEnabled(on) {
      this.voiceEnabled = Boolean(on);
      if (!this.voiceEnabled) this._stopSpeech();
    }

    setSpeechRate(rate) {
      this.speechRate = Number(rate) || 1.0;
      if (this._currentAudio) {
        try { this._currentAudio.playbackRate = this.speechRate; } catch (_) {}
      }
    }

    _stopSpeech() {
      if (this._currentAudio) {
        try {
          this._currentAudio.pause();
          this._currentAudio.src = '';
        } catch (_) {}
        this._currentAudio = null;
      }
      if ('speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
    }

    _playMp3(url, token) {
      return new Promise(resolve => {
        let done = false;
        const finish = (ok) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          if (this._currentAudio === audio) this._currentAudio = null;
          resolve(ok);
        };
        this._stopSpeech();
        const audio = new Audio(url);
        audio.playbackRate = this.speechRate;
        this._currentAudio = audio;
        audio.onended = () => setTimeout(() => finish(true), 160);
        audio.onerror = () => finish(false);
        const timer = setTimeout(() => finish(true), 22000);
        const p = audio.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => finish(false));
        }
      });
    }

    async speak(text, token, silentSubtitle) {
      if (!text) return;
      if (!silentSubtitle) {
        this.subtitleText.textContent = text;
        this.subtitleBar.hidden = false;
      }

      // 依字數估算最基本的閱讀時間，確保即使沒開聲音也能看得清楚
      const readMs = Math.max(1300, Math.min(5200, text.length * (135 / this.speechRate)));

      if (!this.voiceEnabled) {
        await this._sleepChecked(readMs, token);
        return;
      }

      // 1. 若選擇「曉臻自然女聲 MP3」且語音包有對應音檔，優先播放高音質 MP3
      const map = global.HSIAOCHEN_AUDIO_MAP || null;
      if (this.selectedVoiceKey === 'mp3:hsiaochen' && map && map[text.trim()]) {
        const ok = await this._playMp3(map[text.trim()], token);
        if (ok || token !== this.runToken) return;
      }

      // 2. 退回瀏覽器 Web Speech API（依使用者選取角色或最佳自然語音排序）
      if (!('speechSynthesis' in window)) {
        await this._sleepChecked(readMs, token);
        return;
      }

      let chosen = this._preferredVoice;
      if (this.selectedVoiceKey && this.selectedVoiceKey.startsWith('web:')) {
        const targetName = this.selectedVoiceKey.slice(4);
        chosen = this._voices.find(v => v.name === targetName) || chosen;
      }

      await new Promise(resolve => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(fallbackTimer);
          resolve();
        };

        this._stopSpeech();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'zh-TW';
        utter.rate = this.speechRate;
        if (chosen) utter.voice = chosen;
        utter.onend = () => setTimeout(finish, 220);
        utter.onerror = () => finish();

        const fallbackTimer = setTimeout(finish, readMs + 2800);
        try {
          window.speechSynthesis.speak(utter);
        } catch (_) {
          clearTimeout(fallbackTimer);
          setTimeout(finish, readMs);
        }
      });
    }

    async _sleepChecked(ms, token) {
      const start = performance.now();
      while (performance.now() - start < ms) {
        if (token !== this.runToken) return;
        await sleep(40);
      }
    }

    _showCursor(x, y) {
      this.cursorPos = { x, y };
      this.cursorEl.hidden = false;
      this.cursorEl.style.left = x + 'px';
      this.cursorEl.style.top = y + 'px';
    }

    async moveToScreen(tx, ty, durationMs, token, syncCanvas) {
      const sx = this.cursorPos.x;
      const sy = this.cursorPos.y;
      const dur = Math.max(180, durationMs || 650);
      const t0 = performance.now();

      return new Promise(resolve => {
        const tick = (now) => {
          if (token !== this.runToken) { resolve(); return; }
          const p = Math.min(1, (now - t0) / dur);
          // easeInOutCubic 平滑移動
          const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
          const cx = sx + (tx - sx) * ease;
          const cy = sy + (ty - sy) * ease;
          this._showCursor(cx, cy);

          if (syncCanvas) {
            const rect = this.engine.canvas.getBoundingClientRect();
            const relX = cx - rect.left;
            const relY = cy - rect.top;
            this.engine.mouseScreen = { x: relX, y: relY };
            this.engine.mouseWorld = this.engine.screenToWorld(relX, relY);
            this.engine.mouseInside = true;
            if (this.engine.onCursorMove) this.engine.onCursorMove(this.engine.mouseWorld);
            this.engine.render();
          }

          if (p < 1) {
            requestAnimationFrame(tick);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(tick);
      });
    }

    async triggerRipple(x, y, token) {
      if (token !== this.runToken) return;
      this.rippleEl.style.left = x + 'px';
      this.rippleEl.style.top = y + 'px';
      this.rippleEl.hidden = false;
      this.rippleEl.classList.remove('pop');
      // 強制 reflow 重啟動畫
      void this.rippleEl.offsetWidth;
      this.rippleEl.classList.add('pop');
      await this._sleepChecked(380, token);
      if (token === this.runToken) this.rippleEl.hidden = true;
    }

    _getElementCenter(el) {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }

    _worldToViewport(wx, wy) {
      const rect = this.engine.canvas.getBoundingClientRect();
      const s = this.engine.worldToScreen(wx, wy);
      return { x: rect.left + s.x, y: rect.top + s.y };
    }

    async play(actions, step, ctx) {
      this.stop(true);
      const token = ++this.runToken;
      this.isPlaying = true;
      this.choiceBar.hidden = true;
      this.onStateChange(true);

      // 儲存示範前的畫布狀態，讓學生播完可一鍵「清除示範，換我親手畫」
      this.preDemoSnapshot = JSON.parse(JSON.stringify(this.engine.entities));
      this.cmdMgr.cancel(true);
      if (this.dialogMgr) this.dialogMgr.close();

      // 虛擬游標起點設在畫布中央附近
      const canvasRect = this.engine.canvas.getBoundingClientRect();
      this._showCursor(canvasRect.left + canvasRect.width * 0.5, canvasRect.top + canvasRect.height * 0.5);

      for (const a of actions) {
        if (token !== this.runToken) break;

        if (a.act === 'say') {
          await this.speak(a.text, token);
        } else if (a.act === 'clickTool') {
          const btn = document.querySelector(`.tool-btn[data-cmd="${a.cmd}"]`);
          const speakPromise = this.speak(a.text, token);
          if (btn) {
            const pt = this._getElementCenter(btn);
            await this.moveToScreen(pt.x, pt.y, 700, token, false);
            if (token !== this.runToken) break;
            await this.triggerRipple(pt.x, pt.y, token);
          }
          if (token !== this.runToken) break;
          this.cmdMgr.start(a.cmd);
          await speakPromise;
          await this._sleepChecked(220, token);
        } else if (a.act === 'clickCanvas') {
          const vp = this._worldToViewport(a.x, a.y);
          const speakPromise = this.speak(a.text, token);
          await this.moveToScreen(vp.x, vp.y, 780, token, true);
          if (token !== this.runToken) break;
          // 停頓一下讓學生清楚看到綠色鎖點標記亮起
          await this._sleepChecked(360, token);
          if (token !== this.runToken) break;
          await this.triggerRipple(vp.x, vp.y, token);
          this.cmdMgr.handleCanvasClick({ x: a.x, y: a.y });
          await speakPromise;
          await this._sleepChecked(240, token);
        } else if (a.act === 'typeCmd') {
          const pt = this._getElementCenter(this.cmdInput);
          const speakPromise = this.speak(a.text, token);
          await this.moveToScreen(pt.x, pt.y, 600, token, false);
          if (token !== this.runToken) break;
          await this.triggerRipple(pt.x, pt.y, token);
          this.cmdInput.focus();
          this.cmdInput.value = '';
          const str = String(a.value);
          for (let i = 0; i < str.length; i++) {
            if (token !== this.runToken) break;
            this.cmdInput.value += str[i];
            await this._sleepChecked(150, token);
          }
          await this._sleepChecked(300, token);
          if (token !== this.runToken) break;
          const typed = this.cmdInput.value;
          this.cmdInput.value = '';
          this.cmdMgr.handleTextInput(typed);
          await speakPromise;
          await this._sleepChecked(260, token);
        } else if (a.act === 'cancel') {
          const escBtn = document.getElementById('btnCancelCmd');
          const speakPromise = a.text ? this.speak(a.text, token) : Promise.resolve();
          if (escBtn) {
            const pt = this._getElementCenter(escBtn);
            await this.moveToScreen(pt.x, pt.y, 500, token, false);
            await this.triggerRipple(pt.x, pt.y, token);
          }
          if (token !== this.runToken) break;
          this.cmdMgr.cancel(true);
          await speakPromise;
        } else if (a.act === 'openDialog') {
          const speakPromise = this.speak(a.text, token);
          if (this.dialogMgr) this.dialogMgr.open(a.dialog, a.opts || {});
          await this._sleepChecked(320, token);
          await speakPromise;
        } else if (a.act === 'clickDom') {
          const el = document.querySelector(a.selector);
          const speakPromise = this.speak(a.text, token);
          if (el) {
            if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'nearest' });
            const pt = this._getElementCenter(el);
            await this.moveToScreen(pt.x, pt.y, a.dur || 620, token, false);
            if (token !== this.runToken) break;
            el.classList.add('demo-dom-focus');
            await this._sleepChecked(240, token);
            if (token !== this.runToken) { el.classList.remove('demo-dom-focus'); break; }
            await this.triggerRipple(pt.x, pt.y, token);
            el.click();
            el.classList.remove('demo-dom-focus');
          }
          await speakPromise;
          await this._sleepChecked(220, token);
        } else if (a.act === 'typeDom') {
          const el = document.querySelector(a.selector);
          const speakPromise = this.speak(a.text, token);
          if (el) {
            if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'nearest' });
            const pt = this._getElementCenter(el);
            await this.moveToScreen(pt.x, pt.y, 520, token, false);
            if (token !== this.runToken) break;
            el.classList.add('demo-dom-focus');
            await this.triggerRipple(pt.x, pt.y, token);
            el.focus();
            el.value = '';
            const str = String(a.value);
            for (let i = 0; i < str.length; i++) {
              if (token !== this.runToken) break;
              el.value += str[i];
              el.dispatchEvent(new Event('input', { bubbles: true }));
              await this._sleepChecked(110, token);
            }
            el.dispatchEvent(new Event('change', { bubbles: true }));
            await this._sleepChecked(220, token);
            el.classList.remove('demo-dom-focus');
          }
          await speakPromise;
          await this._sleepChecked(180, token);
        } else if (a.act === 'selectDom') {
          const el = document.querySelector(a.selector);
          const speakPromise = this.speak(a.text, token);
          if (el) {
            if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'nearest' });
            const pt = this._getElementCenter(el);
            await this.moveToScreen(pt.x, pt.y, 540, token, false);
            if (token !== this.runToken) break;
            el.classList.add('demo-dom-focus');
            await this.triggerRipple(pt.x, pt.y, token);
            el.value = a.value;
            el.dispatchEvent(new Event('change', { bubbles: true }));
            await this._sleepChecked(280, token);
            el.classList.remove('demo-dom-focus');
          }
          await speakPromise;
          await this._sleepChecked(180, token);
        } else if (a.act === 'checkDom') {
          const el = document.querySelector(a.selector);
          const speakPromise = this.speak(a.text, token);
          if (el) {
            if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'nearest' });
            const pt = this._getElementCenter(el);
            await this.moveToScreen(pt.x, pt.y, 540, token, false);
            if (token !== this.runToken) break;
            el.classList.add('demo-dom-focus');
            await this.triggerRipple(pt.x, pt.y, token);
            el.checked = a.checked !== false;
            el.dispatchEvent(new Event('change', { bubbles: true }));
            await this._sleepChecked(260, token);
            el.classList.remove('demo-dom-focus');
          }
          await speakPromise;
          await this._sleepChecked(180, token);
        } else if (a.act === 'closeDialog') {
          if (this.dialogMgr) this.dialogMgr.close();
          if (a.text) await this.speak(a.text, token);
        } else if (a.act === 'completeRest') {
          await this.speak(a.text, token);
          if (token !== this.runToken) break;
          if (step && typeof step.autoComplete === 'function') {
            step.autoComplete(this.engine, ctx);
          }
          await this._sleepChecked(450, token);
        }
      }

      if (token !== this.runToken) return;

      this.cmdMgr.cancel(true);
      this.cursorEl.hidden = true;
      this.engine.mouseInside = false;
      this.engine.activeSnap = null;
      this.engine.render();

      await this.speak('示範完成囉！你可以按「換我親手畫一次」清除剛才的示範自己練習，或選擇「保留成果繼續下一步」。', token);
      if (token !== this.runToken) return;

      this.isPlaying = false;
      this.onStateChange(false);
      this.choiceBar.hidden = false;
      this.onFinish('completed');
    }

    // 學生選擇「清除示範，換我親手畫一次」
    restoreBeforeDemo() {
      this._stopSpeech();
      if (this.dialogMgr) this.dialogMgr.close();
      if (this.preDemoSnapshot) {
        this.engine.entities = JSON.parse(JSON.stringify(this.preDemoSnapshot));
        this.engine.previewEntities = [];
        this.engine.render();
      }
      this.choiceBar.hidden = true;
      this.subtitleBar.hidden = true;
    }

    // 學生選擇「保留成果，繼續下一步」
    keepDemoResult() {
      this._stopSpeech();
      this.preDemoSnapshot = null;
      this.choiceBar.hidden = true;
      this.subtitleBar.hidden = true;
    }

    stop(silent) {
      this.runToken++;
      this._stopSpeech();
      this.isPlaying = false;
      if (this.dialogMgr) this.dialogMgr.close();
      this.cursorEl.hidden = true;
      this.rippleEl.hidden = true;
      this.choiceBar.hidden = true;
      if (!silent) {
        this.subtitleBar.hidden = true;
      }
      this.onStateChange(false);
    }
  }

  global.DemoPlayer = DemoPlayer;
})(window);
