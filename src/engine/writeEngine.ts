/**
 * 丝路书韵 - 书写采集引擎 (优化版)
 * 职责：捕获轨迹，贝塞尔平滑渲染，提升写字手感
 */

export interface Point {
  x: number;
  y: number;
  t: number;
}

export type Stroke = Point[];

export class WriteEngine {
  private ctx: CanvasRenderingContext2D;
  private size: number;
  private strokes: Stroke[] = [];
  private currentStroke: Stroke = [];

  constructor(ctx: CanvasRenderingContext2D, size: number) {
    this.ctx = ctx;
    this.size = size;
  }

  startStroke(x: number, y: number) {
    this.currentStroke = [{ x, y, t: Date.now() }];
    this.draw();
  }

  moveStroke(x: number, y: number) {
    if (this.currentStroke.length > 0) {
      this.currentStroke.push({ x, y, t: Date.now() });
      this.draw();
    }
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
    ctx.strokeStyle = '#333';

    this.strokes.forEach(stroke => this.drawSmoothPath(stroke));
    if (this.currentStroke.length > 0) {
      this.drawSmoothPath(this.currentStroke);
    }
  }

  /**
   * 使用贝塞尔曲线实现平滑书写效果
   */
  private drawSmoothPath(path: Stroke) {
    if (path.length < 2) return;
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.lineWidth = 10; // 稍微加粗，增强质感

    ctx.moveTo(path[0].x, path[0].y);

    if (path.length === 2) {
      ctx.lineTo(path[1].x, path[1].y);
    } else {
      // 贝塞尔平滑算法
      for (let i = 1; i < path.length - 2; i++) {
        const xc = (path[i].x + path[i + 1].x) / 2;
        const yc = (path[i].y + path[i + 1].y) / 2;
        ctx.quadraticCurveTo(path[i].x, path[i].y, xc, yc);
      }
      // 最后一笔
      ctx.quadraticCurveTo(
        path[path.length - 2].x,
        path[path.length - 2].y,
        path[path.length - 1].x,
        path[path.length - 1].y
      );
    }
    ctx.stroke();
  }
}
