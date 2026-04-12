/**
 * =========================================================================
 * 【丝路书韵】核心引擎 - 笔顺播放引擎 (Stroke Engine)
 * =========================================================================
 * 架构职责：
 * 1. 负责解析来自 hanzi-writer 的离线 SVG 路径 (Path) 数据与中线数据。
 * 2. 处理汉字坐标系到 Canvas 屏幕坐标系的数学转换 (涵盖 Y 轴反转、居中对齐)。
 * 3. 采用路径剪裁 (clip) 结合中线线性插值技术，实现丝滑、无断点的真实毛笔笔顺生长动画。
 * =========================================================================
 */

export interface CharData {
  strokes: string[];     // SVG 路径数组，存储每一笔的外轮廓边界
  medians: number[][][]; // 骨架中线数组，存储每一笔的中心点位，用于驱动动画生长
}

export class StrokeEngine {
  private ctx: CanvasRenderingContext2D; // 画布渲染上下文
  private size: number;                  // 画布物理尺寸 (方形)
  private scale: number;                 // 基于 1024x1024 基准系的缩放比例
  private horizontalShiftRatio: number;  // 横向视觉校准偏移比例
  private verticalShiftRatio: number;    // 纵向视觉校准偏移比例

  constructor(ctx: CanvasRenderingContext2D, size: number) {
    this.ctx = ctx;
    this.size = size;
    this.horizontalShiftRatio = 0.15;
    this.verticalShiftRatio = 0.08;
    // 对齐 hanzi-writer 的 Positioner：固定使用 [0,-124] -> [1024,900] 视口。
    const padding = 20;
    this.scale = (size - padding * 2) / 1024;
  }

  /**
   * 绘制背景辅助线：经典田字格
   * 提供视觉对齐参考，包含外边框与交叉的对角虚线
   */
  drawTianGrid() {
    const { ctx, size } = this;
    ctx.strokeStyle = '#e0e0e0'; // 辅助线采用柔和浅灰色
    ctx.lineWidth = 1;

    // 绘制外围正方形外框
    ctx.strokeRect(0, 0, size, size);

    // 绘制内部虚线 (十字中线与对角线)
    ctx.setLineDash([5, 5]); // 定义 5px 实线 5px 空白的虚线间隔
    ctx.beginPath();
    ctx.moveTo(0, size / 2); ctx.lineTo(size, size / 2); // 水平中线
    ctx.moveTo(size / 2, 0); ctx.lineTo(size / 2, size); // 垂直中线
    ctx.moveTo(0, 0); ctx.lineTo(size, size);            // 主对角线
    ctx.moveTo(size, 0); ctx.lineTo(0, size);            // 副对角线
    ctx.stroke();
    
    ctx.setLineDash([]); // 绘制结束，恢复正常的实线模式
    
    // UniApp 兼容性：非 H5 平台需要显式调用 draw() 提交绘图指令
    if ((ctx as any).draw) {
      (ctx as any).draw(true);
    }
  }

  /**
   * 核心算法：解析并渲染单笔画，并支持基于进度的丝滑生长动画
   * 
   * @param pathData  SVG 路径字符串 (实心轮廓边界)
   * @param progress  当前动画进度系数 (0.0 到 1.0 之间)
   * @param color     笔画的主题色彩 (默认黑色，动画时可传入红色)
   * @param median    该笔画的骨架中线坐标组，引导动画的生长方向
   */
  drawStroke(pathData: string, progress: number = 1, color: string = '#333', median?: number[][]) {
    const ctx = this.ctx;
    // 使用正则提取 SVG 路径操作指令，如 M(移动), L(直线), Q(二次贝塞尔), C(三次贝塞尔), Z(闭合)
    const commands = pathData.match(/([MLQCZ])([^MLQCZ]*)/g);
    if (!commands) {
      console.warn('[StrokeEngine] 解析失败：未找到有效的路径指令');
      return;
    }

    // 压栈保存画布当前状态，确保后续的矩阵变换仅对当前笔画生效
    ctx.save();

    // -------------------------------------------------------------
    // 【显示层坐标映射】
    // 这里直接对齐 hanzi-writer 的 Positioner，不再自行估算字形包围盒。
    // 视口固定为 x:[0,1024], y:[-124,900]，再叠加统一 padding。
    // -------------------------------------------------------------
    const horizontalShift = this.size * this.horizontalShiftRatio;
    const verticalShift = this.size * this.verticalShiftRatio;
    const xOffset = 20 - horizontalShift;
    const yOffset = 124 * this.scale + 20 + verticalShift;
    const tx = (x: number) => xOffset + x * this.scale;
    const ty = (y: number) => this.size - (yOffset + y * this.scale);

    const buildStrokePath = () => {
      ctx.beginPath();
      commands.forEach((cmdStr) => {
        const type = cmdStr[0];
        const args = cmdStr.slice(1).trim().split(/[\s,]+/).map(parseFloat);
        switch (type) {
          case 'M': ctx.moveTo(tx(args[0]), ty(args[1])); break;
          case 'L': ctx.lineTo(tx(args[0]), ty(args[1])); break;
          case 'Q': ctx.quadraticCurveTo(tx(args[0]), ty(args[1]), tx(args[2]), ty(args[3])); break;
          case 'C': ctx.bezierCurveTo(tx(args[0]), ty(args[1]), tx(args[2]), ty(args[3]), tx(args[4]), ty(args[5])); break;
          case 'Z': ctx.closePath(); break;
        }
      });
    };

    // 动画阶段改为直接按真实轮廓本身渲染。
    // 这样不会依赖 median 与 clip 的几何重建，位置以 pathData 为准，避免红笔漂移。
    buildStrokePath();
    ctx.fillStyle = color;
    if (median && progress < 0.99) {
      ctx.globalAlpha = 0.18 + progress * 0.82;
    }
    ctx.fill();

    // 恢复状态，清除剪裁限制，为绘制下一笔做准备
    ctx.restore();
    
    if ((ctx as any).draw) {
      (ctx as any).draw(true);
    }
  }

  /**
   * 清除画布，充置为透明状态
   */
  clear() {
    this.ctx.clearRect(0, 0, this.size, this.size);
    if ((this.ctx as any).draw) {
      (this.ctx as any).draw();
    }
  }
}
