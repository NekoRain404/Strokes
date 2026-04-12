<template>
  <view class="record-page fade-in-up">
    <!-- 头部统计大盘 -->
    <view class="hero-section card-base">
      <view class="back-btn" @click="goBack">‹ 返回</view>
      <text class="page-title">我的练字档案</text>
      <view class="stats-row">
        <view class="stat-box">
          <text class="val">{{ totalCount }}</text>
          <text class="lbl">累计练字</text>
        </view>
        <view class="stat-box">
          <text class="val">{{ avgScore }}</text>
          <text class="lbl">平均得分</text>
        </view>
        <view class="stat-box">
          <text class="val">{{ masterCount }}</text>
          <text class="lbl">优秀(≥85)</text>
        </view>
      </view>
    </view>

    <!-- 时间轴流水账 (Timeline) -->
    <view class="timeline-container">
      <text class="section-title">历次书写轨迹</text>
      
      <view class="empty-state" v-if="records.length === 0">
        <text class="e-icon">📝</text>
        <text class="e-text">还没有练习记录，快去写几个字吧！</text>
      </view>

      <view class="timeline-item" v-for="(record, index) in records" :key="index">
        <view class="time-node">
          <view class="dot" :class="getScoreClass(record.score)"></view>
          <view class="line" v-if="index !== records.length - 1"></view>
        </view>
        
        <view class="record-card card-base" @click="goToDetail(record.char)">
          <view class="char-display" :class="getScoreClass(record.score)">
            {{ record.char }}
          </view>
          <view class="record-info">
            <view class="r-header">
              <text class="score" :class="getScoreClass(record.score)">{{ record.score }} 分</text>
              <text class="time">{{ formatTime(record.time) }}</text>
            </view>
            <view class="r-errors" v-if="record.errors && record.errors.length">
              <text class="err-tag" v-for="err in record.errors" :key="err">{{ err }}</text>
            </view>
            <view class="r-perfect" v-else>
              <text>✨ 结构完美，笔法精湛</text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
/**
 * =========================================================================
 * 【丝路书韵】学生端业务 - 个人练字时间轴档案 (Learning Timeline Archive)
 * =========================================================================
 * 业务职责与交互哲学：
 * 1. 闭环反馈 (Feedback Loop)：将底层 StorageService 隔离沙箱中的枯燥数据，
 *    转化为充满成就感的可视化时间轴 (Timeline)，赋予学生练字的情绪价值。
 * 2. 靶向纠错 (Targeted Correction)：深度解析 EvaluateEngine 输出的病理特征
 *    (如：倒插笔、结构偏移)，并提供一键跃迁至教学原点的“重修”虫洞。
 * 3. 异步非阻塞渲染 (Async Rendering)：规避巨型 JSON 数组序列化带来的主线程
 *    卡顿，保障低端安卓设备在加载成百上千条记录时的 60FPS 顺滑体验。
 * =========================================================================
 */
