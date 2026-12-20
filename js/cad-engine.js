// js/cad-engine.js
// 核心 2D CAD 幾何引擎：1:1 毫米世界座標、圖層管理、物件鎖點 (OSNAP)、格線、平移縮放、幽靈引導渲染

(function (global) {
  'use strict';

  const LAYERS = {
    AM_0: { name: 'AM_0 / 0 (粗實線 0.50)', color: '#f1f5f9', width: 2.0, dash: [] },
    AM_3: { name: 'AM_3 / hid (隱藏線 0.35)', color: '#38bdf8', width: 1.25, dash: [6, 4] },
    AM_5: { name: 'AM_5 / dim (標註細線 0.18)', color: '#4ade80', width: 1.1, dash: [] },
    AM_7: { name: 'AM_7 / cen (中心線 0.18)', color: '#f87171', width: 1.1, dash: [14, 4, 3, 4] },
    AM_8: { name: 'AM_8 / hat (剖面線 0.18)', color: '#94a3b8', width: 0.9, dash: [] },
    AM_THREAD: { name: 'AM_5 (螺紋細實線)', color: '#fbbf24', width: 1.0, dash: [] },
    BOD: { name: 'bod (A3 圖框 0.70 藍)', color: '#3b82f6', width: 2.6, dash: [] },
    CH: { name: 'ch (中文字 0.25 紅)', color: '#f87171', width: 1.3, dash: [] },
    CHAIN: { name: 'chain (假想線 0.18 黃)', color: '#fde047', width: 1.1, dash: [12, 4, 2, 4, 2, 4] },
    CEN_Y: { name: 'cen (中心線 0.18 黃)', color: '#fde047', width: 1.1, dash: [14, 4, 3, 4] },
    HID_M: { name: 'hid (虛線 0.35 洋紅)', color: '#e879f9', width: 1.5, dash: [6, 3] },
    PAPER: { name: 'A3 紙張範圍 (420×297)', color: 'rgba(148, 163, 184, 0.35)', width: 1.0, dash: [4, 4] },
    GHOST: { name: '引導預覽', color: 'rgba(56, 189, 248, 0.55)', width: 1.8, dash: [6, 4] }
  };

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  function pointToSegmentDist(p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    if (len2 < 1e-9) return dist(p, a);
    let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }

  function segmentIntersection(a1, a2, b1, b2) {
    const x1 = a1.x, y1 = a1.y, x2 = a2.x, y2 = a2.y;
    const x3 = b1.x, y3 = b1.y, x4 = b2.x, y4 = b2.y;
    const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(denom) < 1e-9) return null;
    const px = ((x1 * y2 - y1 * x2) * (x3 - x4) - (x1 - x2) * (x3 * y4 - y3 * x4)) / denom;
    const py = ((x1 * y2 - y1 * x2) * (y3 - y4) - (y1 - y2) * (x3 * y4 - y3 * x4)) / denom;
    const eps = 1e-4;
    if (
      px >= Math.min(x1, x2) - eps && px <= Math.max(x1, x2) + eps &&
      py >= Math.min(y1, y2) - eps && py <= Math.max(y1, y2) + eps &&
      px >= Math.min(x3, x4) - eps && px <= Math.max(x3, x4) + eps &&
      py >= Math.min(y3, y4) - eps && py <= Math.max(y3, y4) + eps
    ) {
      return { x: round2(px), y: round2(py) };
    }
    return null;
  }

  class CadEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');

      // 視角參數：世界座標 (0,0) 在畫布中心，Y 軸朝上（標準數學/CAD 座標系）
      this.scale = 4.5; // px per mm
      this.offsetX = 0;
      this.offsetY = 0;

      // 圖元與復原堆疊
      this.entities = [];
      this.undoStack = [];
      this.nextId = 1;

      // 狀態設定
      this.currentLayer = 'AM_0';
      this.showGrid = true;
      this.ortho = true;
      this.osnapEnabled = true;

      // 游標與鎖點狀態
      this.mouseScreen = { x: 0, y: 0 };
      this.mouseWorld = { x: 0, y: 0 };
      this.mouseInside = false;
      this.activeSnap = null; // { x, y, type: 'endpoint'|'midpoint'|'center'|'intersection'|'target', label }

      // 即時預覽（目前正在畫的橡皮筋線條）
      this.previewEntities = [];
      // 關卡幽靈引導圖元與目標點提示
      this.guideEntities = [];
      this.guideTargets = []; // [{ x, y, label }]
      this.hatchZones = []; // 供 BHATCH 點選內部偵測的封閉剖面區 [{ id, polygon, holes, label }]
      this.forbiddenHatchZones = []; // 孔洞/滑槽區（點到提示不可填剖面線）
      this.showGuides = true;

      // 動態提示文字（跟隨十字游標）
      this.cursorHint = '';

      // 互動平移狀態
      this.isPanning = false;
      this.panStart = { x: 0, y: 0 };
      this.panOrigin = { x: 0, y: 0 };

      // 回呼
      this.onChange = null;
      this.onCursorMove = null;

      this._resizeObserver = new ResizeObserver(() => this.resize());
      this._resizeObserver.observe(canvas.parentElement);
      this.resize();
      this._bindViewportEvents();
    }

    resize() {
      const parent = this.canvas.parentElement;
      const dpr = window.devicePixelRatio || 1;
      const w = parent.clientWidth || 800;
      const h = parent.clientHeight || 500;
      this.width = w;
      this.height = h;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.render();
    }

    worldToScreen(wx, wy) {
      return {
        x: this.width / 2 + this.offsetX + wx * this.scale,
        y: this.height / 2 + this.offsetY - wy * this.scale
      };
    }

    screenToWorld(sx, sy) {
      return {
        x: (sx - this.width / 2 - this.offsetX) / this.scale,
        y: -(sy - this.height / 2 - this.offsetY) / this.scale
      };
    }

    fitView(bounds) {
      // bounds: { minX, maxX, minY, maxY }
      const b = bounds || this.computeBounds();
      if (!b) {
        this.scale = 4.2;
        this.offsetX = 0;
        this.offsetY = 0;
        this.render();
        return;
      }
      const bw = Math.max(40, b.maxX - b.minX);
      const bh = Math.max(40, b.maxY - b.minY);
      const pad = 0.72;
      const sx = (this.width * pad) / bw;
      const sy = (this.height * pad) / bh;
      this.scale = Math.max(1.2, Math.min(18, Math.min(sx, sy)));
      const cx = (b.minX + b.maxX) / 2;
      const cy = (b.minY + b.maxY) / 2;
      this.offsetX = -cx * this.scale;
      this.offsetY = cy * this.scale;
      this.render();
    }

    computeBounds() {
      const all = [...this.entities, ...this.guideEntities];
      if (all.length === 0) return null;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      const expand = (x, y) => {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      };
      for (const e of all) {
        if (e.type === 'line') {
          expand(e.x1, e.y1); expand(e.x2, e.y2);
        } else if (e.type === 'circle' || e.type === 'arc') {
          expand(e.cx - e.r, e.cy - e.r); expand(e.cx + e.r, e.cy + e.r);
        } else if (e.type === 'dim_linear') {
          expand(e.x1, e.y1); expand(e.x2, e.y2); expand(e.tx, e.ty);
        } else if (e.type === 'dim_radius' || e.type === 'dim_diameter') {
          expand(e.cx, e.cy); expand(e.tx, e.ty);
        } else if (e.type === 'surf') {
          expand(e.x, e.y);
          if (e.leaderX != null) expand(e.leaderX, e.leaderY);
        } else if (e.type === 'hatch' && Array.isArray(e.polygon)) {
          for (const pt of e.polygon) expand(pt[0], pt[1]);
        } else if (e.type === 'text') {
          expand(e.x, e.y);
        }
      }
      if (!isFinite(minX)) return null;
      return { minX: minX - 15, maxX: maxX + 15, minY: minY - 15, maxY: maxY + 15 };
    }

    saveSnapshot() {
      this.undoStack.push(JSON.parse(JSON.stringify(this.entities)));
      if (this.undoStack.length > 60) this.undoStack.shift();
    }

    undo() {
      if (this.undoStack.length === 0) return false;
      this.entities = this.undoStack.pop();
      this.render();
      if (this.onChange) this.onChange();
      return true;
    }

    clear() {
      this.saveSnapshot();
      this.entities = [];
      this.previewEntities = [];
      this.render();
      if (this.onChange) this.onChange();
    }

    addEntity(entity, skipSnapshot) {
      if (!skipSnapshot) this.saveSnapshot();
      const item = Object.assign({ id: this.nextId++, layer: this.currentLayer }, entity);
      this.entities.push(item);
      this.render();
      if (this.onChange) this.onChange();
      return item;
    }

    addEntitiesBatch(list, skipSnapshot) {
      if (!skipSnapshot) this.saveSnapshot();
      const created = [];
      for (const e of list) {
        const item = Object.assign({ id: this.nextId++, layer: this.currentLayer }, e);
        this.entities.push(item);
        created.push(item);
      }
      this.render();
      if (this.onChange) this.onChange();
      return created;
    }

    findEntityNear(worldPt, tolMm, filterFn) {
      const tol = tolMm || Math.max(3, 12 / this.scale);
      let best = null;
      let bestD = tol;
      for (const e of this.entities) {
        if (filterFn && !filterFn(e)) continue;
        let d = Infinity;
        if (e.type === 'line') {
          d = pointToSegmentDist(worldPt, { x: e.x1, y: e.y1 }, { x: e.x2, y: e.y2 });
        } else if (e.type === 'circle') {
          d = Math.abs(dist(worldPt, { x: e.cx, y: e.cy }) - e.r);
        } else if (e.type === 'arc') {
          const ang = Math.atan2(worldPt.y - e.cy, worldPt.x - e.cx);
          if (this._angleInArc(ang, e.startAngle, e.endAngle)) {
            d = Math.abs(dist(worldPt, { x: e.cx, y: e.cy }) - e.r);
          }
        }
        if (d < bestD) {
          bestD = d;
          best = e;
        }
      }
      return best;
    }

    _angleInArc(ang, start, end) {
      const norm = a => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const a = norm(ang), s = norm(start), e = norm(end);
      if (s <= e) return a >= s - 0.05 && a <= e + 0.05;
      return a >= s - 0.05 || a <= e + 0.05;
    }

    // 計算所有候選物件鎖點 (OSNAP)
    findSnapPoint(worldPt) {
      const candidates = [];
      const snapRadiusWorld = 16 / this.scale;

      if (this.osnapEnabled) {
        const lines = this.entities.filter(e => e.type === 'line');
        for (const e of this.entities) {
          if (e.type === 'line') {
            candidates.push({ x: e.x1, y: e.y1, type: 'endpoint', label: '端點', priority: 1 });
            candidates.push({ x: e.x2, y: e.y2, type: 'endpoint', label: '端點', priority: 1 });
            candidates.push({
              x: round2((e.x1 + e.x2) / 2),
              y: round2((e.y1 + e.y2) / 2),
              type: 'midpoint',
              label: '中點',
              priority: 2
            });
          } else if (e.type === 'circle' || e.type === 'arc') {
            candidates.push({ x: e.cx, y: e.cy, type: 'center', label: '圓心', priority: 1 });
            if (e.type === 'arc') {
              candidates.push({
                x: round2(e.cx + e.r * Math.cos(e.startAngle)),
                y: round2(e.cy + e.r * Math.sin(e.startAngle)),
                type: 'endpoint',
                label: '端點',
                priority: 1
              });
              candidates.push({
                x: round2(e.cx + e.r * Math.cos(e.endAngle)),
                y: round2(e.cy + e.r * Math.sin(e.endAngle)),
                type: 'endpoint',
                label: '端點',
                priority: 1
              });
            }
          }
        }
        // 線段交點
        for (let i = 0; i < lines.length; i++) {
          for (let j = i + 1; j < lines.length; j++) {
            const p = segmentIntersection(
              { x: lines[i].x1, y: lines[i].y1 },
              { x: lines[i].x2, y: lines[i].y2 },
              { x: lines[j].x1, y: lines[j].y1 },
              { x: lines[j].x2, y: lines[j].y2 }
            );
            if (p) {
              candidates.push({ x: p.x, y: p.y, type: 'intersection', label: '交點', priority: 1 });
            }
          }
        }
      }

      // Lv.1 手把手模式下的目標引導點也可磁吸，協助零基礎學生點擊精準座標
      if (this.showGuides && this.guideTargets.length > 0) {
        for (const t of this.guideTargets) {
          candidates.push({
            x: t.x,
            y: t.y,
            type: t.snapType || 'target',
            label: t.snapLabel || '引導目標點',
            priority: 3
          });
        }
      }

      // 原點 (0,0) 在空畫布時也提供微磁吸，方便零基礎第一步對齊
      if (this.osnapEnabled) {
        candidates.push({ x: 0, y: 0, type: 'origin', label: '原點 (0,0)', priority: 4 });
      }

      let best = null;
      let bestScore = Infinity;
      for (const c of candidates) {
        const d = dist(worldPt, c);
        if (d <= snapRadiusWorld) {
          const score = d + c.priority * (2 / this.scale);
          if (score < bestScore) {
            bestScore = score;
            best = c;
          }
        }
      }
      return best;
    }

    // 結合鎖點與正交模式取得最終世界座標
    resolvePoint(rawWorld, anchorPt) {
      const snap = this.findSnapPoint(rawWorld);
      this.activeSnap = snap;
      if (snap) {
        return { x: round2(snap.x), y: round2(snap.y), snapped: snap };
      }
      let x = rawWorld.x;
      let y = rawWorld.y;
      if (this.ortho && anchorPt) {
        if (Math.abs(x - anchorPt.x) >= Math.abs(y - anchorPt.y)) {
          y = anchorPt.y;
        } else {
          x = anchorPt.x;
        }
      }
      // 格線開啟時微幅四捨五入至整數 mm，避免高一新手歪 0.03mm
      if (this.showGrid) {
        x = Math.round(x);
        y = Math.round(y);
      } else {
        x = round2(x);
        y = round2(y);
      }
      return { x, y, snapped: null };
    }

    _bindViewportEvents() {
      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const before = this.screenToWorld(sx, sy);
        const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
        this.scale = Math.max(0.8, Math.min(30, this.scale * factor));
        const after = this.screenToWorld(sx, sy);
        this.offsetX += (after.x - before.x) * this.scale;
        this.offsetY -= (after.y - before.y) * this.scale;
        this.render();
      }, { passive: false });

      this.canvas.addEventListener('mousedown', (e) => {
        if (e.button === 1 || (e.button === 0 && e.altKey)) {
          e.preventDefault();
          this.isPanning = true;
          this.panStart = { x: e.clientX, y: e.clientY };
          this.panOrigin = { x: this.offsetX, y: this.offsetY };
        }
      });

      window.addEventListener('mousemove', (e) => {
        if (this.isPanning) {
          this.offsetX = this.panOrigin.x + (e.clientX - this.panStart.x);
          this.offsetY = this.panOrigin.y + (e.clientY - this.panStart.y);
          this.render();
        }
      });

      window.addEventListener('mouseup', () => {
        this.isPanning = false;
      });

      this.canvas.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.mouseScreen = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        this.mouseWorld = this.screenToWorld(this.mouseScreen.x, this.mouseScreen.y);
        this.mouseInside = true;
        if (this.onCursorMove) this.onCursorMove(this.mouseWorld);
        this.render();
      });

      this.canvas.addEventListener('mouseleave', () => {
        this.mouseInside = false;
        this.activeSnap = null;
        this.render();
      });

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;

      // 背景
      ctx.fillStyle = '#181c22';
      ctx.fillRect(0, 0, w, h);

      if (this.showGrid) this._drawGrid(ctx);
      this._drawAxes(ctx);

      // 幽靈引導圖元（Lv.1 模式）
      if (this.showGuides && this.guideEntities.length > 0) {
        ctx.save();
        for (const g of this.guideEntities) {
          this._drawEntity(ctx, g, true);
        }
        ctx.restore();
      }

      // 實際圖元
      for (const e of this.entities) {
        this._drawEntity(ctx, e, false);
      }

      // 指令即時預覽
      if (this.previewEntities.length > 0) {
        ctx.save();
        for (const p of this.previewEntities) {
          this._drawEntity(ctx, p, false, true);
        }
        ctx.restore();
      }

      // 關卡目標點擊圓點（脈衝提示）
      if (this.showGuides && this.guideTargets.length > 0) {
        this._drawGuideTargets(ctx);
      }

      // 物件鎖點綠色標記
      if (this.activeSnap) {
        this._drawSnapMarker(ctx, this.activeSnap);
      }

      // 十字游標與動態提示
      if (this.mouseInside && !this.isPanning) {
        this._drawCrosshair(ctx);
      }

      // 左下角 UCS 座標軸
      this._drawUcsIcon(ctx);
    }

    _drawGrid(ctx) {
      const minorMm = this.scale < 2.2 ? 20 : 10;
      const majorMm = 50;
      const topLeft = this.screenToWorld(0, 0);
      const botRight = this.screenToWorld(this.width, this.height);
      const startX = Math.floor(topLeft.x / minorMm) * minorMm;
      const endX = Math.ceil(botRight.x / minorMm) * minorMm;
      const startY = Math.floor(botRight.y / minorMm) * minorMm;
      const endY = Math.ceil(topLeft.y / minorMm) * minorMm;

      ctx.save();
      ctx.lineWidth = 1;
      for (let x = startX; x <= endX; x += minorMm) {
        const s = this.worldToScreen(x, 0);
        const isMajor = Math.abs(x % majorMm) < 1e-6;
        ctx.strokeStyle = isMajor ? 'rgba(148, 163, 184, 0.16)' : 'rgba(148, 163, 184, 0.06)';
        ctx.beginPath();
        ctx.moveTo(Math.round(s.x) + 0.5, 0);
        ctx.lineTo(Math.round(s.x) + 0.5, this.height);
        ctx.stroke();
      }
      for (let y = startY; y <= endY; y += minorMm) {
        const s = this.worldToScreen(0, y);
        const isMajor = Math.abs(y % majorMm) < 1e-6;
        ctx.strokeStyle = isMajor ? 'rgba(148, 163, 184, 0.16)' : 'rgba(148, 163, 184, 0.06)';
        ctx.beginPath();
        ctx.moveTo(0, Math.round(s.y) + 0.5);
        ctx.lineTo(this.width, Math.round(s.y) + 0.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawAxes(ctx) {
      const o = this.worldToScreen(0, 0);
      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.beginPath(); ctx.moveTo(0, o.y); ctx.lineTo(this.width, o.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.28)';
      ctx.beginPath(); ctx.moveTo(o.x, 0); ctx.lineTo(o.x, this.height); ctx.stroke();
      ctx.restore();
    }

    _drawEntity(ctx, e, isGhost, isPreview) {
      const layer = isGhost ? LAYERS.GHOST : (LAYERS[e.layer] || LAYERS.AM_0);
      ctx.save();
      ctx.strokeStyle = isPreview ? '#38bdf8' : (e.color || layer.color);
      ctx.lineWidth = e.lineWidth || layer.width;
      ctx.setLineDash(isPreview ? [5, 4] : (e.dash || layer.dash));
      ctx.lineCap = 'round';

      if (e.type === 'line') {
        const p1 = this.worldToScreen(e.x1, e.y1);
        const p2 = this.worldToScreen(e.x2, e.y2);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      } else if (e.type === 'circle') {
        const c = this.worldToScreen(e.cx, e.cy);
        ctx.beginPath();
        ctx.arc(c.x, c.y, Math.max(1, e.r * this.scale), 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.type === 'arc') {
        const c = this.worldToScreen(e.cx, e.cy);
        // Canvas Y 軸向下，故角度取負、順逆時針反轉
        ctx.beginPath();
        ctx.arc(c.x, c.y, Math.max(1, e.r * this.scale), -e.startAngle, -e.endAngle, true);
        ctx.stroke();
      } else if (e.type === 'dim_linear') {
        this._drawLinearDim(ctx, e, isGhost);
      } else if (e.type === 'dim_radius' || e.type === 'dim_diameter') {
        this._drawRadiusDim(ctx, e, isGhost);
      } else if (e.type === 'hatch') {
        this._drawHatch(ctx, e, isGhost);
      } else if (e.type === 'surf') {
        this._drawSurfSymbol(ctx, e, isGhost);
      } else if (e.type === 'text') {
        this._drawTextEntity(ctx, e, isGhost);
      }
      ctx.restore();
    }

    _drawTextEntity(ctx, t, isGhost) {
      const p = this.worldToScreen(t.x, t.y);
      const pxSize = Math.max(9, Math.min(22, (t.size || 4) * this.scale * 0.95));
      ctx.save();
      ctx.fillStyle = isGhost ? 'rgba(248, 113, 113, 0.55)' : (t.color || (LAYERS[t.layer] ? LAYERS[t.layer].color : '#f1f5f9'));
      ctx.font = `${t.bold ? '700' : '600'} ${pxSize}px "Microsoft JhengHei", "Segoe UI", sans-serif`;
      ctx.textAlign = t.align || 'center';
      ctx.textBaseline = t.baseline || 'middle';
      const lines = String(t.text || '').split('\n');
      const lh = pxSize * 1.25;
      const startY = p.y - ((lines.length - 1) * lh) / 2;
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, p.x, startY + idx * lh);
      });
      ctx.restore();
    }

    _drawHatch(ctx, h, isGhost) {
      if (!h.polygon || h.polygon.length < 3) return;
      ctx.save();
      ctx.beginPath();
      const tracePoly = (poly) => {
        const p0 = this.worldToScreen(poly[0][0], poly[0][1]);
        ctx.moveTo(p0.x, p0.y);
        for (let i = 1; i < poly.length; i++) {
          const pi = this.worldToScreen(poly[i][0], poly[i][1]);
          ctx.lineTo(pi.x, pi.y);
        }
        ctx.closePath();
      };
      tracePoly(h.polygon);
      if (Array.isArray(h.holes)) {
        for (const hole of h.holes) {
          if (hole.length >= 3) tracePoly(hole);
        }
      }
      ctx.clip('evenodd');

      // 計算世界座標外接盒並畫 45 度平行剖面線
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const pt of h.polygon) {
        if (pt[0] < minX) minX = pt[0];
        if (pt[0] > maxX) maxX = pt[0];
        if (pt[1] < minY) minY = pt[1];
        if (pt[1] > maxY) maxY = pt[1];
      }
      const step = h.spacing || 3.5;
      const diag = (maxX - minX) + (maxY - minY);
      ctx.strokeStyle = isGhost ? 'rgba(148, 163, 184, 0.25)' : (h.color || '#94a3b8');
      ctx.lineWidth = 0.9;
      ctx.setLineDash([]);
      ctx.beginPath();
      for (let d = -diag; d <= diag; d += step) {
        const x1 = minX + d;
        const y1 = minY;
        const x2 = minX + d + (maxY - minY);
        const y2 = maxY;
        const s1 = this.worldToScreen(x1, y1);
        const s2 = this.worldToScreen(x2, y2);
        ctx.moveTo(s1.x, s1.y);
        ctx.lineTo(s2.x, s2.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    _drawSurfSymbol(ctx, s, isGhost) {
      const col = isGhost ? 'rgba(250, 204, 21, 0.45)' : '#facc15';
      const p = this.worldToScreen(s.x, s.y);
      const lx = s.leaderX != null ? this.worldToScreen(s.leaderX, s.leaderY).x : p.x;
      const ly = s.leaderY != null ? this.worldToScreen(s.leaderX, s.leaderY).y : p.y;

      ctx.save();
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = 1.25;
      ctx.setLineDash(isGhost ? [4, 3] : []);

      // 若有引線，從表面點畫箭頭引到符號位置
      if (s.leaderX != null) {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(lx, ly);
        ctx.stroke();
        this._drawArrow(ctx, p, { x: lx, y: ly });
      }

      // 標準 CNS 去除材料表面織構倒三角形（以 lx, ly 為底尖端）
      const h1 = 10;
      const h2 = 20;
      const dx1 = 5.5;
      const dx2 = 11.5;
      const barW = 42;
      const flipLeft = s.align === 'left';
      const dir = flipLeft ? -1 : 1;

      ctx.beginPath();
      // 短邊與長邊
      ctx.moveTo(lx - dir * dx1, ly - h1);
      ctx.lineTo(lx, ly);
      ctx.lineTo(lx + dir * dx2, ly - h2);
      // 封閉倒三角頂邊
      ctx.moveTo(lx - dir * dx1, ly - h1);
      ctx.lineTo(lx + dir * (dx1), ly - h1);
      // 右側水平尾線
      ctx.moveTo(lx + dir * dx2, ly - h2);
      ctx.lineTo(lx + dir * (dx2 + barW), ly - h2);
      ctx.stroke();

      ctx.font = '600 11px "Segoe UI", "Microsoft JhengHei", sans-serif';
      ctx.textAlign = flipLeft ? 'right' : 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(s.ra || 'Ra 3.2', lx + dir * (dx2 + 4), ly - h2 - 2);
      ctx.restore();
    }

    _drawLinearDim(ctx, d, isGhost) {
      const p1 = this.worldToScreen(d.x1, d.y1);
      const p2 = this.worldToScreen(d.x2, d.y2);
      const col = isGhost ? 'rgba(74, 222, 128, 0.45)' : '#4ade80';
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = 1.1;
      ctx.setLineDash(isGhost ? [4, 3] : []);

      let a, b;
      if (d.orientation === 'horizontal') {
        const dy = this.worldToScreen(0, d.dimPos).y;
        a = { x: p1.x, y: dy };
        b = { x: p2.x, y: dy };
        // 延伸線
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(a.x, a.y + (a.y < p1.y ? -5 : 5));
        ctx.moveTo(p2.x, p2.y); ctx.lineTo(b.x, b.y + (b.y < p2.y ? -5 : 5));
        ctx.stroke();
      } else {
        const dx = this.worldToScreen(d.dimPos, 0).x;
        a = { x: dx, y: p1.y };
        b = { x: dx, y: p2.y };
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(a.x + (a.x < p1.x ? -5 : 5), a.y);
        ctx.moveTo(p2.x, p2.y); ctx.lineTo(b.x + (b.x < p2.x ? -5 : 5), b.y);
        ctx.stroke();
      }
      // 尺度線
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.stroke();
      this._drawArrow(ctx, a, b);
      this._drawArrow(ctx, b, a);

      // 標註文字（支援直徑前綴與上下偏差雙行公差）
      const rawVal = d.text || ((d.prefix || '') + String(Math.round(
        d.orientation === 'horizontal' ? Math.abs(d.x2 - d.x1) : Math.abs(d.y2 - d.y1)
      )));
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const drawDimText = () => {
        ctx.font = '600 12px "Segoe UI", "Microsoft JhengHei", sans-serif';
        ctx.textBaseline = 'middle';
        if (d.tolUp != null && d.tolLow != null) {
          const wMain = ctx.measureText(rawVal).width;
          ctx.textAlign = 'right';
          ctx.fillText(rawVal, wMain * 0.25, 0);
          ctx.font = '600 9.5px "Segoe UI", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(d.tolUp, wMain * 0.25 + 3, -5);
          ctx.fillText(d.tolLow, wMain * 0.25 + 3, 5);
        } else {
          ctx.textAlign = 'center';
          ctx.fillText(rawVal, 0, 0);
        }
      };

      if (d.orientation === 'horizontal') {
        ctx.save();
        ctx.translate(mx, my - 10);
        drawDimText();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(mx - 12, my);
        ctx.rotate(-Math.PI / 2);
        drawDimText();
        ctx.restore();
      }
    }

    _drawRadiusDim(ctx, d, isGhost) {
      const c = this.worldToScreen(d.cx, d.cy);
      const edge = this.worldToScreen(d.ex, d.ey);
      const txt = this.worldToScreen(d.tx, d.ty);
      const col = isGhost ? 'rgba(74, 222, 128, 0.45)' : '#4ade80';
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = 1.1;
      ctx.setLineDash(isGhost ? [4, 3] : []);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(edge.x, edge.y);
      ctx.lineTo(txt.x, txt.y);
      ctx.stroke();
      this._drawArrow(ctx, edge, txt);
      ctx.font = '600 12px "Segoe UI", "Microsoft JhengHei", sans-serif';
      ctx.textAlign = txt.x < edge.x ? 'right' : 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.text || ('R' + d.r), txt.x + (txt.x < edge.x ? -4 : 4), txt.y);
    }

    _drawArrow(ctx, tip, from) {
      const ang = Math.atan2(tip.y - from.y, tip.x - from.x);
      const len = 8;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(tip.x - len * Math.cos(ang - 0.3), tip.y - len * Math.sin(ang - 0.3));
      ctx.lineTo(tip.x - len * Math.cos(ang + 0.3), tip.y - len * Math.sin(ang + 0.3));
      ctx.closePath();
      ctx.fill();
    }

    _drawGuideTargets(ctx) {
      ctx.save();
      for (const t of this.guideTargets) {
        const p = this.worldToScreen(t.x, t.y);
        ctx.strokeStyle = '#38bdf8';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();

        if (t.label) {
          ctx.font = '600 11px "Microsoft JhengHei", sans-serif';
          const tw = ctx.measureText(t.label).width;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          ctx.fillRect(p.x + 12, p.y - 20, tw + 10, 18);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1;
          ctx.strokeRect(p.x + 12, p.y - 20, tw + 10, 18);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillText(t.label, p.x + 17, p.y - 7);
        }
      }
      ctx.restore();
    }

    _drawSnapMarker(ctx, snap) {
      const p = this.worldToScreen(snap.x, snap.y);
      ctx.save();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      const r = 6;
      if (snap.type === 'endpoint') {
        ctx.strokeRect(p.x - r, p.y - r, r * 2, r * 2);
      } else if (snap.type === 'midpoint') {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - r - 1);
        ctx.lineTo(p.x - r - 1, p.y + r);
        ctx.lineTo(p.x + r + 1, p.y + r);
        ctx.closePath();
        ctx.stroke();
      } else if (snap.type === 'center') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (snap.type === 'intersection') {
        ctx.beginPath();
        ctx.moveTo(p.x - r, p.y - r); ctx.lineTo(p.x + r, p.y + r);
        ctx.moveTo(p.x + r, p.y - r); ctx.lineTo(p.x - r, p.y + r);
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 1, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 鎖點文字提示框
      const txt = snap.label;
      ctx.font = '600 11px "Microsoft JhengHei", sans-serif';
      const tw = ctx.measureText(txt).width;
      ctx.fillStyle = 'rgba(20, 83, 45, 0.92)';
      ctx.fillRect(p.x + 10, p.y + 8, tw + 10, 18);
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x + 10, p.y + 8, tw + 10, 18);
      ctx.fillStyle = '#dcfce7';
      ctx.fillText(txt, p.x + 15, p.y + 21);
      ctx.restore();
    }

    _drawCrosshair(ctx) {
      const x = Math.round(this.mouseScreen.x) + 0.5;
      const y = Math.round(this.mouseScreen.y) + 0.5;
      ctx.save();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 28, y); ctx.lineTo(x + 28, y);
      ctx.moveTo(x, y - 28); ctx.lineTo(x, y + 28);
      ctx.stroke();
      // 中央拾取框
      ctx.strokeRect(x - 4.5, y - 4.5, 9, 9);

      // 跟隨游標的動態輸入提示
      if (this.cursorHint) {
        ctx.font = '12px "Segoe UI", "Microsoft JhengHei", sans-serif';
        const tw = ctx.measureText(this.cursorHint).width;
        const bx = Math.min(this.width - tw - 20, x + 16);
        const by = Math.max(10, y - 32);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.fillRect(bx, by, tw + 14, 22);
        ctx.strokeStyle = '#64748b';
        ctx.strokeRect(bx, by, tw + 14, 22);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(this.cursorHint, bx + 7, by + 15);
      }
      ctx.restore();
    }

    _drawUcsIcon(ctx) {
      const ox = 28, oy = this.height - 28;
      ctx.save();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ef4444';
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + 28, oy); ctx.stroke();
      ctx.strokeStyle = '#22c55e';
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox, oy - 28); ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('X', ox + 32, oy + 4);
      ctx.fillText('Y', ox - 4, oy - 33);
      ctx.restore();
    }
  }

  global.CadEngine = CadEngine;
  global.CadLayers = LAYERS;
  global.CadMath = { dist, round2, pointToSegmentDist, segmentIntersection };
})(window);
