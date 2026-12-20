// js/lessons/lesson-0-basics.js
// 單元 0：高一零基礎熱身（點、直線、物件鎖點、中心線、圓、偏移與圓角）

(function (global) {
  'use strict';

  const { dist } = global.CadMath;

  function near(a, b, tol = 1.2) {
    return Math.abs(a - b) <= tol;
  }

  function hasSegment(entities, x1, y1, x2, y2, layer, tol = 1.5) {
    return entities.some(e => {
      if (e.type !== 'line') return false;
      if (layer && e.layer !== layer) return false;
      const d1 = dist({ x: e.x1, y: e.y1 }, { x: x1, y: y1 }) <= tol && dist({ x: e.x2, y: e.y2 }, { x: x2, y: y2 }) <= tol;
      const d2 = dist({ x: e.x1, y: e.y1 }, { x: x2, y: y2 }) <= tol && dist({ x: e.x2, y: e.y2 }, { x: x1, y: y1 }) <= tol;
      return d1 || d2;
    });
  }

  const Lesson0 = {
    id: 'lesson-0',
    title: '單元 0：高一零基礎熱身',
    badge: '零基礎熱身',
    showVariant: false,
    initialBounds: { minX: -20, maxX: 125, minY: -25, maxY: 85 },
    rubric: null,
    steps: [
      {
        id: 'b1',
        title: '第一步：畫出第一條精準直線 (LINE)',
        goal: '學會用指令列啟動直線，並搭配「正交 F8」畫出一條長 100 mm 的水平基準線。',
        recommendedCmd: 'LINE',
        actions: () => [
          '點上方工具列的 <code>直線 (L)</code>，或在下方指令列輸入 <code>L</code> 按 Enter。',
          '點一下畫布上的藍圈起點 <code>(0, 0)</code>（或在指令列打 <code>0,0</code> 按 Enter）。',
          '把滑鼠往右拉，直接輸入 <code>100</code> 按 Enter（或點右邊藍圈 <code>(100, 0)</code>），畫完按 <code>ESC</code> 結束。'
        ],
        tip: '在 AutoCAD 裡畫水平或垂直線，一定要打開右下角的「正交 F8」，往想要的方向指一下再打數字，就能畫出絕對筆直又精準的線！',
        guides: () => ({
          entities: [{ type: 'line', x1: 0, y1: 0, x2: 100, y2: 0 }],
          targets: [
            { x: 0, y: 0, label: '起點 (0,0)' },
            { x: 100, y: 0, label: '終點 (100,0)' }
          ]
        }),
        check: (engine, ctx, lastAction) => {
          if (hasSegment(engine.entities, 0, 0, 100, 0, 'AM_0', 1.5)) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: '太棒了！第一條基準線完成',
              feedbackText: '你已經學會 AutoCAD 最核心的動作：啟動指令 → 指定起點 → 給方向與長度！請按「下一步」。'
            };
          }
          if (lastAction && lastAction.type === 'LINE') {
            if (!near(lastAction.entity.y1, lastAction.entity.y2, 1)) {
              return {
                passed: false,
                feedbackType: 'warn',
                feedbackTitle: '線條有點歪喔！',
                feedbackText: '請確認右下角「正交 F8」是亮起的，按復原 (U) 後再往正右方輸入 100。'
              };
            }
            if (!near(lastAction.length, 100, 1.5)) {
              return {
                passed: false,
                feedbackType: 'warn',
                feedbackTitle: `目前長度是 ${lastAction.length} mm`,
                feedbackText: '這一步要畫長 100 mm 的線。可按復原 (U)，起點點在 (0,0)，往右打 100 按 Enter。'
              };
            }
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          if (!hasSegment(engine.entities, 0, 0, 100, 0, 'AM_0', 1.5)) {
            engine.addEntity({ type: 'line', layer: 'AM_0', x1: 0, y1: 0, x2: 100, y2: 0 });
          }
        }
      },
      {
        id: 'b2',
        title: '第二步：體驗「物件鎖點」抓端點',
        goal: '學會看綠色方框「端點」磁吸標記，從右端點 (100, 0) 精準往上畫一條 60 mm 的垂直線。',
        recommendedCmd: 'LINE',
        actions: () => [
          '點 <code>直線 (L)</code>（如果剛才還在直線模式中可直接繼續）。',
          '把滑鼠移近剛才線段的右端點 <code>(100, 0)</code>，看到<strong>綠色小方框「端點」</strong>亮起再點下去！',
          '滑鼠往上移，輸入 <code>60</code> 按 Enter（或點上方藍圈 <code>(100, 60)</code>），畫完按 <code>ESC</code>。'
        ],
        tip: '「物件鎖點 (F3)」是電腦製圖最關鍵的功能！千萬不要用肉眼對齊，一定要等綠色鎖點符號出現才點，線條才能真正接在一起（後面倒圓角才不會失敗）。',
        guides: () => ({
          entities: [{ type: 'line', x1: 100, y1: 0, x2: 100, y2: 60 }],
          targets: [
            { x: 100, y: 0, label: '鎖定右端點 (100,0)' },
            { x: 100, y: 60, label: '終點 (100,60)' }
          ]
        }),
        check: (engine) => {
          if (hasSegment(engine.entities, 100, 0, 100, 60, 'AM_0', 1.5)) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: '完美接上端點！',
              feedbackText: '這兩條線在 (100, 0) 已經精準相接，沒有任何縫隙。請按「下一步」。'
            };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          if (!hasSegment(engine.entities, 100, 0, 100, 60, 'AM_0', 1.5)) {
            engine.addEntity({ type: 'line', layer: 'AM_0', x1: 100, y1: 0, x2: 100, y2: 60 });
          }
        }
      },
      {
        id: 'b3',
        title: '第三步：認識 Mechanical 中心線 (AMCENTLINE)',
        goal: '體驗 AutoCAD Mechanical 最方便的功能：按中心線指令會自動幫你切換到 AM_7 紅色點劃線圖層！',
        recommendedCmd: 'AMCENTLINE',
        actions: () => [
          '點上方工具列的紅色 <code>中心線 (AMCENTLINE)</code>。',
          '從左方 <code>(0, 30)</code> 點到右方 <code>(110, 30)</code>，畫出一條水平中心線。'
        ],
        tip: '傳統純 AutoCAD 要手動切換圖層才能畫中心線；在 AutoCAD Mechanical 裡，只要用 AMCENTLINE，系統就會自動把線放到 AM_7（中心線圖層）並套用正確點劃線型！',
        guides: () => ({
          entities: [{ type: 'line', x1: 0, y1: 30, x2: 110, y2: 30 }],
          targets: [
            { x: 0, y: 30, label: '中心線起點 (0,30)' },
            { x: 110, y: 30, label: '終點 (110,30)' }
          ]
        }),
        check: (engine, ctx, lastAction) => {
          const ok = engine.entities.some(e =>
            e.type === 'line' && e.layer === 'AM_7' &&
            near(e.y1, 30, 1.5) && near(e.y2, 30, 1.5) &&
            Math.abs(e.x2 - e.x1) >= 80
          );
          if (ok) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: '中心線圖層 AM_7 自動套用成功！',
              feedbackText: '畫機械圖時，永遠都是「中心線先行」，後面定位圓孔和偏移都靠它。'
            };
          }
          if (lastAction && lastAction.type === 'LINE') {
            return {
              passed: false,
              feedbackType: 'warn',
              feedbackTitle: '你用的是普通直線 (L) 喔！',
              feedbackText: '這一步要練習 Mechanical 專用的「中心線 (AMCENTLINE)」，請按復原 (U) 後改點紅色中心線按鈕。'
            };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntity({ type: 'line', layer: 'AM_7', x1: 0, y1: 30, x2: 110, y2: 30 });
        }
      },
      {
        id: 'b4',
        title: '第四步：畫圓 (CIRCLE) 與「直徑 vs 半徑」觀念',
        goal: '在中心線與垂直線的交點 (100, 30) 畫一個「直徑 Ø20（半徑 10）」的圓。',
        recommendedCmd: 'CIRCLE',
        actions: () => [
          '點工具列的 <code>圓 (C)</code>。',
          '把滑鼠移到中心線與右邊垂直線交叉處 <code>(100, 30)</code>，看到綠色 <strong>× 交點</strong>鎖點出現後點一下當圓心。',
          '在指令列輸入半徑 <code>10</code> 按 Enter（或先打 <code>D</code> 切直徑再打 <code>20</code>）。'
        ],
        tip: '新手最常犯的錯：題目標 Ø20（直徑 20），卻在預設的「半徑模式」直接打 20，結果圓大了一倍！記住：看到 Ø 就要除以 2 輸入半徑，或者先打 D 再輸直徑。',
        guides: () => ({
          entities: [{ type: 'circle', cx: 100, cy: 30, r: 10 }],
          targets: [{ x: 100, y: 30, label: '交點圓心 (100,30)' }]
        }),
        check: (engine, ctx, lastAction) => {
          const ok = engine.entities.some(e =>
            e.type === 'circle' &&
            dist({ x: e.cx, y: e.cy }, { x: 100, y: 30 }) <= 1.5 &&
            near(e.r, 10, 0.8)
          );
          if (ok) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: '精準畫出 Ø20 (R10) 圓！',
              feedbackText: '你已經掌握「交點鎖點」與「半徑／直徑」的差別了！'
            };
          }
          if (lastAction && lastAction.type === 'CIRCLE' && near(lastAction.radius, 20, 1)) {
            return {
              passed: false,
              feedbackType: 'warn',
              feedbackTitle: '抓到經典陷阱！半徑打成直徑了',
              feedbackText: '你剛畫了半徑 20（直徑會變成 Ø40）！Ø20 的半徑是 10。請按「復原 (U)」，重新輸入半徑 10。'
            };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          engine.addEntity({ type: 'circle', layer: 'AM_0', cx: 100, cy: 30, r: 10 });
        }
      },
      {
        id: 'b5',
        title: '第五步：偏移 (OFFSET) ＋ 圓角 (FILLET) 畢業測驗',
        goal: '練習最常用的兩個修改指令：將底部水平線往上偏移 15 mm，並把右下角 (100, 0) 倒成 R10 圓角。',
        recommendedCmd: 'FILLET',
        actions: () => [
          '先點 <code>圓角 (F)</code> → 在指令列打 <code>R</code> 按 Enter → 打 <code>10</code> 按 Enter 設定半徑 R10。',
          '依序點選底部的水平線與右邊的垂直線，觀察右下角自動變成平滑的 R10 圓弧！',
          '接著點 <code>偏移 (O)</code> → 輸入 <code>15</code> 按 Enter → 點選底部水平線 → 在線的上方點一下。'
        ],
        tip: '在機械檢定考題裡，「偏移 O」和「圓角 F」幾乎每張圖都會用到十幾次！學會這兩招，你已經具備畫 20800-113301-1 正式考題的基礎功力。',
        guides: () => ({
          entities: [
            { type: 'arc', cx: 90, cy: 10, r: 10, startAngle: Math.PI * 1.5, endAngle: Math.PI * 2 },
            { type: 'line', x1: 0, y1: 15, x2: 90, y2: 15 }
          ],
          targets: [{ x: 100, y: 0, label: '先對右下角倒 R10 圓角' }]
        }),
        check: (engine) => {
          const hasArc = engine.entities.some(e =>
            e.type === 'arc' && near(e.r, 10, 0.8) && dist({ x: e.cx, y: e.cy }, { x: 90, y: 10 }) <= 1.5
          );
          const hasOff = engine.entities.some(e =>
            e.type === 'line' && near(e.y1, 15, 1.2) && near(e.y2, 15, 1.2) && Math.abs(e.x2 - e.x1) >= 60
          );
          if (hasArc && hasOff) {
            return {
              passed: true,
              feedbackType: 'ok',
              feedbackTitle: '恭喜完成零基礎熱身！',
              feedbackText: '所有基礎指令都過關了！點上方「下一步」或單元選單切到「單元 1：20800-113301-1 零件 1 俯視圖實戰」開始挑戰丙級真題！'
            };
          }
          if (hasArc && !hasOff) {
            return {
              passed: false,
              feedbackType: 'ok',
              feedbackTitle: 'R10 圓角完成！剩最後一步偏移',
              feedbackText: '請點「偏移 (O)」→ 輸入 15 Enter → 點底部水平線 → 再往線的上方點一下。'
            };
          }
          if (!hasArc && hasOff) {
            return {
              passed: false,
              feedbackType: 'ok',
              feedbackTitle: '偏移 15 mm 完成！還差右下角 R10 圓角',
              feedbackText: '請點「圓角 (F)」→ 輸入 R Enter → 10 Enter → 依序點底部水平線與右邊垂直線。'
            };
          }
          return { passed: false };
        },
        autoComplete: (engine) => {
          // 補齊右下角 R10 圓角與 y=15 偏移線
          const h = engine.entities.find(e => e.type === 'line' && near(e.y1, 0, 1) && near(e.y2, 0, 1));
          const v = engine.entities.find(e => e.type === 'line' && near(e.x1, 100, 1) && near(e.x2, 100, 1));
          const hasArc = engine.entities.some(e => e.type === 'arc' && near(e.r, 10, 0.8));
          if (!hasArc && h && v) {
            engine.saveSnapshot();
            if (h.x2 > h.x1) h.x2 = 90; else h.x1 = 90;
            if (v.y1 < v.y2) v.y1 = 10; else v.y2 = 10;
            engine.addEntity({ type: 'arc', layer: 'AM_0', cx: 90, cy: 10, r: 10, startAngle: Math.PI * 1.5, endAngle: Math.PI * 2 }, true);
          }
          const hasOff = engine.entities.some(e => e.type === 'line' && near(e.y1, 15, 1) && near(e.y2, 15, 1));
          if (!hasOff) {
            engine.addEntity({ type: 'line', layer: 'AM_0', x1: 0, y1: 15, x2: 90, y2: 15 });
          }
        }
      }
    ]
  };

  global.Lesson0 = Lesson0;
})(window);
