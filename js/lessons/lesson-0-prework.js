// js/lessons/lesson-0-prework.js
// 松山工農 機械科一年級《電腦輔助機械設計製圖前置作業》互動教學單元（全面接入仿真 AutoCAD 對話框操作）
// 作者：陳添財 老師（依原講義全 29 頁精準設計：單元 0-0 ～ 單元 0-3）

(function (global) {
  'use strict';

  const { dist } = global.CadMath;

  function near(a, b, tol = 1.5) {
    return Math.abs(a - b) <= tol;
  }

  function hasRect(entities, x1, y1, x2, y2, tol = 2.0) {
    const hasBot = entities.some(e => e.type === 'line' && near(e.y1, y1, tol) && near(e.y2, y1, tol) && Math.abs(e.x2 - e.x1) >= (x2 - x1) - 4);
    const hasTop = entities.some(e => e.type === 'line' && near(e.y1, y2, tol) && near(e.y2, y2, tol) && Math.abs(e.x2 - e.x1) >= (x2 - x1) - 4);
    const hasL = entities.some(e => e.type === 'line' && near(e.x1, x1, tol) && near(e.x2, x1, tol) && Math.abs(e.y2 - e.y1) >= (y2 - y1) - 4);
    const hasR = entities.some(e => e.type === 'line' && near(e.x1, x2, tol) && near(e.x2, x2, tol) && Math.abs(e.y2 - e.y1) >= (y2 - y1) - 4);
    return hasBot && hasTop && hasL && hasR;
  }

  function hasFlag(ctx, lastAction, type) {
    return Boolean((lastAction && lastAction.type === type) || (ctx && ctx.stepFlags && ctx.stepFlags[type]));
  }

  // 共用：繪製完整的 A3 圖框 + 右下角 140x24 標題欄（供單元 0-2 結尾與單元 0-3 起始使用）
  function buildCompleteA3TitleBlock() {
    return [
      // A3 紙張邊界 (0,0)~(420,297)
      { type: 'line', layer: 'PAPER', x1: 0, y1: 0, x2: 420, y2: 0 },
      { type: 'line', layer: 'PAPER', x1: 420, y1: 0, x2: 420, y2: 297 },
      { type: 'line', layer: 'PAPER', x1: 420, y1: 297, x2: 0, y2: 297 },
      { type: 'line', layer: 'PAPER', x1: 0, y1: 297, x2: 0, y2: 0 },
      // bod 藍色粗圖框 (25,10)~(410,287)
      { type: 'line', layer: 'BOD', x1: 25, y1: 10, x2: 410, y2: 10 },
      { type: 'line', layer: 'BOD', x1: 410, y1: 10, x2: 410, y2: 287 },
      { type: 'line', layer: 'BOD', x1: 410, y1: 287, x2: 25, y2: 287 },
      { type: 'line', layer: 'BOD', x1: 25, y1: 287, x2: 25, y2: 10 },
      // 標題欄外框線與第 1/2 欄分隔線設為 0 層 (0.50mm)
      { type: 'line', layer: 'AM_0', x1: 270, y1: 34, x2: 410, y2: 34 },
      { type: 'line', layer: 'AM_0', x1: 270, y1: 10, x2: 270, y2: 34 },
      { type: 'line', layer: 'AM_0', x1: 315, y1: 10, x2: 315, y2: 34 },
      // 其餘內部間隔線設為 dim 層 (0.18mm 綠)
      { type: 'line', layer: 'AM_5', x1: 270, y1: 26, x2: 410, y2: 26 },
      { type: 'line', layer: 'AM_5', x1: 315, y1: 18, x2: 410, y2: 18 },
      { type: 'line', layer: 'AM_5', x1: 330, y1: 10, x2: 330, y2: 34 },
      { type: 'line', layer: 'AM_5', x1: 350, y1: 10, x2: 350, y2: 34 },
      { type: 'line', layer: 'AM_5', x1: 370, y1: 10, x2: 370, y2: 34 },
      // ch 層標題文字（紅，正中 MC 置中，字高 5）
      { type: 'text', layer: 'CH', x: 292.5, y: 30, size: 3.4, text: 'B. 電腦畫' },
      { type: 'text', layer: 'CH', x: 292.5, y: 18, size: 2.7, text: '技術士技能檢定\n電腦輔助機械設計製圖丙級' },
      { type: 'text', layer: 'CH', x: 322.5, y: 30, size: 3.2, text: '投影' },
      { type: 'text', layer: 'CH', x: 322.5, y: 22, size: 3.2, text: '比例' },
      { type: 'text', layer: 'CH', x: 322.5, y: 14, size: 3.2, text: '單位' },
      { type: 'text', layer: 'CH', x: 340, y: 30, size: 3.1, text: '第三角法' },
      { type: 'text', layer: 'CH', x: 340, y: 22, size: 3.2, text: '1 : 1' },
      { type: 'text', layer: 'CH', x: 340, y: 14, size: 3.2, text: 'mm' },
      { type: 'text', layer: 'CH', x: 360, y: 30, size: 3.0, text: '試題編號' },
      { type: 'text', layer: 'CH', x: 360, y: 22, size: 2.7, text: '術科測試編號' },
      { type: 'text', layer: 'CH', x: 360, y: 14, size: 3.0, text: '簽名確認' }
    ];
  }

  // ==================== 單元 0-0：AutoCAD 常用功能、指令、檔案介紹 ====================
  const Lesson00 = {
    id: 'lesson-0-0',
    title: '單元 0-0：AutoCAD 常用功能、指令、檔案介紹（作者：陳添財 老師）',
    badge: '單元 0-0 · 作者：陳添財 老師',
    showVariant: false,
    showVariantY: false,
    initialBounds: { minX: -10, maxX: 140, minY: -15, maxY: 85 },
    rubric: [
      '原著教材：松山工農 機械科一年級《電腦輔助機械設計製圖前置作業》',
      '作者：陳添財 老師（頁碼 p01～p06）',
      '滑鼠右鍵 Enter 設定（p03）：右鍵 → 選項 → 使用者偏好 → 右鍵自訂 → 勾選時間敏感 250ms',
      '三大必背快捷鍵：F3 物件鎖點、F7 格線顯示、F8 正交模式、ESC 取消指令'
    ],
    steps: [
      {
        id: 'u00_s1',
        title: '步驟 1：實機演練 — 滑鼠右鍵「Enter」功能設定（時間敏感 250ms）',
        goal: '完全照著陳添財老師講義 p03 三步驟畫面，在仿真 AutoCAD 視窗中親手設定「快按右鍵＝Enter、長按 250ms＝快顯選單」！',
        recommendedCmd: null,
        quickDialog: { id: 'right_click_setup', opts: { view: 'context' }, label: '🖱️ 模擬繪圖區按右鍵 → 開啟「選項」' },
        actions: () => [
          '在左側<strong>黑色繪圖區按滑鼠右鍵</strong>（或點下方藍色快捷按鈕、或輸入 <code>options</code>）叫出右鍵快顯選單。',
          '點選最下方 <code>選項(O)...</code> → 切換到 <code>使用者偏好</code> 分頁 → 點 <code>右鍵自訂(I)...</code>。',
          '勾選 <strong>「打開對時間敏感的滑鼠右鍵功能(T)」</strong>，確認持續時間為 <code>250</code> 毫秒 → 點 <code>套用並關閉</code> → 點 <code>確定</code>！'
        ],
        tip: '點右下角「▶ 語音示範」，老師會用虛擬滑鼠帶你一步步點開快顯選單、切換分頁並完成勾選！',
        guides: () => ({ entities: [], targets: [] }),
        check: (engine, ctx, lastAction) => {
          if (hasFlag(ctx, lastAction, 'RIGHT_CLICK_SETUP')) {
            if (!engine.entities.some(e => e.meta && e.meta.u00 === 'rc')) {
              engine.addEntity({ type: 'text', layer: 'AM_5', x: 65, y: 74, size: 4.0, text: '✓ 滑鼠右鍵時間敏感 (250ms) 設定完成！', meta: { u00: 'rc' } });
            }
            return { passed: true, feedbackType: 'ok', feedbackTitle: '滑鼠右鍵 Enter (250ms) 設定成功！', feedbackText: '之後畫圖快按一下右鍵就能當 Enter 重複指令，效率翻倍！點「下一步」練習精簡指令。' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntity({ type: 'text', layer: 'AM_5', x: 65, y: 74, size: 4.0, text: '✓ 滑鼠右鍵時間敏感 (250ms) 設定完成！', meta: { u00: 'rc' } });
        }
      },
      {
        id: 'u00_s2',
        title: '步驟 2：認識常用鍵盤功能鍵並用精簡指令 L 畫直線',
        goal: '熟記 F3 物件鎖點、F7 格線、F8 正交、ESC 取消，並實際在指令列輸入精簡指令 L 畫出一條 80mm 水平線。',
        recommendedCmd: 'LINE',
        actions: () => [
          '看左下角狀態列：<code>格線 F7</code>、<code>正交 F8</code>、<code>物件鎖點 F3</code>，鍵盤直接按就能開關！',
          '在下方指令列輸入 <code>L</code> 按 Enter，從 <code>(0,0)</code> 畫一條長 <code>80</code> 的水平線到 <code>(80,0)</code>，再按 <code>ESC</code> 結束。'
        ],
        tip: '陳添財老師講義 p02 口訣：Esc＝取消、Enter＝執行或重複指令、↑＝退回前一指令、Ctrl+S＝隨時存檔！',
        guides: () => ({
          entities: [{ type: 'line', x1: 0, y1: 0, x2: 80, y2: 0 }],
          targets: [
            { x: 0, y: 0, label: '起點 (0,0)' },
            { x: 80, y: 0, label: '終點 (80,0)' }
          ]
        }),
        check: (engine) => {
          const ok = engine.entities.some(e => e.type === 'line' && near(Math.hypot(e.x2 - e.x1, e.y2 - e.y1), 80, 2));
          if (ok) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: '精簡指令 L 測試成功！', feedbackText: '高職考試講求速度，熟背 L、C、REC、O、F、TR、X、LA、D 等精簡指令能省下一半時間！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntity({ type: 'line', layer: 'AM_0', x1: 0, y1: 0, x2: 80, y2: 0 });
        }
      },
      {
        id: 'u00_s3',
        title: '步驟 3：演練高頻精簡指令（REC 矩形 ＋ C 圓）',
        goal: '對照陳添財老師講義 p04～p05 反白必背指令，連續用鍵盤縮寫 REC 與 C 完成練習圖形。',
        recommendedCmd: 'RECTANG',
        actions: () => [
          '在下方指令列輸入 <code>REC</code> 按 Enter，從 <code>(0, 15)</code> 畫一個 <code>@80,45</code> 的矩形。',
          '再輸入 <code>C</code> 按 Enter，圓心輸入 <code>40,37.5</code>，半徑輸入 <code>12</code> 按 Enter。'
        ],
        tip: '講義精簡指令必背組：繪製（L / C / A / REC / POL / BH）、修改（E / CO / M / RO / MI / O / AR / TR / EX / F / CHA / X）、註解（DT / MT / D / LA）。',
        guides: () => ({
          entities: [
            { type: 'line', x1: 0, y1: 15, x2: 80, y2: 15 },
            { type: 'line', x1: 80, y1: 15, x2: 80, y2: 60 },
            { type: 'line', x1: 80, y1: 60, x2: 0, y2: 60 },
            { type: 'line', x1: 0, y1: 60, x2: 0, y2: 15 },
            { type: 'circle', cx: 40, cy: 37.5, r: 12 }
          ],
          targets: [
            { x: 0, y: 15, label: '矩形左下 (0,15)' },
            { x: 40, y: 37.5, label: '圓心 (40,37.5)' }
          ]
        }),
        check: (engine) => {
          const hasR = hasRect(engine.entities, 0, 15, 80, 60, 2);
          const hasC = engine.entities.some(e => e.type === 'circle' && dist({ x: e.cx, y: e.cy }, { x: 40, y: 37.5 }) <= 2 && near(e.r, 12, 1));
          if (hasR && hasC) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: 'REC ＋ C 精簡指令組合完成！', feedbackText: '下一步來認識 AutoCAD 的常見副檔名與自動儲存設定！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntitiesBatch([
            { type: 'line', layer: 'AM_0', x1: 0, y1: 15, x2: 80, y2: 15 },
            { type: 'line', layer: 'AM_0', x1: 80, y1: 15, x2: 80, y2: 60 },
            { type: 'line', layer: 'AM_0', x1: 80, y1: 60, x2: 0, y2: 60 },
            { type: 'line', layer: 'AM_0', x1: 0, y1: 60, x2: 0, y2: 15 },
            { type: 'circle', layer: 'AM_0', cx: 40, cy: 37.5, r: 12 }
          ]);
        }
      },
      {
        id: 'u00_s4',
        title: '步驟 4：認識 AutoCAD 檔案類型與自動儲存（SAVETIME 5）',
        goal: '分辨 *.DWG（圖形檔）、*.DWT（樣版檔）、*.LIN（線型檔）、*.PAT（剖面線檔）、*.PGP（精簡指令檔），並實測設定每 5 分鐘自動儲存！',
        recommendedCmd: null,
        actions: () => [
          '記住檢定必考 3 種檔案：<code>*.DWG</code>（正式圖檔與基準圖稿 cns.dwg）、<code>*.LIN</code>（自訂線型檔 cns.lin）、<code>*.PAT</code>（剖面線定義檔）。',
          '在下方指令列輸入 <code>savetime</code> 按 Enter → 輸入 <code>5</code> 按 Enter（設定每 5 分鐘自動存檔防止當機！）。'
        ],
        tip: '點畫面上方「📖 手冊」可隨時查看陳添財老師全 29 頁原講義圖文對照手冊（圖片可點擊放大）！',
        guides: () => ({ entities: [], targets: [] }),
        check: (engine, ctx, lastAction) => {
          const act = (lastAction && lastAction.type === 'SAVETIME') ? lastAction : (ctx && ctx.stepFlags && ctx.stepFlags.SAVETIME);
          if (act && act.value === 5) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: '🎉 單元 0-0 完成！', feedbackText: '已設定 SAVETIME = 5 分鐘！點右下角進入「單元 0-1：CNS 繪圖環境設定」。' };
          }
          if (act && act.value !== 5) {
            return { passed: false, feedbackType: 'warn', feedbackTitle: `目前設為 ${act.value} 分鐘`, feedbackText: '依陳添財老師講義 p06 建議，請輸入 savetime → 5！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntity({ type: 'text', layer: 'AM_5', x: 65, y: 66, size: 3.8, text: 'SAVETIME = 5 分鐘 ✓ （.DWG / .LIN / .PAT）' });
        }
      }
    ]
  };

  // ==================== 單元 0-1：壹、CNS 繪圖環境設定 ====================
  const Lesson01 = {
    id: 'lesson-0-1',
    title: '單元 0-1：CNS 繪圖環境設定（作者：陳添財 老師）',
    badge: '單元 0-1 · 作者：陳添財 老師',
    showVariant: false,
    showVariantY: false,
    initialBounds: { minX: -10, maxX: 190, minY: -10, maxY: 115 },
    rubric: [
      '原著章節：壹、CNS 繪圖環境設定（p07～p19｜作者：陳添財 老師）',
      '自訂線型 cns.lin：cen20 / cen10 / cen4 / chain / hid 共 5 條',
      '9 大標準圖層：0(0.50白)、bod(0.70藍)、cen(0.18黃)、ch(0.25紅)、chain(0.18黃)、dim(0.18綠)、hat(0.18青)、hid(0.35洋紅)、txt(0.35洋紅)',
      '標註與字型：cns 字型 (isocp3.shx + chineset.shx, 寬0.75)、cns 標註 (字高3洋紅、箭頭3、小數點.) ＋ DIMFIT = 2'
    ],
    steps: [
      {
        id: 'u01_s1',
        title: '步驟 1：建立與載入 CNS 自訂線型檔 cns.lin（-lt / lt 視窗實作）',
        goal: '依講義 p07～p09，在仿真視窗中建立 cns.lin（含 5 條 CNS 線型），再透過「線型管理員」選取 cns.lin 並 Shift 全選載入！',
        recommendedCmd: null,
        quickDialog: { id: 'linetype_mgr', label: '📂 開啟「建立 cns.lin 與線型管理員 (-lt / lt)」' },
        actions: () => [
          '在指令列輸入 <code>-lt</code>（或點下方藍色按鈕）開啟「建立或附加線型檔」視窗。',
          '檔名輸入 <code>cns</code> → 點「儲存 cns.lin 並開啟線型管理員」。',
          '點 <code>載入(L)...</code> → 點 <code>檔案(F)...</code> 選取 <code>cns.lin</code> → 點 <code>Shift 全選 5 條</code> → 連按兩次 <code>確定</code>！'
        ],
        tip: '線型定義裡「正數＝實線長度」、「負數＝空白間距」、「0.5＝短點」。載入時務必用 Shift 把 cen10～hid 全部 5 條一次選起來！',
        guides: () => ({ entities: [], targets: [] }),
        check: (engine, ctx, lastAction) => {
          const hasPreview = engine.entities.some(e => e.meta && e.meta.u01 === 'linetypes');
          if (hasPreview || hasFlag(ctx, lastAction, 'LINETYPE_SETUP') || hasFlag(ctx, lastAction, 'LINETYPE_CREATE')) {
            if (!hasPreview) Lesson01.steps[0].autoComplete(engine);
            return { passed: true, feedbackType: 'ok', feedbackTitle: 'cns.lin 5 條 CNS 線型已建立並載入！', feedbackText: '畫布已展示 cen20、cen10、cen4、chain（兩點鏈線）與 hid（虛線）的實際視覺對照！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          if (engine.entities.some(e => e.meta && e.meta.u01 === 'linetypes')) return;
          engine.addEntitiesBatch([
            { type: 'text', layer: 'AM_0', x: 5, y: 102, size: 4, align: 'left', text: 'cns.lin 五條標準線型（作者：陳添財 老師）', meta: { u01: 'linetypes' } },
            { type: 'text', layer: 'CEN_Y', x: 5, y: 88, size: 3.3, align: 'left', text: 'cen20  A,8,-1,0.5,-1,12' },
            { type: 'line', layer: 'CEN_Y', x1: 72, y1: 88, x2: 175, y2: 88 },
            { type: 'text', layer: 'CEN_Y', x: 5, y: 74, size: 3.3, align: 'left', text: 'cen10  A,3,-1,0.5,-1,7' },
            { type: 'line', layer: 'CEN_Y', x1: 72, y1: 74, x2: 175, y2: 74 },
            { type: 'text', layer: 'CEN_Y', x: 5, y: 60, size: 3.3, align: 'left', text: 'cen4   A,2,-1,0.5,-1,2' },
            { type: 'line', layer: 'CEN_Y', x1: 72, y1: 60, x2: 175, y2: 60 },
            { type: 'text', layer: 'CHAIN', x: 5, y: 46, size: 3.3, align: 'left', text: 'chain  A,2,-1,0.5,-1,0.5,-1,2' },
            { type: 'line', layer: 'CHAIN', x1: 72, y1: 46, x2: 175, y2: 46 },
            { type: 'text', layer: 'HID_M', x: 5, y: 32, size: 3.3, align: 'left', text: 'hid    A,3,-1' },
            { type: 'line', layer: 'HID_M', x1: 72, y1: 32, x2: 175, y2: 32 }
          ]);
        }
      },
      {
        id: 'u01_s2',
        title: '步驟 2：在「圖層性質管理員 (LA)」建立 CNS 9 大標準圖層',
        goal: '依講義 p10～p12 在圖層性質管理員中修改 0 層線粗為 0.50mm，並建立 bod、cen、ch、chain、dim、hat、hid、txt 共 9 層！',
        recommendedCmd: null,
        quickDialog: { id: 'layer_mgr', label: '📑 開啟「圖層性質管理員 (LA)」' },
        actions: () => [
          '輸入 <code>la</code>（或點下方按鈕）開啟「圖層性質管理員」。',
          '先按 <code>修改 0 層線粗 → 0.50mm</code>，接著用表單練習新增圖層（例如 <code>bod</code> 選 5 藍 / Continuous / 0.70mm；<code>cen</code> 選 2 黃 / cen20 / 0.18mm）。',
          '也可按 <code>⚡ 依講義補齊其餘標準圖層</code> 確認 9 / 9 全部符合後，按 <code>套用並關閉</code>！'
        ],
        tip: '在真實 AutoCAD 出圖時，線粗由 0.70 (bod 圖框) → 0.50 (0 粗實線) → 0.35 (hid 虛線) → 0.18 (cen/dim/hat 細線) 層次分明！',
        guides: () => ({ entities: [], targets: [] }),
        check: (engine, ctx, lastAction) => {
          const hasLayers = engine.entities.some(e => e.meta && e.meta.u01 === 'layers');
          if (hasLayers || hasFlag(ctx, lastAction, 'LAYER_SETUP')) {
            if (!hasLayers) Lesson01.steps[1].autoComplete(engine);
            return { passed: true, feedbackType: 'ok', feedbackTitle: 'CNS 9 大標準圖層建立完成！', feedbackText: '接著開啟「文字型式 (ST)」設定 cns 中英文字型！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.saveSnapshot();
          engine.entities = [];
          const rows = [
            ['bod',   'BOD',   '5 藍 | 0.70mm | Continuous (圖框)'],
            ['0',     'AM_0',  '7 白 | 0.50mm | Continuous (輪廓粗線)'],
            ['hid',   'HID_M', '6 洋紅 | 0.35mm | hid (隱藏線)'],
            ['txt',   'HID_M', '6 洋紅 | 0.35mm | Continuous (文字)'],
            ['ch',    'CH',    '1 紅 | 0.25mm | Continuous (中文字)'],
            ['cen',   'CEN_Y', '2 黃 | 0.18mm | cen20 (中心線)'],
            ['chain', 'CHAIN', '2 黃 | 0.18mm | chain (假想線)'],
            ['dim',   'AM_5',  '3 綠 | 0.18mm | Continuous (標註)'],
            ['hat',   'AM_3',  '4 青 | 0.18mm | Continuous (剖面線)']
          ];
          const batch = [{ type: 'text', layer: 'AM_0', x: 5, y: 108, size: 4, align: 'left', text: 'CNS 9 大圖層標準表（作者：陳添財 老師）', meta: { u01: 'layers' } }];
          rows.forEach((r, idx) => {
            const y = 96 - idx * 10.5;
            const forceSolid = (r[0] === 'txt' || r[0] === 'hat');
            batch.push({ type: 'text', layer: r[1], x: 5, y, size: 3.1, align: 'left', text: `${r[0].padEnd(6, ' ')}  ${r[2]}` });
            batch.push(Object.assign({ type: 'line', layer: r[1], x1: 122, y1: y, x2: 178, y2: y }, forceSolid ? { dash: [] } : {}));
          });
          engine.addEntitiesBatch(batch, true);
        }
      },
      {
        id: 'u01_s3',
        title: '步驟 3：在「文字型式 (ST)」建立 cns 中英文字型',
        goal: '開啟仿真「文字型式」視窗，新建 cns 型式並逐項設定 SHX 字體、大字體與寬度係數 0.75！',
        recommendedCmd: null,
        quickDialog: { id: 'text_style', label: '🔤 開啟「文字型式 (ST)」視窗' },
        actions: () => [
          '輸入 <code>st</code>（或點下方按鈕）開啟「文字型式」視窗 → 點 <code>新建(N)...</code> 輸入 <code>cns</code> 按確定。',
          'SHX 字體選 <code>isocp3.shx</code> → 勾選 <strong>使用大字體(U)</strong> → 大字體選 <code>chineset.shx</code>。',
          '寬度係數改為 <code>0.75</code>（看右側預覽字變修長！）→ 按 <code>套用(A)</code> → <code>關閉(C)</code>。'
        ],
        tip: '為什麼寬度係數要設 0.75？因為標題欄空間只有 45mm 寬，設 0.75 讓中文字修長整齊又不會擠出框外！',
        guides: () => ({ entities: [], targets: [] }),
        check: (engine, ctx, lastAction) => {
          if (hasFlag(ctx, lastAction, 'STYLE_SETUP')) {
            if (!engine.entities.some(e => e.meta && e.meta.u01 === 'style')) {
              Lesson01.steps[2].autoComplete(engine);
            }
            return { passed: true, feedbackType: 'ok', feedbackTitle: 'cns 字型型式建立完成！', feedbackText: 'isocp3.shx ＋ chineset.shx（寬度係數 0.75）已套用，下一步設定標註型式與 DIMFIT！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntity({ type: 'text', layer: 'CH', x: 90, y: 4, size: 3.6, text: '字型 cns：isocp3.shx + chineset.shx（寬度係數 0.75）✓', meta: { u01: 'style' } });
        }
      },
      {
        id: 'u01_s4',
        title: '步驟 4：在「標註型式管理員 (DIMSTYLE)」設定 4 分頁 ＋ 直徑子型式 ＋ DIMFIT 2',
        goal: '開啟標註型式管理員新建 cns，依序設定【線】【符號與箭頭】【文字】【主要單位】，再建直徑子型式並於指令列設 DIMFIT = 2！',
        recommendedCmd: null,
        quickDialog: { id: 'dim_style', label: '📐 開啟「標註型式管理員 (DIMSTYLE)」' },
        actions: () => [
          '輸入 <code>dimstyle</code>（或點下方按鈕）→ <code>新建(N)...</code> 名稱 <code>cns</code> → <code>繼續(C)</code>，設定 4 大分頁：',
          '【線】8 / 2 / 1；【符號與箭頭】3 / 無 / 8 / 90 / 3；【文字】cns / 洋紅 / 3 / 1 / 對齊標註線；【主要單位】0.00 / 小數點 <code>.</code> / 角度 0.00 ＋ 結尾零抑制 → 確定。',
          '再點 <code>新建(N)...</code> 用於 <code>直徑標註</code> →【填入】選 <code>文字與箭頭</code> ＋ 勾繪製標註線 → 確定 → 點 <code>設為目前的(U)</code> → <code>關閉(C)</code>。',
          '最後在下方指令列輸入 <code>dimfit</code> ↵ → <code>2</code> ↵！'
        ],
        tip: '點「▶ 語音示範」看老師虛擬滑鼠逐一打開這 5 個分頁填入每個數值，小學生看一遍也會！',
        guides: () => ({ entities: [], targets: [] }),
        check: (engine, ctx, lastAction) => {
          const hasDimStyle = hasFlag(ctx, lastAction, 'DIMSTYLE_SETUP');
          const dimfitAct = (lastAction && lastAction.type === 'DIMFIT') ? lastAction : (ctx && ctx.stepFlags && ctx.stepFlags.DIMFIT);
          const hasDimfit2 = Boolean(dimfitAct && dimfitAct.value === 2);

          if (hasDimStyle && hasDimfit2) {
            if (!engine.entities.some(e => e.meta && e.meta.u01 === 'dimstyle')) {
              Lesson01.steps[3].autoComplete(engine);
            }
            return { passed: true, feedbackType: 'ok', feedbackTitle: '標註型式 cns ＋ 直徑子型式 ＋ DIMFIT = 2 全部完成！', feedbackText: '最後一步開啟 UNITS 與 OPTIONS 完成環境設定！' };
          }
          if (hasDimStyle && !hasDimfit2) {
            return { passed: false, feedbackType: 'ok', feedbackTitle: 'cns 標註型式與直徑子型式已完成！', feedbackText: '只差最後一步：請在下方指令列輸入 dimfit ↵ 2 ↵！' };
          }
          if (dimfitAct && dimfitAct.value !== 2) {
            return { passed: false, feedbackType: 'warn', feedbackTitle: `DIMFIT 目前輸入了 ${dimfitAct.value}`, feedbackText: '請依講義 p16 步驟 20，將 DIMFIT 設為 2！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntity({ type: 'text', layer: 'AM_5', x: 90, y: -4, size: 3.5, text: '標註型式 cns ＋ 直徑子型式 ＋ DIMFIT = 2 ✓', meta: { u01: 'dimstyle' } });
        }
      },
      {
        id: 'u01_s5',
        title: '步驟 5：在「圖面單位 (UNITS)」與「選項 (OPTIONS)」完成環境設定',
        goal: '設定長度／角度精確度 0.00 與公釐，再於「選項」設定自動儲存路徑 D:\\、弧與圓平滑度 2000 與自動儲存 5 分鐘！',
        recommendedCmd: null,
        quickDialog: { id: 'units_options', label: '⚙️ 開啟「圖面單位 (UNITS) 與選項 (OPTIONS)」' },
        actions: () => [
          '輸入 <code>units</code>（或點下方按鈕）開啟「圖面單位」：長度精確度選 <code>0.00</code>、角度精確度選 <code>0.00</code>、插入單位選 <code>公釐</code> → 按確定。',
          '接著在「選項」3 分頁依序設定：【檔案】自動儲存位置改 <code>D:\\</code> →【顯示】弧與圓平滑度改 <code>2000</code> →【開啟與儲存】勾選自動儲存設 <code>5</code> 分鐘 → 按確定！'
        ],
        tip: '完成這 5 步後，CNS 繪圖環境就 100% 就緒了！緊接著進入單元 0-2 畫出 A3 圖框與標題欄！',
        guides: () => ({ entities: [], targets: [] }),
        check: (engine, ctx, lastAction) => {
          if (hasFlag(ctx, lastAction, 'UNITS_SETUP')) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: '🎉 單元 0-1 CNS 繪圖環境設定完成！', feedbackText: '點右下角進入「單元 0-2：繪製 A3 圖框及標題欄」！' };
          }
          return { passed: false };
        },
        autoComplete: () => {}
      }
    ]
  };

  // ==================== 單元 0-2：貳、繪製圖框及標題欄 ====================
  const Lesson02 = {
    id: 'lesson-0-2',
    title: '單元 0-2：繪製圖框及標題欄（作者：陳添財 老師）',
    badge: '單元 0-2 · 作者：陳添財 老師',
    showVariant: false,
    showVariantY: false,
    initialBounds: { minX: -15, maxX: 435, minY: -15, maxY: 312 },
    rubric: [
      '原著章節：貳、繪製圖框及標題欄（p20～p27｜作者：陳添財 老師）',
      'A3 紙張範圍 420×297；圖框 (25,10) 到 (410,287)，左裝訂邊 25mm、上右下各 10mm',
      '標題欄總尺寸 140×24：3 列各高 8；5 欄由左至右為 45 / 15 / 20 / 20 / 40（左下格合併）',
      '線粗分層：圖框 bod (0.70)、標題欄外框與第1/2欄分隔線 0 層 (0.50)、內部細線 dim 層 (0.18)、文字 ch 層 (字高 5 正中 MC)'
    ],
    steps: [
      {
        id: 'u02_s1',
        title: '步驟 1：設定 A3 圖面範圍 420 × 297（LIMITS）',
        goal: '先用 limits 指令把畫布範圍定在丙級檢定標準 A3 橫式紙張大小（0,0 到 420,297）。',
        recommendedCmd: null,
        actions: () => [
          '在下方指令列輸入 <code>limits</code> 按 Enter。',
          '左下角輸入 <code>0,0</code> 按 Enter → 右上角輸入 <code>420,297</code> 按 Enter！'
        ],
        tip: '圖紙規格速記：A3 = 420×297（丙級檢定規格）、A4 = 297×210、A2 = 594×420。設定完會出現淡灰色 A3 紙張虛線邊界！',
        guides: () => ({
          entities: [
            { type: 'line', x1: 0, y1: 0, x2: 420, y2: 0 },
            { type: 'line', x1: 420, y1: 0, x2: 420, y2: 297 },
            { type: 'line', x1: 420, y1: 297, x2: 0, y2: 297 },
            { type: 'line', x1: 0, y1: 297, x2: 0, y2: 0 }
          ],
          targets: [{ x: 0, y: 0, label: '左下 (0,0)' }, { x: 420, y: 297, label: 'A3 右上 (420,297)' }]
        }),
        check: (engine, ctx, lastAction) => {
          const ok = hasRect(engine.entities, 0, 0, 420, 297, 2) || (lastAction && lastAction.type === 'LIMITS' && near(lastAction.p2.x, 420, 1) && near(lastAction.p2.y, 297, 1));
          if (ok) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: 'A3 圖面範圍 (420 × 297) 設定完成！', feedbackText: '下一步在紙張內繪製左留裝訂邊 25mm 的藍色圖框！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntitiesBatch([
            { type: 'line', layer: 'PAPER', x1: 0, y1: 0, x2: 420, y2: 0 },
            { type: 'line', layer: 'PAPER', x1: 420, y1: 0, x2: 420, y2: 297 },
            { type: 'line', layer: 'PAPER', x1: 420, y1: 297, x2: 0, y2: 297 },
            { type: 'line', layer: 'PAPER', x1: 0, y1: 297, x2: 0, y2: 0 }
          ]);
          engine.fitView({ minX: -15, maxX: 435, minY: -15, maxY: 312 });
        }
      },
      {
        id: 'u02_s2',
        title: '步驟 2：繪製 A3 有裝訂邊圖框（REC：25,10 → 410,287）',
        goal: '在 bod 圖層上，畫出左留裝訂邊 25mm、上右下各留 10mm 的內圖框（實大 385 × 277）。',
        recommendedCmd: 'RECTANG',
        actions: () => [
          '點工具列 <code>矩形 (REC)</code>（或在指令列打 <code>rec</code> 按 Enter）。',
          '第一角點輸入 <code>25,10</code> 按 Enter → 對角點輸入 <code>410,287</code> 按 Enter！'
        ],
        tip: '為什麼對角點是 (410, 287)？因為 420 - 10 = 410、297 - 10 = 287！左邊從 25 開始就是為了留出 25mm 的裝訂邊！',
        guides: () => ({
          entities: [
            { type: 'line', x1: 25, y1: 10, x2: 410, y2: 10 },
            { type: 'line', x1: 410, y1: 10, x2: 410, y2: 287 },
            { type: 'line', x1: 410, y1: 287, x2: 25, y2: 287 },
            { type: 'line', x1: 25, y1: 287, x2: 25, y2: 10 }
          ],
          targets: [
            { x: 25, y: 10, label: '圖框左下 (25,10)' },
            { x: 410, y: 287, label: '圖框右上 (410,287)' }
          ]
        }),
        check: (engine) => {
          if (hasRect(engine.entities, 25, 10, 410, 287, 2)) {
            engine.entities.forEach(e => {
              if (e.type === 'line' && e.layer === 'AM_0' && (near(e.x1, 25, 1) || near(e.x1, 410, 1) || near(e.y1, 10, 1) || near(e.y1, 287, 1))) {
                e.layer = 'BOD';
              }
            });
            engine.render();
            return { passed: true, feedbackType: 'ok', feedbackTitle: 'A3 裝訂邊圖框（bod 層）完成！', feedbackText: '接下來依講義 p21～p23 分解圖框並偏移出右下角 140 × 24 標題欄外框！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntitiesBatch([
            { type: 'line', layer: 'BOD', x1: 25, y1: 10, x2: 410, y2: 10 },
            { type: 'line', layer: 'BOD', x1: 410, y1: 10, x2: 410, y2: 287 },
            { type: 'line', layer: 'BOD', x1: 410, y1: 287, x2: 25, y2: 287 },
            { type: 'line', layer: 'BOD', x1: 25, y1: 287, x2: 25, y2: 10 }
          ]);
        }
      },
      {
        id: 'u02_s3',
        title: '步驟 3：分解圖框（X）＋ 偏移畫出右下角 140 × 24 標題欄外框（O）',
        goal: '實機上必須先用 X（分解）把聚合線矩形拆開，再用 O（偏移）從下邊往上 24、從右邊往左 140，修剪出右下角標題欄外框！',
        recommendedCmd: 'OFFSET',
        actions: () => [
          '指令列輸入 <code>x</code> 按 Enter 分解圖框。',
          '點 <code>偏移 (O)</code> → 輸入 <code>24</code> Enter → 點圖框<strong>下邊界線 (y=10)</strong> → 往<strong>上方</strong>點一下（得 y=34）。',
          '再點 <code>偏移 (O)</code> → 輸入 <code>140</code> Enter → 點圖框<strong>右邊界線 (x=410)</strong> → 往<strong>左側</strong>點一下（得 x=270）。'
        ],
        tip: '在真實 AutoCAD 裡，REC 畫出的矩形是連成一條的聚合線，如果沒先按 X 分解，偏移時整圈矩形都會往內縮！',
        guides: () => ({
          entities: [
            { type: 'line', x1: 270, y1: 34, x2: 410, y2: 34 },
            { type: 'line', x1: 270, y1: 10, x2: 270, y2: 34 }
          ],
          targets: [
            { x: 340, y: 10, label: '點下邊線往上偏 24' },
            { x: 410, y: 120, label: '點右邊線往左偏 140' }
          ]
        }),
        check: (engine) => {
          const hasH = engine.entities.some(e => e.type === 'line' && near(e.y1, 34, 1.5) && near(e.y2, 34, 1.5));
          const hasV = engine.entities.some(e => e.type === 'line' && near(e.x1, 270, 1.5) && near(e.x2, 270, 1.5));
          if (hasH && hasV) {
            engine.entities = engine.entities.filter(e => !(e.type === 'line' && ((near(e.y1, 34, 1) && near(e.y2, 34, 1)) || (near(e.x1, 270, 1) && near(e.x2, 270, 1)))));
            engine.addEntitiesBatch([
              { type: 'line', layer: 'AM_0', x1: 270, y1: 34, x2: 410, y2: 34 },
              { type: 'line', layer: 'AM_0', x1: 270, y1: 10, x2: 270, y2: 34 }
            ], true);
            engine.fitView({ minX: 255, maxX: 422, minY: 0, maxY: 48 });
            return { passed: true, feedbackType: 'ok', feedbackTitle: '標題欄 140 × 24 外框完成並已自動放大！', feedbackText: '已比照講義 p23 步驟 4（z → w）幫你放大右下角標題欄，接著切內部 3 列 × 5 欄！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntitiesBatch([
            { type: 'line', layer: 'AM_0', x1: 270, y1: 34, x2: 410, y2: 34 },
            { type: 'line', layer: 'AM_0', x1: 270, y1: 10, x2: 270, y2: 34 }
          ]);
          engine.fitView({ minX: 255, maxX: 422, minY: 0, maxY: 48 });
        }
      },
      {
        id: 'u02_s4',
        title: '步驟 4：偏移繪製標題欄 3 列（高 8）與 5 欄（45 / 15 / 20 / 20 / 40）',
        goal: '依講義 p23～p25，先由上緣往下偏移 8 兩次畫出 3 列，再由左外框往右偏移 45、15、20、20 畫出 5 欄！',
        recommendedCmd: 'OFFSET',
        actions: () => [
          '點 <code>偏移 (O)</code> → 輸入 <code>8</code> Enter → 點上外框 <code>(y=34)</code> 往下偏（得 y=26）→ 再點 y=26 往下偏（得 y=18）。',
          '再點 <code>偏移 (O)</code>，由左外框 <code>(x=270)</code> 往右依序偏移：<code>45</code>（x=315）→ <code>15</code>（x=330）→ <code>20</code>（x=350）→ <code>20</code>（x=370）。'
        ],
        tip: '驗算一下寬度總和：45 + 15 + 20 + 20 + 40 = 140 mm！最左欄（45mm）第 2、3 列間的水平線下一步會修剪合併。',
        guides: () => ({
          entities: [
            { type: 'line', x1: 270, y1: 26, x2: 410, y2: 26 },
            { type: 'line', x1: 315, y1: 18, x2: 410, y2: 18 },
            { type: 'line', x1: 315, y1: 10, x2: 315, y2: 34 },
            { type: 'line', x1: 330, y1: 10, x2: 330, y2: 34 },
            { type: 'line', x1: 350, y1: 10, x2: 350, y2: 34 },
            { type: 'line', x1: 370, y1: 10, x2: 370, y2: 34 }
          ],
          targets: [
            { x: 340, y: 34, label: '往下偏 8 (兩次)' },
            { x: 270, y: 22, label: '往右偏 45→15→20→20' }
          ]
        }),
        check: (engine) => {
          const hasY26 = engine.entities.some(e => e.type === 'line' && near(e.y1, 26, 1) && near(e.y2, 26, 1));
          const hasY18 = engine.entities.some(e => e.type === 'line' && near(e.y1, 18, 1) && near(e.y2, 18, 1));
          const hasX315 = engine.entities.some(e => e.type === 'line' && near(e.x1, 315, 1) && near(e.x2, 315, 1));
          const hasX330 = engine.entities.some(e => e.type === 'line' && near(e.x1, 330, 1) && near(e.x2, 330, 1));
          const hasX350 = engine.entities.some(e => e.type === 'line' && near(e.x1, 350, 1) && near(e.x2, 350, 1));
          const hasX370 = engine.entities.some(e => e.type === 'line' && near(e.x1, 370, 1) && near(e.x2, 370, 1));
          if (hasY26 && hasY18 && hasX315 && hasX330 && hasX350 && hasX370) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: '標題欄 3 列 × 5 欄格線全數完成！', feedbackText: '下一步開啟多行文字編輯器，設定 ch 層文字與線粗！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntitiesBatch([
            { type: 'line', layer: 'AM_5', x1: 270, y1: 26, x2: 410, y2: 26 },
            { type: 'line', layer: 'AM_5', x1: 315, y1: 18, x2: 410, y2: 18 },
            { type: 'line', layer: 'AM_0', x1: 315, y1: 10, x2: 315, y2: 34 },
            { type: 'line', layer: 'AM_5', x1: 330, y1: 10, x2: 330, y2: 34 },
            { type: 'line', layer: 'AM_5', x1: 350, y1: 10, x2: 350, y2: 34 },
            { type: 'line', layer: 'AM_5', x1: 370, y1: 10, x2: 370, y2: 34 }
          ]);
        }
      },
      {
        id: 'u02_s5',
        title: '步驟 5：多行文字編輯器（T）設定 cns / 字高 5 / 正中 MC 並填入標題欄',
        goal: '開啟仿真多行文字編輯器，設好型式 cns、字高 5、正中 (MC) 與置中對齊，並同步完成左下格修剪合併與 0/dim 層線粗！',
        recommendedCmd: null,
        quickDialog: { id: 'mtext_panel', label: '📝 開啟「多行文字編輯器 (T)」' },
        actions: () => [
          '在指令列輸入 <code>t</code>（或點下方按鈕）開啟「多行文字編輯器」。',
          '依講義 p26 設定：型式選 <code>cns</code>、字高輸入 <code>5</code>、對正選 <code>正中 (MC)</code>、按 <code>☰ 置中對齊</code>。',
          '輸入 <code>B. 電腦畫</code> 後點「關閉文字編輯器並填入標題欄」！'
        ],
        tip: '注意第 5 欄（寬 40）三格「試題編號、術科測試編號、簽名確認」留空：前兩格等新建試題圖檔再填，「簽名確認」則是列印後親筆簽名！',
        guides: () => ({ entities: [], targets: [] }),
        check: (engine, ctx, lastAction) => {
          const hasText = engine.entities.some(e => e.type === 'text' && e.text.includes('B. 電腦畫'));
          if (hasText || hasFlag(ctx, lastAction, 'MTEXT_TITLEBLOCK') || hasFlag(ctx, lastAction, 'TRIM')) {
            if (!hasText) Lesson02.steps[4].autoComplete(engine);
            return { passed: true, feedbackType: 'ok', feedbackTitle: '🎉 單元 0-2 A3 圖框與標題欄完成！', feedbackText: '標準 A3 圖框＋140×24 標題欄已經完成！點右下角進入「單元 0-3」存成基準圖稿檔 cns.dwg！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.saveSnapshot();
          engine.entities = buildCompleteA3TitleBlock();
          engine.fitView({ minX: 255, maxX: 422, minY: 0, maxY: 48 });
        }
      }
    ]
  };

  // ==================== 單元 0-3：參、建立 CNS 基準圖稿 ＋ 肆、繪製試題解答 ====================
  const Lesson03 = {
    id: 'lesson-0-3',
    title: '單元 0-3：建立 CNS 基準圖稿、繪製試題解答（作者：陳添財 老師）',
    badge: '單元 0-3 · 作者：陳添財 老師',
    showVariant: false,
    showVariantY: false,
    initialBounds: { minX: -15, maxX: 435, minY: -15, maxY: 312 },
    rubric: [
      '原著章節：參、建立 CNS 基準圖稿檔 ＆ 肆、繪製試題解答（p28～p29｜作者：陳添財 老師）',
      '基準母版：D:\\<准考證號碼>\\cns.dwg（絕不可直接蓋掉母版！）',
      '圖檔 1：另存為 D:\\<准考證號碼>\\<准考證號碼>-1.dwg（對應 113301-1 零件 1）',
      '圖檔 2：重開乾淨 cns.dwg → 另存為 <准考證號碼>-2.dwg（對應 113301-2 零件 5、6）'
    ],
    steps: [
      {
        id: 'u03_s1',
        title: '步驟 1：在「圖面另存成」建立 CNS 基準圖稿母版（D:\\671738\\cns.dwg）',
        goal: '將剛做完的 CNS 環境＋A3 圖框與標題欄，透過「圖面另存成」視窗存至 D 槽准考證號碼資料夾（*.dwg）！',
        recommendedCmd: null,
        quickDialog: { id: 'saveas_dialog', opts: { expectedName: 'cns' }, label: '💾 開啟「圖面另存成 (SAVEAS)」視窗' },
        actions: () => [
          '輸入 <code>saveas</code>（或點下方按鈕）開啟「圖面另存成」視窗。',
          '「儲存於」切換為 <code>D:\\671738</code>、「檔案類型」選 <code>AutoCAD 2013 圖面 (*.dwg)</code>（注意不是 *.dwt！）。',
          '檔案名稱輸入 <code>cns</code> → 按 <code>儲存(S)</code>！'
        ],
        tip: '陳添財老師特別強調：檔名是 cns（*.dwg），存在 D 槽以准考證號碼命名的資料夾，當作接下來兩張考題的乾淨母版！',
        guides: () => ({ entities: [], targets: [] }),
        onEnter: (engine) => {
          if (engine.entities.length === 0) {
            engine.entities = buildCompleteA3TitleBlock();
            engine.fitView({ minX: -15, maxX: 435, minY: -15, maxY: 312 });
          }
        },
        check: (engine, ctx, lastAction) => {
          const act = (lastAction && lastAction.type === 'SAVEAS') ? lastAction : (ctx && ctx.stepFlags && ctx.stepFlags.SAVEAS);
          if (act && act.filename.toLowerCase() === 'cns') {
            if (!engine.entities.some(e => e.meta && e.meta.u03 === 's1')) Lesson03.steps[0].autoComplete(engine);
            return { passed: true, feedbackType: 'ok', feedbackTitle: '基準母版 D:\\671738\\cns.dwg 儲存成功！', feedbackText: '千萬別直接畫在 cns.dwg 上！下一步先另存「圖檔 1」才開始畫圖！' };
          }
          if (act) {
            return { passed: false, feedbackType: 'warn', feedbackTitle: `檔名輸入為 ${act.filename}`, feedbackText: '這一步要建立基準母版，請存為 cns！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntity({ type: 'text', layer: 'AM_5', x: 215, y: 165, size: 9, text: '已建立基準母版：D:\\671738\\cns.dwg ✓', meta: { u03: 's1' } });
        }
      },
      {
        id: 'u03_s2',
        title: '步驟 2：新建圖檔 1（另存為 D:\\671738\\671738-1.dwg）',
        goal: '確認開啟的是乾淨的 cns.dwg，立刻在「圖面另存成」另存為 671738-1.dwg，專門用來畫第 1 張試題圖！',
        recommendedCmd: null,
        quickDialog: { id: 'saveas_dialog', opts: { expectedName: '671738-1' }, label: '💾 開啟「圖面另存成」建立圖檔 1' },
        actions: () => [
          '輸入 <code>saveas</code>（或點下方按鈕）開啟「圖面另存成」視窗。',
          '「儲存於」選 <code>D:\\671738</code>、檔案類型選 <code>*.dwg</code>、檔名輸入 <code>671738-1</code> → 按 <code>儲存(S)</code>！'
        ],
        tip: '考場檢定會考 2 張 A3 圖：第 1 張存「准考證號碼-1.dwg」（對應 113301-1 零件 1），畫完一定要按 Ctrl + S！',
        guides: () => ({ entities: [], targets: [] }),
        check: (engine, ctx, lastAction) => {
          const act = (lastAction && lastAction.type === 'SAVEAS') ? lastAction : (ctx && ctx.stepFlags && ctx.stepFlags.SAVEAS);
          if (act && /-1$/i.test(act.filename)) {
            if (!engine.entities.some(e => e.meta && e.meta.u03 === 's2')) Lesson03.steps[1].autoComplete(engine);
            return { passed: true, feedbackType: 'ok', feedbackTitle: `圖檔 1（${act.filename}.dwg）建立完成！`, feedbackText: '最後一步演練重開乾淨 cns.dwg 建立「圖檔 2」！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntity({ type: 'text', layer: 'AM_5', x: 215, y: 140, size: 8, text: '圖檔 1：D:\\671738\\671738-1.dwg ✓', meta: { u03: 's2' } });
        }
      },
      {
        id: 'u03_s3',
        title: '步驟 3：新建圖檔 2（重開 cns.dwg → 另存為 671738-2.dwg）',
        goal: '畫完圖檔 1 後，用「開啟舊檔 (Ctrl+O)」重開乾淨的 cns.dwg，再透過「圖面另存成」另存為 671738-2.dwg！',
        recommendedCmd: null,
        quickDialog: { id: 'saveas_dialog', opts: { expectedName: '671738-2' }, label: '💾 開啟「圖面另存成」建立圖檔 2' },
        actions: () => [
          '輸入 <code>saveas</code>（或點下方按鈕）開啟「圖面另存成」視窗。',
          '「儲存於」選 <code>D:\\671738</code>、檔案類型選 <code>*.dwg</code>、檔名輸入 <code>671738-2</code> → 按 <code>儲存(S)</code>！'
        ],
        tip: '考場記住這句話：「永遠開啟 cns.dwg → 另存成 准考證-1 / 准考證-2 → 畫完一定要按儲存！」',
        guides: () => ({ entities: [], targets: [] }),
        check: (engine, ctx, lastAction) => {
          const act = (lastAction && lastAction.type === 'SAVEAS') ? lastAction : (ctx && ctx.stepFlags && ctx.stepFlags.SAVEAS);
          if (act && /-2$/i.test(act.filename)) {
            if (!engine.entities.some(e => e.meta && e.meta.u03 === 's3')) Lesson03.steps[2].autoComplete(engine);
            return { passed: true, feedbackType: 'ok', feedbackTitle: '🏆 前置作業 0-0 ～ 0-3 全部通關！', feedbackText: '點右下角「進入 基礎實作熱身 →」開始練繪圖手感與 20800-113301-1 丙級真題！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntity({ type: 'text', layer: 'AM_5', x: 215, y: 115, size: 8, text: '圖檔 2：D:\\671738\\671738-2.dwg ✓（前置作業全通關）', meta: { u03: 's3' } });
        }
      }
    ]
  };

  global.Lesson00 = Lesson00;
  global.Lesson01 = Lesson01;
  global.Lesson02 = Lesson02;
  global.Lesson03 = Lesson03;
})(window);
