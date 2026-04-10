"use strict";
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => {
  __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  return value;
};
class StrokeEngine {
  constructor(ctx, size) {
    __publicField(this, "ctx");
    __publicField(this, "size");
    __publicField(this, "scale");
    this.ctx = ctx;
    this.size = size;
    this.scale = size / 1024;
  }
  /**
   * 绘制背景田字格
   */
  drawTianGrid() {
    const { ctx, size } = this;
    ctx.strokeStyle = "#e0e0e0";
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, size, size);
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
  drawStroke(pathData, progress = 1, color = "#333") {
    const ctx = this.ctx;
    const commands = pathData.match(/([MLQCZ])([^MLQCZ]*)/g);
    if (!commands)
      return;
    ctx.save();
    ctx.scale(this.scale, this.scale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = color;
    ctx.lineWidth = 80;
    ctx.beginPath();
    commands.forEach((cmdStr) => {
      const type = cmdStr[0];
      const args = cmdStr.slice(1).trim().split(/[\s,]+/).map(parseFloat);
      switch (type) {
        case "M":
          ctx.moveTo(args[0], args[1]);
          break;
        case "L":
          ctx.lineTo(args[0], args[1]);
          break;
        case "Q":
          ctx.quadraticCurveTo(args[0], args[1], args[2], args[3]);
          break;
        case "C":
          ctx.bezierCurveTo(args[0], args[1], args[2], args[3], args[4], args[5]);
          break;
        case "Z":
          ctx.closePath();
          break;
      }
    });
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
exports.StrokeEngine = StrokeEngine;
