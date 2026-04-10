"use strict";
const common_vendor = require("../common/vendor.js");
const common$2 = {
  search: "搜索汉字",
  write: "开始书写",
  retry: "重新练习",
  submit: "提交测评",
  loading: "加载中...",
  confirm: "确认",
  cancel: "取消"
};
const role$2 = {
  select: "请选择您的身份",
  student: "学生端",
  teacher: "教师端",
  parent: "家长端"
};
const zhHans = {
  common: common$2,
  role: role$2
};
const common$1 = {
  search: "خەت ئىزدەش",
  write: "يازغىلى باشلاش",
  retry: "قايتا مەشىق قىلىش",
  submit: "باقالاشنى تاپشۇرۇش",
  loading: "يۈكلىنىۋاتىدۇ...",
  confirm: "جەزملەشتۈرۈش",
  cancel: "بىكار قىلىش"
};
const role$1 = {
  select: "كىملىكىڭىزنى تاللاڭ",
  student: "ئوقۇغۇچى",
  teacher: "ئوقۇتقۇچى",
  parent: "ئاتا-ئانا"
};
const ug = {
  common: common$1,
  role: role$1
};
const common = {
  search: "Іздеу",
  write: "Жазуды бастау",
  retry: "Қайта машықтану",
  submit: "Бағалауға тапсыру",
  loading: "Жүктелуде...",
  confirm: "Растау",
  cancel: "Болдырмау"
};
const role = {
  select: "Рөліңізді таңдаңыз",
  student: "Оқушы",
  teacher: "Мұғалім",
  parent: "Ата-ана"
};
const kk = {
  common,
  role
};
const i18n = common_vendor.createI18n({
  legacy: false,
  locale: common_vendor.index.getStorageSync("locale") || "zh-Hans",
  fallbackLocale: "zh-Hans",
  messages: {
    "zh-Hans": zhHans,
    ug,
    kk
  }
});
exports.i18n = i18n;
