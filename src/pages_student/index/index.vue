<template>
  <view class="student-home fade-in-up">
    <!-- 装饰元素 -->
    <view class="decor-line"></view>

    <!-- 顶部欢迎语 -->
    <view class="header">
      <view class="user-info">
        <text class="greeting">你好，{{ t('role.student') }}！</text>
        <text class="subtitle">琴棋书画，字居其首</text>
      </view>
      <view class="avatar">笔</view>
    </view>

    <!-- 搜索栏 (含 AI 识别入口) -->
    <view class="search-box">
      <text class="search-icon">🔍</text>
      <input 
        class="search-input" 
        v-model="searchKey" 
        :placeholder="t('common.search')" 
        @input="onSearch"
      />
      <view class="ai-icons">
        <text class="ai-btn" @click="simulateAI('OCR')">📷</text>
        <text class="ai-btn" @click="simulateAI('Voice')">🎤</text>
      </view>
    </view>

    <!-- AI 识别中动画层 -->
    <view class="ai-loading-overlay" v-if="isAiLoading">
      <view class="scan-line"></view>
      <view class="ai-status">
        <text class="ai-status-text">AI 正在{{ aiMode === 'OCR' ? '识别教材' : '分析语音' }}...</text>
        <text class="ai-status-sub">شىنجاڭ ئوقۇتقۇچىلار سۇپىسى</text>
      </view>
    </view>

    <!-- 搜索结果列表 -->
    <view class="results-container" v-if="searchKey">
      <scroll-view class="search-results-list" scroll-y>
        <view 
          class="result-item" 
          v-for="(char, index) in results" 
          :key="char"
          :style="{ animationDelay: index * 0.05 + 's' }"
          @click="goToDetail(char)"
        >
          <text class="char-icon">{{ char }}</text>
          <text class="char-action">进入学习</text>
          <text class="arrow">›</text>
        </view>
      </scroll-view>
    </view>

    <!-- 常规内容 (最近练习、每日一练) -->
    <block v-if="!searchKey">
      <!-- 之前的最近练习代码... -->
      <view class="section">
        <view class="section-header">
          <text class="section-title">最近练习</text>
        </view>
        <scroll-view class="history-scroll" scroll-x>
          <view class="history-card" v-for="char in history" :key="char" @click="goToDetail(char)">
            <text class="h-char">{{ char }}</text>
            <text class="h-label">已练</text>
          </view>
        </scroll-view>
      </view>

      <view class="daily-hero-card" @click="goToDetail('永')">
        <view class="daily-bg-text">永</view>
        <view class="daily-content">
          <text class="daily-tag">今日推荐</text>
          <text class="daily-char-title">“永”字练习</text>
          <text class="daily-desc">永字八法，涵盖汉字基础笔画</text>
          <view class="daily-footer">
            <text class="daily-btn">立即挑战</text>
          </view>
        </view>
      </view>
    </block>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const searchKey = ref('');
const results = ref<string[]>([]);
const history = ref<string[]>(['我', '学', '习', '汉', '字']);
const isAiLoading = ref(false);
const aiMode = ref('');
let allChars: string[] = [];

const loadIndex = async () => {
  const res = await import('@/data/char_index.json');
  allChars = res.default;
};

const onSearch = () => {
  const key = searchKey.value.trim();
  if (!key) { results.value = []; return; }
  results.value = allChars.filter(c => c.includes(key)).slice(0, 10);
};

const simulateAI = (mode: string) => {
  aiMode.value = mode;
  isAiLoading.value = true;
  // 模拟识别 2 秒后跳转到“永”
  setTimeout(() => {
    isAiLoading.value = false;
    goToDetail('永');
  }, 2000);
};

const goToDetail = (char: string) => {
  uni.navigateTo({ url: `/pages_student/charDetail/charDetail?char=${char}` });
};

onMounted(loadIndex);
</script>

<style scoped>
/* 继承之前的样式并增加 AI 相关样式 */
.student-home { padding: 60rpx 40rpx; background-color: #fcf8f2; min-height: 100vh; position: relative; }
.header { display: flex; justify-content: space-between; margin-bottom: 60rpx; }
.greeting { font-size: 52rpx; font-weight: 800; }
.avatar { width: 90rpx; height: 90rpx; border-radius: 50%; background: #c04848; color: #fff; display: flex; align-items: center; justify-content: center; }

.search-box { background: #fff; border-radius: 30rpx; padding: 25rpx 40rpx; display: flex; align-items: center; box-shadow: 0 10rpx 40rpx rgba(0,0,0,0.04); margin-bottom: 60rpx; }
.search-input { flex: 1; font-size: 30rpx; }
.ai-icons { display: flex; gap: 30rpx; }
.ai-btn { font-size: 40rpx; }

.ai-loading-overlay {
  position: fixed; top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.8); z-index: 1000;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
}

.scan-line {
  width: 80%; height: 4rpx; background: #c04848;
  box-shadow: 0 0 20rpx #c04848;
  animation: scan 2s infinite ease-in-out;
}

@keyframes scan {
  0% { transform: translateY(-200rpx); }
  50% { transform: translateY(200rpx); }
  100% { transform: translateY(-200rpx); }
}

.ai-status { margin-top: 60rpx; text-align: center; }
.ai-status-text { color: #fff; font-size: 32rpx; display: block; }
.ai-status-sub { color: #666; font-size: 24rpx; margin-top: 10rpx; }

/* 其他样式保持一致... */
.result-item { display: flex; align-items: center; padding: 30rpx; border-bottom: 1rpx solid #f5f5f5; }
.char-icon { font-size: 50rpx; color: #c04848; margin-right: 40rpx; }
.history-scroll { white-space: nowrap; width: 100%; }
.history-card { display: inline-flex; flex-direction: column; align-items: center; width: 140rpx; height: 180rpx; background: #fff; border-radius: 25rpx; margin-right: 30rpx; justify-content: center; }
.h-char { font-size: 56rpx; }
.daily-hero-card { background: linear-gradient(135deg, #c04848, #9a2b2b); border-radius: 40rpx; padding: 50rpx; color: #fff; position: relative; overflow: hidden; }
.daily-bg-text { position: absolute; right: -40rpx; bottom: -60rpx; font-size: 300rpx; color: rgba(255,255,255,0.1); }
.daily-btn { background: #fff; color: #c04848; padding: 15rpx 40rpx; border-radius: 30rpx; font-size: 26rpx; display: inline-block; margin-top: 20rpx; }
</style>
