<template>
  <!-- 外层深色遮罩，营造影院级沉浸感 -->
  <view class="courseware-page">
    <!-- 内部采用 16:9 白板映射比例的强制横排容器 -->
    <view class="landscape-container card-base">
      
      <!-- ========================================== -->
      <!-- 页面 1：授课概览大纲 (导入页) -->
      <!-- ========================================== -->
      <view class="slide-content" v-if="currentSlide === 0">
        <text class="slide-title">《丝路书韵》课堂讲评</text>
        <view class="slide-body center">
          <text class="class-name">三年级二班</text>
          <text class="date-text">2026年4月10日</text>
          <!-- 通过宏观数据引入开场，直击教学痛点 -->
          <view class="quick-stats">
            <text>昨日平均分：{{ stats.avgScore }}</text>
            <text>及格率：{{ stats.passRate }}%</text>
          </view>
        </view>
      </view>

      <!-- ========================================== -->
      <!-- 页面 2：基于大数据采集的难点剖析排行榜 -->
      <!-- ========================================== -->
      <view class="slide-content" v-else-if="currentSlide === 1">
        <text class="slide-title">易错字集中讲评</text>
        <view class="slide-body grid">
          <!-- 映射系统聚合出的“薄弱环节”词包 -->
          <view class="error-rank-box" v-for="(item, i) in stats.errorRank" :key="i">
            <text class="rank-char-big">{{ item.char }}</text>
            <text class="rank-label">频发错误数：{{ item.errorCount }} 次</text>
          </view>
        </view>
      </view>

      <!-- ========================================== -->
      <!-- 页面 3-5：结合动画底座的 AI 教具演示场 -->
      <!-- ========================================== -->
      <view class="slide-content" v-else-if="currentSlide >= 2 && currentSlide <= 4">
        <text class="slide-title">生字精讲：{{ focusChars[currentSlide - 2] }}</text>
        <view class="slide-body split">
          <!-- 左侧：全自动智能笔画演示机 -->
          <view class="left-demo">
            <StrokePlayer :char="focusChars[currentSlide - 2]" :size="300" />
          </view>
          <!-- 右侧：教学提纲与纠偏点板书 -->
          <view class="right-tips">
            <text class="tip-h">书写要领剖析：</text>
            <text class="tip-p">1. 注意笔画顺序，遵循从上至下、从左到右。</text>
            <text class="tip-p">2. 撇画要舒展，捺画要有力且具有顿挫感。</text>
            <text class="tip-p">3. 保持字体重心稳固在田字格核心十字位。</text>
          </view>
        </view>
      </view>

      <!-- ========================================== -->
      <!-- 页面 6：智能结课与课后发散 (闭环页) -->
      <!-- ========================================== -->
      <view class="slide-content" v-else>
        <text class="slide-title">今日教学总结</text>
        <view class="slide-body final">
          <view class="final-card">
            <text class="final-text">🎯 本周重点突破：间架结构的比例与重心平稳</text>
            <text class="final-text">📖 下节课预告：合体字的偏旁部首避让原则</text>
          </view>
        </view>
      </view>

      <!-- ========================================== -->
      <!-- 遥控区：电子教鞭映射模拟 (PPT Clicker) -->
      <!-- ========================================== -->
      <view class="slide-footer">
        <text class="page-num">{{ currentSlide + 1 }} / 6</text>
        <view class="controls">
          <button size="mini" @click="prevSlide" :disabled="currentSlide === 0">上一页</button>
          <button size="mini" @click="nextSlide" :disabled="currentSlide === 5">下一页</button>
          <button size="mini" class="exit-btn" @click="exit">结束演示</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
/**
 * =========================================================================
 * 【丝路书韵】黑科技功能 - AI 全自动排版互动课件 (AI Auto-Courseware)
 * =========================================================================
 * 架构创意与业务设计：
 * 1. 旨在解决偏远地区老师“备课难”的困境，一键通过班级练习库生成精美 PPT。
 * 2. 将底层组件 StrokePlayer 跨界降维打击，直接充当 PPT 内的高维互动黑板。
 * 3. 通过调用 Native API (`plus.screen.lockOrientation`) 强行接管设备陀螺仪，
 *    实现 App 端自动横屏演示的高级应用态。
 * =========================================================================
 */
import { ref, onMounted } from 'vue';
import { onBackPress } from '@dcloudio/uni-app';
import { aggregateStats } from '@/utils/stats';
import StrokePlayer from '@/components/StrokePlayer.vue';
import { StorageService } from '@/services/storageService';

// 驱动 PPT 状态流转的主轴游标
const currentSlide = ref(0);
const stats = ref<any>({ avgScore: 0, passRate: 0, errorRank: [] });

// 根据大数据库提取的 TOP 3 错字，用于生成教具页
const focusChars = ref(['永', '学', '我']); // 默认兜底字池

/**
 * 载入宏观数据赋能第一张与第二张 PPT 报表
 */
