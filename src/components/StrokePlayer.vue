<template>
  <view class="stroke-player-wrapper">
    <!-- Canvas 渲染容器区 -->
    <view class="canvas-area" :style="{ width: size + 'px', height: size + 'px' }">
      <canvas
        :id="canvasId"
        :canvas-id="canvasId"
        class="stroke-canvas card-base"
        :style="{ width: size + 'px', height: size + 'px' }"
      ></canvas>
      <!-- 数据异步加载时的友好状态提示 -->
      <view class="loading-tag" v-if="isLoading">加载数据中...</view>
    </view>
    
    <!-- 用户交互控制区 -->
    <view class="controls" v-if="showControls">
      <!-- 自动完整重播 -->
      <view class="ctrl-btn" @click="handleReplay">
        <text class="btn-icon">🔄</text>
        <text class="btn-txt">重播</text>
      </view>
      <!-- 手动逐笔推演 -->
      <view class="ctrl-btn" @click="handlePlayNext">
        <text class="btn-icon">✍️</text>
        <text class="btn-txt">逐笔</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
/**
 * =========================================================================
 * 【丝路书韵】核心组件 - 汉字笔顺播放器 (Stroke Player)
 * =========================================================================
 * 组件职责：
 * 1. 生命周期管理：桥接 Vue 组件系统与底层的 Canvas StrokeEngine。
 * 2. 调度控制：统筹汉字离线数据请求，控制帧动画的进度派发。
 * 3. 用户交互：响应学生的“重播”、“逐笔查看”请求。
 * =========================================================================
 */
import { ref, onMounted, watch, getCurrentInstance } from 'vue';
import { StrokeEngine } from '@/engine/strokeEngine';

// 定义组件的外部传参规范
const props = defineProps({
  char: { type: String, required: true },         // 目标汉字，如 "永"
  size: { type: Number, default: 300 },           // 画布边长尺寸
  speed: { type: Number, default: 800 },          // (备用) 速度映射配置
  showControls: { type: Boolean, default: true }, // 是否展示底部的控制面板
});

const instance = getCurrentInstance();
const canvasId = `strokeCanvas_${instance?.uid || Math.random().toString(36).substr(2, 9)}`;

// 状态域定义
let engine: StrokeEngine | null = null; // 绘图引擎实例
let charData: any = null;               // JSON 字库完整数据
let currentStrokeIndex = 0;             // 记录当前手写到第几笔

// 使用递增的标识符来替代简单的布尔锁，确保旧的异步帧队列能被精准废弃
let animationSessionId = 0; 
const isLoading = ref(false);           // 加载态响应式标记

/**
 * 引擎装载初始化
 */
const initEngine = () => {
  const query = uni.createSelectorQuery().in(instance?.proxy);
  query
    .select(`#${canvasId}`)
    .fields({ node: true, size: true, context: true })
    .exec((res) => {
      let ctx: CanvasRenderingContext2D;
      if (res[0] && res[0].node) {
        ctx = res[0].node.getContext('2d');
      } else {
        ctx = uni.createCanvasContext(canvasId, instance?.proxy) as any;
      }
      engine = new StrokeEngine(ctx, props.size);
      loadCharData(); 
    });
};

/**
 * 本地字库请求器
 */
const loadCharData = async () => {
  if (!props.char) return;
  isLoading.value = true;
  
  // 变更会话 ID，使得任何正在运行的旧动画帧（setTimeout）发现 ID 不匹配后自行销毁
  animationSessionId++; 
  
  if (engine) {
    engine.clear();
    engine.drawTianGrid();
  }

  uni.request({
    url: `/static/chars/${props.char}.json`,
    success: (res: any) => {
      if (res.data && res.data.strokes) {
        charData = res.data;
        // 确保 UI 渲染空置期已过
        setTimeout(() => {
           handleReplay();
        }, 50);
      }
    },
    fail: () => {
      console.error('[StrokePlayer] 字库加载异常，资源可能缺失：', props.char);
      engine?.clear();
      engine?.drawTianGrid();
    },
    complete: () => {
      isLoading.value = false;
    },
  });
};

/**
 * 交互方法：全字重播
 */
const handleReplay = () => {
  if (!engine || !charData) return;
  currentStrokeIndex = 0;
  engine.clear();
  engine.drawTianGrid();
  
  // 生成全新的会话 ID
  const sessionId = ++animationSessionId;
  startAnimation(sessionId);
};

/**
 * 调度系统：异步队列处理整个汉字的笔顺链
 */
const startAnimation = async (sessionId: number) => {
  for (let i = 0; i < charData.strokes.length; i++) {
    // 核心锁：如果在此期间用户点击了新字，sessionId 必定已变，立即掐断当前 for 循环
    if (animationSessionId !== sessionId) break; 
    await animateStroke(i, sessionId);  
  }
};

/**
 * 微观帧率调度：驱动单笔画呈现流畅生长动画
 */
const animateStroke = (index: number, sessionId: number) => {
  return new Promise((resolve) => {
    if (!engine) return resolve(null);
    let progress = 0;
    
    const step = () => {
      // 帧级核心锁：确保不会在旧文字的废弃帧上作画
      if (animationSessionId !== sessionId) return resolve(null);

      progress += 0.03; 
      if (progress > 1) progress = 1;

      engine!.clear();
      engine!.drawTianGrid();
      
      for (let j = 0; j < index; j++) {
        engine!.drawStroke(charData.strokes[j], 1, '#333');
      }
      
      engine!.drawStroke(charData.strokes[index], progress, '#c04848', charData.medians[index]);

      if (progress < 1) {
        setTimeout(step, 20);
      } else {
        setTimeout(() => resolve(null), 300);
      }
    };
    step(); 
  });
};

/**
 * 交互方法：步进演示 (逐笔)
 */
const handlePlayNext = () => {
  if (!engine || !charData) return;
  // 步进前掐断正在播放的全字动画
  animationSessionId++; 
  
  if (currentStrokeIndex === 0) engine.clear();
  
  if (currentStrokeIndex < charData.strokes.length) {
    engine.drawTianGrid(); // 补充基础网格
    for(let j=0; j <= currentStrokeIndex; j++) {
      // 绘制之前的静态笔画和当前的静态红笔画
      engine.drawStroke(charData.strokes[j], 1, j === currentStrokeIndex ? '#c04848' : '#333');
    }
    currentStrokeIndex++;
  } else {
    currentStrokeIndex = 0;
    handleReplay();
  }
};

// --- 生命周期与响应式侦听 ---
onMounted(initEngine);
// 当父组件切换所查汉字时，即刻监听并更新数据面板
watch(() => props.char, loadCharData);
</script>

<style scoped>
/* 播放器核心结构与交互态美化 */
.stroke-player-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.canvas-area {
  position: relative;
  margin-bottom: 40rpx;
}
.stroke-canvas {
  background-color: #fff;
  border: 2rpx solid #f0f0f0;
  border-radius: 12rpx;
}
.loading-tag {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 24rpx;
  color: #999;
}
.controls {
  display: flex;
  gap: 50rpx;
}
.ctrl-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
  transition: opacity 0.2s, transform 0.2s;
}
.ctrl-btn:active {
  opacity: 0.7;
  transform: scale(0.95);
}
.btn-icon {
  font-size: 40rpx;
  background: #fff;
  width: 90rpx;
  height: 90rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6rpx 20rpx rgba(0, 0, 0, 0.04);
}
.btn-txt {
  font-size: 24rpx;
  color: #888;
  font-weight: 500;
}
</style>
