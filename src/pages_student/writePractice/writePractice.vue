<template>
  <view class="write-practice-page">
    <!-- 沉浸式顶部 -->
    <view class="immersive-header fade-in-up">
      <view class="back-circle" @click="goBack">‹</view>
      <view class="center-char">
        <text class="p-text">{{ charData?.pinyin || '...' }}</text>
        <text class="c-text">{{ currentChar }}</text>
      </view>
      <view class="help-icon">?</view>
    </view>

    <!-- 书写主体区 -->
    <view class="main-writing-stage fade-in-up" style="animation-delay: 0.2s;">
      <view class="canvas-container">
        <TianGridCanvas :size="340" @submit="onEvaluate" />
      </view>
      <view class="writing-tips">
        <text class="t-item">✨ 请尽量贴合红色中线书写</text>
        <text class="t-item">✨ 保持均匀的落笔速度</text>
      </view>
    </view>

    <!-- 评分结果 (高级弹出层) -->
    <view class="score-modal" v-if="showScore" @click.self="onRetry">
      <view class="modal-content animate-pop">
        <ScorePanel 
          :result="evaluateResult" 
          @retry="onRetry" 
          @next="onNext" 
        />
      </view>
    </view>

    <!-- 装饰性元素 -->
    <view class="bottom-decor">丝路书韵 · 数字化教学</view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import TianGridCanvas from '@/components/TianGridCanvas.vue';
import ScorePanel from '@/components/ScorePanel.vue';
import { EvaluateEngine, type EvaluateResult } from '@/engine/evaluateEngine';
import type { Stroke } from '@/engine/writeEngine';

const currentChar = ref('');
const charData = ref<any>(null);
const showScore = ref(false);
const evaluateResult = ref<EvaluateResult | null>(null);

onLoad((options) => {
  if (options?.char) {
    currentChar.value = options.char;
    loadCharData(options.char);
  }
});

const loadCharData = async (char: string) => {
  try {
    const res = await new Promise((resolve, reject) => {
      uni.request({
        url: `/static/chars/${char}.json`,
        success: (res) => resolve(res.data),
        fail: reject
      });
    });
    charData.value = res;
  } catch (e) {
    console.error('加载失败', e);
  }
};

onMounted(() => {
  // #ifdef APP-PLUS
  plus.device.setWakelock(true); // 开启屏幕常亮
  // #endif
});

onUnmounted(() => {
  // #ifdef APP-PLUS
  plus.device.setWakelock(false); // 关闭屏幕常亮
  // #endif
});

const onEvaluate = (userStrokes: Stroke[]) => {
  if (!charData.value) return;
  const engine = new EvaluateEngine(charData.value.medians, 340);
  const result = engine.evaluate(userStrokes);
  evaluateResult.value = result;
  showScore.value = true;
  savePracticeRecord(result);
};

const savePracticeRecord = (result: EvaluateResult) => {
  const records = uni.getStorageSync('practice_records') || [];
  const newRecord = {
    char: currentChar.value,
    score: result.score,
    time: Date.now(),
    errors: result.errors,
    role: 'student'
  };
  records.push(newRecord);
  uni.setStorageSync('practice_records', records);

  // 如果是作业中的字，更新作业进度 (模拟)
  const assignment = uni.getStorageSync('current_assignment');
  if (assignment && assignment.chars.includes(currentChar.value)) {
    console.log('作业进度更新');
  }
};

const onRetry = () => { showScore.value = false; evaluateResult.value = null; };
const onNext = () => uni.reLaunch({ url: '/pages_student/index/index' });
const goBack = () => uni.navigateBack();
</script>

<style scoped>
.write-practice-page {
  background-color: #fcf8f2; min-height: 100vh;
  display: flex; flex-direction: column; align-items: center;
  position: relative; overflow: hidden;
}

.immersive-header {
  width: 100%; padding: 60rpx 40rpx;
  display: flex; justify-content: space-between; align-items: center;
}

.back-circle {
  width: 80rpx; height: 80rpx; background: #fff; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 50rpx; color: #666; box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.05);
}

.center-char { text-align: center; }
.p-text { font-size: 28rpx; color: #c04848; font-weight: bold; display: block; }
.c-text { font-size: 60rpx; color: #333; font-weight: bold; }

.help-icon {
  width: 60rpx; height: 60rpx; border: 2rpx solid #ddd; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; color: #ccc;
}

.main-writing-stage {
  flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
  width: 100%;
}

.canvas-container {
  padding: 20rpx; background: #fff; border-radius: 40rpx;
  box-shadow: 0 40rpx 80rpx rgba(0,0,0,0.08);
  border: 4rpx solid #c04848;
}

.writing-tips {
  margin-top: 60rpx; display: flex; flex-direction: column; gap: 15rpx;
}
.t-item { font-size: 24rpx; color: #999; text-align: center; }

.score-modal {
  position: fixed; top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.6); z-index: 100;
  display: flex; align-items: center; justify-content: center;
  backdrop-filter: blur(5px);
}

.modal-content { width: 90%; }

.animate-pop {
  animation: popIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) both;
}

@keyframes popIn {
  from { opacity: 0; transform: scale(0.8); }
  to { opacity: 1; transform: scale(1); }
}

.bottom-decor {
  padding-bottom: 40rpx; font-size: 22rpx; color: #ddd; letter-spacing: 4rpx;
}
</style>
