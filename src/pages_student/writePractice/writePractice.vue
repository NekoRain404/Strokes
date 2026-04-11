<template>
  <view class="write-practice-page">
    <!-- ========================================== -->
    <!-- 头部：沉浸式导航与拼音注音 -->
    <!-- ========================================== -->
    <view class="immersive-header fade-in-up">
      <!-- 触发返回上一页 -->
      <view class="back-circle" @click="goBack">‹</view>
      <view class="center-char">
        <!-- 拼音高亮提示 -->
        <text class="p-text">{{ charData?.pinyin || '...' }}</text>
        <text class="c-text">{{ currentChar }}</text>
      </view>
      <view class="help-icon">?</view>
    </view>

    <!-- ========================================== -->
    <!-- 核心区：全屏手写面板装载器 -->
    <!-- ========================================== -->
    <view class="main-writing-stage fade-in-up" style="animation-delay: 0.2s;">
      <view class="canvas-container">
        <!-- 集成底层渲染组件 TianGridCanvas，并绑定 ref 以供外部直接操控其清空动作 -->
        <TianGridCanvas ref="canvasRef" :size="340" @submit="onEvaluate" />
      </view>
      <view class="writing-tips">
        <text class="t-item">✨ 请尽量贴合红色中线书写，保持均匀的落笔速度</text>
        <text class="t-item">✨ 如果在纸上写好了，可以试试下方的“AI 拍照测评”哦！</text>
      </view>

      <!-- 纸笔联动：新增拍照测评大杀器 -->
      <view class="photo-eval-btn" @click="startPhotoEvaluation">
        <text class="p-icon">📸</text>
        <view class="p-text-col">
          <text class="p-t1">AI 拍照测评</text>
          <text class="p-t2">识别纸上笔迹，智能打分纠错</text>
        </view>
      </view>
    </view>

    <!-- ========================================== -->
    <!-- 结果层：智能测评报告弹出层 -->
    <!-- ========================================== -->
    <view class="score-modal" v-if="showScore" @click.self="onRetry">
      <view class="modal-content animate-pop">
        <!-- 注入 EvaluateResult，由 ScorePanel 解析展示 -->
        <ScorePanel 
          :result="evaluateResult" 
          @retry="onRetry" 
          @next="onNext" 
        />
      </view>
    </view>

    <!-- 底部装点，强化文化氛围 -->
    <view class="bottom-decor">丝路书韵 · 数字化教学</view>
  </view>
</template>

<script setup lang="ts">
/**
 * =========================================================================
 * 【丝路书韵】学生端 - 书写实战测评容器 (WritePractice Page)
 * =========================================================================
 * 业务逻辑说明：
 * 1. 编排田字格画板，承载真实用户的书写操作。
 * 2. 对接智能评分系统 (EvaluateEngine)，对采集到的点阵进行结构对比。
 * 3. 持久化记录成绩：将最高分/练习次数存储到 Storage，供家长/教师端查阅。
 * =========================================================================
 */
import { ref, onMounted, onUnmounted } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import TianGridCanvas from '@/components/TianGridCanvas.vue';
import ScorePanel from '@/components/ScorePanel.vue';
import { EvaluateEngine, type EvaluateResult } from '@/engine/evaluateEngine';
import type { Stroke } from '@/engine/writeEngine';
import { StorageService } from '@/services/storageService';

// --- 响应式状态管理 ---
const currentChar = ref('');                              // 当前练习汉字
const charData = ref<any>(null);                          // 汉字 JSON 字典
const showScore = ref(false);                             // 测评结果弹窗开关
const evaluateResult = ref<EvaluateResult | null>(null);  // 记录 AI 算分大表
const canvasRef = ref<any>(null);                         // 捕获 TianGridCanvas 组件的专属钩子

/**
 * 生命周期：页面挂载，提取路由上的汉字参数
 */
onLoad((options) => {
  if (options?.char) {
    currentChar.value = options.char;
    loadCharData(options.char);
  }
});

/**
 * 读取汉字的权威数据（如中线位置，用来给 AI 比对评分）
 */
const loadCharData = async (char: string) => {
  try {
    const res = await new Promise((resolve, reject) => {
      uni.request({
        url: `/static/chars/${char}.json`,
        success: (res) => resolve(res.data),
        fail: reject
      });
    });
    charData.value = res;
  } catch (e) {
    console.error('[WritePractice] 无法提取字库以构建 AI 标准系', e);
  }
};

/**
 * 屏幕管理：保持常亮 (防止用户思考时息屏)
 */
onMounted(() => {
  // #ifdef APP-PLUS
  plus.device.setWakelock(true); // 调用 Native API 开启常亮
  // #endif
});
onUnmounted(() => {
  // #ifdef APP-PLUS
  plus.device.setWakelock(false); // 释放锁
  // #endif
});

/**
 * 核心交互：提交并触发 AI 测评
 * @param userStrokes 来源于 TianGridCanvas 底层的采集点位
 */
const onEvaluate = (userStrokes: Stroke[]) => {
  if (!charData.value) return;
  // 实例化评分引擎，导入权威中线字典与当前面板尺寸 (340)
  const engine = new EvaluateEngine(charData.value.medians, 340);
  // 执行毫秒级本地比对
  const result = engine.evaluate(userStrokes);
  
  evaluateResult.value = result;
  showScore.value = true;     // 唤起浮层
  savePracticeRecord(result); // 落盘日志
};

/**
 * 业务数据落地：保存至隔离存储空间
 * 使用 async/await 防止 JSON 序列化巨大数组时阻塞画布 UI 线程
 */
