// js/acad-dialogs.js
// 仿真 AutoCAD 繁體中文經典對話框互動引擎（完全對應陳添財老師《前置作業》講義全 29 頁操作畫面）
// 支援：1. 學生親手點擊操作＋即時防呆驗收  2. DemoPlayer 虛擬滑鼠逐步移動點擊、切頁、選下拉、打字演示

(function (global) {
  'use strict';

  const CNS_LAYERS_TARGET = [
    { name: '0',     color: '7 (白)',   colorHex: '#f8fafc', ltype: 'Continuous', weight: '0.50' },
    { name: 'bod',   color: '5 (藍)',   colorHex: '#3b82f6', ltype: 'Continuous', weight: '0.70' },
    { name: 'cen',   color: '2 (黃)',   colorHex: '#facc15', ltype: 'cen20',      weight: '0.18' },
    { name: 'ch',    color: '1 (紅)',   colorHex: '#ef4444', ltype: 'Continuous', weight: '0.25' },
    { name: 'chain', color: '2 (黃)',   colorHex: '#facc15', ltype: 'chain',      weight: '0.18' },
    { name: 'dim',   color: '3 (綠)',   colorHex: '#22c55e', ltype: 'Continuous', weight: '0.18' },
    { name: 'hat',   color: '4 (青)',   colorHex: '#22d3ee', ltype: 'Continuous', weight: '0.18' },
    { name: 'hid',   color: '6 (洋紅)', colorHex: '#e879f9', ltype: 'hid',        weight: '0.35' },
    { name: 'txt',   color: '6 (洋紅)', colorHex: '#e879f9', ltype: 'Continuous', weight: '0.35' }
  ];

  class AcadDialogManager {
    constructor(containerEl, opts) {
      this.container = containerEl;
      this.onAction = (opts && opts.onAction) || (() => {});
      this.log = (opts && opts.log) || (() => {});
      this.currentDialog = null;
      this.savedFiles = [];
    }

    isOpen() {
      return Boolean(this.currentDialog);
    }

    close() {
      this.currentDialog = null;
      this.container.innerHTML = '';
      this.container.hidden = true;
    }

    _showError(errEl, msg) {
      if (!errEl) return;
      errEl.textContent = '⚠ ' + msg;
      errEl.hidden = false;
    }

    _clearError(errEl) {
      if (!errEl) return;
      errEl.textContent = '';
      errEl.hidden = true;
    }

    open(dialogId, opts) {
      this.close();
      this.currentDialog = dialogId;
      this.container.hidden = false;

      if (dialogId === 'right_click_setup') this._renderRightClickSetup(opts || {});
      else if (dialogId === 'linetype_mgr') this._renderLinetypeMgr(opts || {});
      else if (dialogId === 'layer_mgr') this._renderLayerMgr(opts || {});
      else if (dialogId === 'text_style') this._renderTextStyle(opts || {});
      else if (dialogId === 'dim_style') this._renderDimStyle(opts || {});
      else if (dialogId === 'units_options') this._renderUnitsOptions(opts || {});
      else if (dialogId === 'mtext_panel') this._renderMtextPanel(opts || {});
      else if (dialogId === 'saveas_dialog') this._renderSaveAsDialog(opts || {});
      else this.close();
    }

    // ==================== 1. 滑鼠右鍵「Enter」設定（講義 p03） ====================
    _renderRightClickSetup(opts) {
      const startView = opts.view || 'context'; // 'context' | 'options'
      this.container.innerHTML = `
        <!-- 階段 1：繪圖區右鍵快顯功能表 -->
        <div class="acad-ctx-menu" id="dlg-rc-ctxmenu" ${startView !== 'context' ? 'hidden' : ''}>
          <div class="acad-ctx-header">繪圖區滑鼠右鍵快顯功能表</div>
          <button type="button" class="acad-ctx-item" disabled>重複 'ERASE' (R)</button>
          <button type="button" class="acad-ctx-item" disabled>最近的輸入 ▸</button>
          <div class="acad-ctx-sep"></div>
          <button type="button" class="acad-ctx-item" disabled>剪貼簿 ▸</button>
          <button type="button" class="acad-ctx-item" disabled>平移 (P)</button>
          <button type="button" class="acad-ctx-item" disabled>縮放 (Z)</button>
          <button type="button" class="acad-ctx-item" disabled>快速計算器</button>
          <div class="acad-ctx-sep"></div>
          <button type="button" class="acad-ctx-item acad-highlight-target" id="dlg-ctx-options">☑ 選項(O)...</button>
        </div>

        <!-- 階段 2：「選項」對話框（切換使用者偏好分頁 → 右鍵自訂） -->
        <div class="acad-win acad-win-lg" id="dlg-rc-options" ${startView !== 'options' ? 'hidden' : ''}>
          <div class="acad-titlebar">
            <span>選項 — 目前的圖檔：Drawing1.dwg</span>
            <button type="button" class="acad-x" id="dlg-rc-x1">✕</button>
          </div>
          <div class="acad-tabs">
            <button type="button" class="acad-tab active" data-tab="files" id="dlg-tab-files-rc">檔案</button>
            <button type="button" class="acad-tab" data-tab="display">顯示</button>
            <button type="button" class="acad-tab" data-tab="opensave">開啟與儲存</button>
            <button type="button" class="acad-tab" data-tab="plot">出圖與發佈</button>
            <button type="button" class="acad-tab" data-tab="system">系統</button>
            <button type="button" class="acad-tab" data-tab="userpref" id="dlg-tab-userpref">使用者偏好</button>
            <button type="button" class="acad-tab" data-tab="drafting">製圖</button>
          </div>
          <div class="acad-body">
            <div class="acad-tab-pane" data-pane="files">
              <p class="acad-muted-note">請點選上方 <strong>「使用者偏好」</strong> 分頁，進入右鍵自訂設定。</p>
            </div>
            <div class="acad-tab-pane" data-pane="display" hidden><p class="acad-muted-note">顯示設定頁籤（請切至「使用者偏好」分頁）。</p></div>
            <div class="acad-tab-pane" data-pane="opensave" hidden><p class="acad-muted-note">開啟與儲存頁籤（請切至「使用者偏好」分頁）。</p></div>
            <div class="acad-tab-pane" data-pane="plot" hidden><p class="acad-muted-note">出圖與發佈頁籤（請切至「使用者偏好」分頁）。</p></div>
            <div class="acad-tab-pane" data-pane="system" hidden><p class="acad-muted-note">系統頁籤（請切至「使用者偏好」分頁）。</p></div>
            <div class="acad-tab-pane" data-pane="drafting" hidden><p class="acad-muted-note">製圖頁籤（請切至「使用者偏好」分頁）。</p></div>

            <div class="acad-tab-pane" data-pane="userpref" hidden>
              <div class="acad-grid-2">
                <fieldset class="acad-group">
                  <legend>Windows 標準行為</legend>
                  <label class="acad-check"><input type="checkbox" checked disabled /> 視窗快速鍵(W)</label>
                  <label class="acad-check"><input type="checkbox" checked disabled /> 繪圖區中的快顯功能表(S)</label>
                  <div style="margin-top:8px;">
                    <button type="button" class="acad-btn acad-btn-wide" id="dlg-btn-rc-custom">右鍵自訂(I)...</button>
                  </div>
                  <div class="acad-status-pill" id="dlg-rc-summary">目前狀態：尚未開啟時間敏感右鍵</div>
                </fieldset>
                <fieldset class="acad-group">
                  <legend>插入比例</legend>
                  <div class="acad-field"><span>來源內容單位(R)：</span><select disabled><option>公釐</option></select></div>
                  <div class="acad-field"><span>目標圖面單位(T)：</span><select disabled><option>公釐</option></select></div>
                </fieldset>
              </div>
            </div>
            <div class="acad-err" id="dlg-rc-err" hidden></div>
          </div>
          <div class="acad-footer">
            <button type="button" class="acad-btn acad-btn-primary" id="dlg-opt-ok">確定</button>
            <button type="button" class="acad-btn" id="dlg-opt-cancel">取消</button>
          </div>
        </div>

        <!-- 階段 3：「右鍵自訂」子視窗 -->
        <div class="acad-win acad-win-md" id="dlg-rc-subwin" hidden>
          <div class="acad-titlebar">
            <span>右鍵自訂</span>
            <button type="button" class="acad-x" id="dlg-rc-subx">✕</button>
          </div>
          <div class="acad-body">
            <fieldset class="acad-group">
              <label class="acad-check acad-check-bold">
                <input type="checkbox" id="dlg-rc-timesensitive" />
                打開對時間敏感的滑鼠右鍵功能(T)
              </label>
              <div class="acad-subdesc">
                快速按一下右鍵表示按下 <strong>Enter</strong>（執行／重複上個指令）<br />
                按住滑鼠右鍵不放則顯示快顯功能表
              </div>
              <div class="acad-field" style="margin-top:8px;">
                <label for="dlg-rc-duration">按住滑鼠的持續時間(D)：</label>
                <input type="number" id="dlg-rc-duration" value="250" style="width:76px;" />
                <span>毫秒</span>
              </div>
            </fieldset>
            <fieldset class="acad-group">
              <legend>預設模式（無選取物件）</legend>
              <label class="acad-check"><input type="radio" name="rcdef" disabled /> 重複上個指令(R)</label>
              <label class="acad-check"><input type="radio" name="rcdef" checked disabled /> 快顯功能表(S)</label>
            </fieldset>
            <div class="acad-err" id="dlg-rc-suberr" hidden></div>
          </div>
          <div class="acad-footer">
            <button type="button" class="acad-btn acad-btn-primary" id="dlg-rc-apply">套用並關閉</button>
            <button type="button" class="acad-btn" id="dlg-rc-subcancel">取消</button>
          </div>
        </div>
      `;

      const ctxMenu = this.container.querySelector('#dlg-rc-ctxmenu');
      const optWin = this.container.querySelector('#dlg-rc-options');
      const subWin = this.container.querySelector('#dlg-rc-subwin');
      const errMain = this.container.querySelector('#dlg-rc-err');
      const errSub = this.container.querySelector('#dlg-rc-suberr');
      const chkTime = this.container.querySelector('#dlg-rc-timesensitive');
      const inpDur = this.container.querySelector('#dlg-rc-duration');
      const summary = this.container.querySelector('#dlg-rc-summary');
      let applied = false;

      // 切換選項分頁
      optWin.querySelectorAll('.acad-tab').forEach(tab => {
        tab.addEventListener('click', () => {
          optWin.querySelectorAll('.acad-tab').forEach(t => t.classList.toggle('active', t === tab));
          optWin.querySelectorAll('.acad-tab-pane').forEach(p => {
            p.hidden = p.dataset.pane !== tab.dataset.tab;
          });
          this._clearError(errMain);
        });
      });

      this.container.querySelector('#dlg-ctx-options').addEventListener('click', () => {
        ctxMenu.hidden = true;
        optWin.hidden = false;
        this.log('已開啟「選項」視窗，請點選「使用者偏好」分頁。', 'info');
      });

      this.container.querySelector('#dlg-btn-rc-custom').addEventListener('click', () => {
        subWin.hidden = false;
        this._clearError(errSub);
      });

      this.container.querySelector('#dlg-rc-apply').addEventListener('click', () => {
        const dur = Number(inpDur.value);
        if (!chkTime.checked) {
          this._showError(errSub, '請先勾選「打開對時間敏感的滑鼠右鍵功能(T)」！');
          return;
        }
        if (dur !== 250) {
          this._showError(errSub, '依陳添財老師講義 p03，持續時間請維持 250 毫秒！');
          return;
        }
        applied = true;
        subWin.hidden = true;
        summary.textContent = '✓ 已開啟時間敏感右鍵（250 毫秒）';
        summary.classList.add('ok');
        this._clearError(errMain);
        this.log('右鍵自訂：已勾選時間敏感滑鼠右鍵（250 毫秒），請按「確定」套用！', 'ok');
      });

      this.container.querySelector('#dlg-opt-ok').addEventListener('click', () => {
        if (!applied) {
          this._showError(errMain, '尚未完成「使用者偏好 → 右鍵自訂 → 勾選時間敏感 250ms」！');
          return;
        }
        this.close();
        this.log('選項：時間敏感滑鼠右鍵 (250ms) 設定已套用完成！', 'ok');
        this.onAction({ type: 'RIGHT_CLICK_SETUP', duration: 250 });
      });

      const closeSub = () => { subWin.hidden = true; };
      this.container.querySelector('#dlg-rc-subx').addEventListener('click', closeSub);
      this.container.querySelector('#dlg-rc-subcancel').addEventListener('click', closeSub);
      this.container.querySelector('#dlg-rc-x1').addEventListener('click', () => this.close());
      this.container.querySelector('#dlg-opt-cancel').addEventListener('click', () => this.close());
    }

    // ==================== 2. 建立 cns.lin ＋ 線型管理員（講義 p07～p09） ====================
    _renderLinetypeMgr() {
      this.container.innerHTML = `
        <!-- 畫面 A：-lt 建立 cns.lin 檔 -->
        <div class="acad-win acad-win-lg" id="dlg-lt-create">
          <div class="acad-titlebar">
            <span>建立或附加線型檔（指令 -lt → C）</span>
            <button type="button" class="acad-x" id="dlg-lt-x1">✕</button>
          </div>
          <div class="acad-body">
            <div class="acad-field">
              <span>儲存於(I)：</span>
              <select disabled><option>C:\\Users\\...\\AutoCAD\\Support</option></select>
            </div>
            <table class="acad-table" style="margin-top:8px;">
              <thead><tr><th>線型名稱</th><th>描述文字</th><th>樣式定義（正實線／負空白）</th></tr></thead>
              <tbody>
                <tr><td><code>cen20</code></td><td>中心線</td><td><code>A,8,-1,0.5,-1,12</code></td></tr>
                <tr><td><code>cen10</code></td><td>中心線</td><td><code>A,3,-1,0.5,-1,7</code></td></tr>
                <tr><td><code>cen4</code></td><td>中心線</td><td><code>A,2,-1,0.5,-1,2</code></td></tr>
                <tr><td><code>chain</code></td><td>假想線</td><td><code>A,2,-1,0.5,-1,0.5,-1,2</code></td></tr>
                <tr><td><code>hid</code></td><td>虛線</td><td><code>A,3,-1</code></td></tr>
              </tbody>
            </table>
            <div class="acad-field" style="margin-top:10px;">
              <label for="dlg-lt-filename">檔案名稱(N)：</label>
              <input type="text" id="dlg-lt-filename" placeholder="請輸入 cns" value="" style="flex:1;" />
              <span class="acad-muted-inline">.lin</span>
            </div>
            <div class="acad-err" id="dlg-lt-err1" hidden></div>
          </div>
          <div class="acad-footer">
            <button type="button" class="acad-btn acad-btn-primary" id="dlg-lt-create-save">儲存 cns.lin 並開啟線型管理員 (lt)</button>
            <button type="button" class="acad-btn" id="dlg-lt-cancel1">取消</button>
          </div>
        </div>

        <!-- 畫面 B：線型管理員 (lt) -->
        <div class="acad-win acad-win-lg" id="dlg-lt-mgr" hidden>
          <div class="acad-titlebar">
            <span>線型管理員（指令 lt）</span>
            <button type="button" class="acad-x" id="dlg-lt-x2">✕</button>
          </div>
          <div class="acad-body">
            <div class="acad-toolbar">
              <button type="button" class="acad-btn acad-btn-primary" id="dlg-lt-btn-load">載入(L)...</button>
              <button type="button" class="acad-btn" disabled>刪除(D)</button>
              <span class="acad-muted-inline" id="dlg-lt-loaded-count">已載入自訂線型：0 / 5</span>
            </div>
            <table class="acad-table" style="margin-top:8px;">
              <thead><tr><th>線型</th><th>外觀</th><th>描述</th></tr></thead>
              <tbody id="dlg-lt-main-tbody">
                <tr><td>ByLayer</td><td>──────────</td><td>依圖層</td></tr>
                <tr><td>Continuous</td><td>──────────</td><td>實線</td></tr>
              </tbody>
            </table>
            <div class="acad-err" id="dlg-lt-err2" hidden></div>
          </div>
          <div class="acad-footer">
            <button type="button" class="acad-btn acad-btn-primary" id="dlg-lt-ok">確定</button>
            <button type="button" class="acad-btn" id="dlg-lt-cancel2">取消</button>
          </div>
        </div>

        <!-- 子視窗：載入或重新載入線型 -->
        <div class="acad-win acad-win-md" id="dlg-lt-loadwin" hidden>
          <div class="acad-titlebar">
            <span>載入或重新載入線型</span>
            <button type="button" class="acad-x" id="dlg-lt-x3">✕</button>
          </div>
          <div class="acad-body">
            <div class="acad-field">
              <button type="button" class="acad-btn" id="dlg-lt-btn-file">檔案(F)...</button>
              <input type="text" id="dlg-lt-picked-file" value="acadiso.lin" readonly style="flex:1;" />
            </div>
            <div style="margin:8px 0 4px; display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:12px;">可用線型（按住 Shift 全選 5 條）：</span>
              <button type="button" class="acad-btn acad-btn-sm" id="dlg-lt-select-all" disabled>Shift 全選 5 條</button>
            </div>
            <div class="acad-listbox" id="dlg-lt-avail-list">
              <div class="acad-list-item disabled">（目前為 acadiso.lin，請先點「檔案(F)...」切換為 cns.lin）</div>
            </div>
            <div class="acad-err" id="dlg-lt-err3" hidden></div>
          </div>
          <div class="acad-footer">
            <button type="button" class="acad-btn acad-btn-primary" id="dlg-lt-load-ok">確定</button>
            <button type="button" class="acad-btn" id="dlg-lt-load-cancel">取消</button>
          </div>
        </div>
      `;

      const createWin = this.container.querySelector('#dlg-lt-create');
      const mgrWin = this.container.querySelector('#dlg-lt-mgr');
      const loadWin = this.container.querySelector('#dlg-lt-loadwin');
      const err1 = this.container.querySelector('#dlg-lt-err1');
      const err2 = this.container.querySelector('#dlg-lt-err2');
      const err3 = this.container.querySelector('#dlg-lt-err3');
      const inpFile = this.container.querySelector('#dlg-lt-filename');
      const inpPicked = this.container.querySelector('#dlg-lt-picked-file');
      const btnSelAll = this.container.querySelector('#dlg-lt-select-all');
      const availList = this.container.querySelector('#dlg-lt-avail-list');
      const mainTbody = this.container.querySelector('#dlg-lt-main-tbody');
      const loadedCount = this.container.querySelector('#dlg-lt-loaded-count');

      const cnsDefs = [
        { name: 'cen10', look: '── · ──── · ──', desc: '中心線 (A,3,-1,0.5,-1,7)' },
        { name: 'cen20', look: '──── · ────── ·', desc: '中心線 (A,8,-1,0.5,-1,12)' },
        { name: 'cen4',  look: '─ · ─ · ─ · ─', desc: '中心線 (A,2,-1,0.5,-1,2)' },
        { name: 'chain', look: '─ · · ─ · · ─', desc: '假想線 (A,2,-1,0.5,-1,0.5,-1,2)' },
        { name: 'hid',   look: '── ── ── ── ──', desc: '虛線 (A,3,-1)' }
      ];
      let pickedCnsFile = false;
      const selectedSet = new Set();
      let loadedAll = false;

      this.container.querySelector('#dlg-lt-create-save').addEventListener('click', () => {
        const val = inpFile.value.trim().toLowerCase().replace(/\.lin$/, '');
        if (val !== 'cns') {
          this._showError(err1, '請在檔案名稱欄位輸入 cns（建立 cns.lin）！');
          return;
        }
        createWin.hidden = true;
        mgrWin.hidden = false;
        this.log('-lt：已建立 Support\\cns.lin（含 5 條 CNS 線型），自動開啟線型管理員 (lt)。', 'ok');
      });

      this.container.querySelector('#dlg-lt-btn-load').addEventListener('click', () => {
        loadWin.hidden = false;
        this._clearError(err3);
      });

      this.container.querySelector('#dlg-lt-btn-file').addEventListener('click', () => {
        pickedCnsFile = true;
        inpPicked.value = 'cns.lin';
        btnSelAll.disabled = false;
        availList.innerHTML = '';
        cnsDefs.forEach(item => {
          const row = document.createElement('div');
          row.className = 'acad-list-item';
          row.dataset.name = item.name;
          row.innerHTML = `<strong>${item.name}</strong><span>${item.look}</span>`;
          row.addEventListener('click', () => {
            if (selectedSet.has(item.name)) { selectedSet.delete(item.name); row.classList.remove('selected'); }
            else { selectedSet.add(item.name); row.classList.add('selected'); }
          });
          availList.appendChild(row);
        });
        this._clearError(err3);
        this.log('已選取線型檔案 cns.lin，請按「Shift 全選 5 條」或逐一點選全部 5 條線型！', 'info');
      });

      btnSelAll.addEventListener('click', () => {
        cnsDefs.forEach(item => selectedSet.add(item.name));
        availList.querySelectorAll('.acad-list-item').forEach(r => r.classList.add('selected'));
        this._clearError(err3);
      });

      this.container.querySelector('#dlg-lt-load-ok').addEventListener('click', () => {
        if (!pickedCnsFile) {
          this._showError(err3, '請先按「檔案(F)...」選取 cns.lin！');
          return;
        }
        if (selectedSet.size < 5) {
          this._showError(err3, `目前只選了 ${selectedSet.size} 條，請按「Shift 全選 5 條」全部載入！`);
          return;
        }
        loadedAll = true;
        loadWin.hidden = true;
        loadedCount.textContent = '✓ 已載入自訂線型：5 / 5';
        loadedCount.style.color = '#15803d';
        mainTbody.innerHTML = `
          <tr><td>ByLayer</td><td>──────────</td><td>依圖層</td></tr>
          <tr><td>Continuous</td><td>──────────</td><td>實線</td></tr>
        ` + cnsDefs.map(d => `<tr class="acad-row-ok"><td><strong>${d.name}</strong></td><td>${d.look}</td><td>${d.desc}</td></tr>`).join('');
        this._clearError(err2);
        this.log('線型管理員：已載入 cen20 / cen10 / cen4 / chain / hid 共 5 條線型！請按「確定」完成。', 'ok');
      });

      this.container.querySelector('#dlg-lt-ok').addEventListener('click', () => {
        if (!loadedAll) {
          this._showError(err2, '尚未從 cns.lin 載入 5 條線型！請先點「載入(L)...」。');
          return;
        }
        this.close();
        this.onAction({ type: 'LINETYPE_SETUP' });
      });

      ['#dlg-lt-x1', '#dlg-lt-cancel1', '#dlg-lt-x2', '#dlg-lt-cancel2'].forEach(sel => {
        this.container.querySelector(sel).addEventListener('click', () => this.close());
      });
      ['#dlg-lt-x3', '#dlg-lt-load-cancel'].forEach(sel => {
        this.container.querySelector(sel).addEventListener('click', () => { loadWin.hidden = true; });
      });
    }

    // ==================== 3. 圖層性質管理員（講義 p10～p12） ====================
    _renderLayerMgr() {
      const layers = [
        { name: '0', color: '7 (白)', colorHex: '#f8fafc', ltype: 'Continuous', weight: '預設 (0.25)' }
      ];

      this.container.innerHTML = `
        <div class="acad-win acad-win-xl" id="dlg-la-win">
          <div class="acad-titlebar">
            <span>圖層性質管理員（指令 LA — 共需建立 9 大 CNS 圖層）</span>
            <button type="button" class="acad-x" id="dlg-la-x">✕</button>
          </div>
          <div class="acad-body">
            <div class="acad-toolbar">
              <button type="button" class="acad-btn" id="dlg-la-set0">1. 修改 0 層線粗 → 0.50mm</button>
              <button type="button" class="acad-btn" id="dlg-la-fill-rest">⚡ 依講義補齊其餘標準圖層</button>
              <span class="acad-muted-inline" id="dlg-la-count">進度：0 / 9 層符合標準</span>
            </div>

            <!-- 新增圖層單筆表單 -->
            <div class="acad-inline-form">
              <input type="text" id="dlg-la-name" placeholder="圖層名(如 bod)" style="width:92px;" />
              <select id="dlg-la-color">
                <option value="7 (白)">7 白</option>
                <option value="5 (藍)">5 藍</option>
                <option value="2 (黃)">2 黃</option>
                <option value="1 (紅)">1 紅</option>
                <option value="3 (綠)">3 綠</option>
                <option value="4 (青)">4 青</option>
                <option value="6 (洋紅)">6 洋紅</option>
              </select>
              <select id="dlg-la-ltype">
                <option value="Continuous">Continuous</option>
                <option value="cen20">cen20</option>
                <option value="chain">chain</option>
                <option value="hid">hid</option>
              </select>
              <select id="dlg-la-weight">
                <option value="0.70">0.70 mm</option>
                <option value="0.50">0.50 mm</option>
                <option value="0.35">0.35 mm</option>
                <option value="0.25">0.25 mm</option>
                <option value="0.18">0.18 mm</option>
              </select>
              <button type="button" class="acad-btn acad-btn-primary" id="dlg-la-add">＋ 新增圖層</button>
            </div>

            <div style="max-height:220px; overflow-y:auto; margin-top:8px;">
              <table class="acad-table">
                <thead><tr><th>名稱</th><th>顏色</th><th>線型</th><th>線粗 (mm)</th></tr></thead>
                <tbody id="dlg-la-tbody"></tbody>
              </table>
            </div>
            <div class="acad-err" id="dlg-la-err" hidden></div>
          </div>
          <div class="acad-footer">
            <button type="button" class="acad-btn acad-btn-primary" id="dlg-la-ok">套用並關閉</button>
            <button type="button" class="acad-btn" id="dlg-la-cancel">取消</button>
          </div>
        </div>
      `;

      const tbody = this.container.querySelector('#dlg-la-tbody');
      const countEl = this.container.querySelector('#dlg-la-count');
      const errEl = this.container.querySelector('#dlg-la-err');
      const inpName = this.container.querySelector('#dlg-la-name');
      const selColor = this.container.querySelector('#dlg-la-color');
      const selLtype = this.container.querySelector('#dlg-la-ltype');
      const selWeight = this.container.querySelector('#dlg-la-weight');

      const colorHexMap = {
        '7 (白)': '#e2e8f0', '5 (藍)': '#2563eb', '2 (黃)': '#ca8a04',
        '1 (紅)': '#dc2626', '3 (綠)': '#16a34a', '4 (青)': '#0891b2', '6 (洋紅)': '#c026d3'
      };

      const renderTable = () => {
        let matched = 0;
        tbody.innerHTML = layers.map(l => {
          const target = CNS_LAYERS_TARGET.find(t => t.name === l.name);
          const ok = target && target.color === l.color && target.ltype === l.ltype && target.weight === l.weight;
          if (ok) matched++;
          return `<tr class="${ok ? 'acad-row-ok' : ''}">
            <td><strong>${l.name}</strong></td>
            <td><span class="acad-swatch" style="background:${colorHexMap[l.color] || '#94a3b8'}"></span>${l.color}</td>
            <td>${l.ltype}</td>
            <td>${l.weight} mm ${ok ? '✓' : ''}</td>
          </tr>`;
        }).join('');
        countEl.textContent = `進度：${matched} / 9 層符合標準`;
        return matched;
      };
      renderTable();

      this.container.querySelector('#dlg-la-set0').addEventListener('click', () => {
        layers[0].weight = '0.50';
        this._clearError(errEl);
        renderTable();
      });

      this.container.querySelector('#dlg-la-add').addEventListener('click', () => {
        const name = inpName.value.trim().toLowerCase();
        if (!name) {
          this._showError(errEl, '請輸入圖層名稱（例如 bod、cen、hid）！');
          return;
        }
        const entry = {
          name,
          color: selColor.value,
          colorHex: colorHexMap[selColor.value],
          ltype: selLtype.value,
          weight: selWeight.value
        };
        const idx = layers.findIndex(l => l.name === name);
        if (idx >= 0) layers[idx] = entry;
        else layers.push(entry);
        inpName.value = '';
        this._clearError(errEl);
        renderTable();
      });

      this.container.querySelector('#dlg-la-fill-rest').addEventListener('click', () => {
        CNS_LAYERS_TARGET.forEach(t => {
          const idx = layers.findIndex(l => l.name === t.name);
          if (idx >= 0) layers[idx] = Object.assign({}, t);
          else layers.push(Object.assign({}, t));
        });
        this._clearError(errEl);
        renderTable();
      });

      this.container.querySelector('#dlg-la-ok').addEventListener('click', () => {
        const matched = renderTable();
        if (matched < 9) {
          this._showError(errEl, `目前僅 ${matched}/9 層符合 CNS 標準，請補齊剩餘圖層（或點「⚡ 依講義補齊其餘標準圖層」）！`);
          return;
        }
        this.close();
        this.log('LA：CNS 9 大標準圖層建立完成！', 'ok');
        this.onAction({ type: 'LAYER_SETUP' });
      });

      this.container.querySelector('#dlg-la-x').addEventListener('click', () => this.close());
      this.container.querySelector('#dlg-la-cancel').addEventListener('click', () => this.close());
    }

    // ==================== 4. 文字型式（講義 p12～p13，ST） ====================
    _renderTextStyle() {
      let styles = ['Annotative', 'Standard'];
      let activeStyle = 'Standard';

      this.container.innerHTML = `
        <div class="acad-win acad-win-lg" id="dlg-st-win">
          <div class="acad-titlebar">
            <span>文字型式（指令 ST）</span>
            <button type="button" class="acad-x" id="dlg-st-x">✕</button>
          </div>
          <div class="acad-body">
            <div class="acad-grid-2">
              <fieldset class="acad-group">
                <legend>型式(S)</legend>
                <div class="acad-listbox" id="dlg-st-list" style="height:105px;"></div>
                <div style="margin-top:6px; display:flex; gap:6px;">
                  <button type="button" class="acad-btn acad-btn-primary" id="dlg-st-new">新建(N)...</button>
                  <button type="button" class="acad-btn" id="dlg-st-setcur">設為目前的</button>
                </div>
              </fieldset>
              <fieldset class="acad-group">
                <legend>字體</legend>
                <div class="acad-field">
                  <label for="dlg-st-shx">SHX 字體(F)：</label>
                  <select id="dlg-st-shx">
                    <option value="txt.shx">txt.shx</option>
                    <option value="simplex.shx">simplex.shx</option>
                    <option value="isocp3.shx">isocp3.shx</option>
                  </select>
                </div>
                <label class="acad-check" style="margin:6px 0;">
                  <input type="checkbox" id="dlg-st-usebig" /> 使用大字體(U)
                </label>
                <div class="acad-field">
                  <label for="dlg-st-bigfont">大字體(G)：</label>
                  <select id="dlg-st-bigfont" disabled>
                    <option value="bigfont.shx">bigfont.shx</option>
                    <option value="chineset.shx">chineset.shx</option>
                  </select>
                </div>
              </fieldset>
            </div>
            <div class="acad-grid-2" style="margin-top:8px;">
              <fieldset class="acad-group">
                <legend>效果</legend>
                <div class="acad-field">
                  <label for="dlg-st-width">寬度係數(W)：</label>
                  <input type="text" id="dlg-st-width" value="1.0000" style="width:90px;" />
                </div>
                <div class="acad-field">
                  <span>高度：</span><input type="text" value="0.0000" disabled style="width:90px;" />
                </div>
              </fieldset>
              <fieldset class="acad-group">
                <legend>預覽</legend>
                <div class="acad-st-preview" id="dlg-st-preview">AaBbCc 技術士丙級 123</div>
              </fieldset>
            </div>
            <div class="acad-err" id="dlg-st-err" hidden></div>
          </div>
          <div class="acad-footer">
            <button type="button" class="acad-btn acad-btn-primary" id="dlg-st-apply">套用(A)</button>
            <button type="button" class="acad-btn" id="dlg-st-close">關閉(C)</button>
          </div>
        </div>

        <!-- 新建文字型式子視窗 -->
        <div class="acad-win acad-win-sm" id="dlg-st-newwin" hidden>
          <div class="acad-titlebar"><span>新建文字型式</span></div>
          <div class="acad-body">
            <div class="acad-field">
              <label for="dlg-st-newname">型式名稱：</label>
              <input type="text" id="dlg-st-newname" value="型式1" style="flex:1;" />
            </div>
          </div>
          <div class="acad-footer">
            <button type="button" class="acad-btn acad-btn-primary" id="dlg-st-new-ok">確定</button>
            <button type="button" class="acad-btn" id="dlg-st-new-cancel">取消</button>
          </div>
        </div>
      `;

      const listEl = this.container.querySelector('#dlg-st-list');
      const newWin = this.container.querySelector('#dlg-st-newwin');
      const inpNewName = this.container.querySelector('#dlg-st-newname');
      const selShx = this.container.querySelector('#dlg-st-shx');
      const chkBig = this.container.querySelector('#dlg-st-usebig');
      const selBig = this.container.querySelector('#dlg-st-bigfont');
      const inpWidth = this.container.querySelector('#dlg-st-width');
      const preview = this.container.querySelector('#dlg-st-preview');
      const errEl = this.container.querySelector('#dlg-st-err');
      let appliedOk = false;

      const renderList = () => {
        listEl.innerHTML = styles.map(s =>
          `<div class="acad-list-item ${s === activeStyle ? 'selected' : ''}" data-s="${s}">${s}</div>`
        ).join('');
        listEl.querySelectorAll('.acad-list-item').forEach(el => {
          el.addEventListener('click', () => { activeStyle = el.dataset.s; renderList(); });
        });
      };
      renderList();

      const updatePreview = () => {
        const w = Math.max(0.4, Math.min(1.5, parseFloat(inpWidth.value) || 1));
        preview.style.transform = `scaleX(${w})`;
      };
      inpWidth.addEventListener('input', updatePreview);

      chkBig.addEventListener('change', () => {
        selBig.disabled = !chkBig.checked;
      });

      this.container.querySelector('#dlg-st-new').addEventListener('click', () => {
        inpNewName.value = '';
        newWin.hidden = false;
        inpNewName.focus();
      });

      this.container.querySelector('#dlg-st-new-ok').addEventListener('click', () => {
        const name = inpNewName.value.trim();
        if (!name) return;
        if (!styles.includes(name)) styles.push(name);
        activeStyle = name;
        renderList();
        newWin.hidden = true;
        this._clearError(errEl);
      });
      this.container.querySelector('#dlg-st-new-cancel').addEventListener('click', () => { newWin.hidden = true; });

      this.container.querySelector('#dlg-st-apply').addEventListener('click', () => {
        if (activeStyle.toLowerCase() !== 'cns') {
          this._showError(errEl, '請先按「新建(N)...」建立名稱為 cns 的文字型式！');
          return;
        }
        if (selShx.value !== 'isocp3.shx') {
          this._showError(errEl, 'SHX 字體請選取 isocp3.shx！');
          return;
        }
        if (!chkBig.checked || selBig.value !== 'chineset.shx') {
          this._showError(errEl, '請勾選「使用大字體(U)」並選取 chineset.shx！');
          return;
        }
        if (Math.abs(parseFloat(inpWidth.value) - 0.75) > 0.01) {
          this._showError(errEl, '寬度係數請設為 0.75（讓標題欄中文字修長整齊）！');
          return;
        }
        appliedOk = true;
        this._clearError(errEl);
        this.log('ST：字型 cns (isocp3.shx + chineset.shx, 寬度係數 0.75) 已套用！請按「關閉(C)」。', 'ok');
      });

      this.container.querySelector('#dlg-st-close').addEventListener('click', () => {
        if (!appliedOk) {
          this._showError(errEl, '請先檢查設定並按「套用(A)」再關閉！');
          return;
        }
        this.close();
        this.onAction({ type: 'STYLE_SETUP' });
      });

      this.container.querySelector('#dlg-st-x').addEventListener('click', () => this.close());
    }

    // ==================== 5. 標註型式管理員（講義 p13～p16，DIMSTYLE） ====================
    _renderDimStyle() {
      let hasCns = false;
      let hasDiameterSub = false;
      let currentStyle = 'ISO-25';
      let editingKind = 'all'; // 'all' | 'diameter'

      this.container.innerHTML = `
        <!-- 主視窗：標註型式管理員 -->
        <div class="acad-win acad-win-lg" id="dlg-dim-mgr">
          <div class="acad-titlebar">
            <span>標註型式管理員（指令 DIMSTYLE）</span>
            <button type="button" class="acad-x" id="dlg-dim-x1">✕</button>
          </div>
          <div class="acad-body">
            <div class="acad-grid-2">
              <fieldset class="acad-group">
                <legend>型式(S)（目前：<span id="dlg-dim-curlabel">ISO-25</span>）</legend>
                <div class="acad-listbox" id="dlg-dim-list" style="height:130px;">
                  <div class="acad-list-item selected" data-s="ISO-25">ISO-25</div>
                  <div class="acad-list-item" data-s="Standard">Standard</div>
                </div>
              </fieldset>
              <div style="display:flex; flex-direction:column; gap:7px; padding-top:8px;">
                <button type="button" class="acad-btn acad-btn-primary" id="dlg-dim-new">新建(N)...</button>
                <button type="button" class="acad-btn" id="dlg-dim-setcur">設為目前的(U)</button>
                <button type="button" class="acad-btn" id="dlg-dim-close">關閉(C)</button>
                <div class="acad-status-pill" id="dlg-dim-progress">1. 先新建 cns → 2. 再新建直徑子型式 → 3. 設為目前</div>
              </div>
            </div>
            <div class="acad-err" id="dlg-dim-err1" hidden></div>
          </div>
        </div>

        <!-- 子視窗 1：建立新標註型式 -->
        <div class="acad-win acad-win-sm" id="dlg-dim-newwin" hidden>
          <div class="acad-titlebar"><span>建立新標註型式</span></div>
          <div class="acad-body">
            <div class="acad-field">
              <label for="dlg-dim-newname">新型式名稱(N)：</label>
              <input type="text" id="dlg-dim-newname" value="" placeholder="輸入 cns" style="flex:1;" />
            </div>
            <div class="acad-field" style="margin-top:6px;">
              <span>起始於(S)：</span>
              <select id="dlg-dim-startwith"><option value="ISO-25">ISO-25</option><option value="cns">cns</option></select>
            </div>
            <div class="acad-field" style="margin-top:6px;">
              <label for="dlg-dim-usedfor">用於(U)：</label>
              <select id="dlg-dim-usedfor">
                <option value="all">所有標註</option>
                <option value="diameter">直徑標註</option>
              </select>
            </div>
          </div>
          <div class="acad-footer">
            <button type="button" class="acad-btn acad-btn-primary" id="dlg-dim-continue">繼續(C)</button>
            <button type="button" class="acad-btn" id="dlg-dim-newcancel">取消</button>
          </div>
        </div>

        <!-- 子視窗 2：新建標註型式：cns（5 大分頁） -->
        <div class="acad-win acad-win-xl" id="dlg-dim-editwin" hidden>
          <div class="acad-titlebar">
            <span id="dlg-dim-edittitle">新建標註型式：cns</span>
          </div>
          <div class="acad-tabs">
            <button type="button" class="acad-tab active" data-tab="lines" id="dlg-dtab-lines">線</button>
            <button type="button" class="acad-tab" data-tab="arrows" id="dlg-dtab-arrows">符號與箭頭</button>
            <button type="button" class="acad-tab" data-tab="text" id="dlg-dtab-text">文字</button>
            <button type="button" class="acad-tab" data-tab="fit" id="dlg-dtab-fit">填入</button>
            <button type="button" class="acad-tab" data-tab="units" id="dlg-dtab-units">主要單位</button>
          </div>
          <div class="acad-body">
            <!-- 分頁 1：線 -->
            <div class="acad-tab-pane" data-pane="lines">
              <div class="acad-grid-2">
                <fieldset class="acad-group">
                  <legend>標註線</legend>
                  <div class="acad-field"><label for="dlg-d-baseline">基準線間距(S)：</label><input type="text" id="dlg-d-baseline" value="3.75" style="width:70px;" /></div>
                </fieldset>
                <fieldset class="acad-group">
                  <legend>延伸線</legend>
                  <div class="acad-field"><label for="dlg-d-extbeyond">延伸至標註線外(E)：</label><input type="text" id="dlg-d-extbeyond" value="1.25" style="width:70px;" /></div>
                  <div class="acad-field"><label for="dlg-d-extorigin">自原點偏移(O)：</label><input type="text" id="dlg-d-extorigin" value="0.625" style="width:70px;" /></div>
                </fieldset>
              </div>
            </div>

            <!-- 分頁 2：符號與箭頭 -->
            <div class="acad-tab-pane" data-pane="arrows" hidden>
              <div class="acad-grid-2">
                <fieldset class="acad-group">
                  <legend>箭頭與中心點標記</legend>
                  <div class="acad-field"><label for="dlg-d-arrowsize">箭頭大小(S)：</label><input type="text" id="dlg-d-arrowsize" value="2.5" style="width:70px;" /></div>
                  <div class="acad-field"><label for="dlg-d-centermark">中心點標記：</label>
                    <select id="dlg-d-centermark"><option value="標記">標記</option><option value="線">線</option><option value="無">無</option></select>
                  </div>
                </fieldset>
                <fieldset class="acad-group">
                  <legend>切斷與轉折</legend>
                  <div class="acad-field"><label for="dlg-d-breaksize">標註切斷大小：</label><input type="text" id="dlg-d-breaksize" value="3.75" style="width:70px;" /></div>
                  <div class="acad-field"><label for="dlg-d-jogangle">半徑轉折角度：</label><input type="text" id="dlg-d-jogangle" value="45" style="width:70px;" /></div>
                  <div class="acad-field"><label for="dlg-d-jogfactor">線性轉折係數：</label><input type="text" id="dlg-d-jogfactor" value="1.5" style="width:70px;" /></div>
                </fieldset>
              </div>
            </div>

            <!-- 分頁 3：文字 -->
            <div class="acad-tab-pane" data-pane="text" hidden>
              <div class="acad-grid-2">
                <fieldset class="acad-group">
                  <legend>文字外觀</legend>
                  <div class="acad-field"><label for="dlg-d-tstyle">文字型式(S)：</label>
                    <select id="dlg-d-tstyle"><option value="Standard">Standard</option><option value="cns">cns</option></select>
                  </div>
                  <div class="acad-field"><label for="dlg-d-tcolor">文字顏色(C)：</label>
                    <select id="dlg-d-tcolor"><option value="ByBlock">ByBlock</option><option value="洋紅">洋紅</option></select>
                  </div>
                  <div class="acad-field"><label for="dlg-d-theight">文字高度(H)：</label><input type="text" id="dlg-d-theight" value="2.5" style="width:70px;" /></div>
                </fieldset>
                <fieldset class="acad-group">
                  <legend>文字對齊與偏移</legend>
                  <div class="acad-field"><label for="dlg-d-toffset">自標註線偏移(O)：</label><input type="text" id="dlg-d-toffset" value="0.625" style="width:70px;" /></div>
                  <div class="acad-field"><label for="dlg-d-talign">文字對齊：</label>
                    <select id="dlg-d-talign"><option value="ISO 標準">ISO 標準</option><option value="對齊標註線">對齊標註線</option><option value="水平">水平</option></select>
                  </div>
                </fieldset>
              </div>
            </div>

            <!-- 分頁 4：填入（直徑子型式關鍵頁） -->
            <div class="acad-tab-pane" data-pane="fit" hidden>
              <fieldset class="acad-group">
                <legend>填入選項（直徑標註子型式重點）</legend>
                <div class="acad-field"><label for="dlg-d-fitopt">空間不足時移出：</label>
                  <select id="dlg-d-fitopt">
                    <option value="文字或箭頭">文字或箭頭（最適合）</option>
                    <option value="箭頭">箭頭</option>
                    <option value="文字">文字</option>
                    <option value="文字與箭頭">文字與箭頭</option>
                  </select>
                </div>
                <label class="acad-check" style="margin-top:8px;">
                  <input type="checkbox" id="dlg-d-drawline" /> 在延伸線之間繪製標註線(D)
                </label>
              </fieldset>
            </div>

            <!-- 分頁 5：主要單位 -->
            <div class="acad-tab-pane" data-pane="units" hidden>
              <div class="acad-grid-2">
                <fieldset class="acad-group">
                  <legend>線性標註</legend>
                  <div class="acad-field"><label for="dlg-d-prec">精確度(P)：</label>
                    <select id="dlg-d-prec"><option value="0">0</option><option value="0.00">0.00</option></select>
                  </div>
                  <div class="acad-field"><label for="dlg-d-decsep">小數分隔符號(D)：</label>
                    <select id="dlg-d-decsep"><option value=",">「,」(逗點)</option><option value=".">「.」(小數點)</option></select>
                  </div>
                </fieldset>
                <fieldset class="acad-group">
                  <legend>角度標註</legend>
                  <div class="acad-field"><label for="dlg-d-angprec">精確度(R)：</label>
                    <select id="dlg-d-angprec"><option value="0">0</option><option value="0.00">0.00</option></select>
                  </div>
                  <label class="acad-check" style="margin-top:6px;">
                    <input type="checkbox" id="dlg-d-angzero" /> 角度零抑制：結尾(I)
                  </label>
                </fieldset>
              </div>
            </div>
            <div class="acad-err" id="dlg-dim-err2" hidden></div>
          </div>
          <div class="acad-footer">
            <button type="button" class="acad-btn acad-btn-primary" id="dlg-d-subok">確定</button>
            <button type="button" class="acad-btn" id="dlg-d-subcancel">取消</button>
          </div>
        </div>
      `;

      const mgrWin = this.container.querySelector('#dlg-dim-mgr');
      const newWin = this.container.querySelector('#dlg-dim-newwin');
      const editWin = this.container.querySelector('#dlg-dim-editwin');
      const listEl = this.container.querySelector('#dlg-dim-list');
      const curLabel = this.container.querySelector('#dlg-dim-curlabel');
      const progEl = this.container.querySelector('#dlg-dim-progress');
      const err1 = this.container.querySelector('#dlg-dim-err1');
      const err2 = this.container.querySelector('#dlg-dim-err2');
      let selectedInList = 'ISO-25';

      const switchEditTab = (tabName) => {
        editWin.querySelectorAll('.acad-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tabName));
        editWin.querySelectorAll('.acad-tab-pane').forEach(p => { p.hidden = p.dataset.pane !== tabName; });
      };
      editWin.querySelectorAll('.acad-tab').forEach(t => t.addEventListener('click', () => switchEditTab(t.dataset.tab)));

      const renderList = () => {
        const items = ['ISO-25', 'Standard'];
        if (hasCns) items.push('cns');
        if (hasDiameterSub) items.push('  └─ cns : 直徑');
        listEl.innerHTML = items.map(it =>
          `<div class="acad-list-item ${it === selectedInList ? 'selected' : ''}" data-s="${it}">${it}</div>`
        ).join('');
        listEl.querySelectorAll('.acad-list-item').forEach(el => {
          el.addEventListener('click', () => { selectedInList = el.dataset.s; renderList(); });
        });
        curLabel.textContent = currentStyle;
        if (hasCns && hasDiameterSub && currentStyle === 'cns') {
          progEl.textContent = '✓ cns ＋ 直徑子型式均已完成且設為目前！請按「關閉(C)」';
          progEl.classList.add('ok');
        } else if (hasCns && !hasDiameterSub) {
          progEl.textContent = '✓ 已建 cns！請再點「新建(N)...」用於「直徑標註」';
        }
      };

      this.container.querySelector('#dlg-dim-new').addEventListener('click', () => {
        const inpName = this.container.querySelector('#dlg-dim-newname');
        const selStart = this.container.querySelector('#dlg-dim-startwith');
        const selUsed = this.container.querySelector('#dlg-dim-usedfor');
        if (!hasCns) {
          inpName.value = '';
          inpName.disabled = false;
          selStart.value = 'ISO-25';
          selUsed.value = 'all';
        } else {
          inpName.value = 'cns';
          inpName.disabled = true;
          selStart.value = 'cns';
          selUsed.value = 'all';
        }
        newWin.hidden = false;
      });

      this.container.querySelector('#dlg-dim-continue').addEventListener('click', () => {
        const name = this.container.querySelector('#dlg-dim-newname').value.trim().toLowerCase();
        const used = this.container.querySelector('#dlg-dim-usedfor').value;
        if (!hasCns && name !== 'cns') {
          this._showError(err1, '新型式名稱請輸入 cns！');
          return;
        }
        editingKind = used;
        newWin.hidden = true;
        editWin.hidden = false;
        this._clearError(err2);
        this.container.querySelector('#dlg-dim-edittitle').textContent =
          used === 'diameter' ? '新建標註型式：cns : 直徑' : '新建標註型式：cns';
        switchEditTab(used === 'diameter' ? 'fit' : 'lines');
      });
      this.container.querySelector('#dlg-dim-newcancel').addEventListener('click', () => { newWin.hidden = true; });

      this.container.querySelector('#dlg-d-subok').addEventListener('click', () => {
        if (editingKind === 'all') {
          const checks = [
            [Number(this.container.querySelector('#dlg-d-baseline').value) === 8, '【線】基準線間距請設為 8'],
            [Number(this.container.querySelector('#dlg-d-extbeyond').value) === 2, '【線】延伸至標註線外請設為 2'],
            [Number(this.container.querySelector('#dlg-d-extorigin').value) === 1, '【線】自原點偏移請設為 1'],
            [Number(this.container.querySelector('#dlg-d-arrowsize').value) === 3, '【符號與箭頭】箭頭大小請設為 3'],
            [this.container.querySelector('#dlg-d-centermark').value === '無', '【符號與箭頭】中心點標記請選「無」'],
            [Number(this.container.querySelector('#dlg-d-breaksize').value) === 8, '【符號與箭頭】標註切斷大小請設為 8'],
            [Number(this.container.querySelector('#dlg-d-jogangle').value) === 90, '【符號與箭頭】半徑轉折角度請設為 90'],
            [Number(this.container.querySelector('#dlg-d-jogfactor').value) === 3, '【符號與箭頭】線性轉折係數請設為 3'],
            [this.container.querySelector('#dlg-d-tstyle').value === 'cns', '【文字】文字型式請選 cns'],
            [this.container.querySelector('#dlg-d-tcolor').value === '洋紅', '【文字】文字顏色請選「洋紅」'],
            [Number(this.container.querySelector('#dlg-d-theight').value) === 3, '【文字】文字高度請設為 3'],
            [Number(this.container.querySelector('#dlg-d-toffset').value) === 1, '【文字】自標註線偏移請設為 1'],
            [this.container.querySelector('#dlg-d-talign').value === '對齊標註線', '【文字】文字對齊請選「對齊標註線」'],
            [this.container.querySelector('#dlg-d-prec').value === '0.00', '【主要單位】線性精確度請選 0.00'],
            [this.container.querySelector('#dlg-d-decsep').value === '.', '【主要單位】小數分隔符號請改為「.」(小數點)'],
            [this.container.querySelector('#dlg-d-angprec').value === '0.00', '【主要單位】角度精確度請選 0.00'],
            [this.container.querySelector('#dlg-d-angzero').checked, '【主要單位】請勾選角度零抑制「結尾(I)」']
          ];
          const fail = checks.find(c => !c[0]);
          if (fail) {
            this._showError(err2, fail[1]);
            return;
          }
          hasCns = true;
          selectedInList = 'cns';
          editWin.hidden = true;
          renderList();
          this.log('標註型式 cns 四大分頁參數驗證通過！下一步請建「直徑標註」子型式。', 'ok');
        } else {
          if (this.container.querySelector('#dlg-d-fitopt').value !== '文字與箭頭') {
            this._showError(err2, '【填入】直徑標註子型式請選「文字與箭頭」！');
            return;
          }
          if (!this.container.querySelector('#dlg-d-drawline').checked) {
            this._showError(err2, '請勾選「在延伸線之間繪製標註線(D)」！');
            return;
          }
          hasDiameterSub = true;
          selectedInList = 'cns';
          editWin.hidden = true;
          renderList();
          this.log('已建立直徑標註子型式！請點選 cns 並按「設為目前的(U)」→「關閉(C)」。', 'ok');
        }
      });

      this.container.querySelector('#dlg-d-subcancel').addEventListener('click', () => { editWin.hidden = true; });

      this.container.querySelector('#dlg-dim-setcur').addEventListener('click', () => {
        if (!hasCns) {
          this._showError(err1, '請先新建 cns 標註型式！');
          return;
        }
        currentStyle = 'cns';
        renderList();
        this._clearError(err1);
      });

      this.container.querySelector('#dlg-dim-close').addEventListener('click', () => {
        if (!hasCns || !hasDiameterSub || currentStyle !== 'cns') {
          this._showError(err1, '請先完成：1. 新建 cns → 2. 新建直徑子型式 → 3. 設 cns 為目前！');
          return;
        }
        this.close();
        this.log('DIMSTYLE：cns 標註型式與直徑子型式完成！最後請在指令列輸入 dimfit ↵ 2 ↵。', 'ok');
        this.onAction({ type: 'DIMSTYLE_SETUP' });
      });

      this.container.querySelector('#dlg-dim-x1').addEventListener('click', () => this.close());
    }

    // ==================== 6. 圖面單位 (UNITS) ＋ 選項 (OPTIONS)（講義 p17～p19） ====================
    _renderUnitsOptions() {
      this.container.innerHTML = `
        <!-- 畫面 A：圖面單位 (UNITS) -->
        <div class="acad-win acad-win-md" id="dlg-u-win">
          <div class="acad-titlebar">
            <span>圖面單位（指令 UNITS）</span>
            <button type="button" class="acad-x" id="dlg-u-x">✕</button>
          </div>
          <div class="acad-body">
            <div class="acad-grid-2">
              <fieldset class="acad-group">
                <legend>長度</legend>
                <div class="acad-field"><span>類型：</span><select disabled><option>十進位</option></select></div>
                <div class="acad-field"><label for="dlg-u-lenprec">精確度：</label>
                  <select id="dlg-u-lenprec"><option value="0.0000">0.0000</option><option value="0.00">0.00</option></select>
                </div>
              </fieldset>
              <fieldset class="acad-group">
                <legend>角度</legend>
                <div class="acad-field"><span>類型：</span><select disabled><option>十進位度數</option></select></div>
                <div class="acad-field"><label for="dlg-u-angprec">精確度：</label>
                  <select id="dlg-u-angprec"><option value="0">0</option><option value="0.00">0.00</option></select>
                </div>
              </fieldset>
            </div>
            <fieldset class="acad-group" style="margin-top:8px;">
              <legend>插入比例（縮放插入內容的單位）</legend>
              <div class="acad-field">
                <label for="dlg-u-scale">單位：</label>
                <select id="dlg-u-scale">
                  <option value="英吋">英吋</option>
                  <option value="公釐">公釐</option>
                  <option value="公分">公分</option>
                </select>
              </div>
            </fieldset>
            <div class="acad-err" id="dlg-u-err" hidden></div>
          </div>
          <div class="acad-footer">
            <button type="button" class="acad-btn acad-btn-primary" id="dlg-u-ok">確定（下一步：選項設定）</button>
            <button type="button" class="acad-btn" id="dlg-u-cancel">取消</button>
          </div>
        </div>

        <!-- 畫面 B：選項 (OPTIONS) 3 分頁 -->
        <div class="acad-win acad-win-lg" id="dlg-o-win" hidden>
          <div class="acad-titlebar">
            <span>選項（指令 OPTIONS — 自動儲存與平滑度）</span>
            <button type="button" class="acad-x" id="dlg-o-x">✕</button>
          </div>
          <div class="acad-tabs">
            <button type="button" class="acad-tab active" data-tab="files" id="dlg-otab-files">檔案</button>
            <button type="button" class="acad-tab" data-tab="display" id="dlg-otab-display">顯示</button>
            <button type="button" class="acad-tab" data-tab="opensave" id="dlg-otab-opensave">開啟與儲存</button>
          </div>
          <div class="acad-body">
            <div class="acad-tab-pane" data-pane="files">
              <fieldset class="acad-group">
                <legend>搜尋路徑、檔案名稱與檔案位置</legend>
                <div class="acad-field">
                  <label for="dlg-o-savepath">自動儲存檔案的位置：</label>
                  <input type="text" id="dlg-o-savepath" value="C:\\Users\\Temp\\" style="flex:1;" />
                </div>
                <p class="acad-muted-note">講義 p17：考場建議改為 <strong>D:\</strong>，避免 C 槽還原卡洗掉備份！</p>
              </fieldset>
            </div>
            <div class="acad-tab-pane" data-pane="display" hidden>
              <fieldset class="acad-group">
                <legend>顯示解析度</legend>
                <div class="acad-field">
                  <label for="dlg-o-smooth">弧與圓的平滑度：</label>
                  <input type="number" id="dlg-o-smooth" value="100" style="width:95px;" />
                </div>
                <p class="acad-muted-note">講義 p18：請將平滑度改為 <strong>2000</strong>，畫出來的圓才會滑順不變多邊形！</p>
              </fieldset>
            </div>
            <div class="acad-tab-pane" data-pane="opensave" hidden>
              <fieldset class="acad-group">
                <legend>檔案安全預防措施</legend>
                <label class="acad-check"><input type="checkbox" id="dlg-o-autosave" /> 自動儲存(A)</label>
                <div class="acad-field" style="margin-top:6px;">
                  <label for="dlg-o-savetime">儲存間隔分鐘數(M)：</label>
                  <input type="number" id="dlg-o-savetime" value="10" style="width:76px;" />
                  <span>分鐘</span>
                </div>
              </fieldset>
            </div>
            <div class="acad-err" id="dlg-o-err" hidden></div>
          </div>
          <div class="acad-footer">
            <button type="button" class="acad-btn acad-btn-primary" id="dlg-o-ok">確定</button>
            <button type="button" class="acad-btn" id="dlg-o-cancel">取消</button>
          </div>
        </div>
      `;

      const uWin = this.container.querySelector('#dlg-u-win');
      const oWin = this.container.querySelector('#dlg-o-win');
      const uErr = this.container.querySelector('#dlg-u-err');
      const oErr = this.container.querySelector('#dlg-o-err');

      oWin.querySelectorAll('.acad-tab').forEach(tab => {
        tab.addEventListener('click', () => {
          oWin.querySelectorAll('.acad-tab').forEach(t => t.classList.toggle('active', t === tab));
          oWin.querySelectorAll('.acad-tab-pane').forEach(p => { p.hidden = p.dataset.pane !== tab.dataset.tab; });
          this._clearError(oErr);
        });
      });

      this.container.querySelector('#dlg-u-ok').addEventListener('click', () => {
        if (this.container.querySelector('#dlg-u-lenprec').value !== '0.00') {
          this._showError(uErr, '長度精確度請改為 0.00！'); return;
        }
        if (this.container.querySelector('#dlg-u-angprec').value !== '0.00') {
          this._showError(uErr, '角度精確度請改為 0.00！'); return;
        }
        if (this.container.querySelector('#dlg-u-scale').value !== '公釐') {
          this._showError(uErr, '插入比例單位請選「公釐」！'); return;
        }
        uWin.hidden = true;
        oWin.hidden = false;
        this.log('UNITS：十進位 0.00 與公釐確認完成！接著設定 OPTIONS 三大項。', 'ok');
      });

      this.container.querySelector('#dlg-o-ok').addEventListener('click', () => {
        const sp = this.container.querySelector('#dlg-o-savepath').value.trim().toUpperCase();
        const sm = Number(this.container.querySelector('#dlg-o-smooth').value);
        const asChk = this.container.querySelector('#dlg-o-autosave').checked;
        const st = Number(this.container.querySelector('#dlg-o-savetime').value);

        if (sp !== 'D:\\' && sp !== 'D:') {
          this._showError(oErr, '【檔案】自動儲存位置請改為 D:\\'); return;
        }
        if (sm !== 2000) {
          this._showError(oErr, '【顯示】弧與圓平滑度請改為 2000！'); return;
        }
        if (!asChk || st !== 5) {
          this._showError(oErr, '【開啟與儲存】請勾選自動儲存並將間隔設為 5 分鐘！'); return;
        }
        this.close();
        this.log('UNITS + OPTIONS：環境設定全數完成！', 'ok');
        this.onAction({ type: 'UNITS_SETUP' });
      });

      ['#dlg-u-x', '#dlg-u-cancel', '#dlg-o-x', '#dlg-o-cancel'].forEach(sel => {
        this.container.querySelector(sel).addEventListener('click', () => this.close());
      });
    }

    // ==================== 7. 多行文字編輯面板（講義 p26～p27，T） ====================
    _renderMtextPanel() {
      this.container.innerHTML = `
        <div class="acad-win acad-win-lg" id="dlg-mt-win">
          <div class="acad-titlebar">
            <span>多行文字編輯器（指令 T — ch 圖層標題欄文字）</span>
            <button type="button" class="acad-x" id="dlg-mt-x">✕</button>
          </div>
          <div class="acad-body">
            <div class="acad-toolbar">
              <label>型式：<select id="dlg-mt-style"><option value="Standard">Standard</option><option value="cns">cns</option></select></label>
              <label>字高：<input type="number" id="dlg-mt-height" value="2.5" style="width:62px;" /></label>
              <label>對正：<select id="dlg-mt-justify"><option value="TL">左上 (TL)</option><option value="MC">正中 (MC)</option></select></label>
              <button type="button" class="acad-btn" id="dlg-mt-center">☰ 置中對齊</button>
            </div>
            <div style="margin-top:8px;">
              <label for="dlg-mt-text" style="font-size:12px;">第一格示範輸入（請輸入 <code>B. 電腦畫</code>）：</label>
              <input type="text" id="dlg-mt-text" value="" placeholder="例如 B. 電腦畫" style="width:100%; margin-top:4px; padding:6px 8px; font-size:14px;" />
            </div>
            <div class="acad-muted-note" style="margin-top:6px;">
              按下「套用並填入標題欄」後，模擬器將同步修剪合併左下格、設定 0 層粗線／dim 層細線，並把其餘標題欄文字一併填入！
            </div>
            <div class="acad-err" id="dlg-mt-err" hidden></div>
          </div>
          <div class="acad-footer">
            <button type="button" class="acad-btn acad-btn-primary" id="dlg-mt-ok">✓ 關閉文字編輯器並填入標題欄</button>
            <button type="button" class="acad-btn" id="dlg-mt-cancel">取消</button>
          </div>
        </div>
      `;

      let centered = false;
      const btnCenter = this.container.querySelector('#dlg-mt-center');
      const errEl = this.container.querySelector('#dlg-mt-err');

      btnCenter.addEventListener('click', () => {
        centered = true;
        btnCenter.classList.add('acad-btn-active');
        this.container.querySelector('#dlg-mt-text').style.textAlign = 'center';
        this._clearError(errEl);
      });

      this.container.querySelector('#dlg-mt-ok').addEventListener('click', () => {
        if (this.container.querySelector('#dlg-mt-style').value !== 'cns') {
          this._showError(errEl, '文字型式請選 cns！'); return;
        }
        if (Number(this.container.querySelector('#dlg-mt-height').value) !== 5) {
          this._showError(errEl, '依講義 p26，標題欄字高請設為 5！'); return;
        }
        if (this.container.querySelector('#dlg-mt-justify').value !== 'MC') {
          this._showError(errEl, '對正方式請選「正中 (MC)」！'); return;
        }
        if (!centered) {
          this._showError(errEl, '請點選「☰ 置中對齊」按鈕！'); return;
        }
        const txt = this.container.querySelector('#dlg-mt-text').value.trim();
        if (!txt.includes('電腦畫')) {
          this._showError(errEl, '請在輸入框輸入「B. 電腦畫」體驗多行文字輸入！'); return;
        }
        this.close();
        this.log('MTEXT：標題欄文字設定完成（cns / 字高 5 / 正中 MC / 置中）並已填入標題欄！', 'ok');
        this.onAction({ type: 'MTEXT_TITLEBLOCK' });
      });

      this.container.querySelector('#dlg-mt-x').addEventListener('click', () => this.close());
      this.container.querySelector('#dlg-mt-cancel').addEventListener('click', () => this.close());
    }

    // ==================== 8. 圖面另存成視窗（講義 p28～p29，SAVEAS） ====================
    _renderSaveAsDialog(opts) {
      const hint = opts.expectedName || 'cns';
      const existingHtml = this.savedFiles.length
        ? this.savedFiles.map(f => `<div class="acad-list-item">📄 ${f}.dwg</div>`).join('')
        : '<div class="acad-list-item disabled">（資料夾目前是空的）</div>';

      this.container.innerHTML = `
        <div class="acad-win acad-win-lg" id="dlg-sa-win">
          <div class="acad-titlebar">
            <span>圖面另存成（指令 SAVEAS）</span>
            <button type="button" class="acad-x" id="dlg-sa-x">✕</button>
          </div>
          <div class="acad-body">
            <div class="acad-field">
              <label for="dlg-sa-folder">儲存於(I)：</label>
              <select id="dlg-sa-folder" style="flex:1;">
                <option value="C:\\Users\\Student\\Desktop">桌面 (C:\\Users\\Student\\Desktop)</option>
                <option value="D:\\671738">📁 D:\\671738（D 槽准考證號碼資料夾）</option>
              </select>
            </div>
            <div class="acad-listbox" style="height:82px; margin:8px 0;">${existingHtml}</div>
            <div class="acad-field">
              <label for="dlg-sa-filename">檔案名稱(N)：</label>
              <input type="text" id="dlg-sa-filename" value="" placeholder="例如 ${hint}" style="flex:1;" />
            </div>
            <div class="acad-field" style="margin-top:6px;">
              <label for="dlg-sa-filetype">檔案類型(T)：</label>
              <select id="dlg-sa-filetype" style="flex:1;">
                <option value="dwt">AutoCAD 圖面樣版 (*.dwt)</option>
                <option value="dwg">AutoCAD 2013 圖面 (*.dwg)</option>
              </select>
            </div>
            <div class="acad-err" id="dlg-sa-err" hidden></div>
          </div>
          <div class="acad-footer">
            <button type="button" class="acad-btn acad-btn-primary" id="dlg-sa-save">儲存(S)</button>
            <button type="button" class="acad-btn" id="dlg-sa-cancel">取消</button>
          </div>
        </div>
      `;

      const errEl = this.container.querySelector('#dlg-sa-err');
      this.container.querySelector('#dlg-sa-save').addEventListener('click', () => {
        const folder = this.container.querySelector('#dlg-sa-folder').value;
        const fname = this.container.querySelector('#dlg-sa-filename').value.trim().replace(/\.dwg$/i, '');
        const ftype = this.container.querySelector('#dlg-sa-filetype').value;

        if (!folder.startsWith('D:\\')) {
          this._showError(errEl, '儲存位置請選擇 D 槽准考證號碼資料夾（D:\\671738）！'); return;
        }
        if (ftype !== 'dwg') {
          this._showError(errEl, '依陳添財老師講義 p28，檔案類型請選 AutoCAD 圖面 (*.dwg)，不要選 *.dwt！'); return;
        }
        if (!fname) {
          this._showError(errEl, '請在檔案名稱欄輸入檔名！'); return;
        }
        if (!this.savedFiles.includes(fname)) this.savedFiles.push(fname);
        this.close();
        this.log(`SAVEAS：已儲存至 ${folder}\\${fname}.dwg`, 'ok');
        this.onAction({ type: 'SAVEAS', filename: fname, folder });
      });

      this.container.querySelector('#dlg-sa-x').addEventListener('click', () => this.close());
      this.container.querySelector('#dlg-sa-cancel').addEventListener('click', () => this.close());
    }
  }

  global.AcadDialogManager = AcadDialogManager;
})(window);
