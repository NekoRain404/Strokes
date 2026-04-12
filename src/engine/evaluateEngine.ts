/**
 * =========================================================================
 * 【丝路书韵】核心引擎 - 本地智能评分引擎 (Evaluate Engine)
 * =========================================================================
 * 设计目标：
 * 1. 去掉旧版固定 1024/124 坐标补偿，避免面板位置或缩放稍有变化就整体跑偏。
 * 2. 使用“整字包围盒归一化 + 笔画重采样”进行比对，对轻微位置误差更稳。
 * 3. 继续保留教学上有意义的判定项：笔画数、笔顺、起收笔、轨迹、方向、长度。
 * =========================================================================
 */

import type { Stroke } from './writeEngine';

type VecPoint = { x: number; y: number };
type Bounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
};

export interface EvaluateResult {
  score: number;
  errors: string[];
  suggestions: string[];
  isPassed: boolean;
}

export class EvaluateEngine {
  private standardStrokes: VecPoint[][];
  private standardBounds: Bounds;
  private standardDiagonal: number;

  constructor(standardMedians: number[][][], canvasSize: number) {
    void canvasSize;
    this.standardStrokes = this.buildDisplaySpaceStandardStrokes(standardMedians);
    this.standardBounds = this.getBounds(this.standardStrokes.flat());
    this.standardDiagonal = Math.max(
      1,
      Math.hypot(this.standardBounds.width, this.standardBounds.height)
    );
  }

  evaluate(userStrokes: Stroke[]): EvaluateResult {
    let score = 100;
    const errors: string[] = [];
    const suggestions: string[] = [];

    if (!this.standardStrokes.length) {
      return {
        score: 0,
        errors: ['标准字库缺失'],
        suggestions: ['当前字缺少可评分的标准笔画数据。'],
        isPassed: false,
      };
    }

    const filteredUserStrokes = userStrokes.filter((stroke) => stroke.length >= 2);
    if (!filteredUserStrokes.length) {
      return {
        score: 0,
        errors: ['未采集到有效笔迹'],
        suggestions: ['请保持连续书写后再提交。'],
        isPassed: false,
      };
    }

    const normalizedUserStrokes = this.fitUserStrokesToStandardBounds(filteredUserStrokes);
    const standardCount = this.standardStrokes.length;
    const userCount = normalizedUserStrokes.length;

    if (userCount !== standardCount) {
      const diff = Math.abs(userCount - standardCount);
      score -= Math.min(diff * 10, 25);
      errors.push(userCount > standardCount ? '笔画数过多' : '笔画数不足');
    }

    const compareCount = Math.min(userCount, standardCount);
    for (let i = 0; i < compareCount; i += 1) {
      const userStroke = normalizedUserStrokes[i];
      const standardStroke = this.standardStrokes[i];
      const userStart = userStroke[0];
      const userEnd = userStroke[userStroke.length - 1];
      const standardStart = standardStroke[0];
      const standardEnd = standardStroke[standardStroke.length - 1];

      let bestMatchIndex = i;
      let minDistance = this.getDistance(userStart, standardStart);
      for (let j = 0; j < standardCount; j += 1) {
        if (j === i) continue;
        const otherStart = this.standardStrokes[j][0];
        const dist = this.getDistance(userStart, otherStart);
        if (dist < minDistance - this.standardDiagonal * 0.06) {
          bestMatchIndex = j;
          minDistance = dist;
        }
      }

      if (bestMatchIndex !== i) {
        score -= 12;
        errors.push(`第 ${i + 1} 笔笔顺可能错误`);
        continue;
      }

      const sampleCount = Math.max(8, Math.min(24, standardStroke.length));
      const sampledUser = this.resampleStroke(userStroke, sampleCount);
      const sampledStandard = this.resampleStroke(standardStroke, sampleCount);
      const distances = sampledUser.map((point, index) =>
        this.getDistance(point, sampledStandard[index])
      );
      const averageDist = distances.reduce((sum, value) => sum + value, 0) / distances.length;
      const maxDist = Math.max(...distances);
      const startDist = this.getDistance(userStart, standardStart);
      const endDist = this.getDistance(userEnd, standardEnd);

      if (startDist > this.standardDiagonal * 0.09) {
        score -= 6;
        errors.push(`第 ${i + 1} 笔起笔位置偏差`);
      }

      if (endDist > this.standardDiagonal * 0.11) {
        score -= 5;
        errors.push(`第 ${i + 1} 笔收笔位置不准`);
      }

      if (averageDist > this.standardDiagonal * 0.08 || maxDist > this.standardDiagonal * 0.18) {
        score -= 10;
        errors.push(`第 ${i + 1} 笔行笔轨迹偏离`);
      }

      const vxU = userEnd.x - userStart.x;
      const vyU = userEnd.y - userStart.y;
      const vxS = standardEnd.x - standardStart.x;
      const vyS = standardEnd.y - standardStart.y;
      const magU = Math.sqrt(vxU * vxU + vyU * vyU);
      const magS = Math.sqrt(vxS * vxS + vyS * vyS);
      if (magU > 20 && magS > 20) {
        const cosTheta = (vxU * vxS + vyU * vyS) / (magU * magS);
        if (cosTheta < 0) {
          score -= 18;
          errors.push(`第 ${i + 1} 笔方向反了`);
        } else if (cosTheta < 0.45) {
          score -= 10;
          errors.push(`第 ${i + 1} 笔运笔方向偏差较大`);
        }
      }

      const userLength = this.getStrokeLength(userStroke);
      const standardLength = Math.max(1, this.getStrokeLength(standardStroke));
      const lengthRatio = userLength / standardLength;
      if (lengthRatio < 0.45 || lengthRatio > 1.9) {
        score -= 6;
        errors.push(`第 ${i + 1} 笔长短比例不稳`);
      }
    }

    score = Math.max(0, Math.round(score));

    if (score >= 85) {
      suggestions.push('书写非常规范，继续保持。');
    } else if (score >= 60) {
      suggestions.push('整体结构基本正确，重点留意起笔、收笔和运笔方向。');
    } else {
      suggestions.push('建议放慢速度，逐笔对照动画练习。');
    }

    return {
      score,
      errors: [...new Set(errors)],
      suggestions,
      isPassed: score >= 60,
    };
  }

