/**
 * 丝路书韵 - 教学数据统计工具
 */

export interface PracticeRecord {
  char: string;
  score: number;
  time: number;
  errors: string[];
}

export interface TeacherStats {
  avgScore: number;
  totalPracticeCount: number;
  passRate: number;
  errorRank: { char: string; errorCount: number; avgScore: number }[];
}

export const aggregateStats = (records: PracticeRecord[]): TeacherStats => {
  if (records.length === 0) {
    return { avgScore: 0, totalPracticeCount: 0, passRate: 0, errorRank: [] };
  }

  const totalScore = records.reduce((sum, r) => sum + r.score, 0);
  const passCount = records.filter(r => r.score >= 60).length;

  // 统计每个字的错误情况
  const charMap = new Map<string, { totalScore: number; count: number; errorCount: number }>();
  
  records.forEach(r => {
    const data = charMap.get(r.char) || { totalScore: 0, count: 0, errorCount: 0 };
    data.totalScore += r.score;
    data.count += 1;
    data.errorCount += r.errors.length;
    charMap.set(r.char, data);
  });

  const errorRank = Array.from(charMap.entries())
    .map(([char, data]) => ({
      char,
      errorCount: data.errorCount,
      avgScore: Math.round(data.totalScore / data.count)
    }))
    .sort((a, b) => b.errorCount - a.errorCount) // 按错误数降序
    .slice(0, 5); // 取前 5 名

  return {
    avgScore: Math.round(totalScore / records.length),
    totalPracticeCount: records.length,
    passRate: Math.round((passCount / records.length) * 100),
    errorRank
  };
};
