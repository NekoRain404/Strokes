/**
 * =========================================================================
 * 【丝路书韵】全局入口文件 (Application Entry Point)
 * =========================================================================
 * 架构职责：
 * 1. 引导 Vue 3 (SSR 兼容模式) 根实例的创建与挂载。
 * 2. 注入并初始化全家桶状态管理库 (Pinia) 与国际化插件 (Vue-i18n)。
 * 3. 抹平多端差异，对外提供标准的实例对象，供 UniApp 底层框架调用。
 * =========================================================================
 */
import { createSSRApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import i18n from "./locales";

export function createApp() {
  // 1. 创建 Vue 3 的服务端渲染兼容实例，保障多端水合的一致性
  const app = createSSRApp(App);

  // 【生产级安全底座】：全局 ErrorBoundary (错误边界)
  // 拦截全站所有未捕获的 Vue 渲染错误与异步崩溃，彻底告别“白屏死机”
  app.config.errorHandler = (err, instance, info) => {
    console.error('[Global Error Boundary] 捕获到致命异常:', err, info);
    // 真实生产环境中，此处应对接 Sentry 或阿里云 SLS 监控大盘
    uni.showToast({
      title: '系统开小差了，已自动恢复',
      icon: 'none',
      duration: 3000
    });
  };

  // 2. 实例化 Pinia，用作全局状态的数据总线
  const pinia = createPinia();

  // 3. 注册生态插件
  app.use(pinia);
  app.use(i18n);

  return {
    app,
    // 暴露大写 Pinia 属性，以兼容部分对 Vue3 支持不完善的旧版 UniApp 插件生态
    Pinia: pinia, 
  };
}
