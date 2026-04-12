<template>
  <view class="sentence-page">
    <view class="hero-card">
      <text class="hero-tag">语音造句闯关</text>
      <text class="hero-title">第{{ currentLevelNumber }}关 · {{ currentChar }}</text>
      <text class="hero-desc">请用“{{ currentChar }}”字说一句完整的话，达标后进入下一关。</text>

      <view class="hero-progress">
        <view class="progress-track">
          <view class="progress-fill" :style="{ width: progressPercent + '%' }"></view>
        </view>
        <text class="progress-text">已完成 {{ completedCount }}/{{ totalLevels }} 关</text>
      </view>

      <view class="hero-summary">
        <view class="summary-item">
          <text class="summary-label">达标分数</text>
          <text class="summary-value">{{ passScore }}分</text>
        </view>
        <view class="summary-item">
          <text class="summary-label">当前状态</text>
          <text class="summary-value">{{ passedCurrentLevel ? '已达标' : '待挑战' }}</text>
        </view>
      </view>
    </view>

    <view class="challenge-card">
      <text class="task-tip">请试着用“<text class="highlight">{{ currentChar }}</text>”字说一句话。</text>

      <view class="mic-area" @click="toggleRecording">
        <view class="mic-btn" :class="{ 'is-recording': isRecording }">
          <text class="mic-icon">🎤</text>
        </view>
        <text class="mic-hint">{{ isRecording ? '正在倾听中，请说话...' : '点击开始说话' }}</text>
      </view>

      <view class="result-panel" v-if="sentenceResult">
        <view class="result-row">
          <text class="result-label">我的句子</text>
          <text class="result-value">{{ sentenceResult.text }}</text>
        </view>
        <view class="result-row score-row">
          <text class="result-label">评分</text>
          <text class="score-badge">{{ sentenceResult.score }}分</text>
        </view>
        <view class="result-row">
          <text class="result-label">反馈</text>
          <text class="result-value">{{ sentenceResult.comment }}</text>
        </view>
      </view>

      <view class="action-row">
        <view class="secondary-btn" @click="goBackToMap">返回地图</view>
        <view class="primary-btn" @click="goNext">{{ nextButtonText }}</view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, onUnmounted } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { AIService } from '@/services/aiService';
import { StorageService } from '@/services/storageService';
import { ADVENTURE_LEVELS, getAdventureLevelChar } from '@/constants/adventure';

const studentId = 'stu_001';
const storageKey = 'sentence_challenge_progress';
const passScore = 80;
const totalLevels = ADVENTURE_LEVELS.length;

const currentLevelIndex = ref(0);
const currentChar = ref(ADVENTURE_LEVELS[0]);
const progress = ref<{ completed: string[]; currentIndex: number }>({
  completed: [],
  currentIndex: 0,
});
const isRecording = ref(false);
const sentenceResult = ref<{ text: string; score: number; comment: string } | null>(null);
let recognitionInstance: any = null;

const completedCount = computed(() => progress.value.completed.length);
const currentLevelNumber = computed(() => currentLevelIndex.value + 1);
const progressPercent = computed(() => Math.round((completedCount.value / totalLevels) * 100));
const passedCurrentLevel = computed(() => progress.value.completed.includes(currentChar.value));
const nextButtonText = computed(() => {
  if (!sentenceResult.value) return '先完成本关';
  if (sentenceResult.value.score < passScore) return '返回地图';
  return currentLevelIndex.value < totalLevels - 1 ? '下一关' : '完成闯关';
});

onLoad(async (options) => {
  const saved = await StorageService.getJsonValue<{ completed: string[]; currentIndex: number }>(
    storageKey,
    studentId,
    { completed: [], currentIndex: 0 }
  );
  progress.value = {
    completed: Array.isArray(saved.completed) ? saved.completed : [],
    currentIndex: Math.max(0, Math.min(totalLevels - 1, Number(saved.currentIndex) || 0)),
  };

  const requestedIndex = Math.max(0, Number(options?.levelIndex) || progress.value.currentIndex || 0);
  currentLevelIndex.value = Math.min(requestedIndex, progress.value.currentIndex);
  currentChar.value = getAdventureLevelChar(currentLevelIndex.value) || ADVENTURE_LEVELS[0];
});

const toggleRecording = () => {
  if (isRecording.value) {
    recognitionInstance?.stop?.();
    isRecording.value = false;
    return;
  }

  sentenceResult.value = null;
  isRecording.value = true;
  recognitionInstance = AIService.startVoiceRecognition(
    (text) => {
      isRecording.value = false;
      evaluateSentence(String(text || '').trim());
    },
    (err) => {
      isRecording.value = false;
      uni.showToast({ title: err.message || '语音识别失败', icon: 'none' });
    },
    () => {
      isRecording.value = false;
    }
  );
};