const loadData = async () => {
  const buckets = await StorageService.getAllStudentRecords();
  const records = buckets.flatMap((bucket) => bucket.records);
  const result = aggregateStats(records);
  stats.value = result;
  
  // 核心修复：真实提取班级易错字 Top 3 生成动态课件！
  if (result.errorRank && result.errorRank.length > 0) {
    const topChars = result.errorRank.slice(0, 3).map((item: any) => item.char);
    // 补齐 3 个字以防页面越界
    while (topChars.length < 3) topChars.push('永'); 
    focusChars.value = topChars;
  }
};

// 幻灯片推进逻辑
const nextSlide = () => { if (currentSlide.value < 5) currentSlide.value++; };
const prevSlide = () => { if (currentSlide.value > 0) currentSlide.value--; };

// 释放界面与释放设备强控锁
const exit = () => {
  uni.navigateBack();
};

/**
 * 监听物理退出/滑动手势
 * 当用户脱离该页面时，必须释放陀螺仪屏幕锁定，恢复为原生纵向浏览。
 */
onBackPress(() => {
  // #ifdef APP-PLUS
  plus.screen.lockOrientation('portrait-primary');
  // #endif
});

/**
 * 生命钩子：
 * 组件就绪后，强制设备屏幕重组至横板形态（多媒体教学场景基准）。
 */
onMounted(() => {
  loadData();
  // #ifdef APP-PLUS
  // Native Bridge: 将移动设备瞬间化身为课堂投屏器
  plus.screen.lockOrientation('landscape-primary');
  // #endif
});
</script>

<style scoped>
/* 深邃的黑盒放映室空间建立 */
.courseware-page { 
  width: 100vw; height: 100vh; background: #333; 
  display: flex; align-items: center; justify-content: center;
}

/* 核心画框：强制构建完美的 16:9 比例荧幕 */
.landscape-container {
  width: 90vw; height: 50.6vw; /* 90vw * 9/16 ≈ 50.6vw */
  background: #fff; position: relative; overflow: hidden;
  padding: 40rpx; border-radius: 20rpx;
  box-shadow: 0 20rpx 60rpx rgba(0,0,0,0.5);
}

.slide-content { height: 100%; display: flex; flex-direction: column; }

/* 页面统一标头规范 */
.slide-title { 
  font-size: 36rpx; font-weight: bold; color: #c04848; 
  border-bottom: 4rpx solid #f0f0f0; padding-bottom: 20rpx;
}

/* 动态布局装载器：对应单一居中、网格序列、双栏排版等形式 */
.slide-body { flex: 1; display: flex; padding-top: 40rpx; }
.slide-body.center { flex-direction: column; align-items: center; justify-content: center; }
.slide-body.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 30rpx; }
.slide-body.split { display: flex; gap: 60rpx; }
.slide-body.final { align-items: center; justify-content: center; }

/* 封面组件视觉 */
.class-name { font-size: 54rpx; font-weight: 800; color: #333; }
.date-text { color: #999; margin: 20rpx 0; }
.quick-stats { display: flex; gap: 40rpx; color: #666; font-size: 28.8rpx; margin-top: 30rpx; }

/* 报错雷达网格视觉 */
.error-rank-box { background: #fdf2f2; border-radius: 20rpx; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 20rpx; border: 2rpx solid #f9e3e3;}
.rank-char-big { font-size: 90rpx; color: #c04848; font-weight: bold; }
.rank-label { font-size: 21.6rpx; color: #666; margin-top: 10rpx; }

/* 双栏拆分布局体系 */
.left-demo { flex: 1; background: #fff; border: 2rpx solid #eee; border-radius: 20rpx; display: flex; align-items: center; justify-content: center; box-shadow: inset 0 0 20rpx rgba(0,0,0,0.02);}
.right-tips { flex: 1; display: flex; flex-direction: column; gap: 24rpx; justify-content: center;}
.tip-h { font-size: 30.6rpx; font-weight: bold; color: #333; margin-bottom: 10rpx; }
.tip-p { font-size: 25.2rpx; color: #666; line-height: 1.6; }

/* 结语总结高亮板 */
.final-card { background: #fcf8f2; padding: 60rpx; border-radius: 30rpx; border-left: 10rpx solid #c04848; box-shadow: 0 10rpx 30rpx rgba(0,0,0,0.05);}
.final-text { font-size: 32.4rpx; display: block; margin-bottom: 20rpx; color: #444; font-weight: bold; }

/* 控制器沉底贴边设计 */
.slide-footer { 
  position: absolute; bottom: 30rpx; left: 40rpx; right: 40rpx;
  display: flex; justify-content: space-between; align-items: center;
}
.page-num { font-size: 21.6rpx; color: #ccc; font-weight: bold;}
.controls { display: flex; gap: 20rpx; }
.exit-btn { background: #f5f5f5; color: #d32f2f !important;}
</style>
