<template>
  <view class="stroke-player-wrapper">
    <!-- Canvas 渲染容器区 -->
    <view class="canvas-area" :style="{ width: size + 'px', height: size + 'px' }">
      <!-- 放弃 ID Query，改用 Vue 原生 ref 进行精确的 DOM 绑定 -->
      <!-- 终极修复：增加 :width 和 :height 物理属性，杜绝内部像素被 CSS 拉伸导致笔画椭圆 -->
      <canvas
        type="2d"
        :id="canvasId"
        ref="canvasRef"
        :canvas-id="canvasId"
        class="stroke-canvas card-base"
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
 * 【丝路书韵】核心组件 - 汉字笔顺播放器 (Stroke Player)
 * =========================================================================
 */
import { ref, onMounted, watch, getCurrentInstance, nextTick, onUnmounted } from 'vue';
import { StrokeEngine } from '@/engine/strokeEngine';
import { ResourceService } from '@/services/resourceService';

// 定义组件的外部传参规范
const props = defineProps({
  char: { type: String, required: true },         // 目标汉字，如 "永"
  size: { type: Number, default: 300 },           // 画布边长尺寸
  speed: { type: Number, default: 800 },          // (备用) 速度映射配置
  showControls: { type: Boolean, default: true }, // 是否展示底部的控制面板
});

const instance = getCurrentInstance();
const canvasId = `strokeCanvas_${instance?.uid || Math.random().toString(36).substr(2, 9)}`;

// 利用 Vue 原生 ref 捕获 Canvas 节点
const canvasRef = ref<any>(null);

// 状态域定义
let engine: StrokeEngine | null = null; // 绘图引擎实例
let charData: any = null;               // JSON 字库完整数据
let currentStrokeIndex = 0;             // 记录当前手写到第几笔

// 使用递增的标识符来替代简单的布尔锁，确保旧的异步帧队列能被精准废弃
let animationSessionId = 0; 
const isLoading = ref(false);           // 加载态响应式标记

/**
 * 引擎装载初始化
 * 采用全端兼容的 Canvas 2D 获取方式
 */
const initEngine = () => {
  // 延迟挂载，确保组件已渲染
  setTimeout(() => {
    const query = uni.createSelectorQuery().in(instance?.proxy);
    query
      .select(`#${canvasId}`)
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0]) {
          console.warn('[StrokePlayer] 未找到 Canvas 节点');
          return;
        }
        
        // 核心跨端提取逻辑
        let ctx: CanvasRenderingContext2D | null = null;
        const node = res[0].node;
        
        if (node) {
          // 新版 Canvas 2D 接口 (微信小程序 / App)
          const dpr = uni.getSystemInfoSync().pixelRatio;
          node.width = res[0].width * dpr;
          node.height = res[0].height * dpr;
          ctx = node.getContext('2d');
          if (ctx) ctx.scale(dpr, dpr);
        } else {
          // H5 降级获取真实 DOM，并补齐 Retina 高清屏的物理像素放大逻辑 (真正的全端高清)
          try {
            const el = document.getElementById(canvasId);
            const canvasEl = el?.tagName === 'CANVAS' ? el : el?.querySelector('canvas');
            if (canvasEl) {
              const realCanvas = canvasEl as HTMLCanvasElement;
              const dpr = window.devicePixelRatio || 1;
              // 强行将内部缓冲画布放大 dpr 倍
              realCanvas.width = props.size * dpr;
              realCanvas.height = props.size * dpr;
              ctx = realCanvas.getContext('2d');
              // 缩放绘图上下文，抵消缓冲区的放大，保证后续绘图坐标无需改动
              if (ctx) ctx.scale(dpr, dpr);
            }
          } catch (e) {}
        }

        if (!ctx) {
          // 终极保底：旧版接口
          ctx = uni.createCanvasContext(canvasId, instance?.proxy) as any;
        }

        if (ctx) {
          engine = new StrokeEngine(ctx, props.size);
          engine.clear();
          engine.drawTianGrid();
          loadCharData(); 
        } else {
          console.error('[StrokePlayer] Canvas 上下文初始化彻底失败');
        }
      });
  }, 200); // 延长等待时间确保跨端安全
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
  
  if (engine) {
    engine.clear();
    engine.drawTianGrid();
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
    engine?.clear();
    engine?.drawTianGrid();
  } finally {
    isLoading.value = false;
  }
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
onMounted(() => {
  // 留给 UniApp 组建真实 DOM 树的时间间隙
  setTimeout(initEngine, 100);
});

// 当父组件切换所查汉字时，即刻监听并更新数据面板
watch(() => props.char, loadCharData);

/**
 * 终极性能防线：组件销毁时的强制垃圾回收 (Garbage Collection)
 * 彻底斩断因快速路由跳转导致的“僵尸递归线程”和 Canvas 内存泄漏！
 */
import { onUnmounted } from 'vue';

onUnmounted(() => {
  // 1. 强行改变会话 ID，让所有正在后台等待下笔的 setTimeout 递归函数当场自尽 (return)
  animationSessionId++;
  
  // 2. 剥离沉重的 V8 引擎绘图上下文，释放给系统 GC 回收，防止 WebGL Context 爆满闪退
  if (engine) {
    engine.clear();
    engine = null;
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
