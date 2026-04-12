<template>
  <view class="container">
    <!-- ========================================== -->
    <!-- 装饰层：氛围感弥散光晕背景 -->
    <!-- ========================================== -->
    <view class="decor-blob-1"></view>
    <view class="decor-blob-2"></view>

    <!-- ========================================== -->
    <!-- 头部配置：全局多语言无缝切换面板 -->
    <!-- ========================================== -->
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

    <!-- ========================================== -->
    <!-- 核心展示：品牌标识与多语言标语 -->
    <!-- ========================================== -->
    <view class="brand-section fade-in-up" style="animation-delay: 0.1s;">
      <text class="title">丝路书韵</text>
      <view class="subtitle-wrap">
        <text class="subtitle-zh">新疆小学汉字书写数字化教学平台</text>
        <text class="subtitle-ug">شىنجاڭ باشلانغۇچ مەكتەپ خەنزۇ خەت يېزىش سۇپىسى</text>
      </view>
    </view>

    <!-- ========================================== -->
    <!-- 路由分发区：身份角色入口选择矩阵 -->
    <!-- ========================================== -->
    <view class="role-grid">
      <!-- 学生端入口 -->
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

      <!-- 教师端入口 -->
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

      <!-- 家长端入口 -->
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
/**
 * =========================================================================
 * 【丝路书韵】顶级入口页 - 身份选择网关 (Role Gateway Index)
 * =========================================================================
 * 视图架构：
 * 1. 作为应用首次启动的欢迎界面，建立宏大、温馨的文化品牌基调。
 * 2. 承担“多路解耦分发器”功能，将学生、教师、家长三种完全不同的用户
 *    路由至其对应的功能子系统中 (Multi-Role Routing)。
 * 3. 顶层暴露语言切换控制 (i18n Context Switching)，让操作最前置化。
 * =========================================================================
 */
import { useI18n } from 'vue-i18n';
import { useAppStore } from '@/store/app';
import { computed } from 'vue';

// 注入 i18n 国际化实例与 Pinia 状态树
const { t, locale } = useI18n();
const appStore = useAppStore();
const currentLocale = computed(() => locale.value);

/**
 * 语言动态热切换函数
 * 触发响应式 UI 刷新，并同步到底层 Storage 以作持久化备忘
 */
const changeLocale = (lang: string) => {
  locale.value = lang;
  appStore.setLocale(lang);
};

/**
 * 身份路由拦截与鉴权派发
 * 记录用户选择，并采用 reLaunch 清空栈历史，防止物理返回键退回本页
 */
const selectRole = (role: 'student' | 'teacher' | 'parent') => {
  appStore.setRole(role);
  // 基于字典映射目标子系统的入口页面
  const urlMap = {
    student: '/pages_student/index/index',
    teacher: '/pages_teacher/index/index',
    parent: '/pages_parent/index/index'
  };
  uni.reLaunch({ url: urlMap[role] });
};
</script>

<style scoped>
/* 容器：锁定最小高度，溢出隐藏防止背景装饰层引发滚动条 */
.container {
  min-height: 100vh;
  background-color: #fcf8f2;
  padding: 60rpx 40rpx;
  position: relative;
  overflow: hidden;
}

/* ========================================================= */
/* CSS 弥散阴影艺术效果 (Blob Gradients) 
 * 用以替代繁重的图片，实现高级 UI 质感
 * ========================================================= */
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

/* 多语言浮动控件组 */
.lang-selector {
  display: flex; gap: 15rpx; justify-content: flex-end;
  margin-bottom: 60rpx;
}
.lang-chip {
  width: 70rpx; height: 70rpx; border-radius: 50%;
  background: #fff; display: flex; align-items: center; justify-content: center;
  font-size: 21.6rpx; color: #666; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.05);
}
.lang-chip.active {
  background: #c04848; color: #fff;
}

/* 品牌文字排版 */
.brand-section {
  text-align: center; margin-bottom: 80rpx;
}
.title {
  font-size: 64.8rpx; font-weight: 800; color: #c04848;
  letter-spacing: 10rpx; margin-bottom: 20rpx; display: block;
}
.subtitle-wrap {
  display: flex; flex-direction: column; gap: 10rpx;
}
.subtitle-zh { font-size: 25.2rpx; color: #666; letter-spacing: 2rpx; }
.subtitle-ug { font-size: 21.6rpx; color: #999; }

/* 角色选项卡瀑布流 */
.role-grid {
  display: flex; flex-direction: column; gap: 30rpx;
}

.role-card {
  padding: 45rpx; border-radius: 35rpx;
  background: #fff; display: flex; align-items: center;
  box-shadow: 0 10rpx 30rpx rgba(0,0,0,0.04);
  transition: all 0.2s;
}
/* 交互按压微距反馈 */
.role-card:active { transform: scale(0.98); }

/* 利用左侧粗边框作色彩锚点区分身份 */
.student { border-left: 15rpx solid #c04848; }
.teacher { border-left: 15rpx solid #3498db; }
.parent { border-left: 15rpx solid #a777e3; }

.icon-wrap { font-size: 57.6rpx; margin-right: 40rpx; }
.text-wrap { display: flex; flex-direction: column; }
.role-name-zh {
  font-size: 34.2rpx; font-weight: bold; color: #333; margin-bottom: 8rpx;
}
.role-desc { font-size: 21.6rpx; color: #999; }
</style>
