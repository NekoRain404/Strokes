"use strict";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const common_vendor = require("./common/vendor.js");
const locales_index = require("./locales/index.js");
if (!Math) {
  "./pages/index/index.js";
  "./pages_student/index/index.js";
  "./pages_teacher/index/index.js";
  "./pages_parent/index/index.js";
  "./pages_student/charDetail/charDetail.js";
  "./pages_student/writePractice/writePractice.js";
  "./pages_teacher/assignment/assignment.js";
  "./pages_teacher/courseware/courseware.js";
}
const _sfc_main = /* @__PURE__ */ common_vendor.defineComponent({
  __name: "App",
  setup(__props) {
    common_vendor.onLaunch(() => {
      console.log("App Launch");
    });
    common_vendor.onShow(() => {
      console.log("App Show");
    });
    common_vendor.onHide(() => {
      console.log("App Hide");
    });
    return () => {
    };
  }
});
function createApp() {
  const app = common_vendor.createSSRApp(_sfc_main);
  const pinia = common_vendor.createPinia();
  app.use(pinia);
  app.use(locales_index.i18n);
  return {
    app,
    Pinia: pinia
    // 为兼容某些 UniApp 插件提供
  };
}
createApp().app.mount("#app");
exports.createApp = createApp;
