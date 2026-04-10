/**
 * 丝路书韵 - 本地评分引擎
 * 职责：对比用户轨迹与标准中线，计算得分并生成诊断报告
 */

import type { Stroke, Point } from './writeEngine';

export interface EvaluateResult {
  score: number;
  errors: string[];
  suggestions: string[];
  isPassed: boolean;
}

export class EvaluateEngine {
  private standardMedians: number[][][]; // 标准中线数据 [笔画index][点index][x, y]
  private canvasSize: number;
  private scale: number;

  constructor(standardMedians: number[][][], canvasSize: number) {
    this.standardMedians = standardMedians;
    this.canvasSize = canvasSize;
    // 计算缩放比例，将用户坐标转为 1024 标准坐标
    this.scale = 1024 / canvasSize;
  }

  /**
   * 执行评分
   * @param userStrokes 用户采集到的笔画数据
   */
  evaluate(userStrokes: Stroke[]): EvaluateResult {
    let score = 100;
    const errors: string[] = [];
    const suggestions: string[] = [];

    // 1. 笔画数校验 (权重: 30分)
    const standardCount = this.standardMedians.length;
    const userCount = userStrokes.length;

    if (userCount !== standardCount) {
      const diff = Math.abs(userCount - standardCount);
      const penalty = Math.min(diff * 15, 30);
      score -= penalty;
      errors.push(userCount > standardCount ? '笔画数过多' : '笔画数不足');
    }

    // 2. 逐笔比对 (仅对存在的笔画进行比对)
    const compareCount = Math.min(userCount, standardCount);
    for (let i = 0; i < compareCount; i++) {
      const uStroke = userStrokes[i];
      const sMedian = this.standardMedians[i];

      // 缩放用户点位到 1024 坐标系
      const uStart = { x: uStroke[0].x * this.scale, y: uStroke[0].y * this.scale };
      const uEnd = { x: uStroke[uStroke.length - 1].x * this.scale, y: uStroke[uStroke.length - 1].y * this.scale };
      
      const sStart = { x: sMedian[0][0], y: sMedian[0][1] };
      const sEnd = { x: sMedian[sMedian.length - 1][0], y: sMedian[sMedian.length - 1][1] };

      // 计算起笔点距离 (权重: 每笔偏差过大扣 5-10 分)
      const startDist = this.getDistance(uStart, sStart);
      if (startDist > 150) { // 阈值：约 15% 偏差
        score -= 8;
        errors.push(`第 ${i + 1} 笔起笔位置偏差较大`);
      }

      // 计算落笔点距离
      const endDist = this.getDistance(uEnd, sEnd);
      if (endDist > 200) {
        score -= 5;
        errors.push(`第 ${i + 1} 笔收笔位置不准`);
      }
    }

    // 3. 结果汇总
    score = Math.max(0, Math.round(score));
    
    if (score >= 85) {
      suggestions.push('书写非常规范，继续保持！');
    } else if (score >= 60) {
      suggestions.push('基本正确，注意笔画的起始位置。');
    } else {
      suggestions.push('建议重新观察笔顺动画，多加练习。');
    }

    return {
      score,
      errors: [...new Set(errors)], // 去重
      suggestions,
      isPassed: score >= 60
    };
  }

  private getDistance(p1: { x: number; y: number }, p2: { x: number; y: number }): number {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
  }
}
