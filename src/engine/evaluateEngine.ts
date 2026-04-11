/**
 * =========================================================================
 * 【丝路书韵】核心引擎 - 本地智能评分引擎 (Evaluate Engine)
 * =========================================================================
 * 架构职责：
 * 1. 基于数学坐标系比对技术，实现毫秒级的全离线实时 AI 评分。
 * 2. 引入防作弊 (Anti-Cheat) 向量计算，杜绝乱画高分。
 * 3. 加入动态笔顺 (Stroke Order) 识别分析，引导正确的写字顺序。
 * =========================================================================
 */

import type { Stroke } from './writeEngine';

// 结构化测评报告产物
export interface EvaluateResult {
  score: number;          // 最终综合得分 (0-100)
  errors: string[];       // 发现的具体病理级错误
  suggestions: string[];  // 给学生的友善指导建议
  isPassed: boolean;      // 结业判定阈值标识
}

export class EvaluateEngine {
  private standardMedians: number[][][]; // 字典库的标准中线数据 [笔画index][点index][x, y]
  private canvasSize: number;            // 当前界面的实际手写面板尺寸
  private scale: number;                 // 屏幕域向标准域的转换系数

  constructor(standardMedians: number[][][], canvasSize: number) {
    this.standardMedians = standardMedians;
    this.canvasSize = canvasSize;
    this.scale = 1024 / canvasSize;
  }

  evaluate(userStrokes: Stroke[]): EvaluateResult {
    let score = 100; // 满分基底
    const errors: string[] = [];
    const suggestions: string[] = [];

    // ====================================================================
    // 维度 1. 结构学效验：检查笔画总数
    // ====================================================================
    const standardCount = this.standardMedians.length;
    const userCount = userStrokes.length;

    if (userCount !== standardCount) {
      const diff = Math.abs(userCount - standardCount);
      const penalty = Math.min(diff * 15, 30);
      score -= penalty;
      errors.push(userCount > standardCount ? '笔画数过多' : '笔画数不足');
    }

    // ====================================================================
    // 维度 2. 形态学与笔顺智能校验：双重算法检测
    // ====================================================================
    const compareCount = Math.min(userCount, standardCount);
    for (let i = 0; i < compareCount; i++) {
      const uStroke = userStrokes[i];
      const sMedian = this.standardMedians[i];

      // 将用户的坐标规范化映射到 1024 坐标系中，并作 124 的中心平衡补偿
      const uStart = { 
        x: uStroke[0].x * this.scale, 
        y: 1024 - (uStroke[0].y * this.scale) + 124 
      };
      const uEnd = { 
        x: uStroke[uStroke.length - 1].x * this.scale, 
        y: 1024 - (uStroke[uStroke.length - 1].y * this.scale) + 124
      };

      // ------------------------------------------------------------------
      // 核心修复：【笔顺倒置智能检测】(Bipartite Alignment)
      // 如果用户当前画的起笔点，距离整个字里面别的笔画起笔点更近，说明笔顺乱了！
      // ------------------------------------------------------------------
      let bestMatchIndex = i;
      let minDistance = this.getDistance(uStart, { x: sMedian[0][0], y: sMedian[0][1] });

      for (let j = 0; j < standardCount; j++) {
        if (j === i) continue;
        const otherMedian = this.standardMedians[j];
        const otherStart = { x: otherMedian[0][0], y: otherMedian[0][1] };
        const dist = this.getDistance(uStart, otherStart);
        
        // 阈值优势超过 150，认为明确写错了笔顺
        if (dist < minDistance - 150) {
          bestMatchIndex = j;
          minDistance = dist;
        }
      }

      // 如果判断匹配的是其他笔画，说明笔顺错了，不再进行后续的方向测算以免双重扣分
      if (bestMatchIndex !== i) {
        score -= 15;
        errors.push(`第 ${i + 1} 笔笔顺可能错误 (建议重看动画)`);
        continue;
      }
      
      const sStart = { x: sMedian[0][0], y: sMedian[0][1] };
      const sEnd = { x: sMedian[sMedian.length - 1][0], y: sMedian[sMedian.length - 1][1] };

      // 1. 计算起笔空间距离
      const startDist = this.getDistance(uStart, sStart);
      if (startDist > 150) {
        score -= 8;
        errors.push(`第 ${i + 1} 笔起笔位置偏差`);
      }

      // 2. 计算落笔空间距离
      const endDist = this.getDistance(uEnd, sEnd);
      if (endDist > 200) {
        score -= 5;
        errors.push(`第 ${i + 1} 笔收笔位置不准`);
      }

      // ====================================================================
      // Anti-Cheat (防作弊核心补丁)：对“行笔中心点”进行空间定锚
      // ====================================================================
      const uMidIndex = Math.floor(uStroke.length / 2);
      const sMidIndex = Math.floor(sMedian.length / 2);
      
      const uMidScaled = {
        x: uStroke[uMidIndex].x * this.scale,
        y: 1024 - (uStroke[uMidIndex].y * this.scale) + 124
      };
      const sMidPoint = {
        x: sMedian[sMidIndex][0],
        y: sMedian[sMidIndex][1]
      };
      
      const midDist = this.getDistance(uMidScaled, sMidPoint);
      if (midDist > 250) {
        score -= 10;
        errors.push(`第 ${i + 1} 笔行笔轨迹偏离 (没写在线上)`);
      }

      // ------------------------------------------------------------------
      // 核心算法升级 (Anti-Cheat)：笔画走向向量的余弦相似度分析
      // ------------------------------------------------------------------
      const vxU = uEnd.x - uStart.x;
      const vyU = uEnd.y - uStart.y;
      const vxS = sEnd.x - sStart.x;
      const vyS = sEnd.y - sStart.y;

      const magU = Math.sqrt(vxU * vxU + vyU * vyU);
      const magS = Math.sqrt(vxS * vxS + vyS * vyS);
      
      // 短点画不测算方向
      if (magU > 20 && magS > 20) {
        const dotProduct = vxU * vxS + vyU * vyS;
        const cosTheta = dotProduct / (magU * magS);
        
        // 余弦角 < 0.5 (即夹角 > 60 度)，方向严重偏离
        if (cosTheta < 0.5) {
          score -= 15;
          errors.push(`第 ${i + 1} 笔运笔方向严重偏离`);
        }
        // < 0 (即夹角 > 90 度)，倒插笔
        if (cosTheta < 0) {
          score -= 25;
          errors.push(`第 ${i + 1} 笔出现了倒插笔 (反向写)`);
        }
      }
    }

    // ====================================================================
    // 维度 3. 专家汇总聚合
    // ====================================================================
    score = Math.max(0, Math.round(score)); 
    
    if (score >= 85) {
      suggestions.push('书写非常规范，结构比例绝佳，继续保持！');
    } else if (score >= 60) {
      suggestions.push('基本结构正确，但请多留意笔画的起始与交接位置。');
    } else {
      suggestions.push('建议退回详情页重新观察红色笔顺动画，多加练习定能突破。');
    }

    return {
      score,
      errors: [...new Set(errors)], // Set 去重
      suggestions,
      isPassed: score >= 60
    };
  }

  private getDistance(p1: { x: number; y: number }, p2: { x: number; y: number }): number {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
  }
}
