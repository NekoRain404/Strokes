/**
 * =========================================================================
 * 【丝路书韵】核心引擎 - 本地智能评分引擎 (Evaluate Engine)
 * =========================================================================
 * 架构职责：
 * 1. 基于数学坐标系比对技术，实现毫秒级的全离线实时 AI 评分。
 * 2. 将用户手写的不规则尺寸轨迹，缩放映射至 1024x1024 的标准化参考系。
 * 3. 通过测量“起笔偏差”、“落笔偏差”、“笔画数目”生成多维度的诊断报告。
 * =========================================================================
 */

import type { Stroke } from './writeEngine';

// 结构化测评报告产物
export interface EvaluateResult {
  score: number;          // 最终综合得分 (0-100)
  errors: string[];       // 发现的具体病理级错误 (如：起笔严重偏离)
  suggestions: string[];  // 给学生的友善指导建议
  isPassed: boolean;      // 结业判定阈值标识
}

export class EvaluateEngine {
  private standardMedians: number[][][]; // 字典库的标准中线数据 [笔画index][点index][x, y]
  private canvasSize: number;            // 当前界面的实际手写面板尺寸
  private scale: number;                 // 屏幕域向标准域的转换系数

  /**
   * 初始化诊断器
   * @param standardMedians 目标汉字的底层骨架坐标阵列
   * @param canvasSize 运行时 UI 面板宽度
   */
  constructor(standardMedians: number[][][], canvasSize: number) {
    this.standardMedians = standardMedians;
    this.canvasSize = canvasSize;
    // 建立 1024 映射系数
    this.scale = 1024 / canvasSize;
  }

  /**
   * 启动全面诊断体检
   * @param userStrokes 从 WriteEngine 获取的采集坐标体系
   * @returns EvaluateResult 结构化的评测大表
   */
  evaluate(userStrokes: Stroke[]): EvaluateResult {
    let score = 100; // 满分基底
    const errors: string[] = [];
    const suggestions: string[] = [];

    // ====================================================================
    // 维度 1. 结构学效验：检查笔顺数目是否合规 (核心高权重惩罚，最多扣30分)
    // ====================================================================
    const standardCount = this.standardMedians.length;
    const userCount = userStrokes.length;

    if (userCount !== standardCount) {
      const diff = Math.abs(userCount - standardCount);
      const penalty = Math.min(diff * 15, 30); // 每多/少一笔扣15分
      score -= penalty;
      errors.push(userCount > standardCount ? '笔画数过多' : '笔画数不足');
    }

    // ====================================================================
    // 维度 2. 形态学校验：逐笔进行数学映射比对
    // ====================================================================
    const compareCount = Math.min(userCount, standardCount);
    for (let i = 0; i < compareCount; i++) {
      const uStroke = userStrokes[i];
      const sMedian = this.standardMedians[i];

      // 将用户的杂乱坐标规范化映射到 1024 坐标系中，并作 124 的中心平衡补偿
      // 这里的 Y 轴处理必须与 StrokeEngine 完全同步，保证评判的绝对公平性
      const uStart = { 
        x: uStroke[0].x * this.scale, 
        y: 1024 - (uStroke[0].y * this.scale) + 124 
      };
      const uEnd = { 
        x: uStroke[uStroke.length - 1].x * this.scale, 
        y: 1024 - (uStroke[uStroke.length - 1].y * this.scale) + 124
      };
      
      // 提取权威标准数据的起止坐标
      const sStart = { x: sMedian[0][0], y: sMedian[0][1] };
      const sEnd = { x: sMedian[sMedian.length - 1][0], y: sMedian[sMedian.length - 1][1] };

      // 计算起笔空间欧式距离
      const startDist = this.getDistance(uStart, sStart);
      if (startDist > 150) { // 约 15% 的宏观宽容度阈值
        score -= 8;
        errors.push(`第 ${i + 1} 笔起笔位置偏差较大`);
      }

      // 计算落笔空间欧式距离
      const endDist = this.getDistance(uEnd, sEnd);
      if (endDist > 200) { // 落笔给予更高宽容度，鼓励自然书写的甩尾动作
        score -= 5;
        errors.push(`第 ${i + 1} 笔收笔位置不准`);
      }
    }

    // ====================================================================
    // 维度 3. 专家汇总聚合
    // ====================================================================
    score = Math.max(0, Math.round(score)); // 兜底防止负分
    
    // 生成启发式建议文本
    if (score >= 85) {
      suggestions.push('书写非常规范，结构比例绝佳，继续保持！');
    } else if (score >= 60) {
      suggestions.push('基本结构正确，但请多留意笔画的起始与交接位置。');
    } else {
      suggestions.push('建议退回详情页重新观察红色笔顺动画，多加练习定能突破。');
    }

    return {
      score,
      errors: [...new Set(errors)], // 利用 Set 进行去重，防止输出冗余警报
      suggestions,
      isPassed: score >= 60
    };
  }

  /**
   * 几何工具函数：计算二维平面中两点的欧氏距离
   */
  private getDistance(p1: { x: number; y: number }, p2: { x: number; y: number }): number {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
  }
}