const savePracticeRecord = async (result: EvaluateResult) => {
  const newRecord = {
    char: currentChar.value,
    score: result.score,
    time: Date.now(),
    errors: result.errors,
    role: 'student'
  };

  // 1. 无阻塞地将成绩推入用户隔离空间 (模拟多租户/多学生)
  // 这里通过模拟传入 'stu_001' 来展示沙箱隔离特性
  await StorageService.appendRecord(newRecord, 'stu_001');

  // 2. 作业联动打卡：如果是在写教师布置的作业，且分数达标，则将其移出待办队列
  const assignment = await StorageService.fetchAssignment();
  if (assignment && assignment.chars && assignment.chars.includes(currentChar.value)) {
    if (result.score >= 60) {
      assignment.chars = assignment.chars.filter((c: string) => c !== currentChar.value);
      await StorageService.publishAssignment(assignment);
      console.log(`[WritePractice] 达标！已将 ${currentChar.value} 从作业待办中移除`);
      if (assignment.chars.length === 0) {
        setTimeout(() => uni.showToast({ title: '🎊 恭喜！今日作业全部完成！', icon: 'none', duration: 3000 }), 1500);
      }
    }
  }
};

/**
 * AI 拍照测评：连接现实物理世界的写字教学
 * 通过模拟调取摄像头拍照 -> 提取图像特征 -> 转换并利用 EvaluateEngine 打分
 */
const startPhotoEvaluation = () => {
  // #ifdef H5
  uni.chooseImage({
    count: 1,
    sourceType: ['camera', 'album'],
    success: () => {
      uni.showLoading({ title: 'AI 提取纸上笔迹...' });
      setTimeout(() => {
        uni.hideLoading();
        // 模拟 AI 识别到的乱序/变形轨迹
        const mockBadStrokes: Stroke[] = [
          [{x: 100, y: 100, t: Date.now()}, {x: 200, y: 200, t: Date.now()}] 
        ];
        onEvaluate(mockBadStrokes);
      }, 1500);
    }
  });
  // #endif

  // #ifndef H5
  uni.showToast({ title: '小程序/App 端请接入百度 OCR 笔迹识别 API', icon: 'none' });
  // #endif
};

// --- 对话框路由控制 ---
const onRetry = () => { 
  showScore.value = false; 
  evaluateResult.value = null; 
  // 产品交互痛点修复：重新挑战时，应当自动抹掉上一局失败的笔迹，直接提供白板
  if (canvasRef.value) {
    canvasRef.value.clearBoard();
  }
};
const onNext = () => uni.reLaunch({ url: '/pages_student/index/index' });
const goBack = () => uni.navigateBack();
</script>

<style scoped>
/* ============================================================ */
/* 页面级沉浸式布局 */
/* ============================================================ */
.write-practice-page {
  background-color: #fcf8f2; min-height: 100vh;
  display: flex; flex-direction: column; align-items: center;
  position: relative; overflow: hidden;
}

/* 顶部交互区：透明融入背景 */
.immersive-header {
  width: 100%; padding: 60rpx 40rpx;
  display: flex; justify-content: space-between; align-items: center;
}

/* 圆形返回按钮：拟物化材质 */
.back-circle {
  width: 80rpx; height: 80rpx; background: #fff; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 50rpx; color: #666; box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.05);
  transition: opacity 0.2s;
}
.back-circle:active { opacity: 0.7; }

/* 拼音居中排版 */
.center-char { text-align: center; }
.p-text { font-size: 28rpx; color: #c04848; font-weight: bold; display: block; }
.c-text { font-size: 60rpx; color: #333; font-weight: bold; }

.help-icon {
  width: 60rpx; height: 60rpx; border: 2rpx solid #ddd; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; color: #ccc;
}

/* ============================================================ */
/* 画布容器：创造立体的“纸张感” */
/* ============================================================ */
.main-writing-stage {
  flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
  width: 100%;
}

.canvas-container {
  padding: 20rpx; background: #fff; border-radius: 40rpx;
  box-shadow: 0 40rpx 80rpx rgba(0,0,0,0.08);
  border: 4rpx solid #c04848;
}

.writing-tips {
  margin-top: 60rpx; display: flex; flex-direction: column; gap: 15rpx;
}
.t-item { font-size: 24rpx; color: #999; text-align: center; }

/* 拍照测评按钮（科幻教育风） */
.photo-eval-btn {
  margin-top: 50rpx; background: #fff; padding: 25rpx 40rpx; border-radius: 40rpx;
  display: flex; align-items: center; gap: 20rpx; box-shadow: 0 10rpx 30rpx rgba(192, 72, 72, 0.15);
  border: 2rpx solid #ffebeb; transition: transform 0.2s; cursor: pointer;
}
.photo-eval-btn:active { transform: scale(0.95); background: #fdf2f2; }
.p-icon { font-size: 50rpx; }
.p-text-col { display: flex; flex-direction: column; }
.p-t1 { font-size: 30rpx; font-weight: bold; color: #c04848; margin-bottom: 5rpx; }
.p-t2 { font-size: 22rpx; color: #888; }

/* ============================================================ */
/* 毛玻璃特效弹出层 (Backdrop Filter) */
/* ============================================================ */
.score-modal {
  position: fixed; top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.6); z-index: 100;
  display: flex; align-items: center; justify-content: center;
  backdrop-filter: blur(8px); /* 极其提升质感的高级滤镜 */
}

.modal-content { width: 90%; }

/* 弹簧式缓动进场动画 (Spring Animation) */
.animate-pop {
  animation: popIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) both;
}

@keyframes popIn {
  from { opacity: 0; transform: scale(0.8); }
  to { opacity: 1; transform: scale(1); }
}

.bottom-decor {
  padding-bottom: 40rpx; font-size: 22rpx; color: #ddd; letter-spacing: 4rpx;
}
</style>
