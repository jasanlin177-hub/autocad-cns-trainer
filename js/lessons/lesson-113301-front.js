// js/lessons/lesson-113301-front.js
// 單元 3：20800-113301-1 零件 1「前視圖」實戰（含變更設計 Y = 3 個 / 4 個螺絲孔與隱藏線補齊）
// 原點 (0,0) 設於底座最底面正中央，與左視圖高度完全平齊！

(function (global) {
  'use strict';

  const { dist, round2 } = global.CadMath;

  function near(a, b, tol = 1.2) {
    return Math.abs(a - b) <= tol;
  }

  function hasLineNear(entities, x1, y1, x2, y2, layer, tol = 1.5) {
    return entities.some(e => {
      if (e.type !== 'line') return false;
      if (layer && e.layer !== layer) return false;
      const d1 = dist({ x: e.x1, y: e.y1 }, { x: x1, y: y1 }) <= tol && dist({ x: e.x2, y: e.y2 }, { x: x2, y: y2 }) <= tol;
      const d2 = dist({ x: e.x1, y: e.y1 }, { x: x2, y: y2 }) <= tol && dist({ x: e.x2, y: e.y2 }, { x: x1, y: y1 }) <= tol;
      return d1 || d2;
    });
  }

  // 計算變更設計 Y (3 個或 4 個) M5 螺絲孔在 PCD Ø50 (R=25, 圓心 0,50) 上的精確座標
  function getYHoleCenters(variantY) {
    const cx = 0, cy = 50, r = 25;
    if (variantY === 4) {
      // 0° / 90° / 180° / 270°（對齊俯視圖 ±25 短中心線）
      return [
        { x: 0, y: 75, deg: '90°' },
        { x: 25, y: 50, deg: '0°' },
        { x: 0, y: 25, deg: '270°' },
        { x: -25, y: 50, deg: '180°' }
      ];
    }
    // 預設 Y = 3 個：90°、210°、330° 等分（完全比照第 10 頁組合圖前視圖！）
    return [90, 210, 330].map(deg => {
      const rad = (deg * Math.PI) / 180;
      return {
        x: round2(cx + r * Math.cos(rad)),
        y: round2(cy + r * Math.sin(rad)),
        deg: deg + '°'
      };
    });
  }

  const Lesson113301Front = {
    id: 'lesson-113301-front',
    title: '單元 3：20800-113301-1 零件 1 前視圖',
    badge: '丙級 113301-1 前視圖',
    showVariant: false,
    showVariantY: true,
    initialBounds: { minX: -95, maxX: 95, minY: -22, maxY: 106 },
    rubric: [
      '前視圖配分 8 分（單視圖最高！）＋ 變更設計 Y 螺絲孔個數錯誤扣 4 分！',
      '原題 2/3 前視圖刻意留白所有圓孔與隱藏線，必須對照 1/3 組合圖完整補繪',
      '注意線型區分：Ø66 / Ø40 為粗實線 AM_0；後方 Ø20 與滑槽底深 66 為隱藏線 AM_3；PCD Ø50 為中心圓 AM_7',
      '變更設計 Y：3 個為 90°/210°/330° 等分；4 個為 0°/90°/180°/270° 十字等分'
    ],
    steps: [
      {
        id: 'fv_s1',
        title: '步驟 1：建立前視圖十字中心線 (AMCENTLINE)',
        goal: '與俯視圖「長對正（X=0）」、與左視圖「高平齊（軸心 Y=50）」，先畫出前視圖的十字基準中心線。',
        recommendedCmd: 'AMCENTLINE',
        actions: () => [
          '點紅色 <code>中心線 (AMCENTLINE)</code>。',
          '畫垂直對稱中心線：<code>(0, -8)</code> → <code>(0, 96)</code>。',
          '畫軸孔水平中心線：<code>(-42, 50)</code> → <code>(42, 50)</code>。'
        ],
        tip: '在機械製圖三視圖裡，前視圖和俯視圖共用同一個 X=0 垂直中心線，和左側視圖共用同一個 Y=50 軸心線！',
        guides: () => ({
          entities: [
            { type: 'line', x1: 0, y1: -8, x2: 0, y2: 96 },
            { type: 'line', x1: -42, y1: 50, x2: 42, y2: 50 }
          ],
          targets: [
            { x: 0, y: -8, label: '垂直起點 (0,-8)' },
            { x: 0, y: 96, label: '垂直終點 (0,96)' },
            { x: -42, y: 50, label: '軸心左 (-42,50)' },
            { x: 42, y: 50, label: '軸心右 (42,50)' }
          ]
        }),
        check: (engine) => {
          const hasV = engine.entities.some(e => e.type === 'line' && e.layer === 'AM_7' && near(e.x1, 0, 1) && near(e.x2, 0, 1) && Math.abs(e.y2 - e.y1) >= 90);
          const hasH = engine.entities.some(e => e.type === 'line' && e.layer === 'AM_7' && near(e.y1, 50, 1) && near(e.y2, 50, 1) && Math.abs(e.x2 - e.x1) >= 70);
          if (hasV && hasH) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: '前視圖基準中心線完成！', feedbackText: '交點 (0, 50) 即為所有同心圓與 PCD Ø50 分度圓的圓心。' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntitiesBatch([
            { type: 'line', layer: 'AM_7', x1: 0, y1: -8, x2: 0, y2: 96 },
            { type: 'line', layer: 'AM_7', x1: -42, y1: 50, x2: 42, y2: 50 }
          ]);
        }
      },
      {
        id: 'fv_s2',
        title: '步驟 2：繪製底座 138 × 15、底部凹槽 75 × 5 與主體 90 × 87 (RECTANG)',
        goal: '建立前視圖外輪廓：下方 138 × 15 底座（中間挖空寬 75 × 深 5 的減輕槽），上方 90 × 72 直立主體（頂面高度 87）。',
        recommendedCmd: 'RECTANG',
        actions: () => [
          '點 <code>矩形 (REC)</code>，畫底座外框：<code>(-69, 0)</code> → <code>(69, 15)</code>（138 × 15）。',
          '再點 <code>矩形 (REC)</code>，畫中央主體：<code>(-45, 15)</code> → <code>(45, 87)</code>（寬 90、頂面高 87）。',
          '（可按「示範這一步」自動補齊底部 75 × 5 減輕凹槽與未標註圓角 R3！）'
        ],
        tip: '原題 2/3 前視圖下方有一處寬 75、深 5 的「底部減輕凹槽」（兩側腳各寬 31.5 mm），目的是讓鑄件底座貼平機台更容易加工！',
        guides: () => ({
          entities: [
            { type: 'line', x1: -69, y1: 0, x2: -37.5, y2: 0 },
            { type: 'line', x1: -37.5, y1: 0, x2: -37.5, y2: 5 },
            { type: 'line', x1: -37.5, y1: 5, x2: 37.5, y2: 5 },
            { type: 'line', x1: 37.5, y1: 5, x2: 37.5, y2: 0 },
            { type: 'line', x1: 37.5, y1: 0, x2: 69, y2: 0 },
            { type: 'line', x1: -69, y1: 0, x2: -69, y2: 15 },
            { type: 'line', x1: 69, y1: 0, x2: 69, y2: 15 },
            { type: 'line', x1: -69, y1: 15, x2: -45, y2: 15 },
            { type: 'line', x1: 45, y1: 15, x2: 69, y2: 15 },
            { type: 'line', x1: -45, y1: 15, x2: -45, y2: 87 },
            { type: 'line', x1: -45, y1: 87, x2: 45, y2: 87 },
            { type: 'line', x1: 45, y1: 87, x2: 45, y2: 15 }
          ],
          targets: [
            { x: -69, y: 0, label: '底座左下 (-69,0)' },
            { x: 69, y: 15, label: '底座右上 (69,15)' },
            { x: -45, y: 15, label: '主體左下 (-45,15)' },
            { x: 45, y: 87, label: '主體右上 (45,87)' }
          ]
        }),
        check: (engine) => {
          const hasBase = hasLineNear(engine.entities, -69, 0, -69, 15, 'AM_0', 1.5) && hasLineNear(engine.entities, 69, 0, 69, 15, 'AM_0', 1.5);
          const hasBody = hasLineNear(engine.entities, -45, 87, 45, 87, 'AM_0', 1.5) && hasLineNear(engine.entities, -45, 15, -45, 87, 'AM_0', 1.5);
          if (hasBase && hasBody) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: '前視圖外輪廓完成！', feedbackText: '接著把原題留白的同心圓（Ø66、Ø40、後方 Ø20 隱藏圓）補畫進來！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.saveSnapshot();
          engine.addEntitiesBatch([
            { type: 'line', layer: 'AM_0', x1: -69, y1: 0, x2: -37.5, y2: 0 },
            { type: 'line', layer: 'AM_0', x1: -37.5, y1: 0, x2: -37.5, y2: 5 },
            { type: 'line', layer: 'AM_0', x1: -37.5, y1: 5, x2: 37.5, y2: 5 },
            { type: 'line', layer: 'AM_0', x1: 37.5, y1: 5, x2: 37.5, y2: 0 },
            { type: 'line', layer: 'AM_0', x1: 37.5, y1: 0, x2: 69, y2: 0 },
            { type: 'line', layer: 'AM_0', x1: -69, y1: 0, x2: -69, y2: 15 },
            { type: 'line', layer: 'AM_0', x1: 69, y1: 0, x2: 69, y2: 15 },
            { type: 'line', layer: 'AM_0', x1: -69, y1: 15, x2: -45, y2: 15 },
            { type: 'line', layer: 'AM_0', x1: 45, y1: 15, x2: 69, y2: 15 },
            { type: 'line', layer: 'AM_0', x1: -45, y1: 15, x2: -45, y2: 87 },
            { type: 'line', layer: 'AM_0', x1: -45, y1: 87, x2: 45, y2: 87 },
            { type: 'line', layer: 'AM_0', x1: 45, y1: 87, x2: 45, y2: 15 }
          ], true);
        }
      },
      {
        id: 'fv_s3',
        title: '步驟 3：繪製可見同心圓 Ø66（R33）與 Ø40（R20）(CIRCLE)',
        goal: '從正面看過去，最前方的 Ø66 淺沉槽與 Ø40 軸孔皆直接可見，以軸心 (0,50) 畫出這兩個粗實線圓。',
        recommendedCmd: 'CIRCLE',
        actions: () => [
          '點工具列的 <code>圓 (C)</code>，鎖定中心線交點 <code>(0, 50)</code>。',
          '輸入半徑 <code>33</code> 按 Enter（畫出 <strong>Ø66</strong> 淺沉槽外圓）。',
          '再次點圓心 <code>(0, 50)</code>，輸入半徑 <code>20</code> 按 Enter（畫出 <strong>Ø40</strong> 軸孔）。'
        ],
        tip: '記得「Ø ÷ 2 = 半徑」！Ø66 的半徑是 33、Ø40 的半徑是 20。注意 Ø66 頂端高達 50 + 33 = 83，距離頂面 87 只剩 4 mm！',
        guides: () => ({
          entities: [
            { type: 'circle', cx: 0, cy: 50, r: 33 },
            { type: 'circle', cx: 0, cy: 50, r: 20 }
          ],
          targets: [{ x: 0, y: 50, label: '軸心圓心 (0,50)', snapType: 'intersection' }]
        }),
        check: (engine, ctx, lastAction) => {
          const has66 = engine.entities.some(e => e.type === 'circle' && dist({ x: e.cx, y: e.cy }, { x: 0, y: 50 }) <= 1.2 && near(e.r, 33, 0.8));
          const has40 = engine.entities.some(e => e.type === 'circle' && dist({ x: e.cx, y: e.cy }, { x: 0, y: 50 }) <= 1.2 && near(e.r, 20, 0.8));
          if (has66 && has40) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: 'Ø66 與 Ø40 同心圓完成！', feedbackText: '下一步補畫「後方 Ø20 隱藏圓」與「PCD Ø50 螺孔分度中心圓」！' };
          }
          if (lastAction && lastAction.type === 'CIRCLE' && (near(lastAction.radius, 66, 1) || near(lastAction.radius, 40, 1))) {
            return {
              passed: false,
              feedbackType: 'warn',
              feedbackTitle: '半徑打成直徑了！',
              feedbackText: 'Ø66 半徑應輸入 33、Ø40 半徑應輸入 20。請按復原 (U) 重新輸入。'
            };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntitiesBatch([
            { type: 'circle', layer: 'AM_0', cx: 0, cy: 50, r: 33 },
            { type: 'circle', layer: 'AM_0', cx: 0, cy: 50, r: 20 }
          ]);
        }
      },
      {
        id: 'fv_s4',
        title: '步驟 4：補畫後方 Ø20（可見內圓）與 PCD Ø50 分度圓 (CIRCLE)',
        goal: '在軸心 (0,50) 畫出透過 Ø40 孔往內看得到的 Ø20（R10）孔，以及用於定位 Y 螺絲孔的 PCD Ø50（R25，AM_7 中心圓）。',
        recommendedCmd: 'CIRCLE',
        actions: () => [
          '點 <code>圓 (C)</code> → 點圓心 <code>(0, 50)</code> → 輸入半徑 <code>10</code> 按 Enter（Ø20 軸孔透過 Ø40 大孔向內直視可見，為粗實線！）。',
          '切中心圓：點 <code>圓 (C)</code> → 在指令列先打 <code>CL</code> 按 Enter 切為 <strong>AM_7 中心圓</strong> → 點圓心 <code>(0, 50)</code> → 輸入半徑 <code>25</code> 按 Enter（PCD Ø50）。'
        ],
        tip: '超棒的空間識圖觀念！為什麼 Ø20 在前視圖是「粗實線」而不是隱藏線？因為前面的 Ø40 孔比 Ø20 還大，從正前方直接就能透過 Ø40 看到後牆上的 Ø20 孔！',
        guides: () => ({
          entities: [
            { type: 'circle', cx: 0, cy: 50, r: 10 },
            { type: 'circle', cx: 0, cy: 50, r: 25 }
          ],
          targets: [{ x: 0, y: 50, label: '圓心 (0,50)' }]
        }),
        check: (engine) => {
          const has20 = engine.entities.some(e => e.type === 'circle' && dist({ x: e.cx, y: e.cy }, { x: 0, y: 50 }) <= 1.2 && near(e.r, 10, 0.8));
          const hasPCD = engine.entities.some(e => e.type === 'circle' && e.layer === 'AM_7' && dist({ x: e.cx, y: e.cy }, { x: 0, y: 50 }) <= 1.2 && near(e.r, 25, 0.8));
          if (has20 && hasPCD) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: 'Ø20 內孔與 PCD Ø50 中心圓完成！', feedbackText: '下一步就是配分 4 分的「變更設計 Y 圓周螺絲孔」實戰！' };
          }
          if (has20 && !hasPCD) {
            return { passed: false, feedbackType: 'ok', feedbackTitle: 'Ø20 完成！還差 PCD Ø50 中心圓', feedbackText: '點「圓 (C)」→ 指令列先打 CL 按 Enter → 點 (0,50) → 輸入半徑 25。' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntitiesBatch([
            { type: 'circle', layer: 'AM_0', cx: 0, cy: 50, r: 10 },
            { type: 'circle', layer: 'AM_7', cx: 0, cy: 50, r: 25 }
          ]);
        }
      },
      {
        id: 'fv_s5',
        title: '步驟 5：變更設計實戰！放置圓周 Y 個 M5 螺絲孔 (AMHOLE)',
        goal: '在紅色 PCD Ø50 分度圓上，依上方選定的變更設計 Y（3 個或 4 個），等分放置 M5 攻牙孔！',
        recommendedCmd: 'AMHOLE',
        actions: (ctx) => {
          const pts = getYHoleCenters(ctx.variantY);
          const listStr = pts.map(p => `<code>(${p.x}, ${p.y})</code> [${p.deg}]`).join('、');
          return [
            `確認上方「變更設計 Y」目前為 <code>Y = ${ctx.variantY} 個</code>。`,
            `點 <code>M5 螺孔 (AMHOLE)</code>，依序點選 PCD Ø50 圓周上的 ${ctx.variantY} 個藍色目標點：${listStr}。`
          ];
        },
        tip: '評審表規定：Y 螺絲孔個數錯直接扣 4 分！在真實 AutoCAD Mechanical 裡，只需先在 12 點鐘方向 (0, 75) 畫 1 個 M5 孔，再用環形陣列 (ARRAYPOLAR) 以 (0, 50) 為中心設項目數 3 或 4 就秒解！',
        guides: (ctx) => {
          const pts = getYHoleCenters(ctx.variantY);
          return {
            entities: pts.map(p => ({ type: 'circle', cx: p.x, cy: p.y, r: 2.5 })),
            targets: pts.map((p, i) => ({ x: p.x, y: p.y, label: `Y-${i + 1} (${p.deg})` }))
          };
        },
        check: (engine, ctx) => {
          const expected = getYHoleCenters(ctx.variantY);
          const placed = engine.entities.filter(e => e.type === 'circle' && e.meta && e.meta.tappedHole === 'M5');
          let matched = 0;
          for (const exp of expected) {
            if (placed.some(c => dist({ x: c.cx, y: c.cy }, exp) <= 1.8)) matched++;
          }
          if (matched === expected.length && placed.length === expected.length) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: `變更設計 Y = ${ctx.variantY} 個 M5 螺絲孔完全正確！`,
              feedbackText: `已精準在 PCD Ø50 圓周等分配置 ${ctx.variantY} 個攻牙孔（含 3/4 細實線螺紋圓）！`
            };
          }
          if (placed.length > expected.length) {
            return {
              passed: false,
              feedbackType: 'warn',
              feedbackTitle: `螺絲孔數量過多（目前 ${placed.length} 個）`,
              feedbackText: `目前變更設計要求 Y = ${ctx.variantY} 個，請按復原 (U) 清除多餘孔位（或重新切換 Y 驗證）。`
            };
          }
          if (matched > 0) {
            return { passed: false, feedbackType: 'ok', feedbackTitle: `進度：已放置 ${matched} / ${expected.length} 個 Y 螺孔`, feedbackText: '請繼續點選剩餘藍圈完成等分孔位。' };
          }
          return { passed: false };
        },
        autoComplete: (engine, ctx) => {
          const expected = getYHoleCenters(ctx.variantY);
          engine.saveSnapshot();
          // 清除舊 Y 螺孔避免切換 Y=3/4 後殘留
          engine.entities = engine.entities.filter(e => !(e.meta && e.meta.yHole));
          const batch = [];
          for (const c of expected) {
            batch.push({ type: 'circle', layer: 'AM_0', cx: c.x, cy: c.y, r: 2.1, meta: { tappedHole: 'M5', yHole: true } });
            batch.push({ type: 'arc', layer: 'AM_THREAD', cx: c.x, cy: c.y, r: 2.5, startAngle: 0.2, endAngle: Math.PI * 1.7, meta: { tappedHole: 'M5', yHole: true } });
            batch.push({ type: 'line', layer: 'AM_7', x1: round2(c.x - 5.5), y1: c.y, x2: round2(c.x + 5.5), y2: c.y, meta: { yHole: true } });
            batch.push({ type: 'line', layer: 'AM_7', x1: c.x, y1: round2(c.y - 5.5), x2: c.x, y2: round2(c.y + 5.5), meta: { yHole: true } });
          }
          engine.addEntitiesBatch(batch, true);
        }
      },
      {
        id: 'fv_s6',
        title: '步驟 6：補齊原題留白的隱藏線 AM_3 (AMHIDDEN)',
        goal: '前視圖有三個藏在內部的構造必須用青色虛線（AM_3）畫出來：滑槽底線（Y=21）、底座 4-Ø10 固定孔、頂部 4-M5 螺孔！',
        recommendedCmd: 'AMHIDDEN',
        actions: () => [
          '點青色虛線 <code>隱藏線 (AMHIDDEN)</code>（自動套用 AM_3 圖層）。',
          '畫出貫穿主體的 <strong>滑槽底面隱藏線</strong>：從 <code>(-45, 21)</code> 畫到 <code>(45, 21)</code>（距頂面深 66 mm）。',
          '畫出底座左右 <strong>Ø10 固定通孔</strong>虛線：左側 <code>(-62,0)→(-62,15)</code> 與 <code>(-52,0)→(-52,15)</code>；右側 <code>(52,0)→(52,15)</code> 與 <code>(62,0)→(62,15)</code>（或點「示範這一步」一次看完整底座孔＋頂部 M5 盲孔隱藏線）。'
        ],
        tip: '為什麼丙級檢定前視圖佔 8 分這麼重？因為題目 2/3 故意把所有隱藏線抽掉，專門考你有沒有真的看懂「滑槽深 66」、「底座通孔 Ø10」與「頂部盲孔 M5」！',
        guides: () => ({
          entities: [
            { type: 'line', layer: 'AM_3', x1: -45, y1: 21, x2: 45, y2: 21 },
            { type: 'line', layer: 'AM_3', x1: -62, y1: 0, x2: -62, y2: 15 },
            { type: 'line', layer: 'AM_3', x1: -52, y1: 0, x2: -52, y2: 15 },
            { type: 'line', layer: 'AM_3', x1: 52, y1: 0, x2: 52, y2: 15 },
            { type: 'line', layer: 'AM_3', x1: 62, y1: 0, x2: 62, y2: 15 }
          ],
          targets: [
            { x: -45, y: 21, label: '滑槽底左 (-45,21)' },
            { x: 45, y: 21, label: '滑槽底右 (45,21)' },
            { x: -62, y: 15, label: '左孔虛線' },
            { x: 62, y: 15, label: '右孔虛線' }
          ]
        }),
        check: (engine) => {
          const hasSlotBot = hasLineNear(engine.entities, -45, 21, 45, 21, 'AM_3', 1.5);
          const hasLeftHole = hasLineNear(engine.entities, -62, 0, -62, 15, 'AM_3', 1.2) && hasLineNear(engine.entities, -52, 0, -52, 15, 'AM_3', 1.2);
          const hasRightHole = hasLineNear(engine.entities, 52, 0, 52, 15, 'AM_3', 1.2) && hasLineNear(engine.entities, 62, 0, 62, 15, 'AM_3', 1.2);
          if (hasSlotBot && hasLeftHole && hasRightHole) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: '核心隱藏線 (AM_3) 補齊完成！', feedbackText: '最後一步加上前視圖高度標註與頂／底面表面織構符號！' };
          }
          if (hasSlotBot) {
            return { passed: false, feedbackType: 'ok', feedbackTitle: '滑槽底虛線已完成！', feedbackText: '請繼續補齊底座左右兩組 Ø10 通孔垂直虛線（x = -62/-52 與 52/62）。' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          const batch = [
            // 滑槽底隱藏線 (Y=21)
            { type: 'line', layer: 'AM_3', x1: -45, y1: 21, x2: 45, y2: 21 },
            // 底座左右 Ø10 固定孔隱藏線與中心線
            { type: 'line', layer: 'AM_7', x1: -57, y1: -3, x2: -57, y2: 18 },
            { type: 'line', layer: 'AM_3', x1: -62, y1: 0, x2: -62, y2: 15 },
            { type: 'line', layer: 'AM_3', x1: -52, y1: 0, x2: -52, y2: 15 },
            { type: 'line', layer: 'AM_7', x1: 57, y1: -3, x2: 57, y2: 18 },
            { type: 'line', layer: 'AM_3', x1: 52, y1: 0, x2: 52, y2: 15 },
            { type: 'line', layer: 'AM_3', x1: 62, y1: 0, x2: 62, y2: 15 },
            // 頂部 4 個 M5 盲孔隱藏線 (x=±35，牙深 12 / 鑽孔深 16)
            { type: 'line', layer: 'AM_7', x1: -35, y1: 90, x2: -35, y2: 68 },
            { type: 'line', layer: 'AM_3', x1: -37.5, y1: 87, x2: -37.5, y2: 75 },
            { type: 'line', layer: 'AM_3', x1: -32.5, y1: 87, x2: -32.5, y2: 75 },
            { type: 'line', layer: 'AM_3', x1: -37.5, y1: 75, x2: -32.5, y2: 75 },
            { type: 'line', layer: 'AM_3', x1: -37.1, y1: 87, x2: -37.1, y2: 71 },
            { type: 'line', layer: 'AM_3', x1: -32.9, y1: 87, x2: -32.9, y2: 71 },
            { type: 'line', layer: 'AM_3', x1: -37.1, y1: 71, x2: -35, y2: 69.8 },
            { type: 'line', layer: 'AM_3', x1: -32.9, y1: 71, x2: -35, y2: 69.8 },
            { type: 'line', layer: 'AM_7', x1: 35, y1: 90, x2: 35, y2: 68 },
            { type: 'line', layer: 'AM_3', x1: 32.5, y1: 87, x2: 32.5, y2: 75 },
            { type: 'line', layer: 'AM_3', x1: 37.5, y1: 87, x2: 37.5, y2: 75 },
            { type: 'line', layer: 'AM_3', x1: 32.5, y1: 75, x2: 37.5, y2: 75 },
            { type: 'line', layer: 'AM_3', x1: 32.9, y1: 87, x2: 32.9, y2: 71 },
            { type: 'line', layer: 'AM_3', x1: 37.1, y1: 87, x2: 37.1, y2: 71 },
            { type: 'line', layer: 'AM_3', x1: 32.9, y1: 71, x2: 35, y2: 69.8 },
            { type: 'line', layer: 'AM_3', x1: 37.1, y1: 71, x2: 35, y2: 69.8 }
          ];
          engine.addEntitiesBatch(batch);
        }
      },
      {
        id: 'fv_s7',
        title: '步驟 7：標註前視圖高度尺度與頂／底面表面織構 (AMPOWERDIM + AMSURFSYM)',
        goal: '標註總高 87、軸中心高 50，並在頂面放上 Ra 3.2、底面放上 Ra 12.5 表面織構符號。',
        recommendedCmd: 'AMPOWERDIM',
        actions: () => [
          '點綠色 <code>增強標註 (AMPOWERDIM)</code>：標註總高 <code>87</code>（<code>(45,87)→(69,0)</code> 放於 X=84）與軸心高 <code>50</code>（<code>(42,50)→(69,0)</code> 放於 X=76）。',
          '點黃色 <code>表面織構 (AMSURFSYM)</code>：輸入 <code>3.2</code> Enter 點頂面 <code>(-20, 87)</code>；再輸入 <code>12.5</code> Enter 點底面 <code>(-55, 0)</code>。'
        ],
        tip: '頂面要鎖緊上蓋板（件 2），所以要求 Ra 3.2；底座腳底面是一般機台接觸面，標註 Ra 12.5，其餘未加工鑄件面則於圖面右下角註記通用符號 Ra 50。',
        guides: () => ({
          entities: [
            { type: 'dim_linear', orientation: 'vertical', x1: 45, y1: 87, x2: 69, y2: 0, dimPos: 84, tx: 84, ty: 43.5, text: '87' },
            { type: 'dim_linear', orientation: 'vertical', x1: 42, y1: 50, x2: 69, y2: 0, dimPos: 76, tx: 76, ty: 25, text: '50' },
            { type: 'surf', x: -20, y: 87, ra: 'Ra 3.2' },
            { type: 'surf', x: -55, y: 0, ra: 'Ra 12.5' }
          ],
          targets: [
            { x: -20, y: 87, label: '頂面 Ra 3.2' },
            { x: -55, y: 0, label: '底面 Ra 12.5' }
          ]
        }),
        check: (engine) => {
          const has87 = engine.entities.some(e => e.type === 'dim_linear' && e.orientation === 'vertical' && near(Math.abs(e.y2 - e.y1), 87, 1.5));
          const has50 = engine.entities.some(e => e.type === 'dim_linear' && e.orientation === 'vertical' && near(Math.abs(e.y2 - e.y1), 50, 1.5));
          const has32 = engine.entities.some(e => e.type === 'surf' && e.ra === 'Ra 3.2');
          const has125 = engine.entities.some(e => e.type === 'surf' && e.ra === 'Ra 12.5');
          if (has87 && has50 && has32 && has125) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: '前視圖標註與表面織構全數完成！', feedbackText: '請按「下一步」完成整張 20800-113301-1 零件 1 三視圖制霸！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.saveSnapshot();
          engine.entities = engine.entities.filter(e => e.type !== 'dim_linear' && e.type !== 'surf');
          engine.addEntitiesBatch([
            { type: 'dim_linear', layer: 'AM_5', orientation: 'vertical', x1: 45, y1: 87, x2: 69, y2: 0, dimPos: 85, tx: 85, ty: 43.5, text: '87' },
            { type: 'dim_linear', layer: 'AM_5', orientation: 'vertical', x1: 42, y1: 50, x2: 69, y2: 0, dimPos: 76, tx: 76, ty: 25, text: '50' },
            { type: 'dim_linear', layer: 'AM_5', orientation: 'vertical', x1: -69, y1: 15, x2: -69, y2: 0, dimPos: -80, tx: -80, ty: 7.5, text: '15' },
            { type: 'dim_linear', layer: 'AM_5', orientation: 'horizontal', x1: -37.5, y1: 5, x2: 37.5, y2: 5, dimPos: -12, tx: 0, ty: -12, text: '75' },
            { type: 'surf', layer: 'AM_5', x: -20, y: 87, ra: 'Ra 3.2' },
            { type: 'surf', layer: 'AM_5', x: -55, y: 0, leaderX: -46, leaderY: -12, ra: 'Ra 12.5' }
          ], true);
        }
      },
      {
        id: 'fv_s8',
        title: '步驟 8：恭喜制霸！20800-113301-1 零件 1 三視圖全通關',
        goal: '你已經從零基礎一路完成整張丙級真題 20800-113301-1（俯視圖＋左側全剖＋前視圖）！',
        recommendedCmd: null,
        actions: (ctx) => [
          `✅ <strong>變更設計 Y = ${ctx.variantY} 個</strong>（PCD Ø50 等分 M5 螺絲孔）檢核通過。`,
          '✅ 原題留白的所有同心圓、滑槽底深 66 與底座／頂部隱藏線皆已補齊。',
          '🔥 <strong>考場模擬建議</strong>：切換上方 <code>Y = 3 個 ↔ 4 個</code> 與 <code>Lv.2 獨立練</code> 再刷一次，熟悉三視圖聯動！',
          '💻 <strong>實機上陣</strong>：打開 AutoCAD Mechanical 2027，將三視圖放進 A3 有裝訂邊圖框（420×297）就能完成 113301-1 正式圖面！'
        ],
        tip: '接下來可進一步打造第二階段：在 AutoCAD Mechanical 2027 實機掛載 AutoLISP 步驟檢核外掛，畫完自動對照勞動部評審表算分！',
        guides: () => ({ entities: [], targets: [] }),
        check: () => ({
          passed: true,
          feedbackType: 'ok',
          feedbackTitle: '🏆 20800-113301-1 零件 1 三視圖全部通關！',
          feedbackText: '恭喜完成本單元，隨時可切換變更設計 X / Y 或 Lv.2 獨立模式重複練習。'
        }),
        autoComplete: () => {}
      }
    ]
  };

  global.Lesson113301Front = Lesson113301Front;
})(window);
