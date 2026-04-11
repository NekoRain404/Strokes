<template>
  <view class="class-list-page fade-in-up">
    <view class="header">
      <view class="back-btn" @click="goBack">‹ 返回</view>
      <text class="title">三年级二班 学情追踪</text>
      <text class="subtitle">共 42 名学生 · 实时数据排行</text>
    </view>

    <!-- 顶部分类 Tab -->
    <view class="tab-bar">
      <view class="tab active">综合成绩排行</view>
      <view class="tab">进步最快榜</view>
      <view class="tab">预警关注单</view>
    </view>

    <!-- 学生名单瀑布流 -->
    <scroll-view class="student-list" scroll-y>
      <view class="student-card card-base" v-for="(stu, index) in studentList" :key="stu.id">
        <!-- 左侧：排名与头像 -->
        <view class="s-left">
          <text class="rank" :class="{ 'top3': index < 3 }">{{ index + 1 }}</text>
          <view class="avatar">{{ stu.name[0] }}</view>
        </view>
        
        <!-- 中间：核心信息 -->
        <view class="s-mid">
          <text class="s-name">{{ stu.name }}</text>
          <view class="s-tags">
            <text class="tag pass" v-if="stu.avgScore >= 80">优秀</text>
            <text class="tag warn" v-if="stu.avgScore < 60">需关注</text>
            <text class="tag normal">已练 {{ stu.count }} 字</text>
          </view>
        </view>

        <!-- 右侧：雷达数据 -->
        <view class="s-right">
          <text class="score" :class="{ 'red': stu.avgScore < 60 }">{{ stu.avgScore }}<text class="unit">分</text></text>
          <text class="trend" :class="stu.trend > 0 ? 'up' : 'down'">
            {{ stu.trend > 0 ? '↑' : '↓' }} {{ Math.abs(stu.trend) }}%
          </text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
/**
 * =========================================================================
 * 【丝路书韵】教师端 - 班级学生名单与学情追踪 (Class List)
 * =========================================================================
 * 填补教师端的最后一块核心拼图，告别 Toast 假把式！
 * 真正展现数字化教学的威力：将每个学生的抽象书写转化为可排序、可追踪的雷达数据。
 * =========================================================================
 */
import { ref, onMounted } from 'vue';

const goBack = () => uni.navigateBack();

// 模拟从云端拉取的全班综合数据矩阵
const studentList = ref([
  { id: 's1', name: '艾力夏提', avgScore: 92, count: 128, trend: 5 },
  { id: 's2', name: '古丽米热', avgScore: 88, count: 115, trend: 2 },
  { id: 's3', name: '张小明', avgScore: 85, count: 96, trend: -1 },
  { id: 's4', name: '迪丽达尔', avgScore: 76, count: 104, trend: 8 },
  { id: 's5', name: '王浩宇', avgScore: 55, count: 42, trend: -12 }, // 预警学生
]);
</script>

<style scoped>
.class-list-page { padding: 40rpx; background: #f4f7f9; min-height: 100vh; display: flex; flex-direction: column;}
.header { margin-bottom: 40rpx; }
.back-btn { font-size: 28rpx; color: #666; margin-bottom: 20rpx; display: inline-block;}
.title { font-size: 44rpx; font-weight: bold; color: #333; display: block; margin-bottom: 10rpx;}
.subtitle { font-size: 24rpx; color: #888; }

.tab-bar { display: flex; background: #fff; border-radius: 40rpx; padding: 10rpx; margin-bottom: 30rpx; box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.02);}
.tab { flex: 1; text-align: center; font-size: 26rpx; color: #666; padding: 16rpx 0; border-radius: 30rpx; transition: all 0.3s;}
.tab.active { background: #3498db; color: #fff; font-weight: bold; box-shadow: 0 4rpx 15rpx rgba(52, 152, 219, 0.3);}

.student-list { flex: 1; overflow-y: auto; }
.student-card { display: flex; align-items: center; padding: 30rpx; border-radius: 24rpx; margin-bottom: 20rpx; background: #fff; transition: transform 0.2s;}
.student-card:active { transform: scale(0.98); }

.s-left { display: flex; align-items: center; width: 120rpx;}
.rank { font-size: 32rpx; color: #bbb; font-weight: 900; font-style: italic; width: 40rpx;}
.rank.top3 { color: #f39c12; font-size: 36rpx;}
.avatar { width: 70rpx; height: 70rpx; background: linear-gradient(135deg, #e0eafc, #cfdef3); color: #3498db; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 28rpx;}

.s-mid { flex: 1; display: flex; flex-direction: column; gap: 10rpx;}
.s-name { font-size: 32rpx; font-weight: bold; color: #333;}
.s-tags { display: flex; gap: 10rpx;}
.tag { font-size: 18rpx; padding: 4rpx 12rpx; border-radius: 10rpx;}
.tag.pass { background: #e8f5e9; color: #4cd964;}
.tag.warn { background: #ffebee; color: #dd524d;}
.tag.normal { background: #f5f5f5; color: #888;}

.s-right { display: flex; flex-direction: column; align-items: flex-end;}
.score { font-size: 40rpx; font-weight: 900; color: #333;}
.score.red { color: #dd524d; }
.unit { font-size: 20rpx; font-weight: normal; margin-left: 4rpx;}
.trend { font-size: 22rpx; margin-top: 5rpx; font-weight: bold;}
.trend.up { color: #4cd964; }
.trend.down { color: #dd524d; }
</style>
