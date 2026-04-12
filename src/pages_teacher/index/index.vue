<template>
  <view class="teacher-dashboard fade-in-up">
    <!-- ========================================== -->
    <!-- 教学中心头部：多语言与身份标识 -->
    <!-- ========================================== -->
    <view class="header">
      <view>
        <text class="title">班级教学仪表盘</text>
        <text class="subtitle">شىنجاڭ باشلانغۇچ مەكتەپ ئوقۇتقۇچىلار سۇپىسى</text>
      </view>
      <view class="header-actions">
        <view class="lang-toggle" @click="toggleLang">
          <text class="lang-text">{{ currentLangName }}</text>
          <text class="lang-icon">🌐</text>
        </view>
        <view class="avatar-box" @click="backToSelect">教</view>
      </view>
    </view>

    <!-- ========================================== -->
    <!-- 学情数据看板 (Data Dashboard) -->
    <!-- ========================================== -->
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

    <!-- ========================================== -->
    <!-- AI 教学助手：基于数据聚合产出的教学建议 -->
    <!-- ========================================== -->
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

    <!-- ========================================== -->
    <!-- 教师高频操作台 (Quick Actions) -->
    <!-- ========================================== -->
    <view class="quick-actions">
      <view class="action-item" @click="goTo('assignment')">
        <view class="a-icon-bg red">📝</view>
        <text class="a-name">布置作业</text>
      </view>
      <view class="action-item" @click="goTo('courseware')">
        <view class="a-icon-bg blue">📽️</view>
        <text class="a-name">生成课件</text>
      </view>
      <view class="action-item" @click="manageClass">
        <view class="a-icon-bg yellow">👥</view>
        <text class="a-name">班级学情</text>
      </view>
      <view class="action-item" @click="downloadResource">
        <view class="a-icon-bg green">📥</view>
        <text class="a-name">下载资源</text>
      </view>
    </view>

    <view class="assignment-status-card card-base" @click="goTo('assignment')">
      <view class="assignment-status-head">
        <view>
          <text class="assignment-status-title">作业闭环看板</text>
          <text class="assignment-status-subtitle">{{ assignmentStatus.title }}</text>
        </view>
        <text class="assignment-status-link">查看详情 ›</text>
      </view>
      <view class="assignment-status-body">
        <view class="assignment-metric">
          <text class="assignment-metric-value">{{ assignmentStatus.total }}</text>
          <text class="assignment-metric-label">累计作业</text>
        </view>
        <view class="assignment-metric">
          <text class="assignment-metric-value">{{ assignmentStatus.completed }}/{{ assignmentStatus.target }}</text>
          <text class="assignment-metric-label">当前完成人数</text>
        </view>
        <view class="assignment-metric">
          <text class="assignment-metric-value">{{ assignmentStatus.rate }}%</text>
          <text class="assignment-metric-label">当前完成率</text>
        </view>
      </view>
    </view>

    <view class="offline-status-card card-base">
      <view class="offline-status-head">
        <view>
          <text class="offline-title">离线资源状态</text>
          <text class="offline-subtitle">{{ offlineStatus.lastPackLabel || '尚未下载离线字库' }}</text>
        </view>
        <view class="offline-refresh" @click="refreshOfflineStatus">刷新</view>
      </view>
      <view class="offline-metrics">
        <view class="offline-metric">
          <text class="offline-metric-value">{{ offlineStatus.cachedCount }}</text>
          <text class="offline-metric-label">已缓存字形</text>
        </view>
        <view class="offline-metric">
          <text class="offline-metric-value">{{ offlineStatus.failedCount }}</text>
          <text class="offline-metric-label">最近失败项</text>
        </view>
        <view class="offline-metric">
          <text class="offline-metric-value">{{ offlineStatus.cacheLimit }}</text>
          <text class="offline-metric-label">缓存上限</text>
        </view>
      </view>
      <view class="offline-summary">
        <text class="offline-summary-text">最近更新时间：{{ offlineStatus.updatedAtText }}</text>
        <text class="offline-summary-text">最近任务规模：{{ offlineStatus.lastPackTotal }} 字</text>
      </view>
    </view>

    <!-- ========================================== -->
    <!-- 易错字精细化排行榜 -->
    <!-- ========================================== -->
    <view class="section card-base">
      <view class="section-header">
        <text class="section-title">易错字排行</text>
      </view>
      <view class="rank-list">
        <view class="rank-row" v-for="(item, i) in stats.errorRank" :key="i">
          <text class="r-idx">{{ i + 1 }}</text>
          <text class="r-char">{{ item.char }}</text>
          <view class="r-bar-wrap">
            <!-- 动态宽度进度条展示得分率 -->
            <view class="r-bar" :style="{ width: item.avgScore + '%' }"></view>
          </view>
          <text class="r-score">{{ item.avgScore }}分</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
