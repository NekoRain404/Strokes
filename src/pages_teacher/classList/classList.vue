<template>
  <view class="class-list-page fade-in-up">
    <view class="header">
      <view class="back-btn" @click="goBack">‹ 返回</view>
      <text class="title">三年级二班 学情追踪</text>
      <text class="subtitle">共 {{ studentCards.length }} 名学生 · 实时数据排行</text>
    </view>

    <view class="member-editor card-base">
      <view class="member-editor-head">
        <text class="member-editor-title">班级成员管理</text>
        <text class="member-editor-subtitle">新增成员后，作业页会直接使用这里的学生名单。</text>
      </view>
      <view class="member-editor-form">
        <input class="member-input" v-model="newStudentName" placeholder="输入学生姓名，例如：阿依努尔" />
        <button size="mini" class="member-add-btn" @click="addStudent">添加</button>
      </view>
      <view class="member-chip-list" v-if="classMembers.length">
        <view class="member-chip" v-for="member in classMembers" :key="member.id">
          <text class="member-chip-name">{{ member.name }}</text>
          <text class="member-chip-edit" @click="renameStudent(member.id, member.name)">改名</text>
          <text class="member-chip-del" @click="removeStudent(member.id)">删除</text>
        </view>
      </view>
    </view>

    <!-- 学生名单瀑布流 -->
    <scroll-view class="student-list" scroll-y>
      <view class="empty-state" v-if="studentCards.length === 0">
        <text class="empty-icon">📊</text>
        <text class="empty-text">当前班级还没有成员，请先添加学生。</text>
      </view>
      <view class="student-card card-base" v-for="(stu, index) in studentCards" :key="stu.id">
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
            <text class="tag normal">已练 {{ stu.count }} 次</text>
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
import { onShow } from '@dcloudio/uni-app';
import { StorageService } from '@/services/storageService';
import { buildClassStats, type StudentClassStats } from '@/utils/stats';

const goBack = () => uni.navigateBack();
const classMembers = ref<Array<{ id: string; name: string }>>([]);
const studentCards = ref<StudentClassStats[]>([]);
const newStudentName = ref('');

const loadClassStats = async () => {
  classMembers.value = await StorageService.getClassMembers();
  const buckets = await StorageService.getAllStudentRecords();
  const bucketById = new Map(buckets.map((bucket) => [bucket.id, bucket.records]));
  const derived = buildClassStats(
    classMembers.value.map((member) => ({
      id: member.id,
      name: member.name,
      records: bucketById.get(member.id) || [],
    }))
  );
  const derivedMap = new Map(derived.map((item) => [item.id, item]));
  studentCards.value = classMembers.value.map((member) => (
    derivedMap.get(member.id) || {
      id: member.id,
      name: member.name,
      avgScore: 0,
      count: 0,
      trend: 0,
    }
  ));
};

const addStudent = async () => {
  if (!newStudentName.value.trim()) {
    uni.showToast({ title: '请先输入学生姓名', icon: 'none' });
    return;
  }
  await StorageService.addClassMember(newStudentName.value);
  newStudentName.value = '';
  await loadClassStats();
  uni.showToast({ title: '班级成员已添加', icon: 'success' });
};

const removeStudent = async (studentId: string) => {
  await StorageService.removeClassMember(studentId);
  await loadClassStats();
  uni.showToast({ title: '班级成员已删除', icon: 'none' });
};

const renameStudent = async (studentId: string, currentName: string) => {
  uni.showModal({
    title: '修改学生姓名',
    editable: true,
    placeholderText: currentName,
    content: currentName,
    success: async (res) => {
      const value = res.content?.trim();
      if (!res.confirm || !value || value === currentName) return;
      await StorageService.renameClassMember(studentId, value);
      await loadClassStats();
      uni.showToast({ title: '姓名已更新', icon: 'success' });
    },
  });
};

onMounted(loadClassStats);
onShow(loadClassStats);
</script>

<style scoped>
.class-list-page { padding: 40rpx; background: #f4f7f9; min-height: 100vh; display: flex; flex-direction: column;}
.header { margin-bottom: 40rpx; }
.back-btn { font-size: 25.2rpx; color: #666; margin-bottom: 20rpx; display: inline-block;}
.title { font-size: 39.6rpx; font-weight: bold; color: #333; display: block; margin-bottom: 10rpx;}
.subtitle { font-size: 21.6rpx; color: #888; }

.member-editor { background: #fff; border-radius: 24rpx; padding: 30rpx; margin-bottom: 30rpx; }
.member-editor-head { margin-bottom: 20rpx; }
.member-editor-title { display: block; font-size: 27rpx; font-weight: bold; color: #333; }
.member-editor-subtitle { display: block; margin-top: 8rpx; font-size: 19.8rpx; color: #888; }
.member-editor-form { display: flex; gap: 16rpx; align-items: center; margin-bottom: 20rpx; }
.member-input { flex: 1; height: 76rpx; background: #f7f9fc; border-radius: 18rpx; padding: 0 24rpx; font-size: 23.4rpx; }
.member-add-btn { background: #3498db; color: #fff; border-radius: 18rpx; padding: 0 24rpx; }
.member-chip-list { display: flex; flex-wrap: wrap; gap: 12rpx; }
.member-chip { display: inline-flex; align-items: center; gap: 12rpx; background: #f7f9fc; border-radius: 999rpx; padding: 12rpx 18rpx; }
.member-chip-name { font-size: 21.6rpx; color: #333; }
.member-chip-edit { font-size: 19.8rpx; color: #3498db; }
.member-chip-del { font-size: 19.8rpx; color: #dd524d; }

.student-list { flex: 1; overflow-y: auto; }
.empty-state { background: #fff; border-radius: 24rpx; padding: 60rpx 30rpx; text-align: center; color: #999; }
.empty-icon { font-size: 64.8rpx; display: block; margin-bottom: 20rpx; }
.empty-text { font-size: 23.4rpx; }
.student-card { display: flex; align-items: center; padding: 30rpx; border-radius: 24rpx; margin-bottom: 20rpx; background: #fff; transition: transform 0.2s;}
.student-card:active { transform: scale(0.98); }

.s-left { display: flex; align-items: center; width: 120rpx;}
.rank { font-size: 28.8rpx; color: #bbb; font-weight: 900; font-style: italic; width: 40rpx;}
.rank.top3 { color: #f39c12; font-size: 32.4rpx;}
.avatar { width: 70rpx; height: 70rpx; background: linear-gradient(135deg, #e0eafc, #cfdef3); color: #3498db; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 25.2rpx;}

.s-mid { flex: 1; display: flex; flex-direction: column; gap: 10rpx;}
.s-name { font-size: 28.8rpx; font-weight: bold; color: #333;}
.s-tags { display: flex; gap: 10rpx;}
.tag { font-size: 16.2rpx; padding: 4rpx 12rpx; border-radius: 10rpx;}
.tag.pass { background: #e8f5e9; color: #4cd964;}
.tag.warn { background: #ffebee; color: #dd524d;}
.tag.normal { background: #f5f5f5; color: #888;}

.s-right { display: flex; flex-direction: column; align-items: flex-end;}
.score { font-size: 36rpx; font-weight: 900; color: #333;}
.score.red { color: #dd524d; }
.unit { font-size: 18rpx; font-weight: normal; margin-left: 4rpx;}
.trend { font-size: 19.8rpx; margin-top: 5rpx; font-weight: bold;}
.trend.up { color: #4cd964; }
.trend.down { color: #dd524d; }
</style>
