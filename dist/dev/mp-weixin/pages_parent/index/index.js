"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = /* @__PURE__ */ common_vendor.defineComponent({
  __name: "index",
  setup(__props) {
    const todayStr = (/* @__PURE__ */ new Date()).toLocaleDateString();
    const todayStats = common_vendor.ref({ count: 0, avgScore: 0, progress: 0 });
    const recentRecords = common_vendor.ref([]);
    const latestError = common_vendor.ref(null);
    const loadParentData = () => {
      const records = common_vendor.index.getStorageSync("practice_records") || [];
      recentRecords.value = records.slice(-10).reverse();
      const today = (/* @__PURE__ */ new Date()).setHours(0, 0, 0, 0);
      const todayRecords = records.filter((r) => r.time >= today);
      if (todayRecords.length > 0) {
        const totalScore = todayRecords.reduce((s, r) => s + r.score, 0);
        todayStats.value = {
          count: todayRecords.length,
          avgScore: Math.round(totalScore / todayRecords.length),
          progress: 15
          // 模拟进步率
        };
        const errorRecord = todayRecords.find((r) => r.errors.length > 0);
        if (errorRecord) {
          latestError.value = {
            char: errorRecord.char,
            msg: errorRecord.errors[0],
            msgUg: "قەلەم ئۇچى ئورنىدا ئازراق خاتالىق كۆرۈلدى"
            // 模拟维语翻译
          };
        }
      }
    };
    const backToSelect = () => {
      common_vendor.index.reLaunch({ url: "/pages/index/index" });
    };
    const toggleLang = () => {
      common_vendor.index.showActionSheet({
        itemList: ["简体中文", "ئۇيغۇرچە (维语)", "Қазақша (哈语)"],
        success: (res) => {
          console.log("选择语言:", res.tapIndex);
        }
      });
    };
    common_vendor.onMounted(() => {
      loadParentData();
    });
    return (_ctx, _cache) => {
      return common_vendor.e({
        a: common_vendor.t(common_vendor.unref(todayStr)),
        b: common_vendor.o(toggleLang),
        c: common_vendor.t(todayStats.value.count),
        d: common_vendor.t(todayStats.value.avgScore),
        e: common_vendor.t(todayStats.value.progress),
        f: latestError.value
      }, latestError.value ? {
        g: common_vendor.t(latestError.value.char),
        h: common_vendor.t(latestError.value.msg),
        i: common_vendor.t(latestError.value.char),
        j: common_vendor.t(latestError.value.msgUg)
      } : {}, {
        k: common_vendor.f(recentRecords.value, (r, i, i0) => {
          return {
            a: common_vendor.t(r.char),
            b: common_vendor.t(r.score),
            c: r.score < 60 ? 1 : "",
            d: i
          };
        }),
        l: common_vendor.o(backToSelect)
      });
    };
  }
});
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-caf53509"]]);
wx.createPage(MiniProgramPage);
