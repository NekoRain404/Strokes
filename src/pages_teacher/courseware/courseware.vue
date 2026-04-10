<template>
  <view class="courseware-page">
    <view class="landscape-container card-base">
      <!-- 页面内容切换 -->
      <view class="slide-content" v-if="currentSlide === 0">
        <text class="slide-title">《丝路书韵》课堂讲评</text>
        <view class="slide-body center">
          <text class="class-name">三年级二班</text>
          <text class="date-text">2026年4月10日</text>
          <view class="quick-stats">
            <text>昨日平均分：{{ stats.avgScore }}</text>
            <text>及格率：{{ stats.passRate }}%</text>
          </view>
        </view>
      </view>

      <view class="slide-content" v-else-if="currentSlide === 1">
        <text class="slide-title">易错字集中讲评</text>
        <view class="slide-body grid">
          <view class="error-rank-box" v-for="(item, i) in stats.errorRank" :key="i">
            <text class="rank-char-big">{{ item.char }}</text>
            <text class="rank-label">错误次数：{{ item.errorCount }}</text>
          </view>
        </view>
      </view>

      <view class="slide-content" v-else-if="currentSlide >= 2 && currentSlide <= 4">
        <text class="slide-title">生字精讲：{{ focusChars[currentSlide - 2] }}</text>
        <view class="slide-body split">
          <view class="left-demo">
            <StrokePlayer :char="focusChars[currentSlide - 2]" :size="300" />
          </view>
          <view class="right-tips">
            <text class="tip-h">书写要点：</text>
            <text class="tip-p">1. 注意笔画顺序，不可倒插笔。</text>
            <text class="tip-p">2. 撇画要舒展，捺画要有力。</text>
            <text class="tip-p">3. 保持重心在田字格中心。</text>
          </view>
        </view>
      </view>

      <view class="slide-content" v-else>
        <text class="slide-title">今日教学总结</text>
        <view class="slide-body final">
          <view class="final-card">
            <text class="final-text">本周重点提升：间架结构与重心平稳</text>
            <text class="final-text">下节课重点：合体字的比例分配</text>
          </view>
        </view>
      </view>

      <!-- 幻灯片控制栏 -->
      <view class="slide-footer">
        <text class="page-num">{{ currentSlide + 1 }} / 6</text>
        <view class="controls">
          <button size="mini" @click="prevSlide" :disabled="currentSlide === 0">上一页</button>
          <button size="mini" @click="nextSlide" :disabled="currentSlide === 5">下一页</button>
          <button size="mini" class="exit-btn" @click="exit">退出演示</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { onBackPress } from '@dcloudio/uni-app';
import { aggregateStats } from '@/utils/stats';
import StrokePlayer from '@/components/StrokePlayer.vue';

const currentSlide = ref(0);
const stats = ref<any>({ avgScore: 0, passRate: 0, errorRank: [] });
const focusChars = ref(['永', '学', '我']);

const loadData = () => {
  const records = uni.getStorageSync('practice_records') || [];
  stats.value = aggregateStats(records);
};

const nextSlide = () => { if (currentSlide.value < 5) currentSlide.value++; };
const prevSlide = () => { if (currentSlide.value > 0) currentSlide.value--; };

const exit = () => {
  uni.navigateBack();
};

onBackPress(() => {
  // #ifdef APP-PLUS
  plus.screen.lockOrientation('portrait-primary');
  // #endif
});

onMounted(() => {
  loadData();
  // #ifdef APP-PLUS
  plus.screen.lockOrientation('landscape-primary');
  // #endif
});
</script>

<style scoped>
.courseware-page { 
  width: 100vw; height: 100vh; background: #333; 
  display: flex; align-items: center; justify-content: center;
}

.landscape-container {
  width: 90vw; height: 50.6vw; /* 16:9 */
  background: #fff; position: relative; overflow: hidden;
  padding: 40rpx;
}

.slide-content { height: 100%; display: flex; flex-direction: column; }

.slide-title { 
  font-size: 40rpx; font-weight: bold; color: #c04848; 
  border-bottom: 4rpx solid #f0f0f0; padding-bottom: 20rpx;
}

.slide-body { flex: 1; display: flex; padding-top: 40rpx; }
.slide-body.center { flex-direction: column; align-items: center; justify-content: center; }
.slide-body.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 30rpx; }
.slide-body.split { display: flex; gap: 60rpx; }
.slide-body.final { align-items: center; justify-content: center; }

.class-name { font-size: 60rpx; font-weight: 800; color: #333; }
.date-text { color: #999; margin: 20rpx 0; }
.quick-stats { display: flex; gap: 40rpx; color: #666; font-size: 32rpx; }

.error-rank-box { background: #fdf2f2; border-radius: 20rpx; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 20rpx; }
.rank-char-big { font-size: 100rpx; color: #c04848; font-weight: bold; }
.rank-label { font-size: 24rpx; color: #666; margin-top: 10rpx; }

.left-demo { flex: 1; background: #fff; border: 2rpx solid #eee; display: flex; align-items: center; justify-content: center; }
.right-tips { flex: 1; display: flex; flex-direction: column; gap: 20rpx; }
.tip-h { font-size: 34rpx; font-weight: bold; color: #333; margin-bottom: 10rpx; }
.tip-p { font-size: 28rpx; color: #666; line-height: 1.6; }

.final-card { background: #fcf8f2; padding: 60rpx; border-radius: 30rpx; border-left: 10rpx solid #c04848; }
.final-text { font-size: 36rpx; display: block; margin-bottom: 20rpx; color: #444; }

.slide-footer { 
  position: absolute; bottom: 30rpx; left: 40rpx; right: 40rpx;
  display: flex; justify-content: space-between; align-items: center;
}
.page-num { font-size: 24rpx; color: #ccc; }
.controls { display: flex; gap: 20rpx; }
.exit-btn { background: #f5f5f5; }
</style>
