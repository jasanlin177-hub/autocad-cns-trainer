// js/lessons/lesson-113301-left.js
// 單元 2：20800-113301-1 零件 1「左側視圖（全剖）」實戰
// 原點 (0,0) 設於底座最底面正中央；所有尺寸依官方 PDF (208003B11.pdf 第 10、11、73 頁) 1:1 核對

(function (global) {
  'use strict';

  const { dist } = global.CadMath;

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

  function buildHatchZones(ctx) {
    const halfX = ctx.variantX / 2;
    // 左牆上方金屬區 (y: 60..87, x: -20..-halfX)
    const leftTop = {
      id: 'left_top',
      label: '左牆上半部',
      polygon: [[-20, 60], [-halfX, 60], [-halfX, 87], [-20, 87]],
      holes: []
    };
    // 右牆上方金屬區 (y: 70..87, x: halfX..18/20，挖空上方 M5 貫穿螺孔 y=72.9..77.1)
    const rightTop = {
      id: 'right_top',
      label: '右牆上半部',
      polygon: [[halfX, 70], [18, 70], [18, 83], [20, 83], [20, 87], [halfX, 87]],
      holes: [[[halfX - 0.5, 72.9], [18.5, 72.9], [18.5, 77.1], [halfX - 0.5, 77.1]]]
    };
    // 底座與左右下牆連續實體 (包住底部 60×15、左牆 y:15..40、右牆 y:15..30、槽底 y:0..21)
    const baseBodyHoles = [];
    if (ctx.variantY === 4) {
      // Y=4 時 6 點鐘方向 (y=25) 也會剖到下方 M5 貫穿螺孔
      baseBodyHoles.push([[halfX - 0.5, 22.9], [18.5, 22.9], [18.5, 27.1], [halfX - 0.5, 27.1]]);
    }
    const baseBody = {
      id: 'base_body',
      label: '底座與下半部實體',
      polygon: [
        [-30, 0], [30, 0], [30, 15], [20, 15], [20, 17],
        [18, 17], [18, 30], [halfX, 30], [halfX, 21],
        [-halfX, 21], [-halfX, 40], [-20, 40], [-20, 15], [-30, 15]
      ],
      holes: baseBodyHoles
    };
    return [leftTop, rightTop, baseBody];
  }

  function buildForbiddenZones(ctx) {
    const halfX = ctx.variantX / 2;
    return [
      {
        label: '中央滑槽 X',
        reason: '中央是滑槽空間（空心的），不是被剖切到的金屬，不可以填剖面線！',
        polygon: [[-halfX, 21], [halfX, 21], [halfX, 87], [-halfX, 87]]
      },
      {
        label: '左側 Ø20 軸孔',
        reason: 'Ø20 是圓孔中空區域，不可填剖面線！',
        polygon: [[-20, 40], [-halfX, 40], [-halfX, 60], [-20, 60]]
      },
      {
        label: '右側 Ø40 軸孔',
        reason: 'Ø40 是圓孔中空區域，不可填剖面線！',
        polygon: [[halfX, 30], [18, 30], [18, 70], [halfX, 70]]
      }
    ];
  }

  const Lesson113301Left = {
    id: 'lesson-113301-left',
    title: '單元 2：20800-113301-1 零件 1 左側視圖（全剖）',
    badge: '丙級 113301-1 左視全剖',
    showVariant: true,
    showVariantY: true,
    initialBounds: { minX: -58, maxX: 62, minY: -12, maxY: 108 },
    rubric: [
      '左側視圖配分 6 分 ＋ 變更設計 X 連動形狀與尺度最高 16 分！',
      '連動公式：? (+0.07/0) = (40 - X) ÷ 2 - 2（X=12 時 ?=12；X=16 時 ?=10）',
      '全剖視圖不可漏畫剖面線，且孔洞與滑槽內「絕對不可」出現剖面線',
      '表面織構（4 分）與公差（3 分）主要集中在左側視圖，缺一處即扣分'
    ],
    steps: [
      {
        id: 'lv_s1',
        title: '步驟 1：建立左視圖垂直中心線與軸心線 (AMCENTLINE)',
        goal: '先畫出對稱垂直中心線（X=0）與軸孔水平中心線（高度 Y=50），定位所有孔洞與槽寬。',
        recommendedCmd: 'AMCENTLINE',
        actions: () => [
          '點紅色 <code>中心線 (AMCENTLINE)</code>。',
          '畫垂直對稱線：從 <code>(0, -6)</code> 到 <code>(0, 94)</code>。',
          '畫軸孔水平中心線：從 <code>(-28, 50)</code> 到 <code>(28, 50)</code>（軸中心距底面 50 mm）。'
        ],
        tip: '原點 (0,0) 設在底面正中央，總高 87 mm、軸心高 50 mm，這跟下一步的「前視圖」高度完全平齊！',
        guides: () => ({
          entities: [
            { type: 'line', x1: 0, y1: -6, x2: 0, y2: 94 },
            { type: 'line', x1: -28, y1: 50, x2: 28, y2: 50 }
          ],
          targets: [
            { x: 0, y: -6, label: '垂直起點 (0,-6)' },
            { x: 0, y: 94, label: '垂直終點 (0,94)' },
            { x: -28, y: 50, label: '軸心左 (-28,50)' },
            { x: 28, y: 50, label: '軸心右 (28,50)' }
          ]
        }),
        check: (engine) => {
          const hasV = engine.entities.some(e => e.type === 'line' && e.layer === 'AM_7' && near(e.x1, 0, 1) && near(e.x2, 0, 1) && Math.abs(e.y2 - e.y1) >= 85);
          const hasH = engine.entities.some(e => e.type === 'line' && e.layer === 'AM_7' && near(e.y1, 50, 1) && near(e.y2, 50, 1) && Math.abs(e.x2 - e.x1) >= 44);
          if (hasV && hasH) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: '左視圖雙中心線完成！', feedbackText: '交點 (0, 50) 就是 Ø20、Ø40、Ø66 三個同心特徵的軸心。' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntitiesBatch([
            { type: 'line', layer: 'AM_7', x1: 0, y1: -6, x2: 0, y2: 94 },
            { type: 'line', layer: 'AM_7', x1: -28, y1: 50, x2: 28, y2: 50 }
          ]);
        }
      },
      {
        id: 'lv_s2',
        title: '步驟 2：繪製底座凸緣 60 × 15 與主體總高 40 × 87 (RECTANG)',
        goal: '畫出下方 60 × 15 底座凸緣與上方寬 40、總高 87 的直立主體外框。',
        recommendedCmd: 'RECTANG',
        actions: () => [
          '點 <code>矩形 (REC)</code>，畫底座：左下 <code>(-30, 0)</code> → 右上 <code>(30, 15)</code>（60 × 15）。',
          '再點 <code>矩形 (REC)</code>，畫上方主體：左下 <code>(-20, 15)</code> → 右上 <code>(20, 87)</code>（寬 40，頂面高 87）。'
        ],
        tip: '從俯視圖對照過來：底座深 60、主體厚 40，在左側視圖就變成「下寬 60、上寬 40」的倒 T 字形外框！',
        guides: () => ({
          entities: [
            { type: 'line', x1: -30, y1: 0, x2: 30, y2: 0 },
            { type: 'line', x1: 30, y1: 0, x2: 30, y2: 15 },
            { type: 'line', x1: 30, y1: 15, x2: -30, y2: 15 },
            { type: 'line', x1: -30, y1: 15, x2: -30, y2: 0 },
            { type: 'line', x1: -20, y1: 15, x2: -20, y2: 87 },
            { type: 'line', x1: -20, y1: 87, x2: 20, y2: 87 },
            { type: 'line', x1: 20, y1: 87, x2: 20, y2: 15 }
          ],
          targets: [
            { x: -30, y: 0, label: '底座左下 (-30,0)' },
            { x: 30, y: 15, label: '底座右上 (30,15)' },
            { x: -20, y: 15, label: '主體左下 (-20,15)' },
            { x: 20, y: 87, label: '主體右上 (20,87)' }
          ]
        }),
        check: (engine) => {
          const hasBase = hasLineNear(engine.entities, -30, 0, 30, 0, 'AM_0', 1.2) && hasLineNear(engine.entities, -30, 0, -30, 15, 'AM_0', 1.2);
          const hasBody = hasLineNear(engine.entities, -20, 87, 20, 87, 'AM_0', 1.2) && hasLineNear(engine.entities, -20, 15, -20, 87, 'AM_0', 1.2);
          if (hasBase && hasBody) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: '底座與主體外框完成！', feedbackText: '接著來切出最重要的「變更設計 X 滑槽（深 66）」。' };
          }
          if (hasBase || hasBody) {
            return { passed: false, feedbackType: 'ok', feedbackTitle: '已完成一半外框', feedbackText: hasBase ? '請繼續畫上方主體 (-20,15) → (20,87)。' : '請繼續畫下方底座 (-30,0) → (30,15)。' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.saveSnapshot();
          engine.addEntitiesBatch([
            { type: 'line', layer: 'AM_0', x1: -30, y1: 0, x2: 30, y2: 0 },
            { type: 'line', layer: 'AM_0', x1: 30, y1: 0, x2: 30, y2: 15 },
            { type: 'line', layer: 'AM_0', x1: -30, y1: 0, x2: -30, y2: 15 },
            { type: 'line', layer: 'AM_0', x1: -30, y1: 15, x2: -20, y2: 15 },
            { type: 'line', layer: 'AM_0', x1: 20, y1: 15, x2: 30, y2: 15 },
            { type: 'line', layer: 'AM_0', x1: -20, y1: 15, x2: -20, y2: 87 },
            { type: 'line', layer: 'AM_0', x1: -20, y1: 87, x2: 20, y2: 87 },
            { type: 'line', layer: 'AM_0', x1: 20, y1: 87, x2: 20, y2: 15 }
          ], true);
        }
      },
      {
        id: 'lv_s3',
        title: '步驟 3：繪製中央變更設計滑槽 X（深 66）(RECTANG)',
        goal: '由頂面 Y=87 往下切深 66 mm（槽底在 Y=21），寬度依變更設計 X = 12 或 16 mm。',
        recommendedCmd: 'RECTANG',
        actions: (ctx) => {
          const half = ctx.variantX / 2;
          return [
            `確認目前 <code>X = ${ctx.variantX} mm</code>（左右各 <code>±${half}</code>）。`,
            `點 <code>矩形 (REC)</code>，從左下角 <code>(-${half}, 21)</code> 畫到右上角 <code>(${half}, 87)</code>（槽深 87 - 21 = 66）。`
          ];
        },
        tip: '注意 66 (+0.030/0) 是從「頂面往下」算的深度，所以槽底高度 = 87 - 66 = 21 mm（距離底座頂面還有 6 mm 實體肉厚）！',
        guides: (ctx) => {
          const half = ctx.variantX / 2;
          return {
            entities: [
              { type: 'line', x1: -half, y1: 21, x2: half, y2: 21 },
              { type: 'line', x1: -half, y1: 21, x2: -half, y2: 87 },
              { type: 'line', x1: half, y1: 21, x2: half, y2: 87 }
            ],
            targets: [
              { x: -half, y: 21, label: `槽底左 (-${half},21)` },
              { x: half, y: 87, label: `槽頂右 (${half},87)` }
            ]
          };
        },
        check: (engine, ctx, lastAction) => {
          const half = ctx.variantX / 2;
          const ok = hasLineNear(engine.entities, -half, 21, half, 21, 'AM_0', 1.0)
            && hasLineNear(engine.entities, -half, 21, -half, 87, 'AM_0', 1.0)
            && hasLineNear(engine.entities, half, 21, half, 87, 'AM_0', 1.0);
          if (ok) {
            const qVal = (40 - ctx.variantX) / 2 - 2;
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: `滑槽 X = ${ctx.variantX} × 深 66 完成！`,
              feedbackText: `算出連動厚度了嗎？右牆原厚 ${(40 - ctx.variantX) / 2} mm，下一步切入深 (2) 的 Ø66 淺槽後，? 厚度就是 ${qVal} mm！`
            };
          }
          if (lastAction && lastAction.type === 'RECTANG' && !near(lastAction.width, ctx.variantX, 1)) {
            return {
              passed: false,
              feedbackType: 'warn',
              feedbackTitle: `滑槽寬度目前為 ${lastAction.width} mm`,
              feedbackText: `上方變更設計選定 X = ${ctx.variantX} mm，請按復原 (U) 後從 (-${half},21) 畫到 (${half},87)。`
            };
          }
          return { passed: false };
        },
        autoComplete: (engine, ctx) => {
          const half = ctx.variantX / 2;
          engine.saveSnapshot();
          // 移除主體頂邊一整條與中間底座線，精準重建開口槽與倒角細節
          engine.entities = engine.entities.filter(e => !(
            e.type === 'line' && e.layer === 'AM_0' &&
            ((near(e.y1, 87, 0.5) && near(e.y2, 87, 0.5)) || (near(e.y1, 15, 0.5) && near(e.y2, 15, 0.5) && Math.abs(e.x1) <= 20 && Math.abs(e.x2) <= 20))
          ));
          engine.addEntitiesBatch([
            { type: 'line', layer: 'AM_0', x1: -20, y1: 87, x2: -half, y2: 87 },
            { type: 'line', layer: 'AM_0', x1: half, y1: 87, x2: 20, y2: 87 },
            { type: 'line', layer: 'AM_0', x1: -half, y1: 87, x2: -half, y2: 21 },
            { type: 'line', layer: 'AM_0', x1: -half, y1: 21, x2: half, y2: 21 },
            { type: 'line', layer: 'AM_0', x1: half, y1: 21, x2: half, y2: 87 }
          ], true);
        }
      },
      {
        id: 'lv_s4',
        title: '步驟 4：繪製右側 Ø66 淺沉槽（深 2 mm）(LINE)',
        goal: '在右端面 X=20 往左切入深 (2) mm（至 X=18）、直徑 Ø66（Y=17 到 Y=83，對稱於軸心 Y=50）的蓋板定位槽。',
        recommendedCmd: 'LINE',
        actions: () => [
          '點 <code>直線 (L)</code>，從 <code>(20, 83)</code> 往左到 <code>(18, 83)</code> → 往下到 <code>(18, 17)</code> → 往右到 <code>(20, 17)</code>。',
          '畫完按 <code>ESC</code> 結束。'
        ],
        tip: 'Ø66 ÷ 2 = 33，軸心在 Y=50，所以淺槽上下邊界正好在 50 + 33 = 83 與 50 - 33 = 17！這就是零件 4（外蓋）嵌入定位用的 2 mm 淺槽。',
        guides: () => ({
          entities: [
            { type: 'line', x1: 20, y1: 83, x2: 18, y2: 83 },
            { type: 'line', x1: 18, y1: 83, x2: 18, y2: 17 },
            { type: 'line', x1: 18, y1: 17, x2: 20, y2: 17 }
          ],
          targets: [
            { x: 20, y: 83, label: '上起點 (20,83)' },
            { x: 18, y: 83, label: '退 2mm (18,83)' },
            { x: 18, y: 17, label: '底角 (18,17)' },
            { x: 20, y: 17, label: '下終點 (20,17)' }
          ]
        }),
        check: (engine) => {
          const ok = hasLineNear(engine.entities, 18, 17, 18, 83, 'AM_0', 1.0);
          if (ok) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: '右側 Ø66 × 深 2 定位槽完成！', feedbackText: '現在右牆實體厚度已變成 ? = (40 - X) ÷ 2 - 2，接下來畫左右軸孔！' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.saveSnapshot();
          engine.entities = engine.entities.filter(e => !(e.type === 'line' && near(e.x1, 20, 0.3) && near(e.x2, 20, 0.3)));
          engine.addEntitiesBatch([
            { type: 'line', layer: 'AM_0', x1: 20, y1: 87, x2: 20, y2: 83 },
            { type: 'line', layer: 'AM_0', x1: 20, y1: 83, x2: 18, y2: 83 },
            { type: 'line', layer: 'AM_0', x1: 18, y1: 83, x2: 18, y2: 17 },
            { type: 'line', layer: 'AM_0', x1: 18, y1: 17, x2: 20, y2: 17 },
            { type: 'line', layer: 'AM_0', x1: 20, y1: 17, x2: 20, y2: 15 }
          ], true);
        }
      },
      {
        id: 'lv_s5',
        title: '步驟 5：繪製左 Ø20、右 Ø40 軸孔與右牆 M5 螺孔剖面 (LINE)',
        goal: '在軸心 Y=50 上下畫出貫穿左牆的 Ø20 孔（Y=40、60）、貫穿右牆的 Ø40 孔（Y=30、70），以及上方 PCD Ø50（Y=75）的 M5 貫穿螺孔。',
        recommendedCmd: 'LINE',
        actions: (ctx) => {
          const half = ctx.variantX / 2;
          const extra = ctx.variantY === 4 ? '（因目前 Y=4 個，下方 Y=25 也會剖到第 2 個 M5 螺孔！）' : '（Y=3 個時僅上方 12 點鐘方向 Y=75 落在剖面上）';
          return [
            `點 <code>直線 (L)</code>，畫左側 <strong>Ø20 軸孔</strong>上下線：<code>(-20, 60) → (-${half}, 60)</code> 與 <code>(-20, 40) → (-${half}, 40)</code>。`,
            `畫右側 <strong>Ø40 軸孔</strong>上下線：<code>(${half}, 70) → (18, 70)</code> 與 <code>(${half}, 30) → (18, 30)</code>。`,
            `補畫右牆 <strong>M5 螺孔</strong>於 Y=75 ${extra}（可點「示範這一步」一次看完整螺紋細實線剖面畫法）。`
          ];
        },
        tip: '全剖視圖的威力：因為整刀從正中間剖開，原本藏在內部的 Ø20、Ø40 軸孔與 12 點鐘方向的 M5 螺絲孔全部變成「可見粗實線」，清晰無比！',
        guides: (ctx) => {
          const half = ctx.variantX / 2;
          const ents = [
            { type: 'line', x1: -20, y1: 60, x2: -half, y2: 60 },
            { type: 'line', x1: -20, y1: 40, x2: -half, y2: 40 },
            { type: 'line', x1: half, y1: 70, x2: 18, y2: 70 },
            { type: 'line', x1: half, y1: 30, x2: 18, y2: 30 },
            { type: 'line', x1: half, y1: 77.1, x2: 18, y2: 77.1 },
            { type: 'line', x1: half, y1: 72.9, x2: 18, y2: 72.9 }
          ];
          if (ctx.variantY === 4) {
            ents.push({ type: 'line', x1: half, y1: 27.1, x2: 18, y2: 27.1 });
            ents.push({ type: 'line', x1: half, y1: 22.9, x2: 18, y2: 22.9 });
          }
          return {
            entities: ents,
            targets: [
              { x: -20, y: 60, label: 'Ø20 上 (-20,60)' },
              { x: -20, y: 40, label: 'Ø20 下 (-20,40)' },
              { x: 18, y: 70, label: 'Ø40 上 (18,70)' },
              { x: 18, y: 30, label: 'Ø40 下 (18,30)' }
            ]
          };
        },
        check: (engine, ctx) => {
          const half = ctx.variantX / 2;
          const ok20 = hasLineNear(engine.entities, -20, 60, -half, 60, 'AM_0', 1.2) && hasLineNear(engine.entities, -20, 40, -half, 40, 'AM_0', 1.2);
          const ok40 = hasLineNear(engine.entities, half, 70, 18, 70, 'AM_0', 1.2) && hasLineNear(engine.entities, half, 30, 18, 30, 'AM_0', 1.2);
          if (ok20 && ok40) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: '左右軸孔 Ø20、Ø40 完成！', feedbackText: '下一步用 BHATCH 幫所有被剖切到的金屬實體畫上 45° 剖面線！' };
          }
          return { passed: false };
        },
        autoComplete: (engine, ctx) => {
          const half = ctx.variantX / 2;
          const batch = [
            { type: 'line', layer: 'AM_0', x1: -20, y1: 60, x2: -half, y2: 60 },
            { type: 'line', layer: 'AM_0', x1: -20, y1: 40, x2: -half, y2: 40 },
            { type: 'line', layer: 'AM_0', x1: half, y1: 70, x2: 18, y2: 70 },
            { type: 'line', layer: 'AM_0', x1: half, y1: 30, x2: 18, y2: 30 },
            // 上方 M5 貫穿螺孔 (y=75)
            { type: 'line', layer: 'AM_7', x1: half - 2, y1: 75, x2: 22, y2: 75 },
            { type: 'line', layer: 'AM_0', x1: half, y1: 77.1, x2: 18, y2: 77.1 },
            { type: 'line', layer: 'AM_0', x1: half, y1: 72.9, x2: 18, y2: 72.9 },
            { type: 'line', layer: 'AM_THREAD', x1: half, y1: 77.5, x2: 18, y2: 77.5 },
            { type: 'line', layer: 'AM_THREAD', x1: half, y1: 72.5, x2: 18, y2: 72.5 }
          ];
          if (ctx.variantY === 4) {
            batch.push(
              { type: 'line', layer: 'AM_7', x1: half - 2, y1: 25, x2: 22, y2: 25 },
              { type: 'line', layer: 'AM_0', x1: half, y1: 27.1, x2: 18, y2: 27.1 },
              { type: 'line', layer: 'AM_0', x1: half, y1: 22.9, x2: 18, y2: 22.9 },
              { type: 'line', layer: 'AM_THREAD', x1: half, y1: 27.5, x2: 18, y2: 27.5 },
              { type: 'line', layer: 'AM_THREAD', x1: half, y1: 22.5, x2: 18, y2: 22.5 }
            );
          }
          engine.addEntitiesBatch(batch);
        }
      },
      {
        id: 'lv_s6',
        title: '步驟 6：全剖面線填充 — 避開孔洞與滑槽！(BHATCH)',
        goal: '使用剖面線指令 (BHATCH) 點選 3 處「被切到的金屬實體區域」，切記孔洞與滑槽內部不可畫剖面線！',
        recommendedCmd: 'BHATCH',
        actions: () => [
          '點工具列的 <code>剖面線 (BHATCH)</code>（自動使用 AM_8 細實線圖層）。',
          '分別點擊畫布上 3 個藍色圓點：<strong>左牆上半部</strong>、<strong>右牆上半部</strong>、<strong>底座與下半部實體</strong>。',
          '試著點進中間滑槽或 Ø40 孔看看會觸發什麼防呆提醒！'
        ],
        tip: '原題 2/3 故意沒有畫剖面線，評審表會特別檢查有沒有補畫完整且「沒有畫進孔洞／滑槽裡」！',
        guides: (ctx) => {
          const half = ctx.variantX / 2;
          const leftMidX = (-20 - half) / 2;
          const rightMidX = (half + 18) / 2;
          return {
            entities: [],
            targets: [
              { x: leftMidX, y: 74, label: '點此填左牆上' },
              { x: rightMidX, y: 81, label: '點此填右牆上' },
              { x: 0, y: 10, label: '點此填底座實體' }
            ],
            hatchZones: buildHatchZones(ctx),
            forbiddenHatchZones: buildForbiddenZones(ctx)
          };
        },
        check: (engine, ctx, lastAction) => {
          const ids = new Set(engine.entities.filter(e => e.type === 'hatch' && e.meta).map(e => e.meta.zoneId));
          if (ids.has('left_top') && ids.has('right_top') && ids.has('base_body')) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: '全剖 45° 剖面線全部完成！', feedbackText: '孔洞與滑槽皆乾淨留白，這正是標準 CNS 全剖視圖！' };
          }
          if (lastAction && lastAction.type === 'BHATCH_FORBIDDEN') {
            return {
              passed: false,
              feedbackType: 'warn',
              feedbackTitle: '不能在孔洞或滑槽裡畫剖面線！',
              feedbackText: (lastAction.zone && lastAction.zone.reason) || '請改點擊實心金屬區域（看藍色引導點）。'
            };
          }
          if (ids.size > 0) {
            return { passed: false, feedbackType: 'ok', feedbackTitle: `進度：已填 ${ids.size} / 3 塊剖面區`, feedbackText: '請繼續點擊剩下的藍色實體區域完成全剖面線。' };
          }
          return { passed: false };
        },
        autoComplete: (engine, ctx) => {
          const zones = buildHatchZones(ctx);
          const batch = [];
          for (const z of zones) {
            if (!engine.entities.some(e => e.type === 'hatch' && e.meta && e.meta.zoneId === z.id)) {
              batch.push({ type: 'hatch', layer: 'AM_8', polygon: z.polygon, holes: z.holes, spacing: 3.5, meta: { zoneId: z.id } });
            }
          }
          if (batch.length) engine.addEntitiesBatch(batch);
        }
      },
      {
        id: 'lv_s7',
        title: '步驟 7：標註連動公差尺度 — 解開 ? (+0.07/0)！(AMPOWERDIM)',
        goal: '標註左視圖最核心的三組上方尺寸：總厚 40、滑槽 X (+0.018/0)，以及隨 X 連動變化的 ? (+0.07/0)！',
        recommendedCmd: 'AMPOWERDIM',
        actions: (ctx) => {
          const half = ctx.variantX / 2;
          const qVal = (40 - ctx.variantX) / 2 - 2;
          return [
            `點綠色 <code>增強標註 (AMPOWERDIM)</code>。`,
            '標註總厚 <code>40</code>：點 <code>(-20, 87)</code> → <code>(20, 87)</code> → 往上拉至 Y=102 放置。',
            `標註變更設計 <code>X = ${ctx.variantX}</code>：點 <code>(-${half}, 87)</code> → <code>(${half}, 87)</code> → 拉至 Y=95 放置。`,
            `標註連動厚度 <code>? = ${qVal}</code>：點 <code>(${half}, 87)</code> → <code>(18, 87)</code> → 拉至 Y=95 放置（或點「示範這一步」自動補齊全部上下偏差公差與 Ø20/Ø40/Ø66 標註）。`
          ];
        },
        tip: (ctx) => `最常被扣 8 分的魔王題：? 絕對不是寫問號！必須自己算 ? = (40 - X) ÷ 2 - 2。目前 X=${ctx.variantX}，所以要標成「${(40 - ctx.variantX) / 2 - 2} (+0.07 / 0)」！`,
        guides: (ctx) => {
          const half = ctx.variantX / 2;
          const qVal = (40 - ctx.variantX) / 2 - 2;
          return {
            entities: [
              { type: 'dim_linear', orientation: 'horizontal', x1: -20, y1: 87, x2: 20, y2: 87, dimPos: 102, tx: 0, ty: 102, text: '40' },
              { type: 'dim_linear', orientation: 'horizontal', x1: -half, y1: 87, x2: half, y2: 87, dimPos: 94, tx: 0, ty: 94, text: String(ctx.variantX), tolUp: '+0.018', tolLow: '0' },
              { type: 'dim_linear', orientation: 'horizontal', x1: half, y1: 87, x2: 18, y2: 87, dimPos: 94, tx: (half + 18) / 2, ty: 94, text: String(qVal), tolUp: '+0.07', tolLow: '0' }
            ],
            targets: [
              { x: -20, y: 87, label: '左頂 (-20,87)' },
              { x: -half, y: 87, label: `槽左 (-${half},87)` },
              { x: half, y: 87, label: `槽右 (${half},87)` },
              { x: 18, y: 87, label: '淺槽底線 (18,87)' },
              { x: 20, y: 87, label: '右頂 (20,87)' }
            ]
          };
        },
        check: (engine, ctx) => {
          const qVal = (40 - ctx.variantX) / 2 - 2;
          const has40 = engine.entities.some(e => e.type === 'dim_linear' && e.orientation === 'horizontal' && near(Math.abs(e.x2 - e.x1), 40, 1.2));
          const hasX = engine.entities.some(e => e.type === 'dim_linear' && e.orientation === 'horizontal' && near(Math.abs(e.x2 - e.x1), ctx.variantX, 1.0));
          const hasQ = engine.entities.some(e => e.type === 'dim_linear' && e.orientation === 'horizontal' && near(Math.abs(e.x2 - e.x1), qVal, 1.0));
          if (has40 && hasX && hasQ) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: `三大關鍵尺度（40、X=${ctx.variantX}、?=${qVal}）標註完成！`, feedbackText: '最後一步放上 CNS 表面織構符號 (Ra 0.8 / 3.2 / 12.5) 就大功告成！' };
          }
          return { passed: false };
        },
        autoComplete: (engine, ctx) => {
          const half = ctx.variantX / 2;
          const qVal = (40 - ctx.variantX) / 2 - 2;
          engine.saveSnapshot();
          engine.entities = engine.entities.filter(e => e.type !== 'dim_linear');
          engine.addEntitiesBatch([
            { type: 'dim_linear', layer: 'AM_5', orientation: 'horizontal', x1: -20, y1: 87, x2: 20, y2: 87, dimPos: 102, tx: 0, ty: 102, text: '40' },
            { type: 'dim_linear', layer: 'AM_5', orientation: 'horizontal', x1: -half, y1: 87, x2: half, y2: 87, dimPos: 94, tx: 0, ty: 94, text: String(ctx.variantX), tolUp: '+0.018', tolLow: '0' },
            { type: 'dim_linear', layer: 'AM_5', orientation: 'horizontal', x1: half, y1: 87, x2: 18, y2: 87, dimPos: 94, tx: (half + 18) / 2, ty: 94, text: String(qVal), tolUp: '+0.07', tolLow: '0' },
            { type: 'dim_linear', layer: 'AM_5', orientation: 'horizontal', x1: 18, y1: 83, x2: 20, y2: 83, dimPos: 89, tx: 26, ty: 89, text: '(2)' },
            { type: 'dim_linear', layer: 'AM_5', orientation: 'vertical', x1: -20, y1: 87, x2: -half, y2: 21, dimPos: -46, tx: -46, ty: 54, text: '66', tolUp: '+0.030', tolLow: '0' },
            { type: 'dim_linear', layer: 'AM_5', orientation: 'vertical', x1: -20, y1: 60, x2: -20, y2: 40, dimPos: -32, tx: -32, ty: 50, text: 'Ø20', tolUp: '+0.021', tolLow: '0' },
            { type: 'dim_linear', layer: 'AM_5', orientation: 'vertical', x1: 18, y1: 70, x2: 18, y2: 30, dimPos: 34, tx: 34, ty: 50, text: 'Ø40', tolUp: '+0.025', tolLow: '0' },
            { type: 'dim_linear', layer: 'AM_5', orientation: 'vertical', x1: 20, y1: 83, x2: 20, y2: 17, dimPos: 48, tx: 48, ty: 50, text: 'Ø66' }
          ], true);
        }
      },
      {
        id: 'lv_s8',
        title: '步驟 8：標註表面織構符號 Ra 0.8 / Ra 3.2 / Ra 12.5 (AMSURFSYM)',
        goal: '依原題 2/3 左視圖要求，使用 Mechanical 表面織構工具 (AMSURFSYM) 標上各加工面的粗糙度要求。',
        recommendedCmd: 'AMSURFSYM',
        actions: () => [
          '點黃色 <code>表面織構 (AMSURFSYM)</code>（預設為 <code>Ra 0.8</code>）。',
          '點擊 <strong>Ø20 軸孔壁 (-15, 40)</strong> 與 <strong>Ø40 軸孔壁 (12, 30)</strong> 放上 <code>Ra 0.8</code>。',
          '於指令列輸入 <code>3.2</code> 按 Enter 切換為 <code>Ra 3.2</code>，點擊右側 Ø66 淺槽底面 <code>(18, 78)</code>。'
        ],
        tip: '加工面越精密，Ra 數值越小！滑槽與 Ø20/Ø40 軸孔都有精密滑動配合，所以要求 Ra 0.8；外蓋貼合面為 Ra 3.2；一般底面台階則為 Ra 12.5。',
        guides: () => ({
          entities: [
            { type: 'surf', x: -15, y: 40, ra: 'Ra 0.8' },
            { type: 'surf', x: 12, y: 30, ra: 'Ra 0.8' },
            { type: 'surf', x: 18, y: 78, ra: 'Ra 3.2' }
          ],
          targets: [
            { x: -15, y: 40, label: 'Ra 0.8 (Ø20孔)' },
            { x: 12, y: 30, label: 'Ra 0.8 (Ø40孔)' },
            { x: 18, y: 78, label: 'Ra 3.2 (淺槽底)' }
          ]
        }),
        check: (engine) => {
          const surfs = engine.entities.filter(e => e.type === 'surf');
          const has08 = surfs.filter(s => s.ra === 'Ra 0.8').length >= 2;
          const has32 = surfs.some(s => s.ra === 'Ra 3.2');
          if (has08 && has32) {
            return { passed: true, feedbackType: 'ok', feedbackTitle: '表面織構符號全數就位！', feedbackText: '請按「下一步」查看左側視圖全剖總檢核！' };
          }
          if (surfs.length > 0) {
            return { passed: false, feedbackType: 'ok', feedbackTitle: `已放置 ${surfs.length} 個表面織構符號`, feedbackText: '需至少包含 2 處 Ra 0.8（軸孔面）與 1 處 Ra 3.2（右側淺槽底面）。' };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.saveSnapshot();
          engine.entities = engine.entities.filter(e => e.type !== 'surf');
          engine.addEntitiesBatch([
            { type: 'surf', layer: 'AM_5', x: -15, y: 40, leaderX: -36, leaderY: 36, align: 'left', ra: 'Ra 0.8' },
            { type: 'surf', layer: 'AM_5', x: 0, y: 21, leaderX: -36, leaderY: 18, align: 'left', ra: 'Ra 0.8' },
            { type: 'surf', layer: 'AM_5', x: 12, y: 30, leaderX: 28, leaderY: 22, ra: 'Ra 0.8' },
            { type: 'surf', layer: 'AM_5', x: 18, y: 78, leaderX: 30, leaderY: 84, ra: 'Ra 3.2' },
            { type: 'surf', layer: 'AM_5', x: 25, y: 15, leaderX: 34, leaderY: 10, ra: 'Ra 12.5' }
          ], true);
        }
      },
      {
        id: 'lv_s9',
        title: '步驟 9：恭喜通關！零件 1 左側視圖（全剖）完成',
        goal: '你已完整掌握全剖面線、X/? 連動公差與 CNS 表面織構標註！',
        recommendedCmd: null,
        actions: (ctx) => {
          const qVal = (40 - ctx.variantX) / 2 - 2;
          return [
            `✅ <strong>變更設計 X = ${ctx.variantX} mm</strong> → 連動厚度 <code>? = ${qVal} (+0.07/0)</code> 檢核通過。`,
            `✅ <strong>變更設計 Y = ${ctx.variantY} 個</strong> → 剖面螺孔位置已正確呈現。`,
            '✅ 全剖 45° 剖面線（AM_8）已避開滑槽、Ø20、Ø40 與 M5 孔洞。',
            '🚀 <strong>下一步挑戰</strong>：點上方選單切換到 <strong>「單元 3：20800-113301-1 零件 1 前視圖」</strong>，補齊零件 1 最後一張視圖！'
          ];
        },
        tip: '你可以現在把上方 X 從 12 切成 16，或把 Y 從 3 個切成 4 個，觀察全剖視圖中滑槽寬度、? 厚度與下方 M5 孔的真實變化！',
        guides: () => ({ entities: [], targets: [] }),
        check: () => ({
          passed: true,
          feedbackType: 'ok',
          feedbackTitle: '🏆 20800-113301-1 左側視圖（全剖）檢核通過！',
          feedbackText: '點右下角按鈕可直接進入「單元 3：零件 1 前視圖實戰」！'
        }),
        autoComplete: () => {}
      }
    ]
  };

  global.Lesson113301Left = Lesson113301Left;
})(window);
