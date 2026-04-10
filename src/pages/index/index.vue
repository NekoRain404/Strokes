<template>
  <view class="container">
    <view class="decor-blob-1"></view>
    <view class="decor-blob-2"></view>

    <!-- 语言切换 (右上角) -->
    <view class="lang-selector fade-in-up">
      <view 
        class="lang-chip" 
        :class="{ active: currentLocale === 'zh-Hans' }"
        @click="changeLocale('zh-Hans')"
      >中</view>
      <view 
        class="lang-chip" 
        :class="{ active: currentLocale === 'ug' }"
        @click="changeLocale('ug')"
      >ئۇ</view>
      <view 
        class="lang-chip" 
        :class="{ active: currentLocale === 'kk' }"
        @click="changeLocale('kk')"
      >Қа</view>
    </view>

    <!-- 品牌 Logo 区 -->
    <view class="brand-section fade-in-up" style="animation-delay: 0.1s;">
      <text class="title">丝路书韵</text>
      <view class="subtitle-wrap">
        <text class="subtitle-zh">新疆小学汉字书写数字化教学平台</text>
        <text class="subtitle-ug">شىنجاڭ باشلانغۇچ مەكتەپ خەنزۇ خەت يېزىش سۇپىسى</text>
      </view>
    </view>

    <!-- 角色选择卡片 -->
    <view class="role-grid">
      <view 
        class="role-card student fade-in-up" 
        style="animation-delay: 0.3s;"
        @click="selectRole('student')"
      >
        <view class="icon-wrap">🎓</view>
        <view class="text-wrap">
          <text class="role-name-zh">{{ t('role.student') }}</text>
          <text class="role-desc">汉字学习与测评</text>
        </view>
      </view>

      <view 
        class="role-card teacher fade-in-up" 
        style="animation-delay: 0.4s;"
        @click="selectRole('teacher')"
      >
        <view class="icon-wrap">👨‍🏫</view>
        <view class="text-wrap">
          <text class="role-name-zh">{{ t('role.teacher') }}</text>
          <text class="role-desc">学情分析与管理</text>
        </view>
      </view>

      <view 
        class="role-card parent fade-in-up" 
        style="animation-delay: 0.5s;"
        @click="selectRole('parent')"
      >
        <view class="icon-wrap">🏠</view>
        <view class="text-wrap">
          <text class="role-name-zh">{{ t('role.parent') }}</text>
          <text class="role-desc">成长记录与报告</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { useAppStore } from '@/store/app';
import { computed } from 'vue';

const { t, locale } = useI18n();
const appStore = useAppStore();
const currentLocale = computed(() => locale.value);

const changeLocale = (lang: string) => {
  locale.value = lang;
  appStore.setLocale(lang);
};

const selectRole = (role: 'student' | 'teacher' | 'parent') => {
  appStore.setRole(role);
  const urlMap = {
    student: '/pages_student/index/index',
    teacher: '/pages_teacher/index/index',
    parent: '/pages_parent/index/index'
  };
  uni.reLaunch({ url: urlMap[role] });
};
</script>

<style scoped>
.container {
  min-height: 100vh;
  background-color: #fcf8f2;
  padding: 60rpx 40rpx;
  position: relative;
  overflow: hidden;
}

/* 装饰背景背景图 */
.decor-blob-1 {
  position: absolute; top: -100rpx; right: -100rpx;
  width: 400rpx; height: 400rpx;
  background: radial-gradient(circle, rgba(192, 72, 72, 0.05) 0%, transparent 70%);
}
.decor-blob-2 {
  position: absolute; bottom: -150rpx; left: -150rpx;
  width: 500rpx; height: 500rpx;
  background: radial-gradient(circle, rgba(212, 163, 115, 0.08) 0%, transparent 70%);
}

.lang-selector {
  display: flex; gap: 15rpx; justify-content: flex-end;
  margin-bottom: 60rpx;
}
.lang-chip {
  width: 70rpx; height: 70rpx; border-radius: 50%;
  background: #fff; display: flex; align-items: center; justify-content: center;
  font-size: 24rpx; color: #666; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.05);
}
.lang-chip.active {
  background: #c04848; color: #fff;
}

.brand-section {
  text-align: center; margin-bottom: 80rpx;
}
.title {
  font-size: 72rpx; font-weight: 800; color: #c04848;
  letter-spacing: 10rpx; margin-bottom: 20rpx; display: block;
}
.subtitle-wrap {
  display: flex; flex-direction: column; gap: 10rpx;
}
.subtitle-zh {
  font-size: 28rpx; color: #666; letter-spacing: 2rpx;
}
.subtitle-ug {
  font-size: 24rpx; color: #999;
}

.role-grid {
  display: flex; flex-direction: column; gap: 30rpx;
}

.role-card {
  padding: 45rpx; border-radius: 35rpx;
  background: #fff; display: flex; align-items: center;
  box-shadow: 0 10rpx 30rpx rgba(0,0,0,0.04);
  transition: all 0.2s;
}
.role-card:active { transform: scale(0.98); }

.student { border-left: 15rpx solid #c04848; }
.teacher { border-left: 15rpx solid #3498db; }
.parent { border-left: 15rpx solid #a777e3; }

.icon-wrap {
  font-size: 64rpx; margin-right: 40rpx;
}
.text-wrap {
  display: flex; flex-direction: column;
}
.role-name-zh {
  font-size: 38rpx; font-weight: bold; color: #333; margin-bottom: 8rpx;
}
.role-desc {
  font-size: 24rpx; color: #999;
}
</style>
