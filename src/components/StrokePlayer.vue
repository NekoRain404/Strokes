<template>
  <view class="stroke-player-wrapper">
    <!-- Canvas 渲染容器区 -->
    <view class="canvas-area" :style="{ width: size + 'px', height: size + 'px' }">
      <view class="grid-layer card-base">
        <view class="grid-line horizontal"></view>
        <view class="grid-line vertical"></view>
        <view class="grid-line diagonal diag-main"></view>
        <view class="grid-line diagonal diag-sub"></view>
      </view>
      <canvas
        type="2d"
        :id="strokeCanvasId"
        :canvas-id="strokeCanvasId"
        class="stroke-canvas stroke-layer"
        :width="size"
        :height="size"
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
 * 【丝路书韵】核心交互层 - 智能笔顺推演引擎组件 (Smart Stroke Player)
 * =========================================================================
 * 架构设计与跨端攻坚：
 * 1. 动态节点寻址 (Dynamic Node Resolution)：采用注入 instance 唯一 UID
 *    的策略，彻底隔离 Vue 路由复用时引发的“幽灵画布” (DOM ID 碰撞) 渲染灾难。
 * 2. 端云路由中台对接 (Cloud-Edge Routing)：无缝接入 ResourceService，
 *    智能规避微信小程序 2MB 物理打包极限，按需动态下发汉字矢量模型。
 * 3. 僵尸线程斩杀 (Zombie Thread Killing)：依托 animationSessionId 状态锁，
 *    在组件销毁或快速切换汉字时，瞬间熔断后台遗留的 setTimeout 递归渲染管线。
 * =========================================================================
 */
import { ref, onMounted, watch, getCurrentInstance, onUnmounted } from 'vue';
import { StrokeEngine } from '@/engine/strokeEngine';
import { ResourceService } from '@/services/resourceService';

// 定义组件的外部传参规范
const props = defineProps({
  char: { type: String, required: true }, // 目标汉字，如 "永"
  size: { type: Number, default: 300 }, // 画布边长尺寸
  speed: { type: Number, default: 800 }, // (备用) 速度映射配置
  showControls: { type: Boolean, default: true }, // 是否展示底部的控制面板
});

const instance = getCurrentInstance();
const uid = instance?.uid || Math.random().toString(36).substr(2, 9);
const strokeCanvasId = `strokeCanvas_${uid}`;

// 状态域定义
let strokeEngine: StrokeEngine | null = null; // 笔画渲染层
let charData: any = null; // JSON 字库完整数据
let currentStrokeIndex = 0; // 记录当前手写到第几笔

// 使用递增的标识符来替代简单的布尔锁，确保旧的异步帧队列能被精准废弃
let animationSessionId = 0;
const isLoading = ref(false); // 加载态响应式标记

/**
 * 引擎装载初始化
 * 采用全端兼容的 Canvas 2D 获取方式
 */
const initCanvasContext = (canvasId: string, queryResult: any): CanvasRenderingContext2D | null => {
  let ctx: CanvasRenderingContext2D | null = null;
  const node = queryResult?.node;

  if (node) {
    const dpr = uni.getSystemInfoSync().pixelRatio;
    node.width = queryResult.width * dpr;
    node.height = queryResult.height * dpr;
    ctx = node.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    return ctx;
  }

  try {
    const el = document.getElementById(canvasId);
    const canvasEl = el?.tagName === 'CANVAS' ? el : el?.querySelector('canvas');
    if (canvasEl) {
      const realCanvas = canvasEl as HTMLCanvasElement;
      const dpr = window.devicePixelRatio || 1;
      realCanvas.width = props.size * dpr;
      realCanvas.height = props.size * dpr;
      ctx = realCanvas.getContext('2d');
      if (ctx) ctx.scale(dpr, dpr);
      return ctx;
    }
  } catch (e) {}

  return uni.createCanvasContext(canvasId, instance?.proxy) as any;
};

const initEngine = () => {
  setTimeout(() => {
    const query = uni.createSelectorQuery().in(instance?.proxy);
    (query.select(`#${strokeCanvasId}`) as any).fields({ node: true, size: true });
    query.exec((res: any[]) => {
      if (!res || !res[0]) {
        console.warn('[StrokePlayer] 未找到笔画 Canvas 节点');
        return;
      }

      const strokeCtx = initCanvasContext(strokeCanvasId, res[0]);

      if (!strokeCtx) {
        console.error('[StrokePlayer] Canvas 上下文初始化彻底失败');
        return;
      }

      strokeEngine = new StrokeEngine(strokeCtx, props.size);
      strokeEngine.clear();
      loadCharData();
    });
  }, 200);
};

