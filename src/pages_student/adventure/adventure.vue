<template>
  <view class="adventure-page">
    <view class="hero-card">
      <text class="hero-tag">丝路奇遇记</text>
      <text class="hero-title">汉字闯关</text>
      <text class="hero-desc">现在有两种玩法：手写闯关和语音造句闯关。</text>

      <view class="mode-grid">
        <view class="mode-card handwriting" @click="goCurrentLevel">
          <text class="mode-title">手写文字闯关</text>
          <text class="mode-desc">按笔画练字，达标后解锁下一关。</text>
          <view class="hero-progress">
            <view class="progress-track">
              <view class="progress-fill handwriting-fill" :style="{ width: handwritingProgressPercent + '%' }"></view>
            </view>
            <text class="progress-text">第{{ handwritingCurrentLevelNumber }}关 · 已完成 {{ handwritingCompletedCount }}/{{ totalLevels }}</text>
          </view>
          <view class="mode-action">{{ handwritingCompletedCount >= totalLevels ? '重新挑战' : '继续手写闯关' }}</view>
        </view>

        <view class="mode-card sentence" @click="goCurrentSentenceLevel">
          <text class="mode-title">语音造句闯关</text>
          <text class="mode-desc">说一句完整的话，用上本关汉字。</text>
          <view class="hero-progress">
            <view class="progress-track">
              <view class="progress-fill sentence-fill" :style="{ width: sentenceProgressPercent + '%' }"></view>
            </view>
            <text class="progress-text">第{{ sentenceCurrentLevelNumber }}关 · {{ sentenceCurrentChar }} · 已完成 {{ sentenceCompletedCount }}/{{ totalLevels }}</text>
          </view>
          <view class="mode-action sentence-action">{{ sentenceCompletedCount >= totalLevels ? '重新挑战' : '继续语音闯关' }}</view>
        </view>
      </view>
    </view>

    <view class="section-title">手写关卡地图</view>
    <view class="level-grid">
      <view
        class="level-card"
        v-for="(char, index) in levels"
        :key="char"
        :class="getLevelClass(index)"
        @click="goLevel(index)"
      >
        <text class="level-index">第{{ index + 1 }}关</text>
        <text class="level-char">{{ char }}</text>
        <text class="level-state">{{ getLevelStateText(index) }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { StorageService } from '@/services/storageService';
import { ADVENTURE_LEVELS, getAdventureLevelChar } from '@/constants/adventure';

const studentId = 'stu_001';
const handwritingProgress = ref<{ completed: string[]; currentIndex: number }>({
  completed: [],
  currentIndex: 0,
});
const sentenceProgress = ref<{ completed: string[]; currentIndex: number }>({
  completed: [],
  currentIndex: 0,
});

const levels = ADVENTURE_LEVELS;
const totalLevels = ADVENTURE_LEVELS.length;

const handwritingCompletedCount = computed(() => handwritingProgress.value.completed.length);
const handwritingCurrentLevelNumber = computed(() => Math.min(handwritingProgress.value.currentIndex + 1, totalLevels));
const handwritingProgressPercent = computed(() => Math.round((handwritingCompletedCount.value / totalLevels) * 100));
const sentenceCompletedCount = computed(() => sentenceProgress.value.completed.length);
const sentenceCurrentLevelNumber = computed(() => Math.min(sentenceProgress.value.currentIndex + 1, totalLevels));
const sentenceProgressPercent = computed(() => Math.round((sentenceCompletedCount.value / totalLevels) * 100));
const sentenceCurrentChar = computed(() => getAdventureLevelChar(sentenceProgress.value.currentIndex) || ADVENTURE_LEVELS[0]);

const loadProgress = async () => {
  const savedHandwriting = await StorageService.getJsonValue<{ completed: string[]; currentIndex: number }>(
    'adventure_progress',
    studentId,
    { completed: [], currentIndex: 0 }
  );
  handwritingProgress.value = {
    completed: Array.isArray(savedHandwriting.completed) ? savedHandwriting.completed : [],
    currentIndex: Math.max(0, Math.min(totalLevels - 1, Number(savedHandwriting.currentIndex) || 0)),
  };

  const savedSentence = await StorageService.getJsonValue<{ completed: string[]; currentIndex: number }>(
    'sentence_challenge_progress',
    studentId,
    { completed: [], currentIndex: 0 }
  );
  sentenceProgress.value = {
    completed: Array.isArray(savedSentence.completed) ? savedSentence.completed : [],
    currentIndex: Math.max(0, Math.min(totalLevels - 1, Number(savedSentence.currentIndex) || 0)),
  };
};

onShow(() => {
  loadProgress();
});

const getLevelClass = (index: number) => {
  if (handwritingProgress.value.completed.includes(levels[index])) return 'is-done';
  if (index === handwritingProgress.value.currentIndex) return 'is-current';
  if (index < handwritingProgress.value.currentIndex) return 'is-open';
  return 'is-locked';
};

const getLevelStateText = (index: number) => {
  if (handwritingProgress.value.completed.includes(levels[index])) return '已完成';
  if (index === handwritingProgress.value.currentIndex) return '进行中';
  if (index < handwritingProgress.value.currentIndex) return '可重玩';
  return '未解锁';
};

const goLevel = (index: number) => {
  if (index > handwritingProgress.value.currentIndex) {
    uni.showToast({ title: '请先完成前面的关卡', icon: 'none' });
    return;
  }
  const char = levels[index];
  uni.navigateTo({
    url: `/pages_student/writePractice/writePractice?char=${encodeURIComponent(char)}&adventure=1&levelIndex=${index}`,
  });
};

const goCurrentLevel = () => {
  goLevel(handwritingProgress.value.currentIndex);
};

const goCurrentSentenceLevel = () => {
  uni.navigateTo({
    url: `/pages_student/sentenceChallenge/sentenceChallenge?char=${encodeURIComponent(sentenceCurrentChar.value)}&levelIndex=${sentenceProgress.value.currentIndex}`,
  });
};
</script>

<style scoped>
.adventure-page {
  min-height: 100vh;
  padding: 32rpx;
  background: #fcf8f2;
}

.hero-card {
  background: linear-gradient(135deg, #fff8f0, #fff);
  border-radius: 36rpx;
  padding: 36rpx;
  box-shadow: 0 24rpx 60rpx rgba(192, 72, 72, 0.08);
  border: 2rpx solid #f3dfd7;
}

.mode-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20rpx;
  margin-top: 28rpx;
}

.mode-card {
  border-radius: 28rpx;
  padding: 24rpx;
  background: rgba(255, 255, 255, 0.84);
}

.mode-card.handwriting {
  border: 2rpx solid #f3dfd7;
}

.mode-card.sentence {
  border: 2rpx solid #d7e7f8;
}

.mode-title {
  display: block;
  font-size: 27rpx;
  color: #2f2a28;
  font-weight: 800;
}

.mode-desc {
  display: block;
  margin-top: 10rpx;
  font-size: 21.6rpx;
  color: #7b6e67;
  line-height: 1.6;
}

.hero-tag {
  display: inline-block;
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
  background: #fce6df;
  color: #c04848;
  font-size: 19.8rpx;
  font-weight: 700;
}

.hero-title {
  display: block;
  margin-top: 20rpx;
  font-size: 46.8rpx;
  font-weight: 900;
  color: #2f2a28;
}

.hero-desc {
  display: block;
  margin-top: 12rpx;
  font-size: 23.4rpx;
  color: #7b6e67;
  line-height: 1.6;
}

.hero-progress {
  margin-top: 30rpx;
}

.progress-track {
  height: 16rpx;
  border-radius: 999rpx;
  background: #f2e7e2;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 999rpx;
  background: linear-gradient(90deg, #c04848, #e28e63);
}

.progress-fill.handwriting-fill {
  background: linear-gradient(90deg, #c04848, #e28e63);
}

.progress-fill.sentence-fill {
  background: linear-gradient(90deg, #2b6cb0, #63b3ed);
}

.progress-text {
  display: block;
  margin-top: 12rpx;
  font-size: 21.6rpx;
  color: #8b7b72;
}

.hero-summary {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20rpx;
  margin-top: 28rpx;
}

.summary-item {
  background: rgba(255, 255, 255, 0.8);
  border-radius: 24rpx;
  padding: 22rpx 24rpx;
}

.summary-label {
  display: block;
  font-size: 19.8rpx;
  color: #9a8c84;
}

.summary-value {
  display: block;
  margin-top: 10rpx;
  font-size: 27rpx;
  color: #3c312d;
  font-weight: 800;
}

.primary-action {
  margin-top: 30rpx;
  background: #c04848;
  color: #fff;
  text-align: center;
  padding: 24rpx 0;
  border-radius: 24rpx;
  font-size: 27rpx;
  font-weight: 800;
}

.mode-action {
  margin-top: 20rpx;
  background: #c04848;
  color: #fff;
  text-align: center;
  padding: 20rpx 0;
  border-radius: 20rpx;
  font-size: 23.4rpx;
  font-weight: 800;
}

.mode-action.sentence-action {
  background: #2b6cb0;
}

.section-title {
  display: block;
  margin: 34rpx 6rpx 20rpx;
  font-size: 27rpx;
  color: #c04848;
  font-weight: 800;
}

.level-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 22rpx;
}

.level-card {
  background: #fff;
  border-radius: 28rpx;
  padding: 26rpx;
  box-shadow: 0 10rpx 24rpx rgba(0, 0, 0, 0.04);
  border: 2rpx solid #f0e8e1;
}

.level-card.is-current {
  border-color: #e28e63;
  box-shadow: 0 14rpx 30rpx rgba(226, 142, 99, 0.16);
}

.level-card.is-done {
  border-color: #7fc08a;
  background: #f7fff8;
}

.level-card.is-locked {
  opacity: 0.52;
}

.level-index {
  display: block;
  font-size: 19.8rpx;
  color: #948880;
}

.level-char {
  display: block;
  margin-top: 10rpx;
  font-size: 61.2rpx;
  color: #3a302d;
  font-weight: 900;
  line-height: 1;
}

.level-state {
  display: block;
  margin-top: 14rpx;
  font-size: 21.6rpx;
  color: #c04848;
  font-weight: 700;
}
</style>