import { ref, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { StorageService } from '@/services/storageService';

const records = ref<any[]>([]);

// 页面每次显示时异步拉取最新数据，避免主线程渲染卡顿
onShow(async () => {
  const allRecords = await StorageService.getRecords('stu_001');
  // 倒序排列，最新写的在最上面
  records.value = allRecords.reverse();
});

// 派生统计数据
const totalCount = computed(() => records.value.length);
const avgScore = computed(() => {
  if (records.value.length === 0) return 0;
  const sum = records.value.reduce((acc, curr) => acc + curr.score, 0);
  return Math.round(sum / records.value.length);
});
const masterCount = computed(() => records.value.filter(r => r.score >= 85).length);

// 辅助方法：格式化时间戳
const formatTime = (ts: number) => {
  const d = new Date(ts);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
};

// 辅助方法：按分数段赋予不同的色彩主题
const getScoreClass = (score: number) => {
  if (score >= 85) return 'great';
  if (score >= 60) return 'good';
  return 'bad';
};

// 交互：回到首页
const goBack = () => uni.navigateBack();

// 交互：点击记录卡片，重新去练这个字
const goToDetail = (char: string) => {
  uni.navigateTo({ url: `/pages_student/charDetail/charDetail?char=${char}` });
};
</script>

<style scoped>
.record-page { background-color: #fcf8f2; min-height: 100vh; padding-bottom: 60rpx;}

/* 顶部大盘 */
.hero-section { 
  background: linear-gradient(135deg, #c04848, #8a2323); color: #fff;
  padding: 80rpx 40rpx 60rpx; border-radius: 0 0 60rpx 60rpx;
  box-shadow: 0 15rpx 40rpx rgba(192, 72, 72, 0.3); margin-bottom: 60rpx;
}
.back-btn { font-size: 25.2rpx; opacity: 0.8; margin-bottom: 30rpx; display: inline-block;}
.page-title { font-size: 45rpx; font-weight: 900; margin-bottom: 50rpx; display: block; letter-spacing: 4rpx;}

.stats-row { display: flex; justify-content: space-between; }
.stat-box { display: flex; flex-direction: column; align-items: center; }
.val { font-size: 50.4rpx; font-weight: bold; font-family: 'Courier New', Courier, monospace;}
.lbl { font-size: 21.6rpx; opacity: 0.9; margin-top: 10rpx;}

/* 时间轴容器 */
.timeline-container { padding: 0 40rpx; }
.section-title { font-size: 30.6rpx; font-weight: bold; color: #333; margin-bottom: 40rpx; display: block;}

.empty-state { text-align: center; margin-top: 100rpx; color: #999; display: flex; flex-direction: column; align-items: center; gap: 20rpx;}
.e-icon { font-size: 72rpx; opacity: 0.5;}

.timeline-item { display: flex; gap: 30rpx; margin-bottom: 30rpx; position: relative;}

/* 左侧节点与连线 */
.time-node { display: flex; flex-direction: column; align-items: center; width: 40rpx;}
.dot { width: 24rpx; height: 24rpx; border-radius: 50%; z-index: 2; margin-top: 30rpx;}
.dot.great { background: #4cd964; box-shadow: 0 0 10rpx rgba(76,217,100,0.5); }
.dot.good { background: #f0ad4e; }
.dot.bad { background: #dd524d; }
.line { flex: 1; width: 4rpx; background: #eee; margin-top: 10rpx;}

/* 右侧内容卡片 */
.record-card { 
  flex: 1; padding: 30rpx; border-radius: 24rpx; display: flex; gap: 30rpx; align-items: center;
  transition: transform 0.2s;
}
.record-card:active { transform: scale(0.97); background: #fdfdfd;}

.char-display { 
  width: 100rpx; height: 100rpx; border-radius: 20rpx; 
  display: flex; align-items: center; justify-content: center;
  font-size: 45rpx; font-weight: bold;
}
.char-display.great { background: rgba(76,217,100,0.1); color: #4cd964; }
.char-display.good { background: rgba(240,173,78,0.1); color: #f0ad4e; }
.char-display.bad { background: rgba(221,82,77,0.1); color: #dd524d; }

.record-info { flex: 1; display: flex; flex-direction: column; gap: 15rpx; }
.r-header { display: flex; justify-content: space-between; align-items: baseline;}
.score { font-size: 32.4rpx; font-weight: 900; }
.score.great { color: #4cd964; }
.score.good { color: #f0ad4e; }
.score.bad { color: #dd524d; }

.time { font-size: 19.8rpx; color: #999; }

.r-errors { display: flex; flex-wrap: wrap; gap: 10rpx; }
.err-tag { font-size: 18rpx; color: #dd524d; background: rgba(221,82,77,0.08); padding: 4rpx 12rpx; border-radius: 8rpx;}

.r-perfect { font-size: 19.8rpx; color: #4cd964; font-weight: 500;}
</style>
