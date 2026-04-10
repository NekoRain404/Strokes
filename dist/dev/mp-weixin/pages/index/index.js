"use strict";
const common_vendor = require("../../common/vendor.js");
const store_app = require("../../store/app.js");
const _sfc_main = /* @__PURE__ */ common_vendor.defineComponent({
  __name: "index",
  setup(__props) {
    const { t, locale } = common_vendor.useI18n();
    const appStore = store_app.useAppStore();
    const currentLocale = common_vendor.computed(() => locale.value);
    const changeLocale = (lang) => {
      locale.value = lang;
      appStore.setLocale(lang);
    };
    const selectRole = (role) => {
      appStore.setRole(role);
      const urlMap = {
        student: "/pages_student/index/index",
        teacher: "/pages_teacher/index/index",
        parent: "/pages_parent/index/index"
      };
      common_vendor.index.reLaunch({ url: urlMap[role] });
    };
    return (_ctx, _cache) => {
      return {
        a: currentLocale.value === "zh-Hans" ? 1 : "",
        b: common_vendor.o(($event) => changeLocale("zh-Hans")),
        c: currentLocale.value === "ug" ? 1 : "",
        d: common_vendor.o(($event) => changeLocale("ug")),
        e: currentLocale.value === "kk" ? 1 : "",
        f: common_vendor.o(($event) => changeLocale("kk")),
        g: common_vendor.t(common_vendor.unref(t)("role.student")),
        h: common_vendor.o(($event) => selectRole("student")),
        i: common_vendor.t(common_vendor.unref(t)("role.teacher")),
        j: common_vendor.o(($event) => selectRole("teacher")),
        k: common_vendor.t(common_vendor.unref(t)("role.parent")),
        l: common_vendor.o(($event) => selectRole("parent"))
      };
    };
  }
});
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-83a5a03c"]]);
wx.createPage(MiniProgramPage);