/**
 * =========================================================================
 * 【丝路书韵】教师端主页 (Teacher Dashboard)
 * =========================================================================
 * 业务逻辑说明：
 * 1. 聚合全班学情数据，通过 `stats.ts` 算法工具提取均分、错误率等宏观指标。
 * 2. 充当教师的“指挥中心”，提供课件生成 (Courseware)、作业下发 (Assignment) 的捷径。
 * 3. 内置模拟数据生成器 (Mock Data)，在纯离线演示环境下也能展示丰富的报表能力。
 * =========================================================================
 */
import { ref, onMounted, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { useI18n } from 'vue-i18n';
import { aggregateStats, type TeacherStats } from '@/utils/stats';
import { StorageService } from '@/services/storageService';
import { ResourceService } from '@/services/resourceService';

const { locale } = useI18n();

// 语言名称映射字典
const langMap: Record<string, string> = {
  'zh-Hans': '中文',
  'ug': 'ئۇيغۇرچە',
  'kk': 'Қазақша'
};
const currentLangName = computed(() => langMap[locale.value] || '中文');

const toggleLang = () => {
  uni.showActionSheet({
    itemList: ['简体中文', 'ئۇيغۇرچە (维语)', 'Қазақша (哈语)'],
    success: (res) => {
      const locales = ['zh-Hans', 'ug', 'kk'];
      const selected = locales[res.tapIndex];
      locale.value = selected;
      uni.setStorageSync('locale', selected);
    }
  });
};

// 初始化空统计数据响应式对象
const stats = ref<TeacherStats>({ avgScore: 0, totalPracticeCount: 0, passRate: 0, errorRank: [] });
const offlineStatus = ref({
  cachedCount: 0,
  cacheLimit: 0,
  failedCount: 0,
  lastPackTotal: 0,
  lastPackLabel: '',
  updatedAtText: '未记录',
});
const assignmentStatus = ref({
  title: '当前没有进行中的作业',
  total: 0,
  completed: 0,
  target: 0,
  rate: 0,
});

const formatTime = (timestamp?: number) => {
  if (!timestamp) return '未记录';
  const date = new Date(timestamp);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const refreshOfflineStatus = () => {
  const summary = ResourceService.getCacheSummary();
  const meta = ResourceService.getOfflinePackMeta();
  offlineStatus.value = {
    cachedCount: summary.count,
    cacheLimit: summary.limit,
    failedCount: meta?.failed ?? 0,
    lastPackTotal: meta?.total ?? 0,
    lastPackLabel: meta?.label || '',
    updatedAtText: formatTime(meta?.updatedAt),
  };
};

const refreshAssignmentStatus = async () => {
  const overview = await StorageService.getTeacherAssignmentOverview();
  assignmentStatus.value = {
    title: overview.activeAssignment?.title || '当前没有进行中的作业',
    total: overview.totalCount,
    completed: overview.activeCompletedStudents,
    target: overview.activeTargetStudents,
    rate: overview.activeCompletionRate,
  };
};

/**
 * 核心：从离线数据库异步提取全班练习记录聚合。
 * 防止主线程由于 O(n) 操作被长时间阻塞
 */
const loadStats = async () => {
  const buckets = await StorageService.getAllStudentRecords();
  const records = buckets.flatMap((bucket) => bucket.records);
  stats.value = aggregateStats(records);
};

/**
 * 路由：子功能模块跳转
 */
const goTo = (page: string) => {
  uni.navigateTo({ url: `/pages_teacher/${page}/${page}` });
};

const manageClass = () => {
  uni.navigateTo({ url: '/pages_teacher/classList/classList' });
};

const startOfflinePackDownload = async (chars: string[], label: string) => {
  if (!chars.length) {
    uni.showToast({ title: '没有可下载的字形资源', icon: 'none' });
    return;
  }

  uni.showLoading({ title: `下载中 0/${chars.length}` });
  try {
    const result = await ResourceService.predownloadCharsAsArrayBuffer(chars, ({ completed, total }) => {
      uni.showLoading({ title: `下载中 ${completed}/${total}` });
    });
    uni.hideLoading();
    ResourceService.markOfflinePackDownloaded(label, result.total, result.failed);
    const summary = ResourceService.getCacheSummary();
    refreshOfflineStatus();
    if (result.failed > 0) {
      uni.showToast({ title: `${label}已完成，缓存${summary.count}字，失败${result.failed}项`, icon: 'none', duration: 3200 });
      return;
    }
    uni.showToast({ title: `${label}下载完成，已缓存${summary.count}字`, icon: 'success', duration: 2600 });
  } catch (e) {
    uni.hideLoading();
    uni.showToast({ title: `${label}下载失败`, icon: 'none' });
  }
};

const downloadResource = () => {
  uni.showActionSheet({
    itemList: [
      '离线下载核心字库 (ArrayBuffer)',
      '离线下载本班易错字 (ArrayBuffer)',
      '清空本地字形缓存'
    ],
    success: async (res) => {
      if (res.tapIndex === 0) {
        await startOfflinePackDownload(ResourceService.getCoreChars(), '核心字库');
        return;
      }

      if (res.tapIndex === 1) {
        const hotChars = stats.value.errorRank.map((item) => item.char);
        await startOfflinePackDownload(hotChars, '易错字资源');
        return;
      }

      ResourceService.clearCache();
      refreshOfflineStatus();
      uni.showToast({ title: '字形缓存已清空', icon: 'none' });
    }
  });
};

/**
 * 演示模式：向异步隔离空间推入 Mock 数据
 */
const mockData = async () => {
  uni.showLoading({ title: '正在下发沙箱数据...' });
  const mockRecords = [
    { char: '永', score: 85, time: Date.now(), errors: [] },
    { char: '永', score: 45, time: Date.now(), errors: ['第1笔起点偏差'] },
    { char: '学', score: 92, time: Date.now(), errors: [] },
    { char: '学', score: 35, time: Date.now(), errors: ['笔画数不足'] },
    { char: '我', score: 30, time: Date.now(), errors: ['运笔方向严重偏离'] }
  ];
  
  await StorageService.setJsonValue('practice_records', mockRecords, 'stu_001');
  await loadStats();
  uni.hideLoading();
  uni.showToast({ title: '数据已刷新' });
};

// 退出当前身份，返回大厅
const backToSelect = () => uni.reLaunch({ url: '/pages/index/index' });

// 页面加载完成即刻呈现报表
onMounted(async () => {
  await loadStats();
  refreshOfflineStatus();
  await refreshAssignmentStatus();
});

onShow(() => {
  refreshOfflineStatus();
  refreshAssignmentStatus();
});
</script>

<style scoped>
/* 教师端统一采用冷静理智的蓝灰色系 (Blue/Gray tone) */
.teacher-dashboard { padding: 40rpx; background: #f4f7f9; min-height: 100vh; }

.header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 50rpx; }
.title { font-size: 39.6rpx; font-weight: bold; color: #333; }
.subtitle { font-size: 19.8rpx; color: #999; margin-top: 10rpx; display: block; }
.header-actions { display: flex; flex-direction: column; align-items: flex-end; gap: 20rpx; }
.avatar-box { width: 80rpx; height: 80rpx; background: #3498db; color: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; box-shadow: 0 4rpx 15rpx rgba(52, 152, 219, 0.3); transition: transform 0.2s;}
.avatar-box:active { transform: scale(0.95); }

.lang-toggle { display: flex; align-items: center; gap: 8rpx; background: #fff; padding: 10rpx 20rpx; border-radius: 30rpx; box-shadow: 0 4rpx 10rpx rgba(0,0,0,0.03); transition: transform 0.2s; cursor: pointer;}
.lang-toggle:active { transform: scale(0.95); }
.lang-text { font-size: 19.8rpx; color: #666; font-weight: bold;}
.lang-icon { font-size: 21.6rpx; color: #3498db; }

/* 网格排版的统计摘要卡片 */
.stats-grid { display: flex; gap: 20rpx; margin-bottom: 40rpx; }
.stat-card { flex: 1; background: #fff; padding: 30rpx 20rpx; border-radius: 24rpx; text-align: center; box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.02); }
/* 高亮最重要的单项数据 */
.stat-card.highlight { background: #3498db; }
.stat-card.highlight .s-val, .stat-card.highlight .s-label { color: #fff; }
.s-val { font-size: 36rpx; font-weight: 800; color: #333; }
.s-label { font-size: 18rpx; color: #999; margin-top: 5rpx; display: block; }

/* AI 助言板块：左侧边框增强视觉提示级 */
.ai-assistant-card { background: #fff; padding: 30rpx; margin-bottom: 40rpx; border-left: 10rpx solid #3498db; }
.ai-header { display: flex; justify-content: space-between; margin-bottom: 15rpx; }
.ai-title { font-size: 27rpx; font-weight: bold; }
.ai-tag { font-size: 16.2rpx; color: #3498db; background: rgba(52,152,219,0.1); padding: 2rpx 12rpx; border-radius: 10rpx; }
.ai-tip { font-size: 23.4rpx; color: #666; line-height: 1.6; }
.highlight-text { color: #3498db; font-weight: bold; }

/* 快捷操作阵列：iOS 风格的圆角图标色块 */
.quick-actions { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20rpx; margin-bottom: 40rpx; }
.action-item { display: flex; flex-direction: column; align-items: center; transition: transform 0.2s; }
.action-item:active { transform: scale(0.92); }
.a-icon-bg { width: 100rpx; height: 100rpx; border-radius: 30rpx; display: flex; align-items: center; justify-content: center; font-size: 39.6rpx; margin-bottom: 15rpx; box-shadow: 0 8rpx 20rpx rgba(0,0,0,0.05); }
.a-icon-bg.red { background: #fff1f1; }
.a-icon-bg.blue { background: #f0f7ff; }
.a-icon-bg.green { background: #f0fff4; }
.a-icon-bg.yellow { background: #fffcf0; }
.a-icon-bg.gray { background: #f8f9fa; }
.a-name { font-size: 19.8rpx; color: #666; }

.offline-status-card {
  background: linear-gradient(135deg, #ffffff 0%, #f3f8ff 100%);
  padding: 32rpx;
  margin-bottom: 40rpx;
  border: 2rpx solid rgba(52, 152, 219, 0.08);
}
.offline-status-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24rpx; }
.offline-title { display: block; font-size: 27rpx; font-weight: bold; color: #22324a; }
.offline-subtitle { display: block; margin-top: 8rpx; font-size: 19.8rpx; color: #7b8ba1; }
.offline-refresh {
  padding: 12rpx 24rpx;
  border-radius: 999rpx;
  background: #eaf4ff;
  color: #2d79c7;
  font-size: 19.8rpx;
  font-weight: bold;
}
.offline-metrics { display: flex; gap: 18rpx; margin-bottom: 20rpx; }
.offline-metric {
  flex: 1;
  background: rgba(255, 255, 255, 0.78);
  border-radius: 20rpx;
  padding: 24rpx 20rpx;
  box-shadow: inset 0 0 0 1rpx rgba(52, 152, 219, 0.06);
}
.offline-metric-value { display: block; font-size: 34.2rpx; font-weight: 800; color: #1f3b63; }
.offline-metric-label { display: block; margin-top: 8rpx; font-size: 18rpx; color: #73859c; }
.offline-summary { display: flex; flex-direction: column; gap: 8rpx; }
.offline-summary-text { font-size: 19.8rpx; color: #5f7188; }

/* 排行榜系统 */
.section { padding: 40rpx; }
.section-title { font-size: 28.8rpx; font-weight: bold; margin-bottom: 30rpx; display: block; }
.rank-row { display: flex; align-items: center; margin-bottom: 25rpx; }
.r-idx { width: 40rpx; color: #999; font-size: 21.6rpx; }
.r-char { font-size: 36rpx; font-weight: bold; width: 80rpx; text-align: center; }
/* 水平进度条包裹器 */
.r-bar-wrap { flex: 1; height: 12rpx; background: #eee; border-radius: 6rpx; margin: 0 20rpx; overflow: hidden; }
.r-bar { height: 100%; background: #3498db; border-radius: 6rpx; transition: width 0.5s ease; }
.r-score { font-size: 21.6rpx; color: #666; width: 60rpx; }
</style>
.assignment-status-card { background: #fff; padding: 30rpx; margin-bottom: 40rpx; }
.assignment-status-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24rpx; }
.assignment-status-title { display: block; font-size: 27rpx; font-weight: bold; color: #333; }
.assignment-status-subtitle { display: block; margin-top: 8rpx; font-size: 21.6rpx; color: #7f8c8d; }
.assignment-status-link { font-size: 21.6rpx; color: #3498db; }
.assignment-status-body { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20rpx; }
.assignment-metric { background: #f7fafc; border-radius: 20rpx; padding: 24rpx 16rpx; text-align: center; }
.assignment-metric-value { display: block; font-size: 30.6rpx; font-weight: 800; color: #2c3e50; }
.assignment-metric-label { display: block; margin-top: 8rpx; font-size: 18rpx; color: #7f8c8d; }
