"use strict";
const common_vendor = require("../common/vendor.js");
const engine_strokeEngine = require("../engine/strokeEngine.js");
const _sfc_main = /* @__PURE__ */ common_vendor.defineComponent({
  __name: "StrokePlayer",
  props: {
    char: { type: String, required: true },
    size: { type: Number, default: 300 },
    speed: { type: Number, default: 800 },
    showControls: { type: Boolean, default: true }
  },
  setup(__props) {
    const props = __props;
    let engine = null;
    let charData = null;
    let currentStrokeIndex = 0;
    let isAnimating = false;
    const isLoading = common_vendor.ref(false);
    const initEngine = () => {
      const query = common_vendor.index.createSelectorQuery();
      query.select("#strokeCanvas").fields({ node: true, size: true, context: true }).exec((res) => {
        let ctx;
        if (res[0] && res[0].node) {
          ctx = res[0].node.getContext("2d");
        } else {
          ctx = common_vendor.index.createCanvasContext("strokeCanvas");
        }
        engine = new engine_strokeEngine.StrokeEngine(ctx, props.size);
        loadCharData();
      });
    };
    const loadCharData = async () => {
      if (!props.char)
        return;
      isLoading.value = true;
      common_vendor.index.request({
        url: `/static/chars/${props.char}.json`,
        success: (res) => {
          charData = res.data;
          handleReplay();
        },
        fail: () => {
          console.error("无法加载汉字数据:", props.char);
        },
        complete: () => {
          isLoading.value = false;
        }
      });
    };
    const handleReplay = () => {
      if (!engine || !charData || isAnimating)
        return;
      currentStrokeIndex = 0;
      engine.clear();
      engine.drawTianGrid();
      startAnimation();
    };
    const startAnimation = async () => {
      isAnimating = true;
      for (let i = 0; i < charData.strokes.length; i++) {
        if (!isAnimating)
          break;
        await animateStroke(i);
      }
      isAnimating = false;
    };
    const animateStroke = (index) => {
      return new Promise((resolve) => {
        if (!engine)
          return resolve(null);
        let progress = 0;
        const step = () => {
          progress += 0.15;
          engine.clear();
          engine.drawTianGrid();
          for (let j = 0; j < index; j++) {
            engine.drawStroke(charData.strokes[j], 1, "#333");
          }
          engine.drawStroke(charData.strokes[index], progress, "#c04848");
          if (progress < 1) {
            setTimeout(step, 20);
          } else {
            setTimeout(resolve, 300);
          }
        };
        step();
      });
    };
    const handlePlayNext = () => {
      if (!engine || !charData || isAnimating)
        return;
      if (currentStrokeIndex === 0)
        engine.clear();
      if (currentStrokeIndex < charData.strokes.length) {
        engine.drawStroke(charData.strokes[currentStrokeIndex], 1, "#333");
        currentStrokeIndex++;
      } else {
        currentStrokeIndex = 0;
        handleReplay();
      }
    };
    common_vendor.onMounted(initEngine);
    common_vendor.watch(() => props.char, loadCharData);
    return (_ctx, _cache) => {
      return common_vendor.e({
        a: __props.size + "px",
        b: __props.size + "px",
        c: isLoading.value
      }, isLoading.value ? {} : {}, {
        d: __props.size + "px",
        e: __props.size + "px",
        f: __props.showControls
      }, __props.showControls ? {
        g: common_vendor.o(handleReplay),
        h: common_vendor.o(handlePlayNext)
      } : {});
    };
  }
});
const Component = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-9ca3cbac"]]);
wx.createComponent(Component);
