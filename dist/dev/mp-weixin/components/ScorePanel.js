"use strict";
const common_vendor = require("../common/vendor.js");
const _sfc_main = /* @__PURE__ */ common_vendor.defineComponent({
  __name: "ScorePanel",
  props: {
    result: {}
  },
  emits: ["retry", "next"],
  setup(__props) {
    const props = __props;
    const scoreLevel = common_vendor.computed(() => {
      if (!props.result)
        return "";
      if (props.result.score >= 85)
        return "lvl-s";
      if (props.result.score >= 60)
        return "lvl-a";
      return "lvl-b";
    });
    const statusText = common_vendor.computed(() => {
      if (!props.result)
        return "";
      if (props.result.score >= 85)
        return "笔下生花 · 优秀";
      if (props.result.score >= 60)
        return "中规中矩 · 及格";
      return "再接再厉 · 待改进";
    });
    return (_ctx, _cache) => {
      var _a, _b, _c, _d;
      return common_vendor.e({
        a: common_vendor.t((_a = _ctx.result) == null ? void 0 : _a.score),
        b: common_vendor.n(scoreLevel.value),
        c: common_vendor.t(statusText.value),
        d: (_b = _ctx.result) == null ? void 0 : _b.errors.length
      }, ((_c = _ctx.result) == null ? void 0 : _c.errors.length) ? {
        e: common_vendor.f(_ctx.result.errors, (err, k0, i0) => {
          return {
            a: common_vendor.t(err),
            b: err
          };
        })
      } : {}, {
        f: common_vendor.t((_d = _ctx.result) == null ? void 0 : _d.suggestions[0]),
        g: common_vendor.o(($event) => _ctx.$emit("retry")),
        h: common_vendor.o(($event) => _ctx.$emit("next"))
      });
    };
  }
});
const Component = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-3e448db0"]]);
wx.createComponent(Component);
