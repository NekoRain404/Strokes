"use strict";
const common_vendor = require("../common/vendor.js");
const engine_writeEngine = require("../engine/writeEngine.js");
const _sfc_main = /* @__PURE__ */ common_vendor.defineComponent({
  __name: "TianGridCanvas",
  props: {
    size: { type: Number, default: 300 }
  },
  emits: ["submit"],
  setup(__props, { emit: __emit }) {
    const props = __props;
    const emit = __emit;
    let engine = null;
    let canvasRect = null;
    const initEngine = () => {
      const query = common_vendor.index.createSelectorQuery();
      query.select("#writeCanvas").fields({ node: true, size: true, context: true, rect: true }).exec((res) => {
        canvasRect = res[0];
        let ctx;
        if (res[0].node) {
          ctx = res[0].node.getContext("2d");
        } else {
          ctx = common_vendor.index.createCanvasContext("writeCanvas");
        }
        engine = new engine_writeEngine.WriteEngine(ctx, props.size);
      });
    };
    const getTouchPos = (e) => {
      const touch = e.touches[0];
      return {
        x: touch.pageX - canvasRect.left,
        y: touch.pageY - canvasRect.top
      };
    };
    const onTouchStart = (e) => {
      const { x, y } = getTouchPos(e);
      engine == null ? void 0 : engine.startStroke(x, y);
    };
    const onTouchMove = (e) => {
      const { x, y } = getTouchPos(e);
      engine == null ? void 0 : engine.moveStroke(x, y);
    };
    const onTouchEnd = () => {
      engine == null ? void 0 : engine.endStroke();
    };
    const onUndo = () => engine == null ? void 0 : engine.undo();
    const onClear = () => engine == null ? void 0 : engine.clear();
    const onSubmit = () => {
      const data = (engine == null ? void 0 : engine.getStrokesData()) || [];
      emit("submit", data);
    };
    common_vendor.onMounted(() => {
      setTimeout(initEngine, 200);
    });
    return (_ctx, _cache) => {
      return {
        a: __props.size + "px",
        b: __props.size + "px",
        c: common_vendor.o(onTouchStart),
        d: common_vendor.o(onTouchMove),
        e: common_vendor.o(onTouchEnd),
        f: __props.size + "px",
        g: __props.size + "px",
        h: common_vendor.o(onUndo),
        i: common_vendor.o(onClear),
        j: common_vendor.o(onSubmit)
      };
    };
  }
});
const Component = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-6a790067"]]);
wx.createComponent(Component);
