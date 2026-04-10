"use strict";
const aggregateStats = (records) => {
  if (records.length === 0) {
    return { avgScore: 0, totalPracticeCount: 0, passRate: 0, errorRank: [] };
  }
  const totalScore = records.reduce((sum, r) => sum + r.score, 0);
  const passCount = records.filter((r) => r.score >= 60).length;
  const charMap = /* @__PURE__ */ new Map();
  records.forEach((r) => {
    const data = charMap.get(r.char) || { totalScore: 0, count: 0, errorCount: 0 };
    data.totalScore += r.score;
    data.count += 1;
    data.errorCount += r.errors.length;
    charMap.set(r.char, data);
  });
  const errorRank = Array.from(charMap.entries()).map(([char, data]) => ({
    char,
    errorCount: data.errorCount,
    avgScore: Math.round(data.totalScore / data.count)
  })).sort((a, b) => b.errorCount - a.errorCount).slice(0, 5);
  return {
    avgScore: Math.round(totalScore / records.length),
    totalPracticeCount: records.length,
    passRate: Math.round(passCount / records.length * 100),
    errorRank
  };
};
exports.aggregateStats = aggregateStats;
