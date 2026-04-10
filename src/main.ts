import { createSSRApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import i18n from "./locales";

export function createApp() {
  const app = createSSRApp(App);
  const pinia = createPinia();

  app.use(pinia);
  app.use(i18n);

  return {
    app,
    Pinia: pinia, // 为兼容某些 UniApp 插件提供
  };
}
