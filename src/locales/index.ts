/**
 * =========================================================================
 * 【丝路书韵】多语言国际化配置中心 (Vue-i18n Configuration)
 * =========================================================================
 * 架构职责：
 * 1. 构建符合新疆本土教学特色的大前端多语言基座。
 * 2. 静态导入并聚合三大语系的资源字典 (汉语、维语、哈语)。
 * 3. 对接本地持久化缓存，实现应用重启时的自适应语言装载机制。
 * =========================================================================
 */
import { createI18n } from 'vue-i18n';

// 导入静态 JSON 语料库
import zhHans from './zh-Hans.json'; // 简体中文
import ug from './ug.json';          // 维吾尔文
import kk from './kk.json';          // 哈萨克文

const i18n = createI18n({
  // 停用 legacy 模式，完全拥抱 Vue 3 Composition API 的 useI18n
  legacy: false, 
  
  // 初始化语言读取：首选 Storage 缓存，缺省回退至简体中文
  locale: uni.getStorageSync('locale') || 'zh-Hans',
  
  // 容错机制：当对应词条在当前语言中缺失时，无缝向中文版本回溯
  fallbackLocale: 'zh-Hans',
  
  // 注入语料词典树
  messages: {
    'zh-Hans': zhHans,
    ug: ug,
    kk: kk,
  },
});

export default i18n;
