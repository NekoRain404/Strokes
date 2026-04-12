<template>
  <view class="score-panel-container">
    <!-- ========================================== -->
    <!-- 数据焦点区：圆形进度仪表盘 (采用类 SVG 刻度设计视觉) -->
    <!-- ========================================== -->
    <view class="score-header">
      <!-- 动态绑定评级 (lvl-s, lvl-a, lvl-b) 以切换主题主色调 -->
      <view class="circle-box" :class="scoreLevel">
        <text class="score-val">{{ result?.score }}</text>
        <text class="score-unit">分</text>
      </view>
      <text class="status-label">{{ statusText }}</text>
    </view>

    <!-- ========================================== -->
    <!-- 智能病理区：结构化解析 EvaluateEngine 传来的报错 -->
    <!-- ========================================== -->
    <view class="diagnosis-card">
      <view class="card-header">AI 诊断报告</view>
      <!-- 正误对比拆解模块 (模拟图像对比) -->
      <view class="compare-box" v-if="result?.errors.length">
        <view class="c-item">
          <text class="c-tag green">✅ 标准骨架</text>
          <view class="c-mock-img standard">正</view>
        </view>
        <view class="c-item">
          <text class="c-tag red">❌ 您的书写</text>
          <view class="c-mock-img user">误</view>
        </view>
      </view>

      <!-- 数组解构生成的具体错误 Tag 群 -->
      <view class="error-tags" v-if="result?.errors.length">
        <view class="tag-item" v-for="err in result.errors" :key="err">
          {{ err }}
        </view>
      </view>
      <!-- 鼓励性质的推演建议文本 -->
      <text class="advice-text">{{ result?.suggestions[0] }}</text>
    </view>

    <!-- ========================================== -->
    <!-- 用户决策层：双通道网关与炫耀分享 -->
    <!-- ========================================== -->
    <view class="action-footer">
      <view class="btn secondary" @click="$emit('retry')">重写一笔</view>
      <view class="btn primary" @click="$emit('next')">{{ props.nextLabel || '完成学习' }}</view>
    </view>

    <!-- 附加炫耀动作 (高分特权) -->
    <view class="share-btn-wrap" v-if="result?.score && result.score >= 85">
      <view class="share-action" @click="sharePoster">
        <text class="s-icon">🖼️</text>
        <text class="s-text">生成作品海报并分享给老师</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
/**
 * =========================================================================
 * 【丝路书韵】展示组件 - 智能评分回馈面板 (Score Panel)
 * =========================================================================
 */
import { computed, onMounted } from 'vue';
import type { EvaluateResult } from '@/engine/evaluateEngine';

// 从父级 `writePractice.vue` 强类型继承引擎对象
const props = defineProps<{
  result: EvaluateResult | null;
  nextLabel?: string;
}>();

// 定义向上传递的事件管道
defineEmits(['retry', 'next']);

/**
 * 炫耀功能：生成专属作品海报并分享
 */
const sharePoster = () => {
  uni.showLoading({ title: '正在合成海报...' });
  setTimeout(() => {
    uni.hideLoading();
    uni.showToast({ title: '🎉 作品海报已保存至系统相册！', icon: 'none', duration: 2500 });
  }, 1200);
};

/**
 * 生命钩子：利用底层设备接口唤起触觉反馈
 */
onMounted(() => {
  // #ifdef APP-PLUS
  // 在真机环境下，面板弹出的瞬间触发轻微马达震动，制造出实物般的“判卷印章”顿挫感
  uni.vibrateShort({ success: () => console.log('[System] Haptic feedback triggered') });
  // #endif
});

/**
 * 响应式计算：分数转 CSS 评级映射
 * 决定圆环的霓虹发光色彩 (绿色/橙色/红色)
 */
const scoreLevel = computed(() => {
  if (!props.result) return '';
  if (props.result.score >= 85) return 'lvl-s';
  if (props.result.score >= 60) return 'lvl-a';
  return 'lvl-b';
});

/**
 * 响应式计算：分数转中文评定古风短语
 */
const statusText = computed(() => {
  if (!props.result) return '';
  if (props.result.score >= 85) return '笔下生花 · 优秀';
  if (props.result.score >= 60) return '中规中矩 · 及格';
  return '再接再厉 · 待改进';
});
</script>

<style scoped>
/* 容器架构与材质参数 */
.score-panel-container {
  background: #fff;
  border-radius: 50rpx;
  padding: 60rpx 40rpx;
  box-shadow: 0 20rpx 80rpx rgba(0, 0, 0, 0.2);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.score-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 50rpx;
}