  private buildDisplaySpaceStandardStrokes(medians: number[][][]): VecPoint[][] {
    if (!medians.length) return [];
    const rawPoints = medians.flat().map((point) => ({ x: point[0], y: point[1] }));
    const bounds = this.getBounds(rawPoints);
    const flipY = (y: number) => bounds.minY + bounds.maxY - y;
    return medians.map((stroke) =>
      stroke.map((point) => ({
        x: point[0],
        y: flipY(point[1]),
      }))
    );
  }

  private getBounds(points: VecPoint[]): Bounds {
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    return {
      minX,
      minY,
      maxX,
      maxY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
    };
  }

  private fitUserStrokesToStandardBounds(userStrokes: Stroke[]): VecPoint[][] {
    const rawPoints = userStrokes.flat().map((point) => ({ x: point.x, y: point.y }));
    const userBounds = this.getBounds(rawPoints);
    const scale = Math.min(
      this.standardBounds.width / userBounds.width,
      this.standardBounds.height / userBounds.height
    );
    const scaledWidth = userBounds.width * scale;
    const scaledHeight = userBounds.height * scale;
    const offsetX =
      this.standardBounds.minX +
      (this.standardBounds.width - scaledWidth) / 2 -
      userBounds.minX * scale;
    const offsetY =
      this.standardBounds.minY +
      (this.standardBounds.height - scaledHeight) / 2 -
      userBounds.minY * scale;

    return userStrokes.map((stroke) =>
      stroke.map((point) => ({
        x: point.x * scale + offsetX,
        y: point.y * scale + offsetY,
      }))
    );
  }

  private resampleStroke(stroke: VecPoint[], sampleCount: number): VecPoint[] {
    if (stroke.length <= 1) {
      return Array.from({ length: sampleCount }, () => ({ ...stroke[0] }));
    }

    const totalLength = this.getStrokeLength(stroke);
    if (totalLength === 0) {
      return Array.from({ length: sampleCount }, () => ({ ...stroke[0] }));
    }

    const interval = totalLength / (sampleCount - 1);
    const sampled: VecPoint[] = [{ ...stroke[0] }];
    let accumulated = 0;
    let previous = stroke[0];
    let targetDistance = interval;

    for (let i = 1; i < stroke.length; i += 1) {
      const current = stroke[i];
      let segmentLength = this.getDistance(previous, current);
      while (
        segmentLength > 0 &&
        accumulated + segmentLength >= targetDistance &&
        sampled.length < sampleCount - 1
      ) {
        const ratio = (targetDistance - accumulated) / segmentLength;
        const point = {
          x: previous.x + (current.x - previous.x) * ratio,
          y: previous.y + (current.y - previous.y) * ratio,
        };
        sampled.push(point);
        previous = point;
        segmentLength = this.getDistance(previous, current);
        accumulated = targetDistance;
        targetDistance += interval;
      }
      accumulated += segmentLength;
      previous = current;
    }

    while (sampled.length < sampleCount - 1) {
      sampled.push({ ...stroke[stroke.length - 1] });
    }
    sampled.push({ ...stroke[stroke.length - 1] });
    return sampled;
  }

  private getStrokeLength(stroke: VecPoint[]): number {
    let total = 0;
    for (let i = 1; i < stroke.length; i += 1) {
      total += this.getDistance(stroke[i - 1], stroke[i]);
    }
    return total;
  }

  private getDistance(p1: VecPoint, p2: VecPoint): number {
    return Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
  }
}