/**
 * 端云一体化字库请求器
 * 智能适配微信小程序/App/H5 的网络沙箱策略
 */
const loadCharData = async () => {
  if (!props.char) return;
  isLoading.value = true;

  // 变更会话 ID，使得任何正在运行的旧动画帧自行销毁
  animationSessionId++;

  if (strokeEngine) {
    strokeEngine.clear();
  }

  try {
    // 调用全新的中台，彻底告别 uni.request 相对路径和包体积炸弹 Bug
    charData = await ResourceService.fetchCharData(props.char);
    
    // 确保 UI 渲染空置期已过
    setTimeout(() => {
      handleReplay();
    }, 50);
  } catch (err) {
    console.error(`[StrokePlayer] 字库请求失败：${props.char}`, err);
    charData = null;
    strokeEngine?.clear();
  } finally {
    isLoading.value = false;
  }
};

/**
 * 交互方法：全字重播
 */
const handleReplay = () => {
  if (!strokeEngine || !charData) return;
  currentStrokeIndex = 0;
  strokeEngine.clear();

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
    if (!strokeEngine) return resolve(null);
    let progress = 0;

    const step = () => {
      // 帧级核心锁：确保不会在旧文字的废弃帧上作画
      if (animationSessionId !== sessionId) return resolve(null);

      progress += 0.03;
      if (progress > 1) progress = 1;

      strokeEngine!.clear();

      for (let j = 0; j < index; j++) {
        strokeEngine!.drawStroke(charData.strokes[j], 1, '#333');
      }

      strokeEngine!.drawStroke(charData.strokes[index], progress, '#c04848', charData.medians[index]);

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
  if (!strokeEngine || !charData) return;
  // 步进前掐断正在播放的全字动画
  animationSessionId++;

  if (currentStrokeIndex === 0) strokeEngine.clear();

  if (currentStrokeIndex < charData.strokes.length) {
    for (let j = 0; j <= currentStrokeIndex; j++) {
      // 绘制之前的静态笔画和当前的静态红笔画
      strokeEngine.drawStroke(charData.strokes[j], 1, j === currentStrokeIndex ? '#c04848' : '#333');
    }
    currentStrokeIndex++;
  } else {
    currentStrokeIndex = 0;
    handleReplay();
  }
};

// --- 生命周期与响应式侦听 ---
onMounted(() => {
  // 留给 UniApp 组建真实 DOM 树的时间间隙
  setTimeout(initEngine, 100);
});

// 当父组件切换所查汉字时，即刻监听并更新数据面板
watch(() => props.char, loadCharData);

onUnmounted(() => {
  // 1. 强行改变会话 ID，让所有正在后台等待下笔的 setTimeout 递归函数当场自尽 (return)
  animationSessionId++;

  // 2. 剥离沉重的 V8 引擎绘图上下文，释放给系统 GC 回收，防止 WebGL Context 爆满闪退
  if (strokeEngine) {
    strokeEngine.clear();
    strokeEngine = null;
  }

  // 3. 清空巨大体积的 JSON 引用字典
  charData = null;
  console.log(`[StrokePlayer] 内存已安全释放: ${props.char}`);
});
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
.grid-layer {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: #fff;
  border: 2rpx solid #f0f0f0;
  border-radius: 12rpx;
}
.grid-line {
  position: absolute;
  background: transparent;
  pointer-events: none;
}
.grid-line.horizontal {
  left: 0;
  top: 50%;
  width: 100%;
  border-top: 1px dashed #e0e0e0;
}
.grid-line.vertical {
  top: 0;
  left: 50%;
  height: 100%;
  border-left: 1px dashed #e0e0e0;
}
.grid-line.diagonal {
  top: 50%;
  left: 50%;
  width: 141.42%;
  border-top: 1px dashed #e0e0e0;
  transform-origin: center;
}
.grid-line.diag-main {
  transform: translate(-50%, -50%) rotate(45deg);
}
.grid-line.diag-sub {
  transform: translate(-50%, -50%) rotate(-45deg);
}
.stroke-canvas {
  background-color: transparent;
}
.stroke-layer {
  position: absolute;
  inset: 0;
  background-color: transparent;
}
.loading-tag {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 21.6rpx;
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
  transition:
    opacity 0.2s,
    transform 0.2s;
}
.ctrl-btn:active {
  opacity: 0.7;
  transform: scale(0.95);
}
.btn-icon {
  font-size: 36rpx;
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
  font-size: 21.6rpx;
  color: #888;
  font-weight: 500;
}
</style>