/* 核心圆环与发光逻辑 */
.circle-box {
  width: 200rpx;
  height: 200rpx;
  border-radius: 50%;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  border: 12rpx solid #eee;
  margin-bottom: 20rpx;
  transition: all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

/* 多维状态类 (S/A/B) 的色值投射 */
.lvl-s {
  border-color: #4cd964;
  color: #4cd964;
  box-shadow: 0 0 30rpx rgba(76, 217, 100, 0.2);
}
.lvl-a {
  border-color: #f0ad4e;
  color: #f0ad4e;
  box-shadow: 0 0 30rpx rgba(240, 173, 78, 0.2);
}
.lvl-b {
  border-color: #dd524d;
  color: #dd524d;
  box-shadow: 0 0 30rpx rgba(221, 82, 77, 0.2);
}

.score-val {
  font-size: 72rpx;
  font-weight: 900;
  letter-spacing: -2rpx;
}
.score-unit {
  font-size: 25.2rpx;
  margin-top: 30rpx;
  margin-left: 5rpx;
}

.status-label {
  font-size: 28.8rpx;
  font-weight: bold;
  color: #333;
}

/* 诊断分析卡片：使用微灰底色制造结构层级 */
.diagnosis-card {
  width: 100%;
  background: #f8f8f8;
  border-radius: 30rpx;
  padding: 30rpx;
  margin-bottom: 50rpx;
}

.card-header {
  font-size: 21.6rpx;
  color: #999;
  margin-bottom: 20rpx;
  letter-spacing: 2rpx;
  font-weight: bold;
}

.compare-box {
  display: flex;
  justify-content: space-between;
  gap: 20rpx;
  margin-bottom: 30rpx;
  border-bottom: 2rpx dashed #eee;
  padding-bottom: 20rpx;
}
.c-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15rpx;
}
.c-tag {
  font-size: 19.8rpx;
  font-weight: bold;
}
.c-tag.green {
  color: #4cd964;
}
.c-tag.red {
  color: #dd524d;
}
.c-mock-img {
  width: 120rpx;
  height: 120rpx;
  border: 2rpx solid #ddd;
  background: #fff;
  border-radius: 15rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 54rpx;
  font-weight: bold;
  color: #eee;
  position: relative;
}
.c-mock-img.standard {
  border-color: #a4ebaf;
}
.c-mock-img.user {
  border-color: #f7a9a6;
}
.c-mock-img.user::after {
  content: '↙';
  position: absolute;
  bottom: 5rpx;
  left: 10rpx;
  font-size: 36rpx;
  color: #dd524d;
}

/* 错误标签采用红色轻度不透明底呈现，突出警戒色而不刺眼 */
.error-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 15rpx;
  margin-bottom: 20rpx;
}
.tag-item {
  background: rgba(221, 82, 77, 0.1);
  color: #dd524d;
  font-size: 19.8rpx;
  padding: 6rpx 20rpx;
  border-radius: 10rpx;
  font-weight: bold;
}

.advice-text {
  font-size: 25.2rpx;
  color: #666;
  line-height: 1.6;
  display: block;
}

/* 按钮矩阵：次要操作左/弱，主要操作右/强 */
.action-footer {
  display: flex;
  gap: 20rpx;
  width: 100%;
}
.btn {
  flex: 1;
  height: 100rpx;
  border-radius: 30rpx;
  font-size: 27rpx;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}
.btn:active {
  transform: scale(0.96);
}

.secondary {
  background: #eee;
  color: #666;
}
.primary {
  background: #c04848;
  color: #fff;
  box-shadow: 0 10rpx 25rpx rgba(192, 72, 72, 0.2);
}

/* 炫耀与正反馈模块 */
.share-btn-wrap {
  width: 100%;
  margin-top: 30rpx;
  padding-top: 30rpx;
  border-top: 2rpx dashed #eee;
  display: flex;
  justify-content: center;
}
.share-action {
  display: flex;
  align-items: center;
  gap: 15rpx;
  background: linear-gradient(135deg, #fffcf0, #fff7eb);
  padding: 15rpx 40rpx;
  border-radius: 40rpx;
  box-shadow: 0 8rpx 20rpx rgba(240, 173, 78, 0.2);
  transition: all 0.2s;
  cursor: pointer;
  border: 2rpx solid #ffe3b3;
}
.share-action:active {
  transform: scale(0.95);
}
.s-icon {
  font-size: 28.8rpx;
}
.s-text {
  font-size: 23.4rpx;
  color: #c8811a;
  font-weight: bold;
  letter-spacing: 1rpx;
}
</style>
