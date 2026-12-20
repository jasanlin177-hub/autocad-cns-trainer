// js/commands.js
// AutoCAD Mechanical 2027 精簡指令狀態機：支援按鈕點擊、指令列輸入、絕對/相對座標與方向距離輸入

(function (global) {
  'use strict';

  const { dist, round2 } = global.CadMath;

  const COMMAND_ALIASES = {
    L: 'LINE', LINE: 'LINE',
    LH: 'AMHIDDEN', HID: 'AMHIDDEN', AMHIDDEN: 'AMHIDDEN',
    C: 'CIRCLE', CIRCLE: 'CIRCLE',
    REC: 'RECTANG', RECTANG: 'RECTANG', AMRECTANG: 'RECTANG',
    CL: 'AMCENTLINE', AMCENTLINE: 'AMCENTLINE', CENTERLINE: 'AMCENTLINE',
    O: 'OFFSET', OFFSET: 'OFFSET',
    F: 'FILLET', FILLET: 'FILLET',
    H: 'BHATCH', BH: 'BHATCH', HATCH: 'BHATCH', BHATCH: 'BHATCH',
    SURF: 'AMSURFSYM', AMSURFSYM: 'AMSURFSYM', RA: 'AMSURFSYM',
    DIM: 'AMPOWERDIM', DLI: 'AMPOWERDIM', AMPOWERDIM: 'AMPOWERDIM',
    AMHOLE: 'AMHOLE', HOLE: 'AMHOLE', M5: 'AMHOLE',
    LIMITS: 'LIMITS',
    SAVETIME: 'SAVETIME',
    DIMFIT: 'DIMFIT',
    '-LT': 'LINETYPE_CREATE', '-LINETYPE': 'LINETYPE_CREATE',
    LT: 'LINETYPE_LOAD', LINETYPE: 'LINETYPE_LOAD',
    LA: 'LAYER_SETUP', LAYER: 'LAYER_SETUP',
    ST: 'STYLE_SETUP', STYLE: 'STYLE_SETUP',
    D: 'DIMSTYLE_SETUP', DIMSTYLE: 'DIMSTYLE_SETUP',
    UNITS: 'UNITS_SETUP', UN: 'UNITS_SETUP',
    OPTIONS: 'OPTIONS_SETUP', OP: 'OPTIONS_SETUP', RC: 'OPTIONS_SETUP',
    T: 'MTEXT_SETUP', MT: 'MTEXT_SETUP', MTEXT: 'MTEXT_SETUP',
    X: 'EXPLODE', EXPLODE: 'EXPLODE',
    TR: 'TRIM', TRIM: 'TRIM',
    SAVEAS: 'SAVEAS',
    U: 'UNDO', UNDO: 'UNDO',
    Z: 'ZOOM', ZOOM: 'ZOOM', ZE: 'ZOOM'
  };

  function pointInPolygon(pt, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      const intersect = ((yi > pt.y) !== (yj > pt.y)) &&
        (pt.x < ((xj - xi) * (pt.y - yi)) / ((yj - yi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function parseCoordInput(raw, anchor) {
    const text = raw.trim();
    const isRel = text.startsWith('@');
    const body = isRel ? text.slice(1) : text;
    if (body.includes(',')) {
      const parts = body.split(',').map(s => Number(s.trim()));
      if (parts.length === 2 && parts.every(n => Number.isFinite(n))) {
        if (isRel && anchor) {
          return { x: round2(anchor.x + parts[0]), y: round2(anchor.y + parts[1]) };
        }
        return { x: round2(parts[0]), y: round2(parts[1]) };
      }
    }
    return null;
  }

  class CommandManager {
    constructor(engine, hooks) {
      this.engine = engine;
      this.hooks = hooks || {}; // { log, onAction, onCommandStateChange }
      this.active = null; // { name, stage, data }
      this.lastCommand = null;
      this.filletRadius = 10;
      this.offsetDistance = 10;
      this.surfRa = 'Ra 0.8';

      this._bindCanvasClick();
    }

    log(msg, type) {
      if (this.hooks.log) this.hooks.log(msg, type || 'info');
    }

    notifyAction(action) {
      if (this.hooks.onAction) this.hooks.onAction(action);
    }

    notifyState() {
      if (this.hooks.onCommandStateChange) {
        this.hooks.onCommandStateChange(this.active);
      }
    }

    cancel(silent) {
      this.active = null;
      this.engine.previewEntities = [];
      this.engine.cursorHint = '';
      this.engine.render();
      if (!silent) this.log('*取消* — 請點選工具列按鈕或輸入指令', 'muted');
      this.notifyState();
    }

    start(rawName) {
      const key = String(rawName || '').trim().toUpperCase();
      const cmd = COMMAND_ALIASES[key];
      if (!cmd) {
        this.log(`未知指令「${rawName}」。可用：L、LH(隱藏線)、C、REC、AMCENTLINE、O、F、H(剖面線)、AMSURFSYM、AMHOLE、AMPOWERDIM、U、Z`, 'warn');
        return false;
      }

      if (cmd === 'UNDO') {
        const ok = this.engine.undo();
        this.log(ok ? 'UNDO：已復原上一步。' : '沒有可復原的紀錄。', 'info');
        this.notifyAction({ type: 'UNDO' });
        return true;
      }
      if (cmd === 'ZOOM') {
        this.engine.fitView();
        this.log('ZOOM：已縮放至最適合檢視範圍。', 'info');
        this.notifyAction({ type: 'ZOOM' });
        return true;
      }

      // 前置作業環境設定指令（單元 0-0 ~ 0-3 專用）
      if (cmd === 'LIMITS') {
        this.active = { name: 'LIMITS', stage: 'p1', data: {} };
        this.log('LIMITS (圖面範圍)：指定左下角 <0,0>（輸入 0,0 按 Enter）', 'cmd');
        this._updateHint(); this.notifyState(); return true;
      }
      if (cmd === 'SAVETIME') {
        this.active = { name: 'SAVETIME', stage: 'val', data: {} };
        this.log('SAVETIME (自動儲存間隔分鐘數)：輸入新值（建議輸入 5 按 Enter）', 'cmd');
        this._updateHint(); this.notifyState(); return true;
      }
      if (cmd === 'DIMFIT') {
        this.active = { name: 'DIMFIT', stage: 'val', data: {} };
        this.log('DIMFIT (標註文字填入系統變數)：輸入新值 <3>（請輸入 2 按 Enter）', 'cmd');
        this._updateHint(); this.notifyState(); return true;
      }
      if (cmd === 'LINETYPE_CREATE' || cmd === 'LINETYPE_LOAD') {
        if (this.hooks.openDialog) {
          this.log(`${key}：已開啟 CNS 線型建立與載入視窗（請建立 cns.lin 並載入 5 條線型）。`, 'cmd');
          this.hooks.openDialog('linetype_mgr');
          return true;
        }
        this.log('-LT：已建立 CNS 線型定義檔 cns.lin（cen20 / cen10 / cen4 / chain / hid）！', 'ok');
        this.notifyAction({ type: 'LINETYPE_SETUP' });
        return true;
      }
      if (cmd === 'LAYER_SETUP') {
        if (this.hooks.openDialog) {
          this.log('LA：已開啟「圖層性質管理員」，請依陳添財老師標準表完成 9 大圖層設定！', 'cmd');
          this.hooks.openDialog('layer_mgr');
          return true;
        }
        this.log('LA (圖層性質管理員)：已檢視／建立 CNS 9 大標準圖層。', 'ok');
        this.notifyAction({ type: 'LAYER_SETUP' });
        return true;
      }
      if (cmd === 'STYLE_SETUP') {
        if (this.hooks.openDialog) {
          this.log('ST：已開啟「文字型式」視窗，請新建 cns 字型（isocp3.shx ＋ chineset.shx，寬度係數 0.75）。', 'cmd');
          this.hooks.openDialog('text_style');
          return true;
        }
        this.log('ST (文字型式)：已建立 cns 字型。', 'ok');
        this.notifyAction({ type: 'STYLE_SETUP' });
        return true;
      }
      if (cmd === 'DIMSTYLE_SETUP') {
        if (this.hooks.openDialog) {
          this.log('DIMSTYLE：已開啟「標註型式管理員」，請建立 cns 標註型式與直徑子型式！', 'cmd');
          this.hooks.openDialog('dim_style');
          return true;
        }
        this.log('DIMSTYLE (標註型式)：已建立 cns 標註型式及直徑子型式。', 'ok');
        this.notifyAction({ type: 'DIMSTYLE_SETUP' });
        return true;
      }
      if (cmd === 'UNITS_SETUP') {
        if (this.hooks.openDialog) {
          this.log('UNITS：已開啟「圖面單位」與「選項」設定視窗！', 'cmd');
          this.hooks.openDialog('units_options');
          return true;
        }
        this.log('UNITS (圖面單位)：已設定 0.00 與公釐。', 'ok');
        this.notifyAction({ type: 'UNITS_SETUP' });
        return true;
      }
      if (cmd === 'OPTIONS_SETUP') {
        if (this.hooks.openDialog) {
          this.log('OPTIONS：已開啟「滑鼠右鍵快顯 → 選項 → 右鍵自訂」視窗！', 'cmd');
          this.hooks.openDialog('right_click_setup', { view: 'context' });
          return true;
        }
        this.log('OPTIONS：已設定時間敏感滑鼠右鍵 250ms。', 'ok');
        this.notifyAction({ type: 'RIGHT_CLICK_SETUP', duration: 250 });
        return true;
      }
      if (cmd === 'MTEXT_SETUP') {
        if (this.hooks.openDialog) {
          this.log('T (MTEXT)：已開啟多行文字編輯器（請設 cns、字高 5、正中 MC、置中對齊）。', 'cmd');
          this.hooks.openDialog('mtext_panel');
          return true;
        }
        this.log('MTEXT：標題欄文字已填入。', 'ok');
        this.notifyAction({ type: 'MTEXT_TITLEBLOCK' });
        return true;
      }
      if (cmd === 'EXPLODE') {
        this.log('EXPLODE (X)：已將圖框分解為 4 條獨立線段，現在可直接對下邊與右邊進行偏移 (O)！', 'ok');
        this.notifyAction({ type: 'EXPLODE' });
        return true;
      }
      if (cmd === 'TRIM') {
        this.log('TRIM (TR)：已修剪標題欄多餘超出線段。', 'ok');
        this.notifyAction({ type: 'TRIM' });
        return true;
      }
      if (cmd === 'SAVEAS') {
        if (this.hooks.openDialog) {
          this.log('SAVEAS：已開啟「圖面另存成」視窗（請選 D:\\671738 與 *.dwg 並輸入檔名）。', 'cmd');
          this.hooks.openDialog('saveas_dialog');
          return true;
        }
        this.active = { name: 'SAVEAS', stage: 'filename', data: {} };
        this.log('SAVEAS (另存新檔至 D 槽准考證資料夾)：請輸入檔名（例如 cns、671738-1 或 671738-2）按 Enter', 'cmd');
        this._updateHint(); this.notifyState(); return true;
      }

      this.lastCommand = cmd;
      this.engine.previewEntities = [];

      if (cmd === 'LINE') {
        this.active = { name: 'LINE', stage: 'p1', data: {} };
        this.log('LINE (直線)：指定第一點（可點畫布或輸入座標如 0,0）', 'cmd');
      } else if (cmd === 'AMHIDDEN') {
        this.active = { name: 'AMHIDDEN', stage: 'p1', data: {} };
        this.log('AMHIDDEN (隱藏線，自動套用 AM_3 青色虛線)：指定第一點', 'cmd');
      } else if (cmd === 'AMCENTLINE') {
        this.active = { name: 'AMCENTLINE', stage: 'p1', data: {} };
        this.log('AMCENTLINE (中心線，自動套用 AM_7 紅色點劃線)：指定第一點', 'cmd');
      } else if (cmd === 'CIRCLE') {
        this.active = { name: 'CIRCLE', stage: 'center', data: { mode: 'radius', layer: 'AM_0' } };
        this.log('CIRCLE (圓)：指定圓心點（也可先輸入 CL 畫中心圓，或 H 畫隱藏圓）', 'cmd');
      } else if (cmd === 'BHATCH') {
        this.active = { name: 'BHATCH', stage: 'pick_zone', data: {} };
        this.log('BHATCH (45° 金屬剖面線，自動套用 AM_8)：請點擊實體剖面區域內部（避開孔洞與滑槽！）', 'cmd');
      } else if (cmd === 'AMSURFSYM') {
        this.active = { name: 'AMSURFSYM', stage: 'place', data: { ra: this.surfRa } };
        this.log(`AMSURFSYM (表面織構，目前 ${this.surfRa})：請點擊欲標註的表面，或先輸入 0.8 / 3.2 / 12.5 切換 Ra 值`, 'cmd');
      } else if (cmd === 'RECTANG') {
        this.active = { name: 'RECTANG', stage: 'p1', data: {} };
        this.log('RECTANG (矩形)：指定第一個角點（例如 -69,-30）', 'cmd');
      } else if (cmd === 'OFFSET') {
        this.active = { name: 'OFFSET', stage: 'dist', data: {} };
        this.log(`OFFSET (偏移)：輸入偏移距離 <目前 ${this.offsetDistance}> 後按 Enter`, 'cmd');
      } else if (cmd === 'FILLET') {
        this.active = { name: 'FILLET', stage: 'sel1', data: { radius: this.filletRadius } };
        this.log(`FILLET (圓角，目前 R=${this.filletRadius})：輸入 R 設定半徑，或直接點選第一條線`, 'cmd');
      } else if (cmd === 'AMPOWERDIM') {
        this.active = { name: 'AMPOWERDIM', stage: 'p1', data: {} };
        this.log('AMPOWERDIM (增強標註)：點選第一條界線起點，或直接點選圓弧標註半徑', 'cmd');
      } else if (cmd === 'AMHOLE') {
        this.active = { name: 'AMHOLE', stage: 'center', data: { spec: 'M5' } };
        this.log('AMHOLE (標準 M5 螺絲孔)：點選螺絲孔中心點，或輸入座標（如 -35,14）', 'cmd');
      }

      this._updateHint();
      this.notifyState();
      return true;
    }

    handleTextInput(rawText) {
      const text = rawText.trim();
      if (!text) {
        // 空白 Enter：若在指令中且可結束則結束，否則重複上一個指令
        if (this.active) {
          if (this.active.name === 'OFFSET' && this.active.stage === 'dist') {
            this.active.data.distance = this.offsetDistance;
            this.active.stage = 'select_line';
            this.log(`偏移距離 = ${this.offsetDistance} mm。請點選要偏移的線段`, 'info');
            this._updateHint();
            this.notifyState();
            return;
          }
          if (this.active.name === 'LINE' && this.active.stage === 'p2') {
            this.cancel(true);
            this.log('LINE：結束繪製。', 'muted');
            return;
          }
          this.cancel();
        } else if (this.lastCommand) {
          this.start(this.lastCommand);
        }
        return;
      }

      // 若沒有執行中的指令，當作新指令啟動
      if (!this.active) {
        this.start(text);
        return;
      }

      const upper = text.toUpperCase();
      // 若使用者直接輸入另一個指令關鍵字（非單字母子選項）
      if (!['R', 'D'].includes(upper) && COMMAND_ALIASES[upper] && this.active.stage === 'p1') {
        this.start(upper);
        return;
      }

      const cmd = this.active.name;
      const st = this.active.stage;

      if (cmd === 'LINE' || cmd === 'AMCENTLINE' || cmd === 'AMHIDDEN') {
        if (st === 'p1') {
          const pt = parseCoordInput(text, null);
          if (!pt) { this.log('請點選畫布或輸入座標（格式如 0,0）', 'warn'); return; }
          this._acceptLineP1(pt);
        } else if (st === 'p2') {
          const anchor = this.active.data.p1;
          const pt = parseCoordInput(text, anchor);
          if (pt) {
            this._acceptLineP2(pt);
            return;
          }
          const num = Number(text);
          if (Number.isFinite(num) && num > 0) {
            // 依目前滑鼠方向走指定長度
            const cur = this.engine.resolvePoint(this.engine.mouseWorld, anchor);
            let dx = cur.x - anchor.x;
            let dy = cur.y - anchor.y;
            let len = Math.hypot(dx, dy);
            if (len < 1e-4) { dx = 1; dy = 0; len = 1; }
            if (this.engine.ortho) {
              if (Math.abs(dx) >= Math.abs(dy)) { dx = dx >= 0 ? 1 : -1; dy = 0; }
              else { dx = 0; dy = dy >= 0 ? 1 : -1; }
              len = 1;
            }
            const target = {
              x: round2(anchor.x + (dx / len) * num),
              y: round2(anchor.y + (dy / len) * num)
            };
            this._acceptLineP2(target);
            return;
          }
          this.log('請輸入長度數值（如 100）或座標（如 @100,0）', 'warn');
        }
        return;
      }

      if (cmd === 'RECTANG') {
        if (st === 'p1') {
          const pt = parseCoordInput(text, null);
          if (!pt) { this.log('請輸入角點座標（如 -69,-30）或直接點擊畫布', 'warn'); return; }
          this.active.data.p1 = pt;
          this.active.stage = 'p2';
          this.log(`第一角點 (${pt.x}, ${pt.y})。請輸入對角點座標（如 69,30 或 @138,60）`, 'info');
          this._updateHint();
        } else if (st === 'p2') {
          const pt = parseCoordInput(text, this.active.data.p1);
          if (!pt) { this.log('請輸入對角點座標（如 69,30 或 @138,60）', 'warn'); return; }
          this._finishRect(this.active.data.p1, pt);
        }
        return;
      }

      if (cmd === 'CIRCLE') {
        if (st === 'center') {
          if (upper === 'CL') {
            this.active.data.layer = 'AM_7';
            this.log('已切換為「中心圓模式 (AM_7)」：請點選圓心（如 0,50）', 'info');
            return;
          }
          if (upper === 'H' || upper === 'HID') {
            this.active.data.layer = 'AM_3';
            this.log('已切換為「隱藏圓模式 (AM_3 虛線)」：請點選圓心（如 0,50）', 'info');
            return;
          }
          const pt = parseCoordInput(text, null);
          if (!pt) { this.log('請點擊圓心（可鎖點）或輸入座標（如 0,50）', 'warn'); return; }
          this.active.data.center = pt;
          this.active.stage = 'radius';
          this.log(`圓心 (${pt.x}, ${pt.y})。請輸入半徑（或先輸入 D 切換直徑）`, 'info');
          this._updateHint();
        } else if (st === 'radius') {
          if (upper === 'D') {
            this.active.data.mode = 'diameter';
            this.log('已切換為「直徑模式 (D)」：請輸入直徑數值（如 10）', 'info');
            this._updateHint();
            return;
          }
          const num = Number(text);
          if (Number.isFinite(num) && num > 0) {
            const r = this.active.data.mode === 'diameter' ? round2(num / 2) : round2(num);
            this._finishCircle(this.active.data.center, r, this.active.data.mode, this.active.data.layer || 'AM_0');
          } else {
            this.log('請輸入正數半徑（或打 D 切換直徑）', 'warn');
          }
        }
        return;
      }

      if (cmd === 'AMSURFSYM') {
        const cleaned = text.replace(/^RA\s*/i, '').trim();
        if (['0.8', '1.6', '3.2', '6.3', '12.5', '25', '50'].includes(cleaned)) {
          this.surfRa = 'Ra ' + cleaned;
          this.active.data.ra = this.surfRa;
          this.log(`表面織構值已設為 ${this.surfRa}。請點選畫布上的目標表面放置符號`, 'info');
          this._updateHint();
          return;
        }
        const pt = parseCoordInput(text, null);
        if (pt) {
          this._placeSurf(pt, this.active.data.ra);
          return;
        }
        this.log('輸入數值 0.8 / 3.2 / 12.5 切換 Ra，或直接點擊畫布表面放置符號', 'warn');
        return;
      }

      if (cmd === 'BHATCH') {
        const pt = parseCoordInput(text, null);
        if (pt) {
          this._handleHatchClick(pt);
          return;
        }
        this.log('請直接點擊實體剖面區域內部（非孔洞區）填滿 45° 剖面線', 'warn');
        return;
      }

      if (cmd === 'LIMITS') {
        if (st === 'p1') {
          const pt = parseCoordInput(text, null);
          if (!pt) { this.log('請輸入左下角座標 0,0 按 Enter', 'warn'); return; }
          this.active.data.p1 = pt;
          this.active.stage = 'p2';
          this.log(`左下角 (${pt.x}, ${pt.y})。請輸入 A3 右上角 420,297 按 Enter`, 'info');
        } else {
          const pt = parseCoordInput(text, null);
          if (!pt) { this.log('請輸入右上角座標 420,297 按 Enter', 'warn'); return; }
          const p1 = this.active.data.p1;
          this.engine.addEntitiesBatch([
            { type: 'line', layer: 'PAPER', x1: p1.x, y1: p1.y, x2: pt.x, y2: p1.y },
            { type: 'line', layer: 'PAPER', x1: pt.x, y1: p1.y, x2: pt.x, y2: pt.y },
            { type: 'line', layer: 'PAPER', x1: pt.x, y1: pt.y, x2: p1.x, y2: pt.y },
            { type: 'line', layer: 'PAPER', x1: p1.x, y1: pt.y, x2: p1.x, y2: p1.y }
          ]);
          this.engine.fitView({ minX: p1.x - 15, maxX: pt.x + 15, minY: p1.y - 15, maxY: pt.y + 15 });
          this.log(`LIMITS：已設定圖面範圍 (${p1.x},${p1.y}) → (${pt.x},${pt.y}) mm！`, 'ok');
          this.cancel(true);
          this.notifyAction({ type: 'LIMITS', p1, p2: pt });
        }
        return;
      }

      if (cmd === 'SAVETIME') {
        const num = Number(text);
        if (!Number.isFinite(num) || num <= 0) { this.log('請輸入大於 0 的分鐘數（例如 5）', 'warn'); return; }
        this.log(`SAVETIME：自動儲存間隔已設為每 ${num} 分鐘存檔一次！`, 'ok');
        this.cancel(true);
        this.notifyAction({ type: 'SAVETIME', value: num });
        return;
      }

      if (cmd === 'DIMFIT') {
        const num = Number(text);
        if (!Number.isFinite(num)) { this.log('請輸入數字 2 按 Enter', 'warn'); return; }
        this.log(`DIMFIT：系統變數已設定為 ${num}！`, 'ok');
        this.cancel(true);
        this.notifyAction({ type: 'DIMFIT', value: num });
        return;
      }

      if (cmd === 'SAVEAS') {
        const clean = text.replace(/\.dwg$/i, '').trim();
        if (!clean) { this.log('請輸入檔名（例如 cns、671738-1）', 'warn'); return; }
        this.log(`SAVEAS：已將圖檔另存至 D:\\671738\\${clean}.dwg！`, 'ok');
        this.cancel(true);
        this.notifyAction({ type: 'SAVEAS', filename: clean });
        return;
      }

      if (cmd === 'OFFSET') {
        if (st === 'dist') {
          const num = Number(text);
          if (Number.isFinite(num) && num > 0) {
            this.offsetDistance = round2(num);
            this.active.data.distance = this.offsetDistance;
            this.active.stage = 'select_line';
            this.log(`偏移距離設為 ${this.offsetDistance} mm。請點選要偏移的線段`, 'info');
            this._updateHint();
          } else {
            this.log('請輸入大於 0 的偏移距離（如 6 或 8）', 'warn');
          }
        }
        return;
      }

      if (cmd === 'FILLET') {
        if (upper === 'R') {
          this.active.stage = 'radius_input';
          this.log(`指定圓角半徑 <目前 ${this.filletRadius}>：請輸入數值（如 12 或 3）`, 'info');
          this._updateHint();
          return;
        }
        const num = Number(text);
        if (Number.isFinite(num) && num >= 0) {
          this.filletRadius = round2(num);
          this.active.data.radius = this.filletRadius;
          this.active.stage = 'sel1';
          this.log(`圓角半徑已設為 R${this.filletRadius}。請點選第一條線段`, 'info');
          this._updateHint();
          return;
        }
        this.log('輸入 R 或直接輸入半徑數字設定圓角半徑，或點選兩條相鄰邊線', 'warn');
        return;
      }

      if (cmd === 'AMHOLE') {
        const pt = parseCoordInput(text, null);
        if (!pt) { this.log('請點選螺絲孔中心點，或輸入座標（如 -35,14）', 'warn'); return; }
        this._placeTappedHole(pt);
        return;
      }

      if (cmd === 'AMPOWERDIM') {
        const pt = parseCoordInput(text, null);
        if (!pt) { this.log('請直接點選畫布上的特徵點（端點/圓心）或圓弧進行標註', 'warn'); return; }
        this._handleDimClick(pt, null);
      }
    }

    _bindCanvasClick() {
      this.engine.canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || e.altKey) return;
        const rect = this.engine.canvas.getBoundingClientRect();
        const raw = this.engine.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
        this.handleCanvasClick(raw);
      });

      this.engine.onCursorMove = (rawWorld) => {
        this._handlePreview(rawWorld);
      };
    }

    handleCanvasClick(rawWorld) {
      if (!this.active) {
        const pt = this.engine.resolvePoint(rawWorld, null);
        this.log(`座標 (${pt.x}, ${pt.y}) — 請先點選工具列指令（或輸入 L / C / REC / AMCENTLINE）`, 'muted');
        return;
      }

      const cmd = this.active.name;
      const st = this.active.stage;

      if (cmd === 'LINE' || cmd === 'AMCENTLINE' || cmd === 'AMHIDDEN') {
        const anchor = st === 'p2' ? this.active.data.p1 : null;
        const pt = this.engine.resolvePoint(rawWorld, anchor);
        if (st === 'p1') this._acceptLineP1(pt);
        else this._acceptLineP2(pt);
        return;
      }

      if (cmd === 'RECTANG') {
        const pt = this.engine.resolvePoint(rawWorld, null);
        if (st === 'p1') {
          this.active.data.p1 = pt;
          this.active.stage = 'p2';
          this.log(`第一角點 (${pt.x}, ${pt.y})。請點選對角點，或輸入 @寬,高（如 @138,60）`, 'info');
          this._updateHint();
        } else {
          this._finishRect(this.active.data.p1, pt);
        }
        return;
      }

      if (cmd === 'CIRCLE') {
        if (st === 'center') {
          const pt = this.engine.resolvePoint(rawWorld, null);
          this.active.data.center = pt;
          this.active.stage = 'radius';
          this.log(`圓心 (${pt.x}, ${pt.y})。請輸入半徑（或點選圓周上一點）`, 'info');
          this._updateHint();
        } else {
          const pt = this.engine.resolvePoint(rawWorld, null);
          const r = round2(dist(this.active.data.center, pt));
          if (r > 0.5) this._finishCircle(this.active.data.center, r, 'click', this.active.data.layer || 'AM_0');
        }
        return;
      }

      if (cmd === 'BHATCH') {
        this._handleHatchClick(rawWorld);
        return;
      }

      if (cmd === 'AMSURFSYM') {
        const pt = this.engine.resolvePoint(rawWorld, null);
        this._placeSurf(pt, this.active.data.ra);
        return;
      }

      if (cmd === 'OFFSET') {
        if (st === 'dist') {
          this.log('請先在下方指令列輸入偏移距離（例如 6 或 8）再按 Enter', 'warn');
          return;
        }
        if (st === 'select_line') {
          const ent = this.engine.findEntityNear(rawWorld);
          if (!ent || ent.type !== 'line') {
            this.log('請點擊一條直線或中心線作為偏移基準', 'warn');
            return;
          }
          this.active.data.sourceLine = ent;
          this.active.stage = 'pick_side';
          this.log('已選取線段！請在線段的「上方或下方（左或右側）」點一下決定偏移方向', 'info');
          this._updateHint();
        } else if (st === 'pick_side') {
          this._finishOffset(this.active.data.sourceLine, rawWorld, this.active.data.distance);
        }
        return;
      }

      if (cmd === 'FILLET') {
        if (st === 'radius_input') {
          this.log('請先輸入圓角半徑數值並按 Enter（例如 12 或 3）', 'warn');
          return;
        }
        const ent = this.engine.findEntityNear(rawWorld, null, e => e.type === 'line' && e.layer !== 'AM_7');
        if (!ent) {
          this.log('請點選輪廓直線段來進行圓角（可先打 R 設定半徑）', 'warn');
          return;
        }
        if (st === 'sel1') {
          this.active.data.line1 = ent;
          this.active.stage = 'sel2';
          this.log('已選第 1 條線，請點選相鄰的第 2 條線', 'info');
          this._updateHint();
        } else if (st === 'sel2') {
          if (ent.id === this.active.data.line1.id) {
            this.log('請點選另一條相交的線段', 'warn');
            return;
          }
          this._finishFillet(this.active.data.line1, ent, this.active.data.radius);
        }
        return;
      }

      if (cmd === 'AMHOLE') {
        const pt = this.engine.resolvePoint(rawWorld, null);
        this._placeTappedHole(pt);
        return;
      }

      if (cmd === 'AMPOWERDIM') {
        const ent = this.engine.findEntityNear(rawWorld);
        const pt = this.engine.resolvePoint(rawWorld, null);
        this._handleDimClick(pt, ent);
      }
    }

    _acceptLineP1(pt) {
      this.active.data.p1 = { x: pt.x, y: pt.y };
      this.active.stage = 'p2';
      this.log(`起點 (${pt.x}, ${pt.y})。指定下一點（可移動方向後直接輸入長度）`, 'info');
      this._updateHint();
    }

    _acceptLineP2(pt) {
      const p1 = this.active.data.p1;
      if (dist(p1, pt) < 0.1) return;
      const isCL = this.active.name === 'AMCENTLINE';
      const isHid = this.active.name === 'AMHIDDEN';
      const layer = isCL ? 'AM_7' : (isHid ? 'AM_3' : 'AM_0');
      const created = this.engine.addEntity({
        type: 'line',
        layer,
        x1: p1.x, y1: p1.y,
        x2: pt.x, y2: pt.y
      });
      const len = round2(dist(p1, pt));
      const tag = isCL ? 'AMCENTLINE' : (isHid ? 'AMHIDDEN' : 'LINE');
      this.log(`${tag}：已繪製長 ${len} mm（(${p1.x},${p1.y}) → (${pt.x},${pt.y})）`, 'ok');
      this.notifyAction({ type: this.active.name, entity: created, length: len });

      if (isCL || isHid) {
        // 中心線／隱藏線一次畫一條後可直接再畫下一條
        this.active.stage = 'p1';
        this.active.data = {};
        this.engine.previewEntities = [];
      } else {
        // 直線支援連續繪製，可按 ESC 結束
        this.active.data.p1 = { x: pt.x, y: pt.y };
        this.engine.previewEntities = [];
      }
      this._updateHint();
    }

    _finishRect(p1, p2) {
      const minX = Math.min(p1.x, p2.x), maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y), maxY = Math.max(p1.y, p2.y);
      const w = round2(maxX - minX), h = round2(maxY - minY);
      if (w < 1 || h < 1) {
        this.log('矩形寬高不可為 0，請重新指定對角點', 'warn');
        return;
      }
      const lines = this.engine.addEntitiesBatch([
        { type: 'line', layer: 'AM_0', x1: minX, y1: minY, x2: maxX, y2: minY },
        { type: 'line', layer: 'AM_0', x1: maxX, y1: minY, x2: maxX, y2: maxY },
        { type: 'line', layer: 'AM_0', x1: maxX, y1: maxY, x2: minX, y2: maxY },
        { type: 'line', layer: 'AM_0', x1: minX, y1: maxY, x2: minX, y2: minY }
      ]);
      this.log(`RECTANG：已建立 ${w} × ${h} mm 矩形`, 'ok');
      this.cancel(true);
      this.notifyAction({ type: 'RECTANG', entities: lines, width: w, height: h, bounds: { minX, maxX, minY, maxY } });
    }

    _finishCircle(center, r, mode, layer) {
      const lyr = layer || 'AM_0';
      const created = this.engine.addEntity({
        type: 'circle',
        layer: lyr,
        cx: center.x,
        cy: center.y,
        r: round2(r)
      });
      this.log(`CIRCLE (${lyr})：圓心 (${center.x}, ${center.y})，半徑 R${r}（直徑 Ø${round2(r * 2)}）`, 'ok');
      this.active.stage = 'center';
      this.active.data = { mode: 'radius', layer: lyr };
      this.engine.previewEntities = [];
      this._updateHint();
      this.notifyAction({ type: 'CIRCLE', entity: created, radius: r, layer: lyr, inputMode: mode });
    }

    _handleHatchClick(pt) {
      // 先檢查是否誤點進孔洞／滑槽區（防呆教學！）
      for (const fz of (this.engine.forbiddenHatchZones || [])) {
        if (pointInPolygon(pt, fz.polygon)) {
          this.log(`BHATCH 提醒：${fz.reason || '這裡是中空孔洞或滑槽，不可填充剖面線！'}`, 'warn');
          this.notifyAction({ type: 'BHATCH_FORBIDDEN', zone: fz, point: pt });
          return;
        }
      }
      for (const zone of (this.engine.hatchZones || [])) {
        if (pointInPolygon(pt, zone.polygon)) {
          const inHole = (zone.holes || []).some(h => pointInPolygon(pt, h));
          if (inHole) {
            this.log('BHATCH 提醒：你點到了貫穿孔洞內部！剖面線只能畫在「被剖切到的金屬實體」上。', 'warn');
            this.notifyAction({ type: 'BHATCH_FORBIDDEN', zone, point: pt });
            return;
          }
          const exists = this.engine.entities.some(e => e.type === 'hatch' && e.meta && e.meta.zoneId === zone.id);
          if (exists) {
            this.log(`BHATCH：${zone.label || '該區域'} 已經填好剖面線了！`, 'info');
            return;
          }
          const created = this.engine.addEntity({
            type: 'hatch',
            layer: 'AM_8',
            polygon: zone.polygon,
            holes: zone.holes || [],
            spacing: 3.5,
            meta: { zoneId: zone.id }
          });
          this.log(`BHATCH：已於「${zone.label || zone.id}」填充 45° 金屬剖面線 (AM_8)`, 'ok');
          this.notifyAction({ type: 'BHATCH', entity: created, zoneId: zone.id });
          return;
        }
      }
      this.log('BHATCH：請點擊封閉實體區域內部（看藍色引導點）來填充剖面線', 'warn');
    }

    _placeSurf(pt, ra) {
      const created = this.engine.addEntity({
        type: 'surf',
        layer: 'AM_5',
        x: pt.x,
        y: pt.y,
        ra: ra || this.surfRa
      });
      this.log(`AMSURFSYM：已於 (${pt.x}, ${pt.y}) 放置表面織構符號 ${created.ra}`, 'ok');
      this.notifyAction({ type: 'AMSURFSYM', entity: created, ra: created.ra, point: pt });
    }

    _finishOffset(line, sidePt, d) {
      const dx = line.x2 - line.x1;
      const dy = line.y2 - line.y1;
      const len = Math.hypot(dx, dy);
      if (len < 1e-6) return;
      // 法向量
      let nx = -dy / len;
      let ny = dx / len;
      // 判斷點在法向量哪一側
      const cross = (sidePt.x - line.x1) * nx + (sidePt.y - line.y1) * ny;
      if (cross < 0) { nx = -nx; ny = -ny; }

      // 若是偏移水平中心線來畫滑槽，長度自動對齊主體或保留原長（在檢核時看 y 座標與槽寬）
      let x1 = round2(line.x1 + nx * d);
      let y1 = round2(line.y1 + ny * d);
      let x2 = round2(line.x2 + nx * d);
      let y2 = round2(line.y2 + ny * d);

      // 若原線是 AM_7 中心線，偏移出實體輪廓線自動轉 AM_0（貼心提示）
      const targetLayer = line.layer === 'AM_7' ? 'AM_0' : line.layer;

      // 若原中心線超過主體寬度 (-45..45) 且目前已有主體矩形，自動修剪至主體內壁 (-45..45)？
      // 不自動偷改：但若在 113301-1 畫布中存在 x=-45 與 x=45 的主體牆，讓滑槽線段自然對齊 [-45, 45] 更美觀！
      const hasBodyWalls = this.engine.entities.some(e => e.type === 'line' && Math.abs(e.x1 + 45) < 0.5 && Math.abs(e.x2 + 45) < 0.5)
        && this.engine.entities.some(e => e.type === 'line' && Math.abs(e.x1 - 45) < 0.5 && Math.abs(e.x2 - 45) < 0.5);
      if (line.layer === 'AM_7' && Math.abs(dy) < 0.1 && hasBodyWalls && Math.abs(y1) < 20) {
        x1 = -45; x2 = 45;
      }

      const created = this.engine.addEntity({
        type: 'line',
        layer: targetLayer,
        x1, y1, x2, y2,
        meta: { offsetDist: d }
      });
      this.log(`OFFSET：已偏移 ${d} mm 建立平行線（Y=${y1}）`, 'ok');
      this.active.stage = 'select_line';
      this.active.data.sourceLine = null;
      this.engine.previewEntities = [];
      this._updateHint();
      this.notifyAction({ type: 'OFFSET', entity: created, distance: d, source: line });
    }

    _finishFillet(l1, l2, r) {
      // 計算兩條垂直或正交相交線的圓角（針對本專案正交輪廓做到 100% 穩固精準）
      const isH1 = Math.abs(l1.y1 - l1.y2) < 0.05;
      const isV1 = Math.abs(l1.x1 - l1.x2) < 0.05;
      const isH2 = Math.abs(l2.y1 - l2.y2) < 0.05;
      const isV2 = Math.abs(l2.x1 - l2.x2) < 0.05;

      if (!((isH1 && isV2) || (isV1 && isH2))) {
        this.log('請點選互相垂直的兩條相鄰邊線來倒圓角', 'warn');
        this.active.stage = 'sel1';
        this.active.data.line1 = null;
        return;
      }

      const hLine = isH1 ? l1 : l2;
      const vLine = isV1 ? l1 : l2;
      const cornerX = round2(vLine.x1);
      const cornerY = round2(hLine.y1);

      // 確認兩線端點有接近交角
      const hNear1 = Math.abs(hLine.x1 - cornerX) < 1;
      const hNear2 = Math.abs(hLine.x2 - cornerX) < 1;
      const vNear1 = Math.abs(vLine.y1 - cornerY) < 1;
      const vNear2 = Math.abs(vLine.y2 - cornerY) < 1;

      if (!(hNear1 || hNear2) || !(vNear1 || vNear2)) {
        this.log('這兩條線沒有相接於同一個角點（或該角已倒過圓角）', 'warn');
        this.active.stage = 'sel1';
        this.active.data.line1 = null;
        return;
      }

      const hOtherX = hNear1 ? hLine.x2 : hLine.x1;
      const vOtherY = vNear1 ? vLine.y2 : vLine.y1;
      const dirX = hOtherX > cornerX ? 1 : -1;
      const dirY = vOtherY > cornerY ? 1 : -1;

      if (Math.abs(hOtherX - cornerX) < r || Math.abs(vOtherY - cornerY) < r) {
        this.log(`線段太短，無法倒 R${r} 圓角`, 'warn');
        this.active.stage = 'sel1';
        return;
      }

      this.engine.saveSnapshot();

      // 修剪兩條線端點往內退 r
      if (hNear1) hLine.x1 = round2(cornerX + dirX * r);
      else hLine.x2 = round2(cornerX + dirX * r);

      if (vNear1) vLine.y1 = round2(cornerY + dirY * r);
      else vLine.y2 = round2(cornerY + dirY * r);

      // 圓心與圓弧起迄角（標準數學逆時針角度）
      const cx = round2(cornerX + dirX * r);
      const cy = round2(cornerY + dirY * r);

      let startAngle = 0, endAngle = Math.PI / 2;
      if (dirX === 1 && dirY === 1) { // 左下角：180° -> 270°
        startAngle = Math.PI; endAngle = Math.PI * 1.5;
      } else if (dirX === -1 && dirY === 1) { // 右下角：270° -> 360°
        startAngle = Math.PI * 1.5; endAngle = Math.PI * 2;
      } else if (dirX === -1 && dirY === -1) { // 右上角：0° -> 90°
        startAngle = 0; endAngle = Math.PI * 0.5;
      } else if (dirX === 1 && dirY === -1) { // 左上角：90° -> 180°
        startAngle = Math.PI * 0.5; endAngle = Math.PI;
      }

      const arc = this.engine.addEntity({
        type: 'arc',
        layer: 'AM_0',
        cx, cy, r,
        startAngle,
        endAngle
      }, true);

      this.log(`FILLET：已在角點 (${cornerX}, ${cornerY}) 完成 R${r} 圓角（圓心 ${cx}, ${cy}）`, 'ok');
      this.active.stage = 'sel1';
      this.active.data.line1 = null;
      this.engine.previewEntities = [];
      this._updateHint();
      this.notifyAction({ type: 'FILLET', entity: arc, radius: r, corner: { x: cornerX, y: cornerY } });
    }

    _placeTappedHole(center) {
      // M5 攻牙孔（CNS 標準俯視畫法）：內圓 Ø4.2 (R2.1 粗實線) + 外圓 3/4 細實線弧 Ø5 (R2.5) + 十字中心線
      const rMinor = 2.1;
      const rMajor = 2.5;
      const clExt = 5.5;
      const batch = this.engine.addEntitiesBatch([
        { type: 'circle', layer: 'AM_0', cx: center.x, cy: center.y, r: rMinor, meta: { tappedHole: 'M5' } },
        { type: 'arc', layer: 'AM_THREAD', cx: center.x, cy: center.y, r: rMajor, startAngle: 0.2, endAngle: Math.PI * 1.7, meta: { tappedHole: 'M5' } },
        { type: 'line', layer: 'AM_7', x1: round2(center.x - clExt), y1: center.y, x2: round2(center.x + clExt), y2: center.y },
        { type: 'line', layer: 'AM_7', x1: center.x, y1: round2(center.y - clExt), x2: center.x, y2: round2(center.y + clExt) }
      ]);
      this.log(`AMHOLE (M5)：已於 (${center.x}, ${center.y}) 放置標準 M5 攻牙孔（含 3/4 螺紋細實線與中心線）`, 'ok');
      this.notifyAction({ type: 'AMHOLE', center, entities: batch });
    }

    _handleDimClick(pt, ent) {
      const st = this.active.stage;
      // 若直接點擊圓弧 -> 標註半徑
      if (st === 'p1' && ent && ent.type === 'arc' && !pt.snapped) {
        const midAng = (ent.startAngle + ent.endAngle) / 2;
        const ex = round2(ent.cx + ent.r * Math.cos(midAng));
        const ey = round2(ent.cy + ent.r * Math.sin(midAng));
        const tx = round2(ent.cx + (ent.r + 12) * Math.cos(midAng));
        const ty = round2(ent.cy + (ent.r + 12) * Math.sin(midAng));
        const dim = this.engine.addEntity({
          type: 'dim_radius',
          layer: 'AM_5',
          cx: ent.cx, cy: ent.cy,
          r: ent.r, ex, ey, tx, ty,
          text: 'R' + ent.r
        });
        this.log(`AMPOWERDIM：已標註半徑 R${ent.r}`, 'ok');
        this.notifyAction({ type: 'AMPOWERDIM', entity: dim, value: ent.r, dimKind: 'radius' });
        return;
      }

      if (st === 'p1') {
        // 若直接點在圓弧上（即使無鎖點），也可標註 R
        if (ent && ent.type === 'arc' && dist(pt, { x: ent.cx, y: ent.cy }) > ent.r * 0.5) {
          const midAng = (ent.startAngle + ent.endAngle) / 2;
          const ex = round2(ent.cx + ent.r * Math.cos(midAng));
          const ey = round2(ent.cy + ent.r * Math.sin(midAng));
          const tx = round2(ent.cx + (ent.r + 14) * Math.cos(midAng));
          const ty = round2(ent.cy + (ent.r + 14) * Math.sin(midAng));
          const dim = this.engine.addEntity({
            type: 'dim_radius',
            layer: 'AM_5',
            cx: ent.cx, cy: ent.cy,
            r: ent.r, ex, ey, tx, ty,
            text: 'R' + ent.r
          });
          this.log(`AMPOWERDIM：已標註圓角半徑 R${ent.r}`, 'ok');
          this.notifyAction({ type: 'AMPOWERDIM', entity: dim, value: ent.r, dimKind: 'radius' });
          return;
        }
        this.active.data.p1 = pt;
        this.active.stage = 'p2';
        this.log(`標註第一點 (${pt.x}, ${pt.y})。請點選第二點`, 'info');
        this._updateHint();
      } else if (st === 'p2') {
        this.active.data.p2 = pt;
        this.active.stage = 'place';
        this.log(`標註第二點 (${pt.x}, ${pt.y})。移動滑鼠到欲放置標註線的位置並點一下`, 'info');
        this._updateHint();
      } else if (st === 'place') {
        const p1 = this.active.data.p1;
        const p2 = this.active.data.p2;
        const dx = Math.abs(p2.x - p1.x);
        const dy = Math.abs(p2.y - p1.y);
        const orient = dx >= dy ? 'horizontal' : 'vertical';
        const val = round2(orient === 'horizontal' ? dx : dy);
        const dimPos = orient === 'horizontal' ? pt.y : pt.x;
        const dim = this.engine.addEntity({
          type: 'dim_linear',
          layer: 'AM_5',
          orientation: orient,
          x1: p1.x, y1: p1.y,
          x2: p2.x, y2: p2.y,
          dimPos,
          tx: pt.x, ty: pt.y,
          text: String(val)
        });
        this.log(`AMPOWERDIM：已標註${orient === 'horizontal' ? '水平' : '垂直'}尺度 ${val} mm`, 'ok');
        this.active.stage = 'p1';
        this.active.data = {};
        this.engine.previewEntities = [];
        this._updateHint();
        this.notifyAction({ type: 'AMPOWERDIM', entity: dim, value: val, dimKind: orient });
      }
    }

    _handlePreview(rawWorld) {
      if (!this.active) {
        const pt = this.engine.resolvePoint(rawWorld, null);
        this.engine.cursorHint = `X: ${pt.x}  Y: ${pt.y}`;
        this.engine.previewEntities = [];
        return;
      }

      const cmd = this.active.name;
      const st = this.active.stage;

      if ((cmd === 'LINE' || cmd === 'AMCENTLINE' || cmd === 'AMHIDDEN') && st === 'p2') {
        const p1 = this.active.data.p1;
        const p2 = this.engine.resolvePoint(rawWorld, p1);
        const len = round2(dist(p1, p2));
        this.engine.previewEntities = [{ type: 'line', x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y }];
        this.engine.cursorHint = `長 ${len} mm  (${p2.x}, ${p2.y})`;
        return;
      }

      if (cmd === 'RECTANG' && st === 'p2') {
        const p1 = this.active.data.p1;
        const p2 = this.engine.resolvePoint(rawWorld, null);
        const w = round2(Math.abs(p2.x - p1.x));
        const h = round2(Math.abs(p2.y - p1.y));
        this.engine.previewEntities = [
          { type: 'line', x1: p1.x, y1: p1.y, x2: p2.x, y2: p1.y },
          { type: 'line', x1: p2.x, y1: p1.y, x2: p2.x, y2: p2.y },
          { type: 'line', x1: p2.x, y1: p2.y, x2: p1.x, y2: p2.y },
          { type: 'line', x1: p1.x, y1: p2.y, x2: p1.x, y2: p1.y }
        ];
        this.engine.cursorHint = `寬 ${w} × 高 ${h} mm`;
        return;
      }

      if (cmd === 'CIRCLE' && st === 'radius') {
        const c = this.active.data.center;
        const p = this.engine.resolvePoint(rawWorld, null);
        const r = round2(dist(c, p));
        this.engine.previewEntities = [{ type: 'circle', cx: c.x, cy: c.y, r }];
        this.engine.cursorHint = `半徑 R${r} (直徑 Ø${round2(r * 2)})`;
        return;
      }

      if (cmd === 'OFFSET' && st === 'pick_side' && this.active.data.sourceLine) {
        const line = this.active.data.sourceLine;
        const d = this.active.data.distance;
        const dx = line.x2 - line.x1, dy = line.y2 - line.y1;
        const len = Math.hypot(dx, dy) || 1;
        let nx = -dy / len, ny = dx / len;
        if ((rawWorld.x - line.x1) * nx + (rawWorld.y - line.y1) * ny < 0) { nx = -nx; ny = -ny; }
        this.engine.previewEntities = [{
          type: 'line',
          x1: round2(line.x1 + nx * d), y1: round2(line.y1 + ny * d),
          x2: round2(line.x2 + nx * d), y2: round2(line.y2 + ny * d)
        }];
        this.engine.cursorHint = `偏移 ${d} mm — 點一下確認方向`;
        return;
      }

      if (cmd === 'AMPOWERDIM' && st === 'place') {
        const p1 = this.active.data.p1, p2 = this.active.data.p2;
        const pt = this.engine.resolvePoint(rawWorld, null);
        const dx = Math.abs(p2.x - p1.x), dy = Math.abs(p2.y - p1.y);
        const orient = dx >= dy ? 'horizontal' : 'vertical';
        this.engine.previewEntities = [{
          type: 'dim_linear',
          orientation: orient,
          x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
          dimPos: orient === 'horizontal' ? pt.y : pt.x,
          tx: pt.x, ty: pt.y
        }];
        this.engine.cursorHint = '點一下放置標註線';
        return;
      }

      const pt = this.engine.resolvePoint(rawWorld, null);
      this.engine.previewEntities = [];
      this._updateHint(pt);
    }

    _updateHint(pt) {
      const coord = pt ? ` (${pt.x}, ${pt.y})` : '';
      if (!this.active) { this.engine.cursorHint = ''; return; }
      const map = {
        'LINE:p1': 'LINE：點選起點' + coord,
        'LINE:p2': 'LINE：點選下一點或輸入長度',
        'AMHIDDEN:p1': '隱藏線 (AM_3)：點選起點' + coord,
        'AMHIDDEN:p2': '隱藏線 (AM_3)：點選終點',
        'AMCENTLINE:p1': '中心線 (AM_7)：點選起點' + coord,
        'AMCENTLINE:p2': '中心線 (AM_7)：點選終點',
        'BHATCH:pick_zone': '剖面線 (AM_8)：點擊實體區域內部',
        'AMSURFSYM:place': `表面織構 (${this.surfRa})：點選目標表面` + coord,
        'RECTANG:p1': '矩形：點第一角點或打座標' + coord,
        'RECTANG:p2': '矩形：點對角點或打 @寬,高',
        'CIRCLE:center': '圓：點圓心（注意綠色鎖點）' + coord,
        'CIRCLE:radius': '圓：輸入半徑或點圓周',
        'OFFSET:dist': '偏移：先於下方輸入距離按 Enter',
        'OFFSET:select_line': '偏移：點選要偏移的線段',
        'OFFSET:pick_side': '偏移：點選偏移方向側',
        'FILLET:sel1': `圓角 (R${this.filletRadius})：點第 1 條邊線`,
        'FILLET:sel2': `圓角 (R${this.filletRadius})：點相鄰第 2 條邊線`,
        'FILLET:radius_input': '圓角：輸入半徑數字按 Enter',
        'AMHOLE:center': 'M5 螺絲孔：點中心或打座標' + coord,
        'AMPOWERDIM:p1': '增強標註：點第 1 點或點圓弧' + coord,
        'AMPOWERDIM:p2': '增強標註：點第 2 點' + coord,
        'AMPOWERDIM:place': '增強標註：點選標註線位置'
      };
      this.engine.cursorHint = map[`${this.active.name}:${this.active.stage}`] || '';
    }
  }

  global.CommandManager = CommandManager;
})(window);
