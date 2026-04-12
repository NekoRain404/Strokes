<template>
  <view class="assignment-page fade-in-up">
    <!-- ========================================== -->
    <!-- 导航栏：创建作业表单 -->
    <!-- ========================================== -->
    <view class="header">
      <view class="back-btn" @click="goBack">‹</view>
      <text class="title">布置新作业</text>
    </view>

    <!-- ========================================== -->
    <!-- 购物车机制：展示已被教师选入清单的生字 -->
    <!-- ========================================== -->
    <view class="selected-section">
      <view class="section-title">已选字卡 ({{ selectedChars.length }})</view>
      <scroll-view class="char-scroll" scroll-x>
        <view class="char-chip" v-for="char in selectedChars" :key="char" @click="removeChar(char)">
          <text class="c-text">{{ char }}</text>
          <text class="c-del">×</text>
        </view>
        <!-- 空状态占位提示 -->
        <view class="char-chip empty" v-if="selectedChars.length === 0">待添加</view>
      </scroll-view>
    </view>

    <!-- ========================================== -->
    <!-- 作业属性配置面板 -->
    <!-- ========================================== -->
    <view class="params-card card-base">
      <view class="param-item">
        <text class="label">作业标题</text>
        <input class="title-input" v-model="assignmentTitle" placeholder="例如：第 3 课生字巩固" />
      </view>
      <!-- 次数步进器 -->
      <view class="param-item">
        <text class="label">练习遍数</text>
        <view class="stepper">
          <text class="step-btn" @click="changeCount(-1)">-</text>
          <text class="step-val">{{ practiceCount }}</text>
          <text class="step-btn" @click="changeCount(1)">+</text>
        </view>
      </view>
      <!-- 截止日期配置 (演示环境写死，真实环境可接 DatePicker) -->
      <view class="param-item">
        <text class="label">截止日期</text>
        <text class="value">{{ deadline }} (明晚)</text>
      </view>
      <view class="param-item column">
        <text class="label">作业对象</text>
        <view class="target-summary">
          <text class="target-count">已选 {{ selectedStudentIds.length }}/{{ classMembers.length }} 人</text>
          <text class="target-action" @click="toggleAllStudents">{{ isAllStudentsSelected ? '取消全选' : '全选全班' }}</text>
        </view>
        <view class="target-list">
          <view
            class="target-chip"
            :class="{ active: selectedStudentIds.includes(member.id) }"
            v-for="member in classMembers"
            :key="member.id"
            @click="toggleStudent(member.id)"
          >
            {{ member.name }}
          </view>
        </view>
      </view>
    </view>

    <!-- ========================================== -->
    <!-- 全局字库检索引擎 -->
    <!-- ========================================== -->
    <view class="search-box">
      <input class="search-input" v-model="searchKey" placeholder="搜索生字加入作业" @input="onSearch" />
    </view>
    
    <!-- 紧凑型搜索结果浮层 -->
    <scroll-view class="search-results-mini" scroll-y v-if="searchKey">
      <view class="res-item" v-for="char in results" :key="char" @click="addChar(char)">
        <text class="res-char">{{ char }}</text>
        <text class="res-add">+</text>
      </view>
    </scroll-view>

    <!-- ========================================== -->
    <!-- 提交发派动作条 -->
    <!-- ========================================== -->
    <view class="footer">
      <button class="confirm-btn" :disabled="selectedChars.length === 0" @click="submitAssignment">
        下发给全班学生
      </button>
    </view>

    <view class="board card-base">
      <view class="board-header">
        <text class="board-title">当前作业</text>
        <text class="board-tag" v-if="assignmentOverview.activeAssignment">进行中</text>
      </view>
      <view v-if="assignmentOverview.activeAssignment" class="active-card">
        <text class="active-title">{{ assignmentOverview.activeAssignment.title }}</text>
        <text class="active-meta">字数 {{ assignmentOverview.activeAssignment.chars.length }} · 每字 {{ assignmentOverview.activeAssignment.count }} 遍 · 截止 {{ assignmentOverview.activeAssignment.deadline }}</text>
        <text class="active-meta">已完成 {{ assignmentOverview.activeCompletedStudents }}/{{ assignmentOverview.activeTargetStudents }} 人 · 完成率 {{ assignmentOverview.activeCompletionRate }}%</text>
        <text class="active-meta">面向学生：{{ formatTargetNames(assignmentOverview.activeAssignment.targetStudentIds) }}</text>
        <view class="active-char-list">
          <view class="mini-char-chip" v-for="char in assignmentOverview.activeAssignment.chars" :key="char">{{ char }}</view>
        </view>
      </view>
      <view v-else class="empty-board">当前没有进行中的作业。</view>
    </view>

    <view class="board card-base">
      <view class="board-header">
        <text class="board-title">最近作业</text>
        <text class="board-tag light">共 {{ assignmentOverview.totalCount }} 份</text>
      </view>
      <view v-if="assignmentOverview.assignments.length" class="history-list">
        <view class="history-item" v-for="item in assignmentOverview.assignments.slice(0, 5)" :key="item.id">
          <view class="history-main">
            <text class="history-title">{{ item.title }}</text>
            <text class="history-meta">{{ item.chars.join('、') }}</text>
          </view>
          <view class="history-side">
            <text class="history-status" :class="item.status">{{ item.status === 'active' ? '进行中' : '已归档' }}</text>
            <text class="history-progress">{{ item.completedStudentIds.length }}/{{ item.targetStudentIds.length }}</text>
          </view>
        </view>
      </view>
      <view v-else class="empty-board">还没有发布过作业。</view>
    </view>
  </view>
