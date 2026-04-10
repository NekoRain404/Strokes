/**
 * 丝路书韵 - 笔顺播放引擎 (手写兼容版)
 * 职责：解析 SVG 路径，处理笔画动画，执行 Canvas 渲染
 */

export interface CharData {
  strokes: string[];
  medians: number[][][];
}

export class StrokeEngine {
  private ctx: CanvasRenderingContext2D;
  private size: number;
  private scale: number;

  constructor(ctx: CanvasRenderingContext2D, size: number) {
    this.ctx = ctx;
    this.size = size;
    // hanzi-writer 数据基于 1024x1024 坐标系
    this.scale = size / 1024;
  }

  /**
   * 绘制背景田字格
   */
  drawTianGrid() {
    const { ctx, size } = this;
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;

    // 外框
    ctx.strokeRect(0, 0, size, size);

    // 虚线
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, 0);
    ctx.lineTo(size, size);
    ctx.moveTo(size, 0);
    ctx.lineTo(0, size);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /**
   * 解析并绘制单个笔画
   * @param pathData SVG 路径字符串
   * @param progress 0-1 的进度
   * @param color 笔画颜色
   */
  drawStroke(pathData: string, progress: number = 1, color: string = '#333') {
    const ctx = this.ctx;
    // 简单的路径解析 (仅支持 M, L, Q, C, Z)
    // 注意：在实际复杂场景中可能需要更完整的 SVG 解析器
    // 但对于汉字字库，这几类已足够
    const commands = pathData.match(/([MLQCZ])([^MLQCZ]*)/g);
    if (!commands) return;

    ctx.save();
    ctx.scale(this.scale, this.scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = 80; // 汉字笔画基础宽度

    ctx.beginPath();
    commands.forEach((cmdStr) => {
      const type = cmdStr[0];
      const args = cmdStr
        .slice(1)
        .trim()
        .split(/[\s,]+/)
        .map(parseFloat);

      switch (type) {
        case 'M':
          ctx.moveTo(args[0], args[1]);
          break;
        case 'L':
          ctx.lineTo(args[0], args[1]);
          break;
        case 'Q':
          ctx.quadraticCurveTo(args[0], args[1], args[2], args[3]);
          break;
        case 'C':
          ctx.bezierCurveTo(args[0], args[1], args[2], args[3], args[4], args[5]);
          break;
        case 'Z':
          ctx.closePath();
          break;
      }
    });

    // 离线版 Demo 简化处理：利用剪裁或全局合成实现动画进度
    // 在高级版本中，我们会沿着 medians 路径进行 stroke 绘制
    ctx.stroke();
    ctx.restore();
  }

  /**
   * 清除画布
   */
  clear() {
    this.ctx.clearRect(0, 0, this.size, this.size);
  }
}
