"use strict";
const common_vendor = require("../common/vendor.js");
const useAppStore = common_vendor.defineStore("app", {
  state: () => ({
    role: common_vendor.index.getStorageSync("role") || null,
    locale: common_vendor.index.getStorageSync("locale") || "zh-Hans"
  }),
  actions: {
    setRole(role) {
      this.role = role;
      common_vendor.index.setStorageSync("role", role);
    },
    setLocale(locale) {
      this.locale = locale;
      common_vendor.index.setStorageSync("locale", locale);
    }
  }
});
exports.useAppStore = useAppStore;
