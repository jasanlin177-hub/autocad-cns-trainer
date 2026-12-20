// js/lessons/lesson-113301-1.js
// 單元 1：勞動部丙級技術士 20800-113301-1（零件 1：偏心輪往復機構本體 — 俯視圖完整實戰）
// 所有尺度皆依官方 PDF (208003B11.pdf 第 10、11、73 頁) 1:1 精確核對

(function (global) {
  'use strict';

  const { dist } = global.CadMath;

  function near(a, b, tol = 1.0) {
    return Math.abs(a - b) <= tol;
  }

  function hasRectEdges(entities, halfW, halfH, tol = 1.0) {
    const hasTop = entities.some(e => e.type === 'line' && near(e.y1, halfH, tol) && near(e.y2, halfH, tol) && Math.abs(e.x2 - e.x1) >= halfW);
    const hasBot = entities.some(e => e.type === 'line' && near(e.y1, -halfH, tol) && near(e.y2, -halfH, tol) && Math.abs(e.x2 - e.x1) >= halfW);
    const hasLeft = entities.some(e => e.type === 'line' && near(e.x1, -halfW, tol) && near(e.x2, -halfW, tol) && Math.abs(e.y2 - e.y1) >= halfH);
    const hasRight = entities.some(e => e.type === 'line' && near(e.x1, halfW, tol) && near(e.x2, halfW, tol) && Math.abs(e.y2 - e.y1) >= halfH);
    return hasTop && hasBot && hasLeft && hasRight;
  }

  function countArcsAt(entities, centers, r, tol = 1.2) {
    let found = 0;
    for (const c of centers) {
      const hit = entities.some(e =>
        e.type === 'arc' && near(e.r, r, 0.8) && dist({ x: e.cx, y: e.cy }, c) <= tol
      );
      if (hit) found++;
    }
    return found;
  }

  function countCirclesAt(entities, centers, r, tol = 1.2) {
    let found = 0;
    for (const c of centers) {
      const hit = entities.some(e =>
        e.type === 'circle' && near(e.r, r, 0.7) && dist({ x: e.cx, y: e.cy }, c) <= tol
      );
      if (hit) found++;
    }
    return found;
  }

  const BASE_CORNER_CENTERS = [
    { x: -57, y: 18 }, { x: 57, y: 18 },
    { x: -57, y: -18 }, { x: 57, y: -18 }
  ];

  const BODY_CORNER_CENTERS = [
    { x: -42, y: 17 }, { x: 42, y: 17 },
    { x: -42, y: -17 }, { x: 42, y: -17 }
  ];

  const M5_HOLE_CENTERS = [
    { x: -35, y: 14 }, { x: 35, y: 14 },
    { x: -35, y: -14 }, { x: 35, y: -14 }
  ];

  const Lesson113301 = {
    id: 'lesson-113301-1',
    title: '單元 1：20800-113301-1 零件 1 俯視圖',
    badge: '丙級真題 113301-1',
    showVariant: true,
    initialBounds: { minX: -95, maxX: 95, minY: -55, maxY: 55 },
    rubric: [
      '變更設計 X（滑槽寬 12 或 16）：形狀／尺度錯一處扣 2 分，最高扣 16 分！',
      '零件 1 總配分 35 分（俯視圖 4 分、尺度 9 分、公差 3 分、表面織構 4 分）',
      '共同項目 5 分：線條粗細、中心線型 AM_7、標註樣式 AM_5、A3 圖框',
      '備註不可漏看：未標註之圓角為 R3（主體方塊四角）'
    ],
    steps: [
      {
        id: 'p1_s1',
        title: '步驟 1：建立俯視圖主對稱中心線 (AMCENTLINE)',
        goal: '零件 1 俯視圖是左右、上下完全對稱的！先以原點 (0,0) 為中心建立十字中心線，後續所有尺寸都靠它定位。',
        recommendedCmd: 'AMCENTLINE',
        actions: () => [
          '點選紅色 <code>中心線 (AMCENTLINE)</code>（自動使用 AM_7 圖層）。',
          '畫水平中心線：從 <code>(-78, 0)</code> 到 <code>(78, 0)</code>（比底座 138 mm 兩側各突出約 9 mm）。',
          '畫垂直中心線：從 <code>(0, -39)</code> 到 <code>(0, 39)</code>（比底座 60 mm 上下各突出約 9 mm）。'
        ],
        tip: '依 CNS 機械製圖規範，中心線必須超出零件外輪廓約 2～10 mm。把中心設在 (0,0) 能讓對稱尺寸直接除以 2，超好算！',
        guides: () => ({
          entities: [
            { type: 'line', x1: -78, y1: 0, x2: 78, y2: 0 },
            { type: 'line', x1: 0, y1: -39, x2: 0, y2: 39 }
          ],
          targets: [
            { x: -78, y: 0, label: '水平起點 (-78,0)' },
            { x: 78, y: 0, label: '水平終點 (78,0)' },
            { x: 0, y: -39, label: '垂直起點 (0,-39)' },
            { x: 0, y: 39, label: '垂直終點 (0,39)' }
          ]
        }),
        check: (engine) => {
          const hasH = engine.entities.some(e =>
            e.type === 'line' && e.layer === 'AM_7' && near(e.y1, 0, 1) && near(e.y2, 0, 1) && Math.abs(e.x2 - e.x1) >= 140
          );
          const hasV = engine.entities.some(e =>
            e.type === 'line' && e.layer === 'AM_7' && near(e.x1, 0, 1) && near(e.x2, 0, 1) && Math.abs(e.y2 - e.y1) >= 64
          );
          if (hasH && hasV) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: '十字對稱中心線完成！',
              feedbackText: '兩條 AM_7 中心線已經就位，接下來所有外框與圓孔都能輕鬆對稱繪製。'
            };
          }
          if (hasH || hasV) {
            return {
              passed: false,
              feedbackType: 'ok',
              feedbackTitle: '已完成 1 條中心線',
              feedbackText: hasH ? '請再補畫垂直中心線 (0,-39) → (0,39)。' : '請再補畫水平中心線 (-78,0) → (78,0)。'
            };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntitiesBatch([
            { type: 'line', layer: 'AM_7', x1: -78, y1: 0, x2: 78, y2: 0 },
            { type: 'line', layer: 'AM_7', x1: 0, y1: -39, x2: 0, y2: 39 }
          ]);
        }
      },
      {
        id: 'p1_s2',
        title: '步驟 2：繪製底座外框 138 × 60 (RECTANG)',
        goal: '依試題標註總長 138、總寬 60，以 (0,0) 為中心畫出底座大矩形。',
        recommendedCmd: 'RECTANG',
        actions: () => [
          '點工具列的 <code>矩形 (REC)</code>。',
          '指定左下角點：點藍圈 <code>(-69, -30)</code>，或在指令列輸入 <code>-69,-30</code> 按 Enter。',
          '指定右上對角點：點藍圈 <code>(69, 30)</code>，或輸入 <code>@138,60</code> 按 Enter。'
        ],
        tip: '為什麼左下角是 (-69, -30)？因為 138 ÷ 2 = 69、60 ÷ 2 = 30！用「@寬,高」相對座標輸入也是實機超快的技巧。',
        guides: () => ({
          entities: [
            { type: 'line', x1: -69, y1: -30, x2: 69, y2: -30 },
            { type: 'line', x1: 69, y1: -30, x2: 69, y2: 30 },
            { type: 'line', x1: 69, y1: 30, x2: -69, y2: 30 },
            { type: 'line', x1: -69, y1: 30, x2: -69, y2: -30 }
          ],
          targets: [
            { x: -69, y: -30, label: '左下 (-69,-30)' },
            { x: 69, y: 30, label: '右上 (69,30)' }
          ]
        }),
        check: (engine, ctx, lastAction) => {
          if (hasRectEdges(engine.entities, 69, 30, 1.0)) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: '底座外框 138 × 60 完成！',
              feedbackText: '接下來把底座四個尖角倒成題目要求的 R12 圓角。'
            };
          }
          if (lastAction && lastAction.type === 'RECTANG') {
            return {
              passed: false,
              feedbackType: 'warn',
              feedbackTitle: `尺寸為 ${lastAction.width} × ${lastAction.height} mm`,
              feedbackText: '底座應該是 138 × 60 mm（對角點從 -69,-30 到 69,30）。請按復原 (U) 再試一次。'
            };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          if (!hasRectEdges(engine.entities, 69, 30, 1.0)) {
            engine.addEntitiesBatch([
              { type: 'line', layer: 'AM_0', x1: -69, y1: -30, x2: 69, y2: -30 },
              { type: 'line', layer: 'AM_0', x1: 69, y1: -30, x2: 69, y2: 30 },
              { type: 'line', layer: 'AM_0', x1: 69, y1: 30, x2: -69, y2: 30 },
              { type: 'line', layer: 'AM_0', x1: -69, y1: 30, x2: -69, y2: -30 }
            ]);
          }
        }
      },
      {
        id: 'p1_s3',
        title: '步驟 3：底座四角倒圓角 R12 (FILLET)',
        goal: '依原題左下角標註「R12」，將底座矩形的四個直角全部倒成半徑 12 mm 的圓角。',
        recommendedCmd: 'FILLET',
        actions: () => [
          '點 <code>圓角 (F)</code> → 在指令列輸入 <code>R</code> 按 Enter → 輸入 <code>12</code> 按 Enter。',
          '依序點選底座四個角的相鄰兩條邊線，把四個角全部倒出 R12 圓弧。'
        ],
        tip: '仔細觀察！底座長 138 扣掉左右各 12 = 114，寬 60 扣掉上下各 12 = 36，正好就是下一步四個固定孔的孔距 114 × 36！所以先倒 R12，下一步就能直接鎖圓心！',
        guides: () => ({
          entities: [
            { type: 'arc', cx: -57, cy: -18, r: 12, startAngle: Math.PI, endAngle: Math.PI * 1.5 },
            { type: 'arc', cx: 57, cy: -18, r: 12, startAngle: Math.PI * 1.5, endAngle: Math.PI * 2 },
            { type: 'arc', cx: 57, cy: 18, r: 12, startAngle: 0, endAngle: Math.PI * 0.5 },
            { type: 'arc', cx: -57, cy: 18, r: 12, startAngle: Math.PI * 0.5, endAngle: Math.PI }
          ],
          targets: [
            { x: -69, y: -30, label: '左下角 R12' },
            { x: 69, y: -30, label: '右下角 R12' },
            { x: 69, y: 30, label: '右上角 R12' },
            { x: -69, y: 30, label: '左上角 R12' }
          ]
        }),
        check: (engine) => {
          const n = countArcsAt(engine.entities, BASE_CORNER_CENTERS, 12, 1.2);
          if (n === 4) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: '底座四角 R12 圓角全數完成！',
              feedbackText: '現在這四段 R12 圓弧的圓心正好位於 (±57, ±18)，下一步用圓心鎖點就能秒畫四個固定孔！'
            };
          }
          if (n > 0) {
            return {
              passed: false,
              feedbackType: 'ok',
              feedbackTitle: `進度：已完成 ${n} / 4 個 R12 圓角`,
              feedbackText: '繼續點選剩下的相鄰邊線把四個角全部倒完！'
            };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          // 移除原本未修剪的底座 4 邊，重建已倒 R12 的底座外框
          engine.saveSnapshot();
          engine.entities = engine.entities.filter(e => !(
            (e.type === 'line' && (near(Math.abs(e.x1), 69, 0.5) && near(Math.abs(e.x2), 69, 0.5))) ||
            (e.type === 'line' && (near(Math.abs(e.y1), 30, 0.5) && near(Math.abs(e.y2), 30, 0.5))) ||
            (e.type === 'arc' && near(e.r, 12, 0.5))
          ));
          engine.addEntitiesBatch([
            { type: 'line', layer: 'AM_0', x1: -57, y1: -30, x2: 57, y2: -30 },
            { type: 'line', layer: 'AM_0', x1: -57, y1: 30, x2: 57, y2: 30 },
            { type: 'line', layer: 'AM_0', x1: -69, y1: -18, x2: -69, y2: 18 },
            { type: 'line', layer: 'AM_0', x1: 69, y1: -18, x2: 69, y2: 18 },
            { type: 'arc', layer: 'AM_0', cx: -57, cy: -18, r: 12, startAngle: Math.PI, endAngle: Math.PI * 1.5 },
            { type: 'arc', layer: 'AM_0', cx: 57, cy: -18, r: 12, startAngle: Math.PI * 1.5, endAngle: Math.PI * 2 },
            { type: 'arc', layer: 'AM_0', cx: 57, cy: 18, r: 12, startAngle: 0, endAngle: Math.PI * 0.5 },
            { type: 'arc', layer: 'AM_0', cx: -57, cy: 18, r: 12, startAngle: Math.PI * 0.5, endAngle: Math.PI }
          ], true);
        }
      },
      {
        id: 'p1_s4',
        title: '步驟 4：利用「圓心鎖點」畫四角 Ø10 固定孔 (CIRCLE)',
        goal: '在底座四個同心位置（孔距 114 × 36），各畫一個直徑 Ø10（半徑 5）的固定通孔。',
        recommendedCmd: 'CIRCLE',
        actions: () => [
          '點工具列的 <code>圓 (C)</code>。',
          '將滑鼠移近 R12 圓角中心 <code>(±57, ±18)</code>，看到綠色圓圈 <strong>○ 圓心</strong>鎖點亮起後點一下！',
          '在指令列輸入半徑 <code>5</code> 按 Enter（Ø10 ÷ 2 = 5），依序完成四個角共 4 個孔。'
        ],
        tip: '實務加速密技：因為四個孔與 R12 圓角同心，用「圓心鎖點」連座標都不用背！畫完一個圓後可以直接繼續點下一個圓心。',
        guides: () => ({
          entities: BASE_CORNER_CENTERS.map(c => ({ type: 'circle', cx: c.x, cy: c.y, r: 5 })),
          targets: BASE_CORNER_CENTERS.map((c, i) => ({ x: c.x, y: c.y, label: `孔 ${i + 1} 圓心 (${c.x},${c.y})`, snapType: 'center' }))
        }),
        check: (engine, ctx, lastAction) => {
          const n = countCirclesAt(engine.entities, BASE_CORNER_CENTERS, 5, 1.2);
          if (n === 4) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: '四角 4-Ø10 固定孔全數到位！',
              feedbackText: '底座外框與固定孔已完全畫好，下一步來畫中央的直立主體方塊。'
            };
          }
          if (lastAction && lastAction.type === 'CIRCLE' && near(lastAction.radius, 10, 0.8)) {
            return {
              passed: false,
              feedbackType: 'warn',
              feedbackTitle: '半徑打成直徑了！',
              feedbackText: 'Ø10 是直徑 10 mm，半徑只要輸入 5 喔！請按復原 (U) 後重新輸入 5。'
            };
          }
          if (n > 0) {
            return {
              passed: false,
              feedbackType: 'ok',
              feedbackTitle: `進度：已完成 ${n} / 4 個固定孔`,
              feedbackText: '繼續抓剩下的 R12 圓心，輸入半徑 5 完成四個孔。'
            };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          const batch = [];
          for (const c of BASE_CORNER_CENTERS) {
            if (!engine.entities.some(e => e.type === 'circle' && dist({ x: e.cx, y: e.cy }, c) <= 1.2)) {
              batch.push({ type: 'circle', layer: 'AM_0', cx: c.x, cy: c.y, r: 5 });
              batch.push({ type: 'line', layer: 'AM_7', x1: c.x - 8, y1: c.y, x2: c.x + 8, y2: c.y });
              batch.push({ type: 'line', layer: 'AM_7', x1: c.x, y1: c.y - 8, x2: c.x, y2: c.y + 8 });
            }
          }
          if (batch.length) engine.addEntitiesBatch(batch);
        }
      },
      {
        id: 'p1_s5',
        title: '步驟 5：繪製中央直立主體方塊 90 × 40 (RECTANG)',
        goal: '由官方 1:1 圖面量測並對照左視圖總厚 40，畫出中央本體矩形（寬 90 × 深 40）。',
        recommendedCmd: 'RECTANG',
        actions: () => [
          '點工具列的 <code>矩形 (REC)</code>。',
          '左下角點：點藍圈 <code>(-45, -20)</code>，或輸入 <code>-45,-20</code> 按 Enter。',
          '右上對角點：點藍圈 <code>(45, 20)</code>，或輸入 <code>@90,40</code> 按 Enter。'
        ],
        tip: '主體寬 90（±45）、厚 40（±20）同樣對稱於原點 (0,0)。注意左視圖標註的 40 就是俯視圖主體的前後深度！',
        guides: () => ({
          entities: [
            { type: 'line', x1: -45, y1: -20, x2: 45, y2: -20 },
            { type: 'line', x1: 45, y1: -20, x2: 45, y2: 20 },
            { type: 'line', x1: 45, y1: 20, x2: -45, y2: 20 },
            { type: 'line', x1: -45, y1: 20, x2: -45, y2: -20 }
          ],
          targets: [
            { x: -45, y: -20, label: '主體左下 (-45,-20)' },
            { x: 45, y: 20, label: '主體右上 (45,20)' }
          ]
        }),
        check: (engine, ctx, lastAction) => {
          if (hasRectEdges(engine.entities, 45, 20, 1.0)) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: '中央主體 90 × 40 完成！',
              feedbackText: '別忘了檢查試題備註：主體四個外角還有「未標註之圓角 R3」喔！'
            };
          }
          if (lastAction && lastAction.type === 'RECTANG') {
            return {
              passed: false,
              feedbackType: 'warn',
              feedbackTitle: `目前大小為 ${lastAction.width} × ${lastAction.height} mm`,
              feedbackText: '中央主體尺寸應為 90 × 40（從 -45,-20 到 45,20）。請按復原 (U) 重畫。'
            };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          if (!hasRectEdges(engine.entities, 45, 20, 1.0)) {
            engine.addEntitiesBatch([
              { type: 'line', layer: 'AM_0', x1: -45, y1: -20, x2: 45, y2: -20 },
              { type: 'line', layer: 'AM_0', x1: 45, y1: -20, x2: 45, y2: 20 },
              { type: 'line', layer: 'AM_0', x1: 45, y1: 20, x2: -45, y2: 20 },
              { type: 'line', layer: 'AM_0', x1: -45, y1: 20, x2: -45, y2: -20 }
            ]);
          }
        }
      },
      {
        id: 'p1_s6',
        title: '步驟 6：主體四角「未標註圓角 R3」 (FILLET)',
        goal: '依試題文字備註「未標註之圓角為 R3」，把中央 90 × 40 主體四個角倒成 R3 圓角。',
        recommendedCmd: 'FILLET',
        actions: () => [
          '點 <code>圓角 (F)</code> → 輸入 <code>R</code> 按 Enter → 輸入 <code>3</code> 按 Enter。',
          '依序點選中央 90 × 40 矩形四個角的相鄰邊線，完成 4 個 R3 圓角（可滾輪放大看更清楚）。'
        ],
        tip: '考場常扣分細節：很多考生只看圖上標註的數字，漏看圖面右下角的「未標註之圓角為 R3」，這四個角忘了倒就會被扣視圖分數！',
        guides: () => ({
          entities: [
            { type: 'arc', cx: -42, cy: -17, r: 3, startAngle: Math.PI, endAngle: Math.PI * 1.5 },
            { type: 'arc', cx: 42, cy: -17, r: 3, startAngle: Math.PI * 1.5, endAngle: Math.PI * 2 },
            { type: 'arc', cx: 42, cy: 17, r: 3, startAngle: 0, endAngle: Math.PI * 0.5 },
            { type: 'arc', cx: -42, cy: 17, r: 3, startAngle: Math.PI * 0.5, endAngle: Math.PI }
          ],
          targets: [
            { x: -45, y: -20, label: 'R3' }, { x: 45, y: -20, label: 'R3' },
            { x: 45, y: 20, label: 'R3' }, { x: -45, y: 20, label: 'R3' }
          ]
        }),
        check: (engine) => {
          const n = countArcsAt(engine.entities, BODY_CORNER_CENTERS, 3, 1.0);
          if (n === 4) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: '主體四角 R3 全部倒角完成！',
              feedbackText: '接下來是最重頭戲、評審表佔 16 分的「變更設計 X 滑槽」！'
            };
          }
          if (n > 0) {
            return {
              passed: false,
              feedbackType: 'ok',
              feedbackTitle: `進度：已完成 ${n} / 4 個 R3 圓角`,
              feedbackText: '繼續點選剩下的主體邊角完成 R3。'
            };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.saveSnapshot();
          engine.entities = engine.entities.filter(e => !(
            (e.type === 'line' && near(Math.abs(e.x1), 45, 0.5) && near(Math.abs(e.x2), 45, 0.5)) ||
            (e.type === 'line' && near(Math.abs(e.y1), 20, 0.5) && near(Math.abs(e.y2), 20, 0.5)) ||
            (e.type === 'arc' && near(e.r, 3, 0.5))
          ));
          engine.addEntitiesBatch([
            { type: 'line', layer: 'AM_0', x1: -42, y1: -20, x2: 42, y2: -20 },
            { type: 'line', layer: 'AM_0', x1: -42, y1: 20, x2: 42, y2: 20 },
            { type: 'line', layer: 'AM_0', x1: -45, y1: -17, x2: -45, y2: 17 },
            { type: 'line', layer: 'AM_0', x1: 45, y1: -17, x2: 45, y2: 17 },
            { type: 'arc', layer: 'AM_0', cx: -42, cy: -17, r: 3, startAngle: Math.PI, endAngle: Math.PI * 1.5 },
            { type: 'arc', layer: 'AM_0', cx: 42, cy: -17, r: 3, startAngle: Math.PI * 1.5, endAngle: Math.PI * 2 },
            { type: 'arc', layer: 'AM_0', cx: 42, cy: 17, r: 3, startAngle: 0, endAngle: Math.PI * 0.5 },
            { type: 'arc', layer: 'AM_0', cx: -42, cy: 17, r: 3, startAngle: Math.PI * 0.5, endAngle: Math.PI }
          ], true);
        }
      },
      {
        id: 'p1_s7',
        title: '步驟 7：變更設計實戰！偏移畫出中央滑槽 X (OFFSET)',
        goal: '這是檢定配分最重的「變更設計 X」！從水平中心線向上、下各偏移 X 的一半，畫出貫穿主體的滑槽兩側壁面。',
        recommendedCmd: 'OFFSET',
        actions: (ctx) => {
          const half = ctx.variantX / 2;
          return [
            `確認上方「變更設計 X」目前為 <code>X = ${ctx.variantX} mm</code>（半寬 = <code>${half} mm</code>）。`,
            `點 <code>偏移 (O)</code> → 輸入半寬 <code>${half}</code> 按 Enter。`,
            '點選中間紅色「水平中心線」→ 在線的<strong>上方</strong>點一下建立上槽壁。',
            '再點一次紅色「水平中心線」→ 在線的<strong>下方</strong>點一下建立下槽壁。'
          ];
        },
        tip: '關鍵公式要記住：在左側視圖中，標註 ? (+0.07/0) 的厚度會跟著 X 連動改變：? = (40 - X) ÷ 2 - 2！當 X=12 時 ?=12；當 X=16 時 ?=10。滑槽寬度錯了整張圖會扣非常多分！',
        guides: (ctx) => {
          const half = ctx.variantX / 2;
          return {
            entities: [
              { type: 'line', x1: -45, y1: half, x2: 45, y2: half },
              { type: 'line', x1: -45, y1: -half, x2: 45, y2: -half }
            ],
            targets: [
              { x: 0, y: half, label: `上槽壁 Y=+${half}` },
              { x: 0, y: -half, label: `下槽壁 Y=-${half}` }
            ]
          };
        },
        check: (engine, ctx, lastAction) => {
          const half = ctx.variantX / 2;
          const hasUp = engine.entities.some(e =>
            e.type === 'line' && e.layer === 'AM_0' && near(e.y1, half, 0.8) && near(e.y2, half, 0.8) && Math.abs(e.x2 - e.x1) >= 85
          );
          const hasDn = engine.entities.some(e =>
            e.type === 'line' && e.layer === 'AM_0' && near(e.y1, -half, 0.8) && near(e.y2, -half, 0.8) && Math.abs(e.x2 - e.x1) >= 85
          );
          if (hasUp && hasDn) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: `變更設計 X = ${ctx.variantX} mm 滑槽精準完成！`,
              feedbackText: `滑槽總寬 ${ctx.variantX} mm（Y = ±${half}），完全符合目前抽定的變更設計選項！`
            };
          }
          if (lastAction && lastAction.type === 'OFFSET' && near(lastAction.distance, ctx.variantX, 0.8)) {
            return {
              passed: false,
              feedbackType: 'warn',
              feedbackTitle: `偏移距離打成全寬 ${ctx.variantX} 了！`,
              feedbackText: `從中心線向「上、下兩側」各偏移時，只能打半寬 ${half} mm（這樣總寬才是 ${ctx.variantX}）！請按復原 (U) 後改打 ${half}。`
            };
          }
          if (hasUp || hasDn) {
            return {
              passed: false,
              feedbackType: 'ok',
              feedbackTitle: '已完成一邊槽壁！',
              feedbackText: hasUp ? `請再點一次水平中心線，往下方偏移 ${half} mm。` : `請再點一次水平中心線，往上方偏移 ${half} mm。`
            };
          }
          return { passed: false };
        },
        autoComplete: (engine, ctx) => {
          const half = ctx.variantX / 2;
          engine.saveSnapshot();
          // 清掉其他舊滑槽線避免切換 X 後殘留
          engine.entities = engine.entities.filter(e => !(
            e.type === 'line' && e.layer === 'AM_0' && near(e.y1, e.y2, 0.2) && Math.abs(e.y1) > 1 && Math.abs(e.y1) < 18
          ));
          engine.addEntitiesBatch([
            { type: 'line', layer: 'AM_0', x1: -45, y1: half, x2: 45, y2: half },
            { type: 'line', layer: 'AM_0', x1: -45, y1: -half, x2: 45, y2: -half }
          ], true);
        }
      },
      {
        id: 'p1_s8',
        title: '步驟 8：放置頂部 4 個 M5 螺絲孔 (AMHOLE)',
        goal: '依試題標註孔距 70 × 28，在中央主體頂面 (±35, ±14) 放置 4 個 M5 攻牙孔。',
        recommendedCmd: 'AMHOLE',
        actions: () => [
          '點工具列的 <code>M5 螺孔 (AMHOLE)</code>（模擬 Mechanical 標準件攻牙孔）。',
          '依序點選四個藍圈位置：<code>(-35, 14)</code>、<code>(35, 14)</code>、<code>(-35, -14)</code>、<code>(35, -14)</code>（或於指令列打座標）。'
        ],
        tip: '看清楚 M5 螺絲孔的 CNS 俯視畫法：內圈是「粗實線整圓（鑽孔底徑 Ø4.2）」，外圈是「3/4 細實線圓弧（螺紋大徑 Ø5）」，不能畫成兩個封閉粗圓！',
        guides: () => ({
          entities: M5_HOLE_CENTERS.map(c => ({ type: 'circle', cx: c.x, cy: c.y, r: 2.5 })),
          targets: M5_HOLE_CENTERS.map((c, i) => ({ x: c.x, y: c.y, label: `M5-${i + 1} (${c.x},${c.y})` }))
        }),
        check: (engine) => {
          const n = countCirclesAt(engine.entities, M5_HOLE_CENTERS, 2.1, 1.2);
          if (n === 4) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: '4 個 M5 攻牙孔全部定位完成！',
              feedbackText: '所有幾何圖形已完成！最後一步用 Mechanical 原生增強標註 (AMPOWERDIM) 標上尺寸。'
            };
          }
          if (n > 0) {
            return {
              passed: false,
              feedbackType: 'ok',
              feedbackTitle: `進度：已放置 ${n} / 4 個 M5 螺絲孔`,
              feedbackText: '繼續點選其餘藍圈完成全部 4 個孔（孔距 70 × 28）。'
            };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          const batch = [];
          for (const c of M5_HOLE_CENTERS) {
            if (!engine.entities.some(e => e.type === 'circle' && dist({ x: e.cx, y: e.cy }, c) <= 1.2)) {
              batch.push({ type: 'circle', layer: 'AM_0', cx: c.x, cy: c.y, r: 2.1, meta: { tappedHole: 'M5' } });
              batch.push({ type: 'arc', layer: 'AM_THREAD', cx: c.x, cy: c.y, r: 2.5, startAngle: 0.2, endAngle: Math.PI * 1.7, meta: { tappedHole: 'M5' } });
              batch.push({ type: 'line', layer: 'AM_7', x1: c.x - 5.5, y1: c.y, x2: c.x + 5.5, y2: c.y });
              batch.push({ type: 'line', layer: 'AM_7', x1: c.x, y1: c.y - 5.5, x2: c.x, y2: c.y + 5.5 });
            }
          }
          if (batch.length) engine.addEntitiesBatch(batch);
        }
      },
      {
        id: 'p1_s9',
        title: '步驟 9：Mechanical 增強型標註 (AMPOWERDIM)',
        goal: '使用 AutoCAD Mechanical 最強大的 AMPOWERDIM 指令，替俯視圖標出關鍵外型尺寸：總長 138、總寬 60、以及圓角 R12。',
        recommendedCmd: 'AMPOWERDIM',
        actions: () => [
          '點綠色 <code>增強標註 (AMPOWERDIM)</code>（自動切到 AM_5 標註圖層）。',
          '<strong>標註總長 138</strong>：依序點左邊緣 <code>(-69, -18)</code> → 右邊緣 <code>(69, -18)</code> → 往下拉到 <code>Y = -44</code> 點一下放置。',
          '<strong>標註總寬 60</strong>：依序點上邊緣 <code>(-57, 30)</code> → 下邊緣 <code>(-57, -30)</code> → 往左拉到 <code>X = -86</code> 點一下放置。',
          '<strong>標註 R12</strong>：直接點一下左下角 <code>R12 圓弧</code> 即可自動標註！'
        ],
        tip: '在真實 AutoCAD Mechanical 2027 裡，AMPOWERDIM 可以自動偵測你點的是線段、兩點還是圓弧，還會幫你自動排開標註間距，比純 AutoCAD 的 DLI/DRA 快一倍！',
        guides: () => ({
          entities: [
            { type: 'dim_linear', orientation: 'horizontal', x1: -69, y1: -18, x2: 69, y2: -18, dimPos: -44, tx: 0, ty: -44, text: '138' },
            { type: 'dim_linear', orientation: 'vertical', x1: -57, y1: 30, x2: -57, y2: -30, dimPos: -86, tx: -86, ty: 0, text: '60' },
            { type: 'dim_radius', cx: -57, cy: -18, r: 12, ex: -65.5, ey: -26.5, tx: -75, ty: -36, text: 'R12' }
          ],
          targets: [
            { x: -69, y: -18, label: '左緣 (-69,-18)' },
            { x: 69, y: -18, label: '右緣 (69,-18)' },
            { x: -57, y: 30, label: '上緣 (-57,30)' },
            { x: -57, y: -30, label: '下緣 (-57,-30)' }
          ]
        }),
        check: (engine) => {
          const has138 = engine.entities.some(e => e.type === 'dim_linear' && e.orientation === 'horizontal' && near(Math.abs(e.x2 - e.x1), 138, 1.5));
          const has60 = engine.entities.some(e => e.type === 'dim_linear' && e.orientation === 'vertical' && near(Math.abs(e.y2 - e.y1), 60, 1.5));
          const hasR12 = engine.entities.some(e => e.type === 'dim_radius' && near(e.r, 12, 0.8));
          const count = (has138 ? 1 : 0) + (has60 ? 1 : 0) + (hasR12 ? 1 : 0);
          if (count === 3) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: '三項核心標註全數完成！',
              feedbackText: '請按「下一步」檢視本題俯視圖的完整模擬評審報告！'
            };
          }
          if (count > 0) {
            const missing = [];
            if (!has138) missing.push('總長 138');
            if (!has60) missing.push('總寬 60');
            if (!hasR12) missing.push('圓角 R12');
            return {
              passed: false,
              feedbackType: 'ok',
              feedbackTitle: `已完成 ${count} / 3 項標註`,
              feedbackText: `還差：${missing.join('、')}。`
            };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          const batch = [];
          if (!engine.entities.some(e => e.type === 'dim_linear' && near(Math.abs(e.x2 - e.x1), 138, 1.5))) {
            batch.push({ type: 'dim_linear', layer: 'AM_5', orientation: 'horizontal', x1: -69, y1: -18, x2: 69, y2: -18, dimPos: -44, tx: 0, ty: -44, text: '138' });
          }
          if (!engine.entities.some(e => e.type === 'dim_linear' && near(Math.abs(e.y2 - e.y1), 60, 1.5))) {
            batch.push({ type: 'dim_linear', layer: 'AM_5', orientation: 'vertical', x1: -57, y1: 30, x2: -57, y2: -30, dimPos: -86, tx: -86, ty: 0, text: '60' });
          }
          if (!engine.entities.some(e => e.type === 'dim_radius' && near(e.r, 12, 0.8))) {
            batch.push({ type: 'dim_radius', layer: 'AM_5', cx: -57, cy: -18, r: 12, ex: -65.5, ey: -26.5, tx: -76, ty: -37, text: 'R12' });
          }
          // 額外補上完整俯視圖孔距標註讓成品與官方題本一致
          if (!engine.entities.some(e => e.type === 'dim_linear' && near(Math.abs(e.x2 - e.x1), 114, 1.5))) {
            batch.push({ type: 'dim_linear', layer: 'AM_5', orientation: 'horizontal', x1: -57, y1: -18, x2: 57, y2: -18, dimPos: -36, tx: 0, ty: -36, text: '114' });
            batch.push({ type: 'dim_linear', layer: 'AM_5', orientation: 'horizontal', x1: -35, y1: -14, x2: 35, y2: -14, dimPos: -27, tx: 0, ty: -27, text: '70' });
            batch.push({ type: 'dim_linear', layer: 'AM_5', orientation: 'vertical', x1: -57, y1: 18, x2: -57, y2: -18, dimPos: -77, tx: -77, ty: 0, text: '36' });
            batch.push({ type: 'dim_linear', layer: 'AM_5', orientation: 'vertical', x1: -35, y1: 14, x2: -35, y2: -14, dimPos: -24, tx: -24, ty: 0, text: '28' });
          }
          if (batch.length) engine.addEntitiesBatch(batch);
        }
      },
      {
        id: 'p1_s10',
        title: '步驟 10：恭喜通關！20800-113301-1 俯視圖檢核完成',
        goal: '你已經從零開始用 AutoCAD Mechanical 原生指令完整畫出丙級真題「零件 1」的俯視圖！',
        recommendedCmd: null,
        actions: (ctx) => {
          const qVal = (40 - ctx.variantX) / 2 - 2;
          return [
            `✅ <strong>變更設計 X = ${ctx.variantX} mm</strong>（連動左視圖 ? 尺度 = <code>${qVal} (+0.07/0)</code>）已通過檢核。`,
            '✅ 圖層線型（AM_0 粗實線、AM_7 中心線、AM_5 標註、螺紋 3/4 細實線）皆符合 CNS 規範。',
            '🔥 <strong>進階挑戰</strong>：點上方把變更設計切成另一組 <code>X</code>，再切換為 <strong>「Lv.2 獨立練」</strong> 挑戰不看藍色引導線自己畫一遍！',
            '💻 <strong>上機練習</strong>：現在可以打開家裡的 <strong>AutoCAD Mechanical 2027</strong>，用剛剛練熟的完全相同步驟與快捷鍵實戰畫一次！'
          ];
        },
        tip: '下一步開發規劃：我們可以繼續擴充「左側視圖全剖（含 ? 連動與表面織構）」與「前視圖（含變更設計 Y=3/4 螺絲孔）」，以及 AutoCAD Mechanical 2027 實機 AutoLISP 檢核外掛！',
        guides: () => ({ entities: [], targets: [] }),
        check: () => ({
          passed: true,
          feedbackType: 'ok',
          feedbackTitle: '🏆 20800-113301-1 俯視圖模擬檢核：通過！',
          feedbackText: '可隨時點下方「重設本單元」或切換變更設計 X=12 / 16 再次練習。'
        }),
        autoComplete: () => {}
      }
    ]
  };

  global.Lesson113301 = Lesson113301;
})(window);
