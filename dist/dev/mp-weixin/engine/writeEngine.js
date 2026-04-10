"use strict";
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => {
  __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  return value;
};
class WriteEngine {
  constructor(ctx, size) {
    __publicField(this, "ctx");
    __publicField(this, "size");
    __publicField(this, "strokes", []);
    __publicField(this, "currentStroke", []);
    this.ctx = ctx;
    this.size = size;
  }
  startStroke(x, y) {
    this.currentStroke = [{ x, y, t: Date.now() }];
    this.draw();
  }
  moveStroke(x, y) {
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
  undo() {
    this.strokes.pop();
    this.draw();
  }
  clear() {
    this.strokes = [];
    this.currentStroke = [];
    this.draw();
  }
  getStrokesData() {
    return this.strokes;
  }
  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.size, this.size);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#333";
    this.strokes.forEach((stroke) => this.drawSmoothPath(stroke));
    if (this.currentStroke.length > 0) {
      this.drawSmoothPath(this.currentStroke);
    }
  }
  /**
   * 使用贝塞尔曲线实现平滑书写效果
   */
  drawSmoothPath(path) {
    if (path.length < 2)
      return;
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.lineWidth = 10;
    ctx.moveTo(path[0].x, path[0].y);
    if (path.length === 2) {
      ctx.lineTo(path[1].x, path[1].y);
    } else {
      for (let i = 1; i < path.length - 2; i++) {
        const xc = (path[i].x + path[i + 1].x) / 2;
        const yc = (path[i].y + path[i + 1].y) / 2;
        ctx.quadraticCurveTo(path[i].x, path[i].y, xc, yc);
      }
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
exports.WriteEngine = WriteEngine;