const evaluateSentence = async (text: string) => {
  if (!text) {
    sentenceResult.value = {
      text: '',
      score: 0,
      comment: '没有识别到完整句子，请再试一次。',
    };
    return;
  }

  if (!text.includes(currentChar.value)) {
    sentenceResult.value = {
      text,
      score: 40,
      comment: `句子里还没有用到“${currentChar.value}”字，再试一次。`,
    };
    return;
  }

  if (text.length < 5) {
    sentenceResult.value = {
      text,
      score: 70,
      comment: '已经用对了字，但句子还可以更完整一些。',
    };
    return;
  }

  sentenceResult.value = {
    text,
    score: 100,
    comment: '表达完整，发音清楚，这一关通过了。',
  };

  const completed = progress.value.completed.includes(currentChar.value)
    ? progress.value.completed.slice()
    : [...progress.value.completed, currentChar.value];
  const nextIndex = Math.min(currentLevelIndex.value + 1, totalLevels - 1);
  progress.value = {
    completed,
    currentIndex: Math.max(progress.value.currentIndex, nextIndex),
  };
  await StorageService.setJsonValue(storageKey, progress.value, studentId);
};

const goNext = () => {
  if (!sentenceResult.value || sentenceResult.value.score < passScore) {
    goBackToMap();
    return;
  }

  if (currentLevelIndex.value >= totalLevels - 1) {
    goBackToMap();
    return;
  }

  const nextIndex = currentLevelIndex.value + 1;
  const nextChar = getAdventureLevelChar(nextIndex);
  uni.redirectTo({
    url: `/pages_student/sentenceChallenge/sentenceChallenge?char=${encodeURIComponent(nextChar)}&levelIndex=${nextIndex}`,
  });
};

const goBackToMap = () => {
  uni.navigateBack({
    fail: () => {
      uni.redirectTo({ url: '/pages_student/adventure/adventure' });
    },
  });
};

onUnmounted(() => {
  if (recognitionInstance && isRecording.value) {
    recognitionInstance.stop?.();
  }
});
</script>

<style scoped>
.sentence-page {
  min-height: 100vh;
  padding: 32rpx;
  background: #fcf8f2;
}

.hero-card,
.challenge-card {
  background: #fff;
  border-radius: 36rpx;
  padding: 34rpx;
  box-shadow: 0 20rpx 50rpx rgba(0, 0, 0, 0.05);
  border: 2rpx solid #f1e6de;
}

.challenge-card {
  margin-top: 24rpx;
}

.hero-tag {
  display: inline-block;
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
  background: #e8f4ff;
  color: #2b6cb0;
  font-size: 19.8rpx;
  font-weight: 700;
}

.hero-title {
  display: block;
  margin-top: 18rpx;
  font-size: 43.2rpx;
  font-weight: 900;
  color: #2f2a28;
}

.hero-desc,
.progress-text,
.summary-label,
.mic-hint,
.result-label,
.result-value {
  color: #766860;
  font-size: 21.6rpx;
  line-height: 1.6;
}

.hero-progress {
  margin-top: 26rpx;
}

.progress-track {
  height: 16rpx;
  border-radius: 999rpx;
  background: #edf2f7;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #3182ce, #63b3ed);
}

.hero-summary {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20rpx;
  margin-top: 24rpx;
}

.summary-item {
  background: #f8fbff;
  border-radius: 24rpx;
  padding: 20rpx 22rpx;
}

.summary-value {
  display: block;
  margin-top: 10rpx;
  font-size: 27rpx;
  color: #2c5282;
  font-weight: 800;
}

.task-tip {
  display: block;
  text-align: center;
  font-size: 27rpx;
  color: #3a2f2b;
  font-weight: 700;
}

.highlight {
  color: #c04848;
}

.mic-area {
  margin-top: 34rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.mic-btn {
  width: 124rpx;
  height: 124rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #f7fbff, #dbeafe);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 16rpx 30rpx rgba(49, 130, 206, 0.18);
}

.mic-btn.is-recording {
  background: linear-gradient(135deg, #fff1f1, #ffd4d4);
  box-shadow: 0 16rpx 30rpx rgba(192, 72, 72, 0.18);
}

.mic-icon {
  font-size: 48.6rpx;
}

.result-panel {
  margin-top: 30rpx;
  background: #f9fafb;
  border-radius: 24rpx;
  padding: 24rpx;
}

.result-row + .result-row {
  margin-top: 18rpx;
}

.score-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.score-badge {
  color: #2b6cb0;
  font-size: 30.6rpx;
  font-weight: 900;
}

.action-row {
  display: flex;
  gap: 20rpx;
  margin-top: 30rpx;
}

.secondary-btn,
.primary-btn {
  flex: 1;
  text-align: center;
  border-radius: 24rpx;
  padding: 22rpx 0;
  font-size: 25.2rpx;
  font-weight: 800;
}

.secondary-btn {
  background: #f6f0eb;
  color: #7c6d65;
}

.primary-btn {
  background: #2b6cb0;
  color: #fff;
}
</style>
