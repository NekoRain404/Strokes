"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_stats = require("../../utils/stats.js");
if (!Math) {
  StrokePlayer();
}
const StrokePlayer = () => "../../components/StrokePlayer.js";
const _sfc_main = /* @__PURE__ */ common_vendor.defineComponent({
  __name: "courseware",
  setup(__props) {
    const currentSlide = common_vendor.ref(0);
    const stats = common_vendor.ref({ avgScore: 0, passRate: 0, errorRank: [] });
    const focusChars = common_vendor.ref(["永", "学", "我"]);
    const loadData = () => {
      const records = common_vendor.index.getStorageSync("practice_records") || [];
      stats.value = utils_stats.aggregateStats(records);
    };
    const nextSlide = () => {
      if (currentSlide.value < 5)
        currentSlide.value++;
    };
    const prevSlide = () => {
      if (currentSlide.value > 0)
        currentSlide.value--;
    };
    const exit = () => common_vendor.index.navigateBack();
    common_vendor.onMounted(loadData);
    return (_ctx, _cache) => {
      return common_vendor.e({
        a: currentSlide.value === 0
      }, currentSlide.value === 0 ? {
        b: common_vendor.t(stats.value.avgScore),
        c: common_vendor.t(stats.value.passRate)
      } : currentSlide.value === 1 ? {
        e: common_vendor.f(stats.value.errorRank, (item, i, i0) => {
          return {
            a: common_vendor.t(item.char),
            b: common_vendor.t(item.errorCount),
            c: i
          };
        })
      } : currentSlide.value >= 2 && currentSlide.value <= 4 ? {
        g: common_vendor.t(focusChars.value[currentSlide.value - 2]),
        h: common_vendor.p({
          char: focusChars.value[currentSlide.value - 2],
          size: 300
        })
      } : {}, {
        d: currentSlide.value === 1,
        f: currentSlide.value >= 2 && currentSlide.value <= 4,
        i: common_vendor.t(currentSlide.value + 1),
        j: common_vendor.o(prevSlide),
        k: currentSlide.value === 0,
        l: common_vendor.o(nextSlide),
        m: currentSlide.value === 5,
        n: common_vendor.o(exit)
      });
    };
  }
});
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-1b9e3d24"]]);
wx.createPage(MiniProgramPage);
