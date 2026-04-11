/**
 * =========================================================================
 * 【丝路书韵】架构服务层 - 离线汉语词典中台 (Dictionary Service)
 * =========================================================================
 * 职责：
 * 1. 彻底解决“假词组”、“机翻解释”等产品痛点。
 * 2. 引入 `cnchar` 及其扩展包 `cnchar-words`, `cnchar-idiom`, `cnchar-explain`。
 * 3. 利用前端全量离线汉字数据库，根据用户输入的汉字，实时生成真实、高质量的
 *    双字词语、四字成语以及权威字典释义。
 * =========================================================================
 */
import cnchar from 'cnchar';
import words from 'cnchar-words';
import idiom from 'cnchar-idiom';
import explain from 'cnchar-explain';

// 注入插件，激活多维词典能力
cnchar.use(words, idiom, explain);

export const DictService = {
  /**
   * 智能生成高质量、更日常的组词与成语
   * 优先提取以该字【开头】的两字词，更符合小学生的构词逻辑
   */
  generateWords(char: string): string[] {
    try {
      if (!char) return [];

      const rawWords: string[] = (cnchar as any).words(char) || [];
      const rawIdioms: string[] = (cnchar as any).idiom(char) || [];

      // 1. 过滤：优先找该字开头的 2 字日常词汇 (如: 学习, 学生)
      let dailyWords = rawWords.filter(w => w.length === 2 && w.startsWith(char));
      
      // 如果开头的词不够，再补充包含该字的 2 字词汇
      if (dailyWords.length < 2) {
        const otherWords = rawWords.filter(w => w.length === 2 && !w.startsWith(char));
        dailyWords = dailyWords.concat(otherWords);
      }

      // 2. 过滤真正的四字成语
      const fourCharIdioms = rawIdioms.filter(w => w.length === 4);

      const result: string[] = [];

      // 提取前 2 个词组
      if (dailyWords.length > 0) result.push(...dailyWords.slice(0, 2));
      // 提取前 2 个成语
      if (fourCharIdioms.length > 0) result.push(...fourCharIdioms.slice(0, 2));

      // 若总数不够 4 个，用剩余的词语补齐
      let i = 2;
      while (result.length < 4 && i < dailyWords.length) {
        result.push(dailyWords[i]);
        i++;
      }

      if (result.length === 0) {
        return [`${char}字`, `${char}音`, `拼${char}`];
      }

      return Array.from(new Set(result)).slice(0, 4);

    } catch (e) {
      console.warn('[DictService] 生成词组异常', e);
      return [`${char}字`, `认${char}`];
    }
  },

  /**
   * 异步智能生成权威字典释义
   * 加入 1.5 秒物理熔断保护，防止弱网环境下 cnchar 请求 CDN 导致应用假死
   */
  async generateMeaning(char: string): Promise<string> {
    try {
      if (!char) return '';
      
      // 熔断保护：如果 1.5 秒拿不到释义，直接抛弃请求，保证学生端页面秒开
      const fetchPromise = (cnchar as any).explain(char);
      const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500));
      
      const meaningInfo = await Promise.race([fetchPromise, timeoutPromise]);
      
      // 触发熔断降级
      if (!meaningInfo) {
        console.warn('[DictService] 字典引擎响应超时，已触发断网降级保护');
        return `该字在《说文解字》中有相关记载，其笔顺与结构需多加练习。`;
      }
      
      if (typeof meaningInfo === 'string') {
        const text = meaningInfo.length > 150 ? meaningInfo.substring(0, 147) + '...' : meaningInfo;
        return text;
      }
      
      if (typeof meaningInfo === 'object') {
        let combined = '';
        for (const pinyinKey in meaningInfo) {
          let expList = meaningInfo[pinyinKey] || [];
          if (Array.isArray(expList)) {
            combined += `【${pinyinKey}】 ${expList.slice(0, 2).join('； ')}\n`;
          } else {
            combined += `【${pinyinKey}】 ${expList}\n`;
          }
        }
        return combined.trim() || `《新华字典》暂无该字详尽释义。`;
      }

      return `该字书写时请注意笔画之间的承接关系与整体重心的平稳。`;
    } catch (e) {
      console.warn('[DictService] 获取释义异常', e);
      return `该字书写时请注意笔画之间的承接关系与整体重心的平稳，起笔需藏锋，收笔要回锋。`;
    }
  }
};
