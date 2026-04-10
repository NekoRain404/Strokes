<template>
  <view class="assignment-page fade-in-up">
    <!-- 顶部状态栏 -->
    <view class="header">
      <view class="back-btn" @click="goBack">‹</view>
      <text class="title">布置新作业</text>
    </view>

    <!-- 已选择字卡列表 -->
    <view class="selected-section">
      <view class="section-title">已选字卡 ({{ selectedChars.length }})</view>
      <scroll-view class="char-scroll" scroll-x>
        <view class="char-chip" v-for="char in selectedChars" :key="char" @click="removeChar(char)">
          <text class="c-text">{{ char }}</text>
          <text class="c-del">×</text>
        </view>
        <view class="char-chip empty" v-if="selectedChars.length === 0">待添加</view>
      </scroll-view>
    </view>

    <!-- 设置参数 -->
    <view class="params-card card-base">
      <view class="param-item">
        <text class="label">练习遍数</text>
        <view class="stepper">
          <text class="step-btn" @click="changeCount(-1)">-</text>
          <text class="step-val">{{ practiceCount }}</text>
          <text class="step-btn" @click="changeCount(1)">+</text>
        </view>
      </view>
      <view class="param-item">
        <text class="label">截止日期</text>
        <text class="value">{{ deadline }} (明晚)</text>
      </view>
    </view>

    <!-- 检索库 -->
    <view class="search-box">
      <input class="search-input" v-model="searchKey" placeholder="搜索生字加入作业" @input="onSearch" />
    </view>
    
    <scroll-view class="search-results-mini" scroll-y v-if="searchKey">
      <view class="res-item" v-for="char in results" :key="char" @click="addChar(char)">
        <text class="res-char">{{ char }}</text>
        <text class="res-add">+</text>
      </view>
    </scroll-view>

    <!-- 底部确认 -->
    <view class="footer">
      <button class="confirm-btn" type="primary" :disabled="selectedChars.length === 0" @click="submitAssignment">
        下发给全班学生
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';

const selectedChars = ref<string[]>([]);
const searchKey = ref('');
const results = ref<string[]>([]);
const practiceCount = ref(3);
const deadline = ref('2026-04-11');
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

const addChar = (char: string) => {
  if (!selectedChars.value.includes(char)) {
    selectedChars.value.push(char);
  }
  searchKey.value = '';
  results.value = [];
};

const removeChar = (char: string) => {
  selectedChars.value = selectedChars.value.filter(c => c !== char);
};

const changeCount = (val: number) => {
  practiceCount.value = Math.max(1, practiceCount.value + val);
};

const submitAssignment = () => {
  const assignment = {
    chars: selectedChars.value,
    count: practiceCount.value,
    deadline: deadline.value,
    time: Date.now()
  };
  uni.setStorageSync('current_assignment', assignment);
  uni.showToast({ title: '作业已成功下发', icon: 'success' });
  setTimeout(() => uni.navigateBack(), 1500);
};

const goBack = () => uni.navigateBack();

onMounted(loadIndex);
</script>

<style scoped>
.assignment-page { padding: 40rpx; background: #f8f9fa; min-height: 100vh; }
.header { display: flex; align-items: center; margin-bottom: 40rpx; }
.back-btn { font-size: 60rpx; color: #666; margin-right: 20rpx; }
.title { font-size: 40rpx; font-weight: bold; }

.selected-section { margin-bottom: 40rpx; }
.section-title { font-size: 28rpx; color: #999; margin-bottom: 20rpx; }
.char-scroll { white-space: nowrap; width: 100%; height: 120rpx; }
.char-chip { 
  display: inline-flex; align-items: center; background: #fff; padding: 20rpx 30rpx; 
  border-radius: 20rpx; margin-right: 20rpx; box-shadow: 0 4rpx 10rpx rgba(0,0,0,0.05);
}
.char-chip.empty { color: #ccc; border: 2rpx dashed #ddd; background: transparent; }
.c-text { font-size: 40rpx; font-weight: bold; margin-right: 15rpx; }
.c-del { color: #dd524d; font-size: 32rpx; }

.params-card { padding: 40rpx; background: #fff; margin-bottom: 40rpx; }
.param-item { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30rpx; }
.label { font-size: 30rpx; color: #333; }
.stepper { display: flex; align-items: center; background: #f0f0f0; border-radius: 40rpx; overflow: hidden; }
.step-btn { width: 80rpx; height: 70rpx; display: flex; align-items: center; justify-content: center; font-size: 40rpx; background: #e0e0e0; }
.step-val { width: 80rpx; text-align: center; font-weight: bold; }
.value { color: #c04848; font-weight: bold; }

.search-box { background: #fff; padding: 25rpx; border-radius: 20rpx; margin-bottom: 20rpx; }
.search-input { font-size: 28rpx; }
.search-results-mini { background: #fff; border-radius: 20rpx; max-height: 300rpx; padding: 10rpx; }
.res-item { display: flex; justify-content: space-between; padding: 25rpx; border-bottom: 1rpx solid #f0f0f0; }
.res-char { font-size: 36rpx; font-weight: bold; }
.res-add { color: #3498db; font-size: 40rpx; }

.footer { position: fixed; bottom: 60rpx; left: 40rpx; right: 40rpx; }
.confirm-btn { border-radius: 50rpx; height: 100rpx; background: #c04848; box-shadow: 0 10rpx 30rpx rgba(192,72,72,0.3); }
</style>
