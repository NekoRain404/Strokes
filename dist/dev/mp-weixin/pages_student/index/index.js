"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = /* @__PURE__ */ common_vendor.defineComponent({
  __name: "index",
  setup(__props) {
    const { t } = common_vendor.useI18n();
    const searchKey = common_vendor.ref("");
    const results = common_vendor.ref([]);
    const history = common_vendor.ref(["我", "学", "习", "汉", "字"]);
    const isAiLoading = common_vendor.ref(false);
    const aiMode = common_vendor.ref("");
    let allChars = [];
    const loadIndex = async () => {
      const res = await Promise.resolve(require("../../data/char_index.js"));
      allChars = res.default;
    };
    const onSearch = () => {
      const key = searchKey.value.trim();
      if (!key) {
        results.value = [];
        return;
      }
      results.value = allChars.filter((c) => c.includes(key)).slice(0, 10);
    };
    const simulateAI = (mode) => {
      aiMode.value = mode;
      isAiLoading.value = true;
      setTimeout(() => {
        isAiLoading.value = false;
        goToDetail("永");
      }, 2e3);
    };
    const goToDetail = (char) => {
      common_vendor.index.navigateTo({ url: `/pages_student/charDetail/charDetail?char=${char}` });
    };
    common_vendor.onMounted(loadIndex);
    return (_ctx, _cache) => {
      return common_vendor.e({
        a: common_vendor.t(common_vendor.unref(t)("role.student")),
        b: common_vendor.unref(t)("common.search"),
        c: common_vendor.o([($event) => searchKey.value = $event.detail.value, onSearch]),
        d: searchKey.value,
        e: common_vendor.o(($event) => simulateAI("OCR")),
        f: common_vendor.o(($event) => simulateAI("Voice")),
        g: isAiLoading.value
      }, isAiLoading.value ? {
        h: common_vendor.t(aiMode.value === "OCR" ? "识别教材" : "分析语音")
      } : {}, {
        i: searchKey.value
      }, searchKey.value ? {
        j: common_vendor.f(results.value, (char, index, i0) => {
          return {
            a: common_vendor.t(char),
            b: char,
            c: index * 0.05 + "s",
            d: common_vendor.o(($event) => goToDetail(char), char)
          };
        })
      } : {}, {
        k: !searchKey.value
      }, !searchKey.value ? {
        l: common_vendor.f(history.value, (char, k0, i0) => {
          return {
            a: common_vendor.t(char),
            b: char,
            c: common_vendor.o(($event) => goToDetail(char), char)
          };
        }),
        m: common_vendor.o(($event) => goToDetail("永"))
      } : {});
    };
  }
});
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-680fdc1c"]]);
wx.createPage(MiniProgramPage);
