"use strict";
const common_vendor = require("../../common/vendor.js");
const engine_evaluateEngine = require("../../engine/evaluateEngine.js");
if (!Math) {
  (TianGridCanvas + ScorePanel)();
}
const TianGridCanvas = () => "../../components/TianGridCanvas.js";
const ScorePanel = () => "../../components/ScorePanel.js";
const _sfc_main = /* @__PURE__ */ common_vendor.defineComponent({
  __name: "writePractice",
  setup(__props) {
    const currentChar = common_vendor.ref("");
    const charData = common_vendor.ref(null);
    const showScore = common_vendor.ref(false);
    const evaluateResult = common_vendor.ref(null);
    common_vendor.onLoad((options) => {
      if (options == null ? void 0 : options.char) {
        currentChar.value = options.char;
        loadCharData(options.char);
      }
    });
    const loadCharData = async (char) => {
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
    const onEvaluate = (userStrokes) => {
      if (!charData.value)
        return;
      const engine = new engine_evaluateEngine.EvaluateEngine(charData.value.medians, 340);
      const result = engine.evaluate(userStrokes);
      evaluateResult.value = result;
      showScore.value = true;
      savePracticeRecord(result);
    };
    const savePracticeRecord = (result) => {
      const records = common_vendor.index.getStorageSync("practice_records") || [];
      const newRecord = {
        char: currentChar.value,
        score: result.score,
        time: Date.now(),
        errors: result.errors,
        role: "student"
      };
      records.push(newRecord);
      common_vendor.index.setStorageSync("practice_records", records);
      const assignment = common_vendor.index.getStorageSync("current_assignment");
      if (assignment && assignment.chars.includes(currentChar.value)) {
        console.log("作业进度更新");
      }
    };
    const onRetry = () => {
      showScore.value = false;
      evaluateResult.value = null;
    };
    const onNext = () => common_vendor.index.reLaunch({ url: "/pages_student/index/index" });
    const goBack = () => common_vendor.index.navigateBack();
    return (_ctx, _cache) => {
      var _a;
      return common_vendor.e({
        a: common_vendor.o(goBack),
        b: common_vendor.t(((_a = charData.value) == null ? void 0 : _a.pinyin) || "..."),
        c: common_vendor.t(currentChar.value),
        d: common_vendor.o(onEvaluate),
        e: common_vendor.p({
          size: 340
        }),
        f: showScore.value
      }, showScore.value ? {
        g: common_vendor.o(onRetry),
        h: common_vendor.o(onNext),
        i: common_vendor.p({
          result: evaluateResult.value
        }),
        j: common_vendor.o(onRetry)
      } : {});
    };
  }
});
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-3e87ee83"]]);
wx.createPage(MiniProgramPage);
