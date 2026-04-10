<template>
  <view class="score-panel-container">
    <!-- 分数大圆环 -->
    <view class="score-header">
      <view class="circle-box" :class="scoreLevel">
        <text class="score-val">{{ result?.score }}</text>
        <text class="score-unit">分</text>
      </view>
      <text class="status-label">{{ statusText }}</text>
    </view>

    <!-- 诊断结果卡片 -->
    <view class="diagnosis-card">
      <view class="card-header">诊断报告</view>
      <view class="error-tags" v-if="result?.errors.length">
        <view class="tag-item" v-for="err in result.errors" :key="err">
          {{ err }}
        </view>
      </view>
      <text class="advice-text">{{ result?.suggestions[0] }}</text>
    </view>

    <!-- 交互按钮 -->
    <view class="action-footer">
      <view class="btn secondary" @click="$emit('retry')">重写一笔</view>
      <view class="btn primary" @click="$emit('next')">完成学习</view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { EvaluateResult } from '@/engine/evaluateEngine';

const props = defineProps<{
  result: EvaluateResult | null
}>();

defineEmits(['retry', 'next']);

onMounted(() => {
  // #ifdef APP-PLUS
  uni.vibrateShort({ success: () => console.log('Haptic feedback') });
  // #endif
});

const scoreLevel = computed(() => {
  if (!props.result) return '';
  if (props.result.score >= 85) return 'lvl-s';
  if (props.result.score >= 60) return 'lvl-a';
  return 'lvl-b';
});

const statusText = computed(() => {
  if (!props.result) return '';
  if (props.result.score >= 85) return '笔下生花 · 优秀';
  if (props.result.score >= 60) return '中规中矩 · 及格';
  return '再接再厉 · 待改进';
});
</script>

<style scoped>
.score-panel-container {
  background: #fff; border-radius: 50rpx; padding: 60rpx 40rpx;
  box-shadow: 0 20rpx 80rpx rgba(0,0,0,0.2);
  display: flex; flex-direction: column; align-items: center;
}

.score-header {
  display: flex; flex-direction: column; align-items: center; margin-bottom: 50rpx;
}

.circle-box {
  width: 200rpx; height: 200rpx; border-radius: 50%;
  display: flex; flex-direction: row; align-items: center; justify-content: center;
  border: 12rpx solid #eee; margin-bottom: 20rpx;
}

.lvl-s { border-color: #4cd964; color: #4cd964; box-shadow: 0 0 30rpx rgba(76,217,100,0.2); }
.lvl-a { border-color: #f0ad4e; color: #f0ad4e; box-shadow: 0 0 30rpx rgba(240,173,78,0.2); }
.lvl-b { border-color: #dd524d; color: #dd524d; box-shadow: 0 0 30rpx rgba(221,82,77,0.2); }

.score-val { font-size: 80rpx; font-weight: 900; }
.score-unit { font-size: 28rpx; margin-top: 30rpx; margin-left: 5rpx; }

.status-label { font-size: 32rpx; font-weight: bold; color: #333; }

.diagnosis-card {
  width: 100%; background: #f8f8f8; border-radius: 30rpx; padding: 30rpx; margin-bottom: 50rpx;
}

.card-header { font-size: 24rpx; color: #999; margin-bottom: 20rpx; text-transform: uppercase; letter-spacing: 2rpx; }

.error-tags { display: flex; flex-wrap: wrap; gap: 15rpx; margin-bottom: 20rpx; }
.tag-item {
  background: rgba(221,82,77,0.1); color: #dd524d; font-size: 22rpx;
  padding: 6rpx 20rpx; border-radius: 10rpx;
}

.advice-text { font-size: 28rpx; color: #666; line-height: 1.6; display: block; }

.action-footer { display: flex; gap: 20rpx; width: 100%; }
.btn {
  flex: 1; height: 100rpx; border-radius: 30rpx; font-size: 30rpx; font-weight: bold;
  display: flex; align-items: center; justify-content: center;
}

.secondary { background: #eee; color: #666; }
.primary { background: #c04848; color: #fff; box-shadow: 0 10rpx 25rpx rgba(192, 72, 72, 0.2); }
</style>
