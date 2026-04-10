"use strict";
const common_vendor = require("../../common/vendor.js");
if (!Math) {
  StrokePlayer();
}
const StrokePlayer = () => "../../components/StrokePlayer.js";
const _sfc_main = /* @__PURE__ */ common_vendor.defineComponent({
  __name: "charDetail",
  setup(__props) {
    const currentChar = common_vendor.ref("");
    const charData = common_vendor.ref(null);
    const viewMode = common_vendor.ref("stroke");
    common_vendor.onLoad((options) => {
      if (options == null ? void 0 : options.char) {
        currentChar.value = options.char;
        loadCharInfo(options.char);
      }
    });
    const loadCharInfo = async (char) => {
      try {
        const res = await new Promise((resolve, reject) => {
          common_vendor.index.request({
            url: `/static/chars/${char}.json`,
            success: (res2) => resolve(res2.data),
            fail: reject
          });
        });
        charData.value = res;
      } catch (e) {
        console.error("加载失败", e);
      }
    };
    const goBack = () => common_vendor.index.navigateBack();
    const goToWrite = () => {
      common_vendor.index.navigateTo({
        url: `/pages_student/writePractice/writePractice?char=${currentChar.value}`
      });
    };
    return (_ctx, _cache) => {
      var _a, _b, _c, _d;
      return common_vendor.e({
        a: common_vendor.t(currentChar.value),
        b: viewMode.value === "stroke" ? 1 : "",
        c: common_vendor.o(($event) => viewMode.value = "stroke"),
        d: viewMode.value === "video" ? 1 : "",
        e: common_vendor.o(($event) => viewMode.value = "video"),
        f: viewMode.value === "stroke"
      }, viewMode.value === "stroke" ? {
        g: common_vendor.t(((_a = charData.value) == null ? void 0 : _a.pinyin) || "..."),
        h: common_vendor.t(currentChar.value)
      } : {}, {
        i: viewMode.value === "stroke"
      }, viewMode.value === "stroke" ? {
        j: common_vendor.p({
          char: currentChar.value,
          size: 260
        })
      } : {}, {
        k: common_vendor.t(currentChar.value),
        l: common_vendor.t(((_c = (_b = charData.value) == null ? void 0 : _b.strokes) == null ? void 0 : _c.length) || 0),
        m: common_vendor.f(((_d = charData.value) == null ? void 0 : _d.words) || ["基础", "练习", "进步"], (word, k0, i0) => {
          return {
            a: common_vendor.t(word),
            b: word
          };
        }),
        n: common_vendor.o(goBack),
        o: common_vendor.o(goToWrite)
      });
    };
  }
});
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-2a6e66a8"]]);
wx.createPage(MiniProgramPage);
