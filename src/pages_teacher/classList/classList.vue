<template>
  <view class="class-list-page fade-in-up">
    <view class="header">
      <view class="back-btn" @click="goBack">‹ 返回</view>
      <text class="title">三年级二班 学情追踪</text>
      <text class="subtitle">共 {{ studentList.length }} 名学生 · 实时数据排行</text>
    </view>

    <!-- 顶部分类 Tab -->
    <view class="tab-bar">
      <view class="tab active">综合成绩排行</view>
      <view class="tab">进步最快榜</view>
      <view class="tab">预警关注单</view>
    </view>

    <!-- 学生名单瀑布流 -->
    <scroll-view class="student-list" scroll-y>
      <view class="empty-state" v-if="studentList.length === 0">
        <text class="empty-icon">📊</text>
        <text class="empty-text">当前还没有可汇总的学生练习记录。</text>
      </view>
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
 * 【丝路书韵】教师端业务 - 班级学情雷达与控制台 (Class Radar & Dashboard)
 * =========================================================================
 * 业务职责与交互哲学：
 * 1. 数据降维 (Data Dimensionality Reduction)：将全班几十名学生海量的、
 *    非结构化的书写轨迹得分，聚合降维成“进步率”、“预警标签”等直观教务指标。
 * 2. 实时分诊 (Real-time Triage)：通过红绿双色标签 (Pass/Warn) 建立分层
 *    教学模型，帮助乡村教师在一秒钟内锁定需要定向辅导的“学困生”。
 * 3. 性能虚拟列表预研 (Virtual List Ready)：UI 结构已为未来支持千人级大班
 *    的滚动复用 (Recycling) 做好 DOM 层面的骨架预留。
 * =========================================================================
 */
import { ref, onMounted } from 'vue';
import { StorageService } from '@/services/storageService';
import { buildClassStats, type StudentClassStats } from '@/utils/stats';

const goBack = () => uni.navigateBack();

const studentNameMap: Record<string, string> = {
  stu_001: '张小明',
  stu_002: '艾力夏提',
  stu_003: '古丽米热',
  stu_004: '迪丽达尔',
  stu_005: '王浩宇',
};

const studentList = ref<StudentClassStats[]>([]);

const loadClassStats = async () => {
  const buckets = await StorageService.getAllStudentRecords();
  const derived = buildClassStats(
    buckets.map((bucket) => ({
      id: bucket.id,
      name: studentNameMap[bucket.id] || bucket.id,
      records: bucket.records,
    }))
  );

  studentList.value = derived;
};

onMounted(loadClassStats);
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
.empty-state { background: #fff; border-radius: 24rpx; padding: 60rpx 30rpx; text-align: center; color: #999; }
.empty-icon { font-size: 72rpx; display: block; margin-bottom: 20rpx; }
.empty-text { font-size: 26rpx; }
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
