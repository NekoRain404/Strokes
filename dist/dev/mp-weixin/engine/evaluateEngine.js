"use strict";
var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => {
  __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  return value;
};
class EvaluateEngine {
  constructor(standardMedians, canvasSize) {
    __publicField(this, "standardMedians");
    // 标准中线数据 [笔画index][点index][x, y]
    __publicField(this, "canvasSize");
    __publicField(this, "scale");
    this.standardMedians = standardMedians;
    this.canvasSize = canvasSize;
    this.scale = 1024 / canvasSize;
  }
  /**
   * 执行评分
   * @param userStrokes 用户采集到的笔画数据
   */
  evaluate(userStrokes) {
    let score = 100;
    const errors = [];
    const suggestions = [];
    const standardCount = this.standardMedians.length;
    const userCount = userStrokes.length;
    if (userCount !== standardCount) {
      const diff = Math.abs(userCount - standardCount);
      const penalty = Math.min(diff * 15, 30);
      score -= penalty;
      errors.push(userCount > standardCount ? "笔画数过多" : "笔画数不足");
    }
    const compareCount = Math.min(userCount, standardCount);
    for (let i = 0; i < compareCount; i++) {
      const uStroke = userStrokes[i];
      const sMedian = this.standardMedians[i];
      const uStart = { x: uStroke[0].x * this.scale, y: uStroke[0].y * this.scale };
      const uEnd = { x: uStroke[uStroke.length - 1].x * this.scale, y: uStroke[uStroke.length - 1].y * this.scale };
      const sStart = { x: sMedian[0][0], y: sMedian[0][1] };
      const sEnd = { x: sMedian[sMedian.length - 1][0], y: sMedian[sMedian.length - 1][1] };
      const startDist = this.getDistance(uStart, sStart);
      if (startDist > 150) {
        score -= 8;
        errors.push(`第 ${i + 1} 笔起笔位置偏差较大`);
      }
      const endDist = this.getDistance(uEnd, sEnd);
      if (endDist > 200) {
        score -= 5;
        errors.push(`第 ${i + 1} 笔收笔位置不准`);
      }
    }
    score = Math.max(0, Math.round(score));
    if (score >= 85) {
      suggestions.push("书写非常规范，继续保持！");
    } else if (score >= 60) {
      suggestions.push("基本正确，注意笔画的起始位置。");
    } else {
      suggestions.push("建议重新观察笔顺动画，多加练习。");
    }
    return {
      score,
      errors: [...new Set(errors)],
      // 去重
      suggestions,
      isPassed: score >= 60
    };
  }
  getDistance(p1, p2) {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
  }
}
exports.EvaluateEngine = EvaluateEngine;
