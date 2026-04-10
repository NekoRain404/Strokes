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

  constructor(ctx: CanvasRenderingContext2D, size: number) {
    this.ctx = ctx;
    this.size = size;
    // 标准汉字字库坐标系固定为 1024x1024，计算动态缩放比
    this.scale = size / 1024;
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
    // 核心坐标系映射转换
    // 1. Canvas 原点位于左上角，Y轴向下衍生。
    // 2. hanzi-writer 坐标系基于数学系，Y轴向上，且整体字形偏向底端。
    // -------------------------------------------------------------
    ctx.translate(0, this.size);          // 将原点移至画布左下角
    ctx.scale(this.scale, -this.scale);   // 翻转 Y 轴，映射为底端向上的标准系
    ctx.translate(0, 124);                // 居中补偿：针对字库通病，向上平移 124 基准点

    // =============================================================
    // 第一步：构建字形边界，并设置为“剪裁区域” (Clip Mask)
    // =============================================================
    ctx.beginPath();
    commands.forEach((cmdStr) => {
      const type = cmdStr[0];
      const args = cmdStr.slice(1).trim().split(/[\s,]+/).map(parseFloat);
      switch (type) {
        case 'M': ctx.moveTo(args[0], args[1]); break;
        case 'L': ctx.lineTo(args[0], args[1]); break;
        case 'Q': ctx.quadraticCurveTo(args[0], args[1], args[2], args[3]); break;
        case 'C': ctx.bezierCurveTo(args[0], args[1], args[2], args[3], args[4], args[5]); break;
        case 'Z': ctx.closePath(); break;
      }
    });
    // 激活剪裁：此后绘制的任何内容，都将被强行限制在该笔画的绝美轮廓内部！
    ctx.clip();

    // =============================================================
    // 第二步：在中线上绘制极粗的线条来填充轮廓，实现“生长”视觉
    // =============================================================
    if (!median || progress >= 0.99) {
      // 静态模式 (或已播放完毕)：直接使用 fill() 一次性填满轮廓，性能最高
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      // 动画模式：沿着中线推进，动态渲染部分骨架
      ctx.strokeStyle = color;
      ctx.lineWidth = 250;     // 足够巨大的画笔，确保能撑满外侧的 clip 轮廓
      ctx.lineCap = 'round';   // 柔和的圆形笔触端点
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(median[0][0], median[0][1]);

      // 计算当前进度映射到中线数组上的“虚拟索引” (带小数的精确坐标)
      const targetIndex = (median.length - 1) * progress;
      const lastFullIndex = Math.floor(targetIndex);

      // 先用直线连结所有已经完全走过的骨架关键点
      for (let i = 1; i <= lastFullIndex; i++) {
        ctx.lineTo(median[i][0], median[i][1]);
      }

      // 【核心修复】：对于最后一段未走完的残缺线段，执行高精度的“线性插值”。
      // 这彻底解决了进度缓慢时因坐标不更新而导致的“画面断层”及“文字不显示”问题！
      const remainder = targetIndex - lastFullIndex;
      if (lastFullIndex < median.length - 1 && remainder > 0) {
        const p1 = median[lastFullIndex];
        const p2 = median[lastFullIndex + 1];
        const currentX = p1[0] + (p2[0] - p1[0]) * remainder;
        const currentY = p1[1] + (p2[1] - p1[1]) * remainder;
        ctx.lineTo(currentX, currentY);
      }
      
      ctx.stroke(); // 将粗线绘制在剪裁蒙版下
    }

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
      this.ctx.draw();
    }
  }
}
