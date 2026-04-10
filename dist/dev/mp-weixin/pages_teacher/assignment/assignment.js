"use strict";
const common_vendor = require("../../common/vendor.js");
const _sfc_main = /* @__PURE__ */ common_vendor.defineComponent({
  __name: "assignment",
  setup(__props) {
    const selectedChars = common_vendor.ref([]);
    const searchKey = common_vendor.ref("");
    const results = common_vendor.ref([]);
    const practiceCount = common_vendor.ref(3);
    const deadline = common_vendor.ref("2026-04-11");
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
    const addChar = (char) => {
      if (!selectedChars.value.includes(char)) {
        selectedChars.value.push(char);
      }
      searchKey.value = "";
      results.value = [];
    };
    const removeChar = (char) => {
      selectedChars.value = selectedChars.value.filter((c) => c !== char);
    };
    const changeCount = (val) => {
      practiceCount.value = Math.max(1, practiceCount.value + val);
    };
    const submitAssignment = () => {
      const assignment = {
        chars: selectedChars.value,
        count: practiceCount.value,
        deadline: deadline.value,
        time: Date.now()
      };
      common_vendor.index.setStorageSync("current_assignment", assignment);
      common_vendor.index.showToast({ title: "作业已成功下发", icon: "success" });
      setTimeout(() => common_vendor.index.navigateBack(), 1500);
    };
    const goBack = () => common_vendor.index.navigateBack();
    common_vendor.onMounted(loadIndex);
    return (_ctx, _cache) => {
      return common_vendor.e({
        a: common_vendor.o(goBack),
        b: common_vendor.t(selectedChars.value.length),
        c: common_vendor.f(selectedChars.value, (char, k0, i0) => {
          return {
            a: common_vendor.t(char),
            b: char,
            c: common_vendor.o(($event) => removeChar(char), char)
          };
        }),
        d: selectedChars.value.length === 0
      }, selectedChars.value.length === 0 ? {} : {}, {
        e: common_vendor.o(($event) => changeCount(-1)),
        f: common_vendor.t(practiceCount.value),
        g: common_vendor.o(($event) => changeCount(1)),
        h: common_vendor.t(deadline.value),
        i: common_vendor.o([($event) => searchKey.value = $event.detail.value, onSearch]),
        j: searchKey.value,
        k: searchKey.value
      }, searchKey.value ? {
        l: common_vendor.f(results.value, (char, k0, i0) => {
          return {
            a: common_vendor.t(char),
            b: char,
            c: common_vendor.o(($event) => addChar(char), char)
          };
        })
      } : {}, {
        m: selectedChars.value.length === 0,
        n: common_vendor.o(submitAssignment)
      });
    };
  }
});
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-6fa41241"]]);
wx.createPage(MiniProgramPage);
