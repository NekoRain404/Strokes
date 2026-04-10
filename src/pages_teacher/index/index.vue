<template>
  <view class="teacher-dashboard fade-in-up">
    <!-- 顶部标题 -->
    <view class="header">
      <view>
        <text class="title">班级教学仪表盘</text>
        <text class="subtitle">شىنجاڭ باشلانغۇچ مەكتەپ ئوقۇتقۇچىلار سۇپىسى</text>
      </view>
      <view class="avatar-box">教</view>
    </view>

    <!-- 核心统计卡片 -->
    <view class="stats-grid">
      <view class="stat-card">
        <text class="s-val">{{ stats.avgScore }}</text>
        <text class="s-label">班级均分</text>
      </view>
      <view class="stat-card highlight">
        <text class="s-val">{{ stats.errorRank[0]?.char || '-' }}</text>
        <text class="s-label">最难生字</text>
      </view>
      <view class="stat-card">
        <text class="s-val">{{ stats.totalPracticeCount }}</text>
        <text class="s-label">练习人次</text>
      </view>
    </view>

    <!-- AI 教学助手 (新功能) -->
    <view class="ai-assistant-card card-base">
      <view class="ai-header">
        <text class="ai-title">🤖 AI 教学助手</text>
        <text class="ai-tag">实时分析</text>
      </view>
      <view class="ai-content">
        <text class="ai-tip">
          根据昨日统计，“{{ stats.errorRank[0]?.char || '永' }}”字错误率最高（{{ stats.errorRank[0]?.errorCount || 0 }}次）。建议在今日课堂中重点讲解该字的
          <text class="highlight-text">间架结构</text> 与 <text class="highlight-text">收笔力度</text>。
        </text>
      </view>
    </view>

    <!-- 功能快捷入口 (新功能集成) -->
    <view class="quick-actions">
      <view class="action-item" @click="goTo('assignment')">
        <view class="a-icon-bg red">📝</view>
        <text class="a-name">布置作业</text>
      </view>
      <view class="action-item" @click="goTo('courseware')">
        <view class="a-icon-bg blue">📽️</view>
        <text class="a-name">生成课件</text>
      </view>
      <view class="action-item" @click="mockData">
        <view class="a-icon-bg green">🔄</view>
        <text class="a-name">更新数据</text>
      </view>
      <view class="action-item" @click="backToSelect">
        <view class="a-icon-bg gray">👤</view>
        <text class="a-name">切换身份</text>
      </view>
    </view>

    <!-- 易错字列表 -->
    <view class="section card-base">
      <view class="section-header">
        <text class="section-title">易错字排行</text>
      </view>
      <view class="rank-list">
        <view class="rank-row" v-for="(item, i) in stats.errorRank" :key="i">
          <text class="r-idx">{{ i + 1 }}</text>
          <text class="r-char">{{ item.char }}</text>
          <view class="r-bar-wrap">
            <view class="r-bar" :style="{ width: item.avgScore + '%' }"></view>
          </view>
          <text class="r-score">{{ item.avgScore }}分</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { aggregateStats, type TeacherStats } from '@/utils/stats';

const stats = ref<TeacherStats>({ avgScore: 0, totalPracticeCount: 0, passRate: 0, errorRank: [] });

const loadStats = () => {
  const records = uni.getStorageSync('practice_records') || [];
  stats.value = aggregateStats(records);
};

const goTo = (page: string) => {
  uni.navigateTo({ url: `/pages_teacher/${page}/${page}` });
};

const mockData = () => {
  const mockRecords = [
    { char: '永', score: 85, time: Date.now(), errors: [] },
    { char: '永', score: 45, time: Date.now(), errors: ['第1笔起点偏差'] },
    { char: '学', score: 92, time: Date.now(), errors: [] },
    { char: '学', score: 35, time: Date.now(), errors: ['笔画数不足'] },
    { char: '我', score: 30, time: Date.now(), errors: ['结构混乱'] }
  ];
  uni.setStorageSync('practice_records', mockRecords);
  loadStats();
  uni.showToast({ title: '数据已刷新' });
};

const backToSelect = () => uni.reLaunch({ url: '/pages/index/index' });

onMounted(loadStats);
</script>

<style scoped>
.teacher-dashboard { padding: 40rpx; background: #f4f7f9; min-height: 100vh; }
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 50rpx; }
.title { font-size: 44rpx; font-weight: bold; color: #333; }
.subtitle { font-size: 22rpx; color: #999; margin-top: 5rpx; display: block; }
.avatar-box { width: 80rpx; height: 80rpx; background: #3498db; color: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; }

.stats-grid { display: flex; gap: 20rpx; margin-bottom: 40rpx; }
.stat-card { flex: 1; background: #fff; padding: 30rpx 20rpx; border-radius: 24rpx; text-align: center; box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.02); }
.stat-card.highlight { background: #3498db; }
.stat-card.highlight .s-val, .stat-card.highlight .s-label { color: #fff; }
.s-val { font-size: 40rpx; font-weight: 800; color: #333; }
.s-label { font-size: 20rpx; color: #999; margin-top: 5rpx; display: block; }

.ai-assistant-card { background: #fff; padding: 30rpx; margin-bottom: 40rpx; border-left: 10rpx solid #3498db; }
.ai-header { display: flex; justify-content: space-between; margin-bottom: 15rpx; }
.ai-title { font-size: 30rpx; font-weight: bold; }
.ai-tag { font-size: 18rpx; color: #3498db; background: rgba(52,152,219,0.1); padding: 2rpx 12rpx; border-radius: 10rpx; }
.ai-tip { font-size: 26rpx; color: #666; line-height: 1.6; }
.highlight-text { color: #3498db; font-weight: bold; }

.quick-actions { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20rpx; margin-bottom: 40rpx; }
.action-item { display: flex; flex-direction: column; align-items: center; }
.a-icon-bg { width: 100rpx; height: 100rpx; border-radius: 30rpx; display: flex; align-items: center; justify-content: center; font-size: 44rpx; margin-bottom: 15rpx; box-shadow: 0 8rpx 20rpx rgba(0,0,0,0.05); }
.a-icon-bg.red { background: #fff1f1; }
.a-icon-bg.blue { background: #f0f7ff; }
.a-icon-bg.green { background: #f0fff4; }
.a-icon-bg.gray { background: #f8f9fa; }
.a-name { font-size: 22rpx; color: #666; }

.section { padding: 40rpx; }
.section-title { font-size: 32rpx; font-weight: bold; margin-bottom: 30rpx; display: block; }
.rank-row { display: flex; align-items: center; margin-bottom: 25rpx; }
.r-idx { width: 40rpx; color: #999; font-size: 24rpx; }
.r-char { font-size: 40rpx; font-weight: bold; width: 80rpx; text-align: center; }
.r-bar-wrap { flex: 1; height: 12rpx; background: #eee; border-radius: 6rpx; margin: 0 20rpx; overflow: hidden; }
.r-bar { height: 100%; background: #3498db; border-radius: 6rpx; }
.r-score { font-size: 24rpx; color: #666; width: 60rpx; }
</style>
