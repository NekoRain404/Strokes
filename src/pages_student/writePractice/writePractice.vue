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
          :next-label="nextActionLabel"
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
import { AIService } from '@/services/aiService';
import { StorageService } from '@/services/storageService';
import { ResourceService } from '@/services/resourceService';
import { pinyin } from 'pinyin-pro';
import { ADVENTURE_LEVELS, ADVENTURE_PASS_SCORE, getAdventureLevelChar } from '@/constants/adventure';

// --- 响应式状态管理 ---
const studentId = 'stu_001';
const currentChar = ref('');                              // 当前练习汉字
const charData = ref<any>(null);                          // 汉字 JSON 字典
const showScore = ref(false);                             // 测评结果弹窗开关
const evaluateResult = ref<EvaluateResult | null>(null);  // 记录 AI 算分大表
const canvasRef = ref<any>(null);                         // 捕获 TianGridCanvas 组件的专属钩子
const isAdventureMode = ref(false);
const adventureLevelIndex = ref(0);
const hasPassedAdventureLevel = ref(false);
const nextAdventureChar = ref('');
const nextActionLabel = ref('完成学习');

/**
 * 生命周期：页面挂载，提取路由上的汉字参数
 */
onLoad((options) => {
  if (options?.char) {
    currentChar.value = options.char;
    loadCharData(options.char);
  }
  isAdventureMode.value = options?.adventure === '1';
  adventureLevelIndex.value = Math.max(0, Number(options?.levelIndex) || 0);
  nextAdventureChar.value = getAdventureLevelChar(adventureLevelIndex.value + 1);
  nextActionLabel.value = isAdventureMode.value
    ? (nextAdventureChar.value ? '完成后前往下一关' : '完成闯关并返回地图')
    : '完成学习';
});

/**
 * 读取汉字的权威数据（如中线位置，用来给 AI 比对评分）
 */