</template>

<script setup lang="ts">
/**
 * =========================================================================
 * 【丝路书韵】教师端 - 交互式作业布置系统 (Assignment Creator)
 * =========================================================================
 * 业务逻辑说明：
 * 1. 采用类似“购物车”的交互范式，搜索检出汉字 -> 添加至目标选区 -> 配置要求。
 * 2. 高效挂载全量离线汉字索引表，支持拼音模糊检索。
 * 3. `submitAssignment` 后，将生成的 JSON 数据压入 Storage 作为全局信使，
 *    以供后续学生端 (WritePractice) 检测并上报任务进度。
 * =========================================================================
 */
import { ref, onMounted, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import charIndexData from '@/data/search_index.json';

// --- 表单模型定义 ---
const selectedChars = ref<string[]>([]); // 购物车容器
const searchKey = ref('');               // 搜索词探针
const results = ref<string[]>([]);       // 检索匹配命中缓冲池
const practiceCount = ref(3);            // 默认要求书写遍数
const assignmentTitle = ref('');
const deadline = ref('2026-04-13');      // 目标期限
const classMembers = ref<Array<{ id: string; name: string }>>([]);
const selectedStudentIds = ref<string[]>([]);
const assignmentOverview = ref({
  activeAssignment: null as Awaited<ReturnType<typeof StorageService.getTeacherAssignmentOverview>>['activeAssignment'],
  assignments: [] as Awaited<ReturnType<typeof StorageService.getTeacherAssignmentOverview>>['assignments'],
  totalCount: 0,
  activeCompletedStudents: 0,
  activeTargetStudents: 0,
  activeCompletionRate: 0,
});

// 引用外部极速字典集
const allChars: string[] = charIndexData;

/**
 * 实时过滤搜索引擎：
 * 支持中文字符或全拼音匹配。在千万级循环时依靠 string.includes 保障 60FPS。
 */
const onSearch = () => {
  const key = searchKey.value.trim();
  if (!key) { results.value = []; return; }
  results.value = allChars.filter(c => c.includes(key)).slice(0, 10);
};

/**
 * 业务方法：向任务包注入新生字 (具备幂等去重防抖)
 */
const addChar = (char: string) => {
  if (!selectedChars.value.includes(char)) {
    selectedChars.value.push(char);
  }
  // 添加成功后自动清空当前输入，符合教师连续发派的交互直觉
  searchKey.value = '';
  results.value = [];
};

/**
 * 业务方法：从任务包移除错误添加的生字
 */
const removeChar = (char: string) => {
  selectedChars.value = selectedChars.value.filter(c => c !== char);
};

/**
 * 步进器约束控制 (下限为 1)
 */
const changeCount = (val: number) => {
  practiceCount.value = Math.max(1, practiceCount.value + val);
};

import { StorageService } from '@/services/storageService';

const loadAssignmentOverview = async () => {
  classMembers.value = await StorageService.getClassMembers();
  if (selectedStudentIds.value.length === 0) {
    selectedStudentIds.value = classMembers.value.map((member) => member.id);
  } else {
    selectedStudentIds.value = selectedStudentIds.value.filter((studentId) => (
      classMembers.value.some((member) => member.id === studentId)
    ));
  }
  assignmentOverview.value = await StorageService.getTeacherAssignmentOverview();
};

const isAllStudentsSelected = computed(() => (
  classMembers.value.length > 0 && selectedStudentIds.value.length === classMembers.value.length
));

const toggleStudent = (studentId: string) => {
  if (selectedStudentIds.value.includes(studentId)) {
    selectedStudentIds.value = selectedStudentIds.value.filter((id) => id !== studentId);
    return;
  }
  selectedStudentIds.value = [...selectedStudentIds.value, studentId];
};

const toggleAllStudents = () => {
  selectedStudentIds.value = isAllStudentsSelected.value
    ? []
    : classMembers.value.map((member) => member.id);
};

const formatTargetNames = (targetStudentIds: string[]) => {
  const nameMap = new Map(classMembers.value.map((member) => [member.id, member.name]));
  return targetStudentIds.map((studentId) => nameMap.get(studentId) || studentId).join('、');
};

/**
 * 发布系统流转指令
 * 封装完整配置包并抛至异步全局服务
 */
const submitAssignment = async () => {
  if (selectedStudentIds.value.length === 0) {
    uni.showToast({ title: '请至少选择 1 名学生', icon: 'none' });
    return;
  }

  const assignment = {
    title: assignmentTitle.value.trim() || `今日生字巩固：${selectedChars.value.join('、')}`,
    chars: selectedChars.value,
    count: practiceCount.value,
    deadline: deadline.value,
    targetStudentIds: selectedStudentIds.value,
    time: Date.now(),
  };
  
  await StorageService.publishAssignment(assignment);
  
  uni.showToast({ title: '作业已成功下发', icon: 'success' });
  selectedChars.value = [];
  assignmentTitle.value = '';
  await loadAssignmentOverview();
};

const goBack = () => uni.navigateBack();

onMounted(loadAssignmentOverview);
onShow(loadAssignmentOverview);
</script>

<style scoped>
/* 容器架构配置 */
.assignment-page { padding: 40rpx; background: #f8f9fa; min-height: 100vh; }
.header { display: flex; align-items: center; margin-bottom: 40rpx; }
.back-btn { font-size: 54rpx; color: #666; margin-right: 20rpx; }
.title { font-size: 36rpx; font-weight: bold; }

/* 任务池横向胶囊流 (Chips) */
.selected-section { margin-bottom: 40rpx; }
.section-title { font-size: 25.2rpx; color: #999; margin-bottom: 20rpx; }
.char-scroll { white-space: nowrap; width: 100%; height: 120rpx; }
.char-chip { 
  display: inline-flex; align-items: center; background: #fff; padding: 20rpx 30rpx; 
  border-radius: 20rpx; margin-right: 20rpx; box-shadow: 0 4rpx 10rpx rgba(0,0,0,0.05);
  transition: transform 0.2s;
}
.char-chip:active { transform: scale(0.9); }
.char-chip.empty { color: #ccc; border: 2rpx dashed #ddd; background: transparent; box-shadow: none; }
.c-text { font-size: 36rpx; font-weight: bold; margin-right: 15rpx; }
.c-del { color: #dd524d; font-size: 28.8rpx; }

/* 属性调优参数卡片 */
.params-card { padding: 40rpx; background: #fff; margin-bottom: 40rpx; }
.param-item { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30rpx; }
.param-item.column { flex-direction: column; align-items: stretch; gap: 16rpx; }
.label { font-size: 27rpx; color: #333; }
.title-input { flex: 1; text-align: right; font-size: 25.2rpx; color: #333; }
.target-summary { display: flex; justify-content: space-between; align-items: center; }
.target-count { font-size: 21.6rpx; color: #666; }
.target-action { font-size: 21.6rpx; color: #3498db; }
.target-list { display: flex; flex-wrap: wrap; gap: 12rpx; }
.target-chip { padding: 12rpx 18rpx; border-radius: 999rpx; background: #f0f3f7; color: #666; font-size: 21.6rpx; }
.target-chip.active { background: #3498db; color: #fff; }
.stepper { display: flex; align-items: center; background: #f0f0f0; border-radius: 40rpx; overflow: hidden; }
.step-btn { width: 80rpx; height: 70rpx; display: flex; align-items: center; justify-content: center; font-size: 36rpx; background: #e0e0e0; transition: background 0.2s; }
.step-btn:active { background: #d0d0d0; }
.step-val { width: 80rpx; text-align: center; font-weight: bold; }
.value { color: #c04848; font-weight: bold; }

/* 搜索栏位配置 */
.search-box { background: #fff; padding: 25rpx; border-radius: 20rpx; margin-bottom: 20rpx; }
.search-input { font-size: 25.2rpx; }

/* 微缩版浮动命中列表，减少屏距占用 */
.search-results-mini { background: #fff; border-radius: 20rpx; max-height: 300rpx; padding: 10rpx; box-shadow: 0 10rpx 30rpx rgba(0,0,0,0.1); }
.res-item { display: flex; justify-content: space-between; padding: 25rpx; border-bottom: 1rpx solid #f0f0f0; }
.res-item:active { background: #fdfdfd; }
.res-char { font-size: 32.4rpx; font-weight: bold; }
.res-add { color: #3498db; font-size: 36rpx; font-weight: bold; }

/* 强吸底行为召唤栏 */
.footer { position: fixed; bottom: 60rpx; left: 40rpx; right: 40rpx; }
.confirm-btn { border-radius: 50rpx; height: 100rpx; background: #c04848; box-shadow: 0 10rpx 30rpx rgba(192,72,72,0.3); transition: all 0.2s; }
.confirm-btn[disabled] { background: #ccc; box-shadow: none; }
.confirm-btn:not([disabled]):active { transform: translateY(4rpx); }

.board { background: #fff; padding: 32rpx; margin-top: 30rpx; }
.board:last-child { margin-bottom: 180rpx; }
.board-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20rpx; }
.board-title { font-size: 27rpx; font-weight: bold; color: #333; }
.board-tag { font-size: 19.8rpx; color: #fff; background: #4a90e2; padding: 6rpx 16rpx; border-radius: 999rpx; }
.board-tag.light { background: #eef4fb; color: #4a90e2; }
.active-card { display: flex; flex-direction: column; gap: 16rpx; }
.active-title { font-size: 28.8rpx; font-weight: bold; color: #222; }
.active-meta { font-size: 21.6rpx; color: #666; line-height: 1.6; }
.active-char-list { display: flex; flex-wrap: wrap; gap: 12rpx; }
.mini-char-chip { min-width: 56rpx; padding: 12rpx 16rpx; text-align: center; background: #f6f8fb; border-radius: 16rpx; font-size: 25.2rpx; color: #333; }
.history-list { display: flex; flex-direction: column; gap: 16rpx; }
.history-item { display: flex; justify-content: space-between; align-items: center; padding: 20rpx 0; border-top: 1rpx solid #f0f0f0; }
.history-item:first-child { border-top: 0; padding-top: 0; }
.history-main { flex: 1; display: flex; flex-direction: column; gap: 8rpx; padding-right: 20rpx; }
.history-title { font-size: 25.2rpx; color: #222; font-weight: 600; }
.history-meta { font-size: 19.8rpx; color: #888; }
.history-side { display: flex; flex-direction: column; align-items: flex-end; gap: 8rpx; }
.history-status { font-size: 19.8rpx; font-weight: bold; }
.history-status.active { color: #4a90e2; }
.history-status.completed { color: #7f8c8d; }
.history-progress { font-size: 19.8rpx; color: #666; }
.empty-board { font-size: 21.6rpx; color: #999; padding: 20rpx 0; }
</style>
