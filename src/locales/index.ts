import { createI18n } from 'vue-i18n';
import zhHans from './zh-Hans.json';
import ug from './ug.json';
import kk from './kk.json';

const i18n = createI18n({
  legacy: false,
  locale: uni.getStorageSync('locale') || 'zh-Hans',
  fallbackLocale: 'zh-Hans',
  messages: {
    'zh-Hans': zhHans,
    ug: ug,
    kk: kk,
  },
});

export default i18n;