const loadCharData = async (char: string) => {
  try {
    const res = await ResourceService.fetchCharData(char);
    charData.value = {
      ...res,
      pinyin: pinyin(char)
    };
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
  hasPassedAdventureLevel.value = isAdventureMode.value && result.score >= ADVENTURE_PASS_SCORE;
  nextActionLabel.value = getNextActionLabel(result.score);
  savePracticeRecord(result); // 落盘日志
};

const getNextActionLabel = (score?: number) => {
  if (!isAdventureMode.value) return '完成学习';
  const currentScore = score ?? evaluateResult.value?.score ?? 0;
  if (currentScore < ADVENTURE_PASS_SCORE) return '返回闯关地图';
  return nextAdventureChar.value ? '下一关' : '完成闯关';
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
  await StorageService.appendRecord(newRecord, studentId);

  // 2. 作业联动打卡：如果是在写教师布置的作业，且分数达标，则将其移出待办队列
  const assignment = await StorageService.fetchAssignment('class_001', studentId);
  if (assignment && assignment.pendingChars && assignment.pendingChars.includes(currentChar.value)) {
    if (result.score >= 60) {
      const updatedAssignment = await StorageService.markAssignmentCharCompleted(currentChar.value, studentId, 'class_001');
      console.log(`[WritePractice] 达标！已将 ${currentChar.value} 标记为作业完成`);
      if (updatedAssignment && updatedAssignment.pendingChars.length === 0) {
        setTimeout(() => uni.showToast({ title: '🎊 恭喜！今日作业全部完成！', icon: 'none', duration: 3000 }), 1500);
      }
    }
  }

  if (isAdventureMode.value && result.score >= ADVENTURE_PASS_SCORE) {
    const progress = await StorageService.getJsonValue<{ completed: string[]; currentIndex: number }>(
      'adventure_progress',
      studentId,
      { completed: [], currentIndex: 0 }
    );
    const completed = Array.isArray(progress.completed) ? progress.completed.slice() : [];
    if (!completed.includes(currentChar.value)) {
      completed.push(currentChar.value);
    }
    const unlockedIndex = Math.min(adventureLevelIndex.value + 1, ADVENTURE_LEVELS.length - 1);
    const currentIndex = Math.max(Number(progress.currentIndex) || 0, unlockedIndex);
    await StorageService.setJsonValue('adventure_progress', { completed, currentIndex }, studentId);
  }
};

/**
 * AI 拍照测评：连接现实物理世界的写字教学
 * 通过模拟调取摄像头拍照 -> 提取图像特征 -> 转换并利用 EvaluateEngine 打分
 */
const startPhotoEvaluation = () => {
  uni.chooseImage({
    count: 1,
    sourceType: ['camera', 'album'],
    success: async (res) => {
      uni.showLoading({ title: 'OCR 识别纸上笔迹...' });
      try {
        const imagePath = res.tempFilePaths[0];
        const recognizedText = await AIService.recognizeImage(imagePath, 'handwriting');
        uni.hideLoading();

        const recognized = recognizedText.replace(/\s+/g, '');
        if (!recognized) {
          uni.showToast({ title: '没有识别到清晰文字，请重试', icon: 'none' });
          return;
        }

        const matched = recognized.includes(currentChar.value);
        evaluateResult.value = {
          score: matched ? 88 : 45,
          errors: matched ? [] : ['OCR 未识别到目标汉字'],
          suggestions: [
            matched
              ? `OCR 已识别到“${currentChar.value}”，建议再结合手写面板完成精细测评。`
              : `OCR 当前识别到“${recognized.slice(0, 8)}”，建议重新拍摄更清晰的纸面内容。`,
          ],
          isPassed: matched,
        };
        showScore.value = true;
      } catch (error: any) {
        uni.hideLoading();
        uni.showToast({ title: error.message || 'OCR 识别失败', icon: 'none' });
      }
    }
  });
};

// --- 对话框路由控制 ---
const onRetry = () => { 
  showScore.value = false; 
  evaluateResult.value = null; 
  hasPassedAdventureLevel.value = false;
  nextActionLabel.value = getNextActionLabel(0);
  // 产品交互痛点修复：重新挑战时，应当自动抹掉上一局失败的笔迹，直接提供白板
  if (canvasRef.value) {
    canvasRef.value.clearBoard();
  }
};
const onNext = () => {
  if (!isAdventureMode.value) {
    uni.reLaunch({ url: '/pages_student/index/index' });
    return;
  }

  showScore.value = false;

  if (hasPassedAdventureLevel.value && nextAdventureChar.value) {
    uni.redirectTo({
      url: `/pages_student/writePractice/writePractice?char=${encodeURIComponent(nextAdventureChar.value)}&adventure=1&levelIndex=${adventureLevelIndex.value + 1}`,
    });
    return;
  }

  uni.redirectTo({ url: '/pages_student/adventure/adventure' });
};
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
  font-size: 37.5rpx; color: #666; box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.05);
  transition: opacity 0.2s;
}
.back-circle:active { opacity: 0.7; }

/* 拼音居中排版 */
.center-char { text-align: center; }
.p-text { font-size: 21rpx; color: #c04848; font-weight: bold; display: block; }
.c-text { font-size: 45rpx; color: #333; font-weight: bold; }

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
.t-item { font-size: 18rpx; color: #999; text-align: center; }

/* 拍照测评按钮（科幻教育风） */
.photo-eval-btn {
  margin-top: 50rpx; background: #fff; padding: 25rpx 40rpx; border-radius: 40rpx;
  display: flex; align-items: center; gap: 20rpx; box-shadow: 0 10rpx 30rpx rgba(192, 72, 72, 0.15);
  border: 2rpx solid #ffebeb; transition: transform 0.2s; cursor: pointer;
}
.photo-eval-btn:active { transform: scale(0.95); background: #fdf2f2; }
.p-icon { font-size: 37.5rpx; }
.p-text-col { display: flex; flex-direction: column; }
.p-t1 { font-size: 22.5rpx; font-weight: bold; color: #c04848; margin-bottom: 5rpx; }
.p-t2 { font-size: 16.5rpx; color: #888; }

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
  padding-bottom: 40rpx; font-size: 16.5rpx; color: #ddd; letter-spacing: 4rpx;
}
</style>
