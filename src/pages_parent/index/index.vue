<template>
  <view class="parent-home">
    <!-- ========================================== -->
    <!-- 家长关怀导航头：展示日期与多语言入口 -->
    <!-- ========================================== -->
    <view class="header">
      <view class="user-info">
        <!-- 注意：此处预留给后端账号系统绑定真实名字 -->
        <text class="welcome">您好，小明的家长</text>
        <text class="date">{{ todayStr }}</text>
      </view>
      <!-- 双语/三语快速切换捷径 -->
      <button size="mini" class="lang-btn" @click="toggleLang">切换语言 / تاللاش</button>
    </view>

    <!-- ========================================== -->
    <!-- 数据洞察展示区：微缩数据大盘 (渐变高奢质感) -->
    <!-- ========================================== -->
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

    <!-- ========================================== -->
    <!-- AI 跨语种辅导建议：破除家校沟通的语言鸿沟 -->
    <!-- ========================================== -->
    <view class="section tip-section">
      <view class="section-header">
        <text class="section-title">辅导建议</text>
        <text class="section-subtitle">ياردەم بېرىش تەكلىپى</text>
      </view>

      <!-- 存在痛点时的精准双语发牌 -->
      <view class="tip-card" v-if="latestError">
        <text class="tip-text-zh">孩子在写“{{ latestError.char }}”时，{{ latestError.msg }}，请提醒孩子注意起笔位置。</text>
        <view class="divider"></view>
        <text class="tip-text-ug">بالىڭىز «{{ latestError.char }}» خېتىنى يازغاندا، {{ latestError.msgUg }}، بالىڭىزنىڭ قەلەم تەۋرىتىش ئورنىغا دىققەت قىلىشىنى ئەسكەرتىڭ.</text>
      </view>
      
      <!-- 成绩全优时的正向激励槽 -->
      <view class="tip-card empty" v-else>
        <text>孩子表现非常棒，各项指标完美，暂无针对性纠错建议。</text>
      </view>
    </view>

    <!-- ========================================== -->
    <!-- 时光列车：纵览最近十次书写得分足迹 -->
    <!-- ========================================== -->
    <!-- 时光列车：纵览最近十次书写得分足迹 -->
    <view class="section">
      <view class="section-header">
        <text class="section-title">学习足迹</text>
        <!-- 一键周报生成入口 -->
        <text class="report-btn" @click="generateReport">📊 生成本周学情报告</text>
      </view>
      <scroll-view class="footprint-scroll" scroll-x>
        <view class="foot-item" v-for="(r, i) in recentRecords" :key="i">
          <text class="f-char">{{ r.char }}</text>
          <!-- 智能色彩降级预警：60分以下爆红 -->
          <text class="f-score" :class="{ low: r.score < 60 }">{{ r.score }}分</text>
        </view>
      </scroll-view>
    </view>

    <!-- 统一底栏退出网关 -->
    <button class="back-btn" @click="backToSelect">切换身份系统</button>

    <!-- 学情报告全屏弹窗 -->
    <view class="report-modal" v-if="showReport">
      <view class="report-content fade-in-up">
        <text class="close-btn" @click="showReport = false">×</text>
        <text class="r-title">AI 智能学情周报</text>
        <text class="r-subtitle">2026年4月 第2周</text>

        <view class="r-stats-grid">
          <view class="r-s-box"><text class="v">{{ todayStats.count }}</text><text class="l">今日练习(字)</text></view>
          <view class="r-s-box"><text class="v">{{ weeklyReport.avgScore }}</text><text class="l">周平均分</text></view>
          <view class="r-s-box"><text class="v">{{ weeklyReport.progress }}%</text><text class="l">整体进步</text></view>
        </view>

        <view class="r-chart-area">
          <text class="chart-title">得分分布图谱</text>
          <view class="bar-chart">
            <view class="bar-col"><view class="bar" :style="{ height: `${Math.max(12, weeklyReport.practiceCount ? Math.round((weeklyReport.distribution.fail / weeklyReport.practiceCount) * 100) : 0)}%`, background: '#dd524d' }"></view><text>不及格</text></view>
            <view class="bar-col"><view class="bar" :style="{ height: `${Math.max(12, weeklyReport.practiceCount ? Math.round((weeklyReport.distribution.pass / weeklyReport.practiceCount) * 100) : 0)}%`, background: '#f0ad4e' }"></view><text>及格</text></view>
            <view class="bar-col"><view class="bar" :style="{ height: `${Math.max(12, weeklyReport.practiceCount ? Math.round((weeklyReport.distribution.excellent / weeklyReport.practiceCount) * 100) : 0)}%`, background: '#4cd964' }"></view><text>优秀</text></view>
          </view>
        </view>

        <view class="r-advice">
          <text class="adv-title">专家建议 / مۇتەخەسسىسلەر تەكلىپى</text>
          <text class="adv-p">{{ weeklyReport.advice }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
/**
 * =========================================================================
 * 【丝路书韵】家长端主页 (Parent Dashboard)
 * =========================================================================
 * 业务创意与实现价值：
 * 1. 民族地区痛点攻坚：许多家长存在汉语辅导壁垒。本页面主打“维/汉/哈多语言对照解析”，
 *    使少数民族家长能够完全读懂 AI 系统找出的孩子写字问题。
 * 2. 状态抽象归纳：屏蔽繁杂的技术细节，仅提取“进步率、书写数”等易懂的高压指标。
 * 3. 动态错误提取器：根据今日时间戳划界，拦截分数最低的项向外推送预警文本。
 * =========================================================================
 */
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { StorageService } from '@/services/storageService';
import { buildParentWeeklyReport } from '@/utils/stats';

// --- 运行时数据构建 ---
const { t, locale } = useI18n();
const todayStr = new Date().toLocaleDateString();
const todayStats = ref({ count: 0, avgScore: 0, progress: 0 }); // 宏观摘要模型
const recentRecords = ref<any[]>([]);                           // 最近游标轴
const latestError = ref<any>(null);                             // 最严重警报块缓存
const showReport = ref(false);
const weeklyReport = ref(buildParentWeeklyReport([]));

const generateReport = () => {
  uni.showLoading({ title: 'AI 聚合中...' });
  setTimeout(() => {
    uni.hideLoading();
    showReport.value = true;
  }, 800);
};

/**
 * 异步跨端数据库读取与即时运算器
 */
const loadParentData = async () => {
  // 采用隔离状态机，读取当前挂载孩子 (stu_001) 的数据
  const records = await StorageService.getRecords('stu_001');
  
  // 提取最新的 10 条踪迹渲染至下方的滑动带
  recentRecords.value = records.slice(-10).reverse();
  latestError.value = null;

  // 截断判定：将时间戳归置于今天凌晨 00:00:00，用以过滤出当日行为数据
  const today = new Date().setHours(0,0,0,0);
  const todayRecords = records.filter((r: any) => r.time >= today);
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);
  weeklyReport.value = buildParentWeeklyReport(records.filter((r: any) => r.time >= weekStart.getTime()));
  
  if (todayRecords.length > 0) {
    // 累加求均分器
    const totalScore = todayRecords.reduce((s: number, r: any) => s + r.score, 0);
    todayStats.value = {
      count: todayRecords.length,
      avgScore: Math.round(totalScore / todayRecords.length),
      progress: weeklyReport.value.progress
    };

    // 在今日数据中搜寻具备“结构错误标签 (errors 数组长度 > 0)”的首个案例
    const errorRecord = todayRecords.find((r: any) => r.errors.length > 0);
    if (errorRecord) {
      latestError.value = {
        char: errorRecord.char,
        msg: errorRecord.errors[0],
        // 双语演示：预置翻译映射模块口，将常见系统警告转配为相应的母语表达
        msgUg: 'قەلەم ئۇچى ئورنىدا ئازراق خاتالىق كۆرۈلدى' 
      };
    }
  } else {
    todayStats.value = { count: 0, avgScore: 0, progress: weeklyReport.value.progress };
  }
};

