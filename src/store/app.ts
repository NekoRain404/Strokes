import { defineStore } from 'pinia';

export const useAppStore = defineStore('app', {
  state: () => ({
    role: (uni.getStorageSync('role') as 'student' | 'teacher' | 'parent') || null,
    locale: uni.getStorageSync('locale') || 'zh-Hans',
  }),
  actions: {
    setRole(role: 'student' | 'teacher' | 'parent') {
      this.role = role;
      uni.setStorageSync('role', role);
    },
    setLocale(locale: string) {
      this.locale = locale;
      uni.setStorageSync('locale', locale);
    },
  },
});
