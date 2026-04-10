"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_stats = require("../../utils/stats.js");
const _sfc_main = /* @__PURE__ */ common_vendor.defineComponent({
  __name: "index",
  setup(__props) {
    const stats = common_vendor.ref({ avgScore: 0, totalPracticeCount: 0, passRate: 0, errorRank: [] });
    const loadStats = () => {
      const records = common_vendor.index.getStorageSync("practice_records") || [];
      stats.value = utils_stats.aggregateStats(records);
    };
    const goTo = (page) => {
      common_vendor.index.navigateTo({ url: `/pages_teacher/${page}/${page}` });
    };
    const mockData = () => {
      const mockRecords = [
        { char: "永", score: 85, time: Date.now(), errors: [] },
        { char: "永", score: 45, time: Date.now(), errors: ["第1笔起点偏差"] },
        { char: "学", score: 92, time: Date.now(), errors: [] },
        { char: "学", score: 35, time: Date.now(), errors: ["笔画数不足"] },
        { char: "我", score: 30, time: Date.now(), errors: ["结构混乱"] }
      ];
      common_vendor.index.setStorageSync("practice_records", mockRecords);
      loadStats();
      common_vendor.index.showToast({ title: "数据已刷新" });
    };
    const backToSelect = () => common_vendor.index.reLaunch({ url: "/pages/index/index" });
    common_vendor.onMounted(loadStats);
    return (_ctx, _cache) => {
      var _a, _b, _c;
      return {
        a: common_vendor.t(stats.value.avgScore),
        b: common_vendor.t(((_a = stats.value.errorRank[0]) == null ? void 0 : _a.char) || "-"),
        c: common_vendor.t(stats.value.totalPracticeCount),
        d: common_vendor.t(((_b = stats.value.errorRank[0]) == null ? void 0 : _b.char) || "永"),
        e: common_vendor.t(((_c = stats.value.errorRank[0]) == null ? void 0 : _c.errorCount) || 0),
        f: common_vendor.o(($event) => goTo("assignment")),
        g: common_vendor.o(($event) => goTo("courseware")),
        h: common_vendor.o(mockData),
        i: common_vendor.o(backToSelect),
        j: common_vendor.f(stats.value.errorRank, (item, i, i0) => {
          return {
            a: common_vendor.t(i + 1),
            b: common_vendor.t(item.char),
            c: item.avgScore + "%",
            d: common_vendor.t(item.avgScore),
            e: i
          };
        })
      };
    };
  }
});
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-9d1408ae"]]);
wx.createPage(MiniProgramPage);
