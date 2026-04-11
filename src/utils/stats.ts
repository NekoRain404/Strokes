/**
 * =========================================================================
 * 【丝路书韵】底层通用引擎 - 纯函数数学汇算中台 (Stats Utils)
 * =========================================================================
 * 架构职责：
 * 1. 作为纯粹无副作用的工具箱 (Pure Functions)，避免污染业务组件内部状态。
 * 2. 接收来自系统的海量散乱 PracticeRecord 数组，经过极速规约与归并算法，
 *    压榨出能够直接驱动 UI 画面的核心高级对象 (`TeacherStats`)。
 * 3. 使用 `Map` 树脂结构快速解决频率统计等 CPU 密集型 O(n) 操作。
 * =========================================================================
 */

// 定义单个颗粒度的练字元数据骨架
export interface PracticeRecord {
  char: string;     // 针对学习的核心汉字
  score: number;    // 底层引擎跑出的真实得分
  time: number;     // 事件流逝时间戳
  errors: string[]; // 病理级报错集 (用于后续归类哪类错题高频)
}

// 定义经过大脑聚合器计算后的教委展示报表宏观图谱
export interface TeacherStats {
  avgScore: number;           // 整个班级群的水平折线
  totalPracticeCount: number; // 宏观吞吐量
  passRate: number;           // 合格基准达标率
  errorRank: {                // 按照“问题严重度”切割生成的易错生字黑榜数组
    char: string; 
    errorCount: number; 
    avgScore: number 
  }[];
}

/**
 * 引擎方法：执行全面体检与聚合映射 (Map-Reduce Core)
 * 
 * @param records  全域无序记录大表 
 * @returns TeacherStats  结构完整立体的班级报告切片
 */
export const aggregateStats = (records: PracticeRecord[]): TeacherStats => {
  // 零数据防御机制拦截
  if (records.length === 0) {
    return { avgScore: 0, totalPracticeCount: 0, passRate: 0, errorRank: [] };
  }

  // 1. O(n) 计算大盘总分，并挖掘出及格 (>=60) 基数
  const totalScore = records.reduce((sum, r) => sum + r.score, 0);
  const passCount = records.filter(r => r.score >= 60).length;

  // 2. 建立针对【字维度】的高速散列表 (Map 集合)
  // 用于归并每个字的单独总分、练习次数、并累加所有包含的病理错误数量
  const charMap = new Map<string, { totalScore: number; count: number; errorCount: number }>();
  
  records.forEach(r => {
    // 若不存在则初始化容器
    const data = charMap.get(r.char) || { totalScore: 0, count: 0, errorCount: 0 };
    data.totalScore += r.score;
    data.count += 1;
    data.errorCount += r.errors.length;
    charMap.set(r.char, data); // 覆写入 Map 内存
  });

  // 3. 抽取排行榜运算链：解析、排序、截断 (Chain Operations)
  const errorRank = Array.from(charMap.entries())
    .map(([char, data]) => ({
      char,
      errorCount: data.errorCount,
      avgScore: Math.round(data.totalScore / data.count) // 计算单字的局部平均分
    }))
    // 执行降序快排，将“错得最离谱”的汉字沉淀到最上方
    .sort((a, b) => b.errorCount - a.errorCount)
    // 保护性能屏障，界面仅抛出威胁最高的 Top 5
    .slice(0, 5); 

  // 打包并返回完全形态的数据矩阵
  return {
    avgScore: Math.round(totalScore / records.length),
    totalPracticeCount: records.length,
    passRate: Math.round((passCount / records.length) * 100),
    errorRank
  };
};