/**
 * 系统释放：清场退回选择首屏
 */
const backToSelect = () => {
  uni.reLaunch({ url: '/pages/index/index' });
};

/**
 * 演示挂载：调用原生组件呈现系统的宽语种切换特性
 */
const toggleLang = () => {
  uni.showActionSheet({
    itemList: ['简体中文', 'ئۇيغۇرچە (维语)', 'Қазақша (哈语)'],
    success: (res) => {
      const locales = ['zh-Hans', 'ug', 'kk'];
      const selected = locales[res.tapIndex];
      locale.value = selected;
      uni.setStorageSync('locale', selected);
      uni.showToast({ title: '语言已切换', icon: 'none' });
    }
  });
};

onMounted(() => {
  loadParentData();
});
</script>

<style scoped>
/* 家长端采用极其柔和温馨的暖黄调系 (Warm/Family tone) */
.parent-home { background-color: #fdfaf5; min-height: 100vh; padding: 40rpx; }

.header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 50rpx; }
.welcome { font-size: 32.4rpx; font-weight: bold; color: #333; display: block; }
.date { font-size: 21.6rpx; color: #999; }
.lang-btn { background: #fff; border: 1rpx solid #ddd; border-radius: 30rpx; font-size: 19.8rpx; box-shadow: 0 4rpx 10rpx rgba(0,0,0,0.02);}

/* 高权重紫蓝渐变材质卡片 */
.summary-card {
  background: linear-gradient(135deg, #6e8efb, #a777e3);
  padding: 40rpx; border-radius: 30rpx; color: #fff;
  box-shadow: 0 15rpx 35rpx rgba(110, 142, 251, 0.35);
  margin-bottom: 50rpx; position: relative; overflow: hidden;
}

.card-title { display: flex; justify-content: space-between; margin-bottom: 40rpx; }
.tag { font-size: 19.8rpx; opacity: 0.8; letter-spacing: 1rpx;}
.stats-row { display: flex; justify-content: space-around; }
.stat-item { text-align: center; }
.val { font-size: 46.8rpx; font-weight: 800; display: block; letter-spacing: -1rpx;}
.label { font-size: 21.6rpx; opacity: 0.9; margin-top: 5rpx;}

/* 结构流间距管控 */
.section { margin-bottom: 50rpx; }
.section-header { margin-bottom: 20rpx; }
.section-title { font-size: 28.8rpx; font-weight: bold; color: #333; }
.section-subtitle { font-size: 21.6rpx; color: #999; margin-left: 15rpx; }

/* 警报辅导框：双边设计，左侧注入强提醒红边 */
.tip-card {
  background: #fff; padding: 30rpx; border-radius: 20rpx;
  border-left: 10rpx solid #c04848; box-shadow: 0 6rpx 20rpx rgba(0,0,0,0.04);
}
.tip-text-zh { font-size: 25.2rpx; color: #333; line-height: 1.6; font-weight: 500;}
.divider { height: 1rpx; background: #eee; margin: 20rpx 0; }

/* 右对齐的维语排版支持 (RTL Typography Setup) */
.tip-text-ug { font-size: 25.2rpx; color: #666; text-align: right; line-height: 1.6; }

/* 足迹时间轴系统 */
.footprint-scroll { white-space: nowrap; width: 100%; padding-bottom: 10rpx;}
.foot-item {
  display: inline-flex; flex-direction: column; align-items: center;
  background: #fff; padding: 20rpx; border-radius: 20rpx; margin-right: 20rpx;
  min-width: 110rpx; box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.04);
}
.f-char { font-size: 39.6rpx; color: #333; font-weight: bold;}
.f-score { font-size: 19.8rpx; color: #4cd964; margin-top: 10rpx; font-weight: bold;}
.f-score.low { color: #dd524d; } /* 不及格预警色提取 */

.back-btn {
  margin-top: 40rpx; background: #fff; color: #666; 
  border-radius: 50rpx; font-size: 25.2rpx; box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.03);
}

/* 报告相关与弹窗 */
.section-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 20rpx; }
.report-btn { font-size: 21.6rpx; color: #6e8efb; font-weight: bold; background: rgba(110, 142, 251, 0.1); padding: 6rpx 20rpx; border-radius: 20rpx;}

.report-modal { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 999; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(5px);}
.report-content { background: #fff; width: 85%; border-radius: 40rpx; padding: 50rpx 40rpx; position: relative;}
.close-btn { position: absolute; right: 40rpx; top: 40rpx; font-size: 36rpx; color: #999; width: 50rpx; height: 50rpx; text-align: center;}
.r-title { font-size: 36rpx; font-weight: 900; display: block; margin-bottom: 10rpx;}
.r-subtitle { font-size: 21.6rpx; color: #999; display: block; margin-bottom: 40rpx;}

.r-stats-grid { display: flex; justify-content: space-between; margin-bottom: 50rpx; background: #fdfaf5; padding: 30rpx; border-radius: 20rpx;}
.r-s-box { display: flex; flex-direction: column; align-items: center;}
.r-s-box .v { font-size: 36rpx; font-weight: bold; color: #a777e3;}
.r-s-box .l { font-size: 18rpx; color: #666; margin-top: 5rpx;}

.r-chart-area { margin-bottom: 50rpx; }
.chart-title { font-size: 25.2rpx; font-weight: bold; margin-bottom: 30rpx; display: block;}
.bar-chart { display: flex; justify-content: space-around; align-items: flex-end; height: 200rpx; border-bottom: 2rpx solid #eee; padding-bottom: 10rpx;}
.bar-col { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%;}
.bar { width: 40rpx; border-radius: 10rpx 10rpx 0 0; margin-bottom: 10rpx; transition: height 1s ease;}
.bar-col text { font-size: 18rpx; color: #999;}

.r-advice { border-top: 2rpx dashed #eee; padding-top: 30rpx;}
.adv-title { font-size: 23.4rpx; font-weight: bold; color: #6e8efb; display: block; margin-bottom: 15rpx;}
.adv-p { font-size: 21.6rpx; color: #555; line-height: 1.6;}
</style>
