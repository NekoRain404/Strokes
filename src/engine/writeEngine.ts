/**
 * =========================================================================
 * 【丝路书韵】核心引擎 - 本地书写采集引擎 (Write Engine - 笔锋加强版)
 * =========================================================================
 * 架构职责：
 * 1. 捕获轨迹点位 (x, y, timestamp)。
 * 2. 核心算法重构：基于两点间距离与时间差计算瞬时速度 (Velocity)。
 * 3. 利用反比例映射动态调整每段贝塞尔曲线的线宽 (LineWidth)，真实还原毛笔笔锋。
 * =========================================================================
 */

export interface Point {
  x: number;
  y: number;
  t: number;    // 时间戳，计算速度的核心基石
}

export type Stroke = Point[];

export class WriteEngine {
  private ctx: CanvasRenderingContext2D;
  private size: number;
  private strokes: Stroke[] = [];
  private currentStroke: Stroke = [];

  // 笔锋调节超参数 (可调以模拟不同材质的毛笔)
  private minWidth = 4;
  private maxWidth = 22;
  private lastWidth = 14;
  private minPointDistance = 1.5;
  private interpolationStep = 3;

  constructor(ctx: CanvasRenderingContext2D, size: number) {
    this.ctx = ctx;
    this.size = size;
  }

  startStroke(x: number, y: number) {
    this.currentStroke = [{ x, y, t: Date.now() }];
    this.lastWidth = this.maxWidth; // 落笔通常较重
    this.draw();
  }

  moveStroke(x: number, y: number) {
    if (this.currentStroke.length === 0) return;

    const lastPoint = this.currentStroke[this.currentStroke.length - 1];
    const now = Date.now();
    const distance = Math.hypot(x - lastPoint.x, y - lastPoint.y);
    if (distance < this.minPointDistance) return;

    const segments = Math.max(1, Math.ceil(distance / this.interpolationStep));
    for (let i = 1; i <= segments; i += 1) {
      const ratio = i / segments;
      this.currentStroke.push({
        x: lastPoint.x + (x - lastPoint.x) * ratio,
        y: lastPoint.y + (y - lastPoint.y) * ratio,
        t: lastPoint.t + (now - lastPoint.t) * ratio,
      });
    }

    this.draw();
  }

  endStroke() {
    if (this.currentStroke.length > 1) {
      this.strokes.push([...this.currentStroke]);
    }
    this.currentStroke = [];
    this.draw();
  }

  undo() { this.strokes.pop(); this.draw(); }
  clear() { this.strokes = []; this.currentStroke = []; this.draw(); }
  getStrokesData(): Stroke[] { return this.strokes; }

  private draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.size, this.size);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 绘制所有历史及当前游离笔画
    this.strokes.forEach(stroke => this.drawBrushPath(stroke));
    if (this.currentStroke.length > 0) {
      this.drawBrushPath(this.currentStroke);
    }
    
    if ((ctx as any).draw) {
      (ctx as any).draw(true);
    }
  }

  /**
   * 核心重构：毛笔动力学仿真引擎 (Brush Dynamics Simulation)
   * 采用分段重绘法，将一条连续曲线切分成无数微小线段，每段单独赋以计算得出的粗细值
   */
  private drawBrushPath(path: Stroke) {
    if (path.length < 2) return;
    const ctx = this.ctx;
    
    let lastPoint = path[0];
    let currentWidth = this.maxWidth;

    for (let i = 1; i < path.length; i++) {
      const point = path[i];
      
      // 1. 求取两点欧氏距离 (s) 与 时间差 (t)
      const distance = Math.sqrt(Math.pow(point.x - lastPoint.x, 2) + Math.pow(point.y - lastPoint.y, 2));
      const timeDiff = Math.max(1, point.t - lastPoint.t); // 防止除零
      
      // 2. 瞬时速率计算 (v = s/t)
      const speed = distance / timeDiff;

      // 3. 反比例衰减函数：速度越快，笔画越细 (飘逸感)；速度越慢，笔画越粗 (顿挫感)
      // 系数 1.5 是经过调优的手感阈值
      let targetWidth = Math.max(this.minWidth, this.maxWidth - speed * 1.5);
      
      // 4. 平滑滤波 (Low-pass filter)：避免线宽突变产生的阶梯锯齿感
      currentWidth = currentWidth + (targetWidth - currentWidth) * 0.3;

      // 5. 分段微小贝塞尔渲染
      ctx.beginPath();
      ctx.strokeStyle = '#2c3e50'; // 深墨蓝色调，比纯黑更有书法质感
      ctx.lineWidth = currentWidth;
      
      const xc = (lastPoint.x + point.x) / 2;
      const yc = (lastPoint.y + point.y) / 2;
      
      // 为了让分段平滑连接，必须从上一个中点画到当前中点
      if (i === 1) {
        ctx.moveTo(lastPoint.x, lastPoint.y);
      } else {
        const prevP = path[i - 1];
        const prevXc = (prevP.x + lastPoint.x) / 2;
        const prevYc = (prevP.y + lastPoint.y) / 2;
        ctx.moveTo(prevXc, prevYc);
      }
      ctx.quadraticCurveTo(lastPoint.x, lastPoint.y, xc, yc);
      ctx.stroke();

      lastPoint = point;
    }

    // 绘制收尾段
    const lastP = path[path.length - 1];
    const prevP = path[path.length - 2];
    ctx.beginPath();
    ctx.lineWidth = currentWidth * 0.8; // 收笔往往伴随提笔变细
    ctx.moveTo((prevP.x + lastP.x) / 2, (prevP.y + lastP.y) / 2);
    ctx.lineTo(lastP.x, lastP.y);
    ctx.stroke();
  }
}
