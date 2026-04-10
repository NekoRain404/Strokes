<template>
  <view class="parent-home">
    <!-- 顶部欢迎语 -->
    <view class="header">
      <view class="user-info">
        <text class="welcome">您好，小明的家长</text>
        <text class="date">{{ todayStr }}</text>
      </view>
      <button size="mini" class="lang-btn" @click="toggleLang">切换语言 / تاللاش</button>
    </view>

    <!-- 今日表现卡片 -->
    <view class="summary-card">
      <view class="card-title">
        <text>今日表现</text>
        <text class="tag">Bügünki ipadisi</text>
      </view>
      <view class="stats-row">
        <view class="stat-item">
          <text class="val">{{ todayStats.count }}</text>
          <text class="label">练字数</text>
        </view>
        <view class="stat-item">
          <text class="val">{{ todayStats.avgScore }}</text>
          <text class="label">平均分</text>
        </view>
        <view class="stat-item">
          <text class="val">{{ todayStats.progress }}%</text>
          <text class="label">进步率</text>
        </view>
      </view>
    </view>

    <!-- 辅导建议 (双语展示) -->
    <view class="section tip-section">
      <view class="section-header">
        <text class="section-title">辅导建议</text>
        <text class="section-subtitle">ياردەم بېرىش تەكلىپى</text>
      </view>
      <view class="tip-card" v-if="latestError">
        <text class="tip-text-zh">孩子在写“{{ latestError.char }}”时，{{ latestError.msg }}，请提醒孩子注意起笔位置。</text>
        <view class="divider"></view>
        <text class="tip-text-ug">بالىڭىز «{{ latestError.char }}» خېتىنى يازغاندا، {{ latestError.msgUg }}، بالىڭىزنىڭ قەلەم تەۋرىتىش ئورنىغا دىققەت قىلىشىنى ئەسكەرتىڭ.</text>
      </view>
      <view class="tip-card empty" v-else>
        <text>孩子表现非常棒，暂无针对性建议。</text>
      </view>
    </view>

    <!-- 最近练习足迹 -->
    <view class="section">
      <text class="section-title">学习足迹</text>
      <scroll-view class="footprint-scroll" scroll-x>
        <view class="foot-item" v-for="(r, i) in recentRecords" :key="i">
          <text class="f-char">{{ r.char }}</text>
          <text class="f-score" :class="{ low: r.score < 60 }">{{ r.score }}分</text>
        </view>
      </scroll-view>
    </view>

    <!-- 底部返回 -->
    <button class="back-btn" @click="backToSelect">切换身份</button>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';

const todayStr = new Date().toLocaleDateString();
const todayStats = ref({ count: 0, avgScore: 0, progress: 0 });
const recentRecords = ref<any[]>([]);
const latestError = ref<any>(null);

const loadParentData = () => {
  const records = uni.getStorageSync('practice_records') || [];
  recentRecords.value = records.slice(-10).reverse();

  // 计算今日数据
  const today = new Date().setHours(0,0,0,0);
  const todayRecords = records.filter((r: any) => r.time >= today);
  
  if (todayRecords.length > 0) {
    const totalScore = todayRecords.reduce((s: number, r: any) => s + r.score, 0);
    todayStats.value = {
      count: todayRecords.length,
      avgScore: Math.round(totalScore / todayRecords.length),
      progress: 15 // 模拟进步率
    };

    // 提取最新的错误
    const errorRecord = todayRecords.find((r: any) => r.errors.length > 0);
    if (errorRecord) {
      latestError.value = {
        char: errorRecord.char,
        msg: errorRecord.errors[0],
        msgUg: 'قەلەم ئۇچى ئورنىدا ئازراق خاتالىق كۆرۈلدى' // 模拟维语翻译
      };
    }
  }
};

const backToSelect = () => {
  uni.reLaunch({ url: '/pages/index/index' });
};

const toggleLang = () => {
  // 简易切换逻辑，实际项目中可调用之前配置的 i18n
  uni.showActionSheet({
    itemList: ['简体中文', 'ئۇيغۇرچە (维语)', 'Қазақша (哈语)'],
    success: (res) => {
      console.log('选择语言:', res.tapIndex);
    }
  });
};

onMounted(() => {
  loadParentData();
});
</script>

<style scoped>
.parent-home {
  background-color: #fdfaf5;
  min-height: 100vh;
  padding: 40rpx;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 50rpx;
}

.welcome {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  display: block;
}

.date {
  font-size: 24rpx;
  color: #999;
}

.lang-btn {
  background: #fff;
  border: 1rpx solid #ddd;
  border-radius: 30rpx;
  font-size: 22rpx;
}

.summary-card {
  background: linear-gradient(135deg, #6e8efb, #a777e3);
  padding: 40rpx;
  border-radius: 30rpx;
  color: #fff;
  box-shadow: 0 10rpx 30rpx rgba(110, 142, 251, 0.3);
  margin-bottom: 50rpx;
}

.card-title {
  display: flex;
  justify-content: space-between;
  margin-bottom: 40rpx;
}

.tag {
  font-size: 22rpx;
  opacity: 0.8;
}

.stats-row {
  display: flex;
  justify-content: space-around;
}

.stat-item {
  text-align: center;
}

.val {
  font-size: 48rpx;
  font-weight: bold;
  display: block;
}

.label {
  font-size: 24rpx;
  opacity: 0.9;
}

.section {
  margin-bottom: 50rpx;
}

.section-header {
  margin-bottom: 20rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.section-subtitle {
  font-size: 24rpx;
  color: #999;
  margin-left: 15rpx;
}

.tip-card {
  background: #fff;
  padding: 30rpx;
  border-radius: 20rpx;
  border-left: 10rpx solid #c04848;
  box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.05);
}

.tip-text-zh {
  font-size: 28rpx;
  color: #333;
  line-height: 1.6;
}

.divider {
  height: 1rpx;
  background: #eee;
  margin: 20rpx 0;
}

.tip-text-ug {
  font-size: 28rpx;
  color: #666;
  text-align: right;
  line-height: 1.6;
}

.footprint-scroll {
  white-space: nowrap;
  width: 100%;
}

.foot-item {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  background: #fff;
  padding: 20rpx;
  border-radius: 15rpx;
  margin-right: 20rpx;
  min-width: 100rpx;
  box-shadow: 0 4rpx 10rpx rgba(0,0,0,0.05);
}

.f-char {
  font-size: 40rpx;
  color: #333;
}

.f-score {
  font-size: 20rpx;
  color: #4cd964;
  margin-top: 10rpx;
}

.f-score.low {
  color: #dd524d;
}

.back-btn {
  margin-top: 40rpx;
  background: #fff;
  color: #666;
  border-radius: 50rpx;
  font-size: 28rpx;
}
</style>
