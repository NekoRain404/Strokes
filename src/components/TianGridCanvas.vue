<template>
  <view class="canvas-wrapper">
    <!-- ========================================================= -->
    <!-- 网格定位层：纯 CSS 渲染的辅助线结构，置于画布下方 -->
    <!-- ========================================================= -->
    <view class="tian-grid" :style="{ width: size + 'px', height: size + 'px' }">
      <!-- 水平/垂直轴线 -->
      <view class="grid-line horizontal"></view>
      <view class="grid-line vertical"></view>
      <!-- 主副对角线 -->
      <view class="grid-line slash-left"></view>
      <view class="grid-line slash-right"></view>

      <!-- ========================================================= -->
      <!-- 书写拦截层：顶层透明 Canvas，兼容 Touch 与 Mouse 事件 -->
      <!-- 终极修复：增加动态 ID 防碰撞与物理宽高防拉伸 -->
      <!-- ========================================================= -->
      <canvas
        type="2d"
        :id="canvasId"
        :canvas-id="canvasId"
        :hidpi="false"
        class="write-canvas"
        :width="size"
        :height="size"
        :style="{ width: size + 'px', height: size + 'px' }"
        disable-scroll
        @touchstart="onTouchStart"
        @touchmove="onTouchMove"
        @touchend="onTouchEnd"
        @mousedown="onMouseDown"
        @mousemove="onMouseMove"
        @mouseup="onMouseUp"
        @mouseleave="onMouseUp"
      ></canvas>
    </view>

    <!-- ========================================================= -->
    <!-- 业务功能条：重置或提交测评 -->
    <!-- ========================================================= -->
    <view class="action-bar">
      <button class="btn undo" size="mini" @click="onUndo">撤销</button>
      <button class="btn clear" size="mini" @click="onClear">清空</button>
      <button class="btn submit" size="mini" @click="onSubmit">提交评分</button>
    </view>
  </view>
</template>

<script setup lang="ts">
/**
 * =========================================================================
 * 【丝路书韵】核心交互层 - 高保真手写采集画板 (High-Fidelity Writing Canvas)
 * =========================================================================
 * 架构设计与跨端攻坚：
 * 1. 物理分辨率适配 (Retina Ready)：自动嗅探设备 dpr (Device Pixel Ratio)，
 *    消除移动端高分屏下的 Canvas 锯齿，还原宣纸级的锐利笔锋。
 * 2. 全端坐标系统一 (Coordinate Unification)：抹平 H5 (Mouse/Touch) 与 
 *    小程序/App 的事件差异，通过绝对定位矩阵精准抵消滚动条带来的视觉漂移。
 * 3. 内存级防腐 (Memory Safe)：在 onUnmounted 生命周期强制剥离底层 Engine 
 *    指针，触发 V8 引擎垃圾回收 (GC)，杜绝 SPA 单页应用中极其致命的 OOM 闪退。
 * =========================================================================
 */
import { onMounted, onUnmounted, getCurrentInstance } from 'vue';
import { WriteEngine, type Stroke } from '@/engine/writeEngine';

const props = defineProps({
  size: { type: Number, default: 300 } // 外部传入的画布基准尺寸
});

// 对外接口：向父组件汇报收集到的笔顺库
const emit = defineEmits<{
  (e: 'submit', strokes: Stroke[]): void;
}>();

const instance = getCurrentInstance();
// 动态生成唯一的 Canvas 实例 ID，彻底终结 SPA 路由复用时的“幽灵绘图” Bug！
const canvasId = `writeCanvas_${instance?.uid || Math.random().toString(36).substr(2, 9)}`;

let engine: WriteEngine | null = null;
let canvasRect: any = null; // 用于修正触摸坐标系统
let isDrawing = false;      // 桌面端鼠标按压状态锁
const visualYOffset = props.size * 0.12;

const removeGlobalMouseListeners = () => {
  // #ifdef H5
  window.removeEventListener('mousemove', onWindowMouseMove);
  window.removeEventListener('mouseup', onWindowMouseUp);
  // #endif
};

const attachGlobalMouseListeners = () => {
  // #ifdef H5
  removeGlobalMouseListeners();
  window.addEventListener('mousemove', onWindowMouseMove);
  window.addEventListener('mouseup', onWindowMouseUp);
  // #endif
};

/**
 * 环境感知：初始化底层 2D 绘图接口
 */
const initEngine = () => {
  const query = uni.createSelectorQuery().in(instance?.proxy);
  (query.select(`#${canvasId}`) as any)
    .fields({ node: true, size: true, context: true, rect: true })
    .exec((res: any[]) => {
      if (!res || !res[0]) return;
      canvasRect = res[0]; 
      let ctx: CanvasRenderingContext2D | null = null;
      const node = res[0].node;

      if (node) {
        // 小程序新版 2D
        const dpr = uni.getSystemInfoSync().pixelRatio;
        node.width = res[0].width * dpr;
        node.height = res[0].height * dpr;
        ctx = node.getContext('2d');
        if (ctx) ctx.scale(dpr, dpr);
      } else {
        // H5 降级获取
        try {
          const el = document.getElementById(canvasId);
          const canvasEl = el?.tagName === 'CANVAS' ? el : el?.querySelector('canvas');
          if (canvasEl) {
            const realCanvas = canvasEl as HTMLCanvasElement;
            const dpr = window.devicePixelRatio || 1;
            realCanvas.style.width = `${props.size}px`;
            realCanvas.style.height = `${props.size}px`;
            realCanvas.width = props.size * dpr;
            realCanvas.height = props.size * dpr;
            ctx = realCanvas.getContext('2d');
            if (ctx) ctx.scale(dpr, dpr);
            
            // H5 下使用 getBoundingClientRect 获取更精确的相对偏移
            canvasRect = canvasEl.getBoundingClientRect();
          }
        } catch (e) {}
      }

      if (!ctx) {
        ctx = uni.createCanvasContext(canvasId, instance?.proxy) as any;
      }

      if (ctx) {
        engine = new WriteEngine(ctx, props.size);
      }
    });
};

/**
 * 屏幕坐标 -> 画布局部坐标转换函数
 * 兼容 Touch 触摸点和 Mouse 点击对象，彻底解决跨端与滚动偏移错位
 */
const getPointerPos = (e: any) => {
  let rect = canvasRect;
  // #ifdef H5
  try {
    const eventTarget = e?.target || e?.currentTarget;
    const canvasEl =
      eventTarget && typeof eventTarget.getBoundingClientRect === 'function'
        ? eventTarget
        : (() => {
            const el = document.getElementById(canvasId);
            return el?.tagName === 'CANVAS' ? el : el?.querySelector('canvas');
          })();
    if (canvasEl) {
      rect = canvasEl.getBoundingClientRect();
    }
  } catch (err) {}
  // #endif

  const clampToCanvas = (x: number, y: number) => {
    return {
      x: Math.max(0, Math.min(props.size, x)),
      y: Math.max(0, Math.min(props.size, y + visualYOffset))
    };
  };

  const mapToCanvas = (x: number, y: number) => {
    const width = rect?.width || props.size;
    const height = rect?.height || props.size;
    return {
      x: Math.max(0, Math.min(props.size, (x / width) * props.size)),
      y: Math.max(0, Math.min(props.size, (y / height) * props.size + visualYOffset))
    };
  };

  // 1. 桌面端优先使用 uni/H5 事件里已经归一化过的局部坐标
  if (e.type && e.type.includes('mouse')) {
    if (typeof e.detail?.x === 'number' && typeof e.detail?.y === 'number') {
      return clampToCanvas(e.detail.x, e.detail.y);
    }
    if (typeof e.x === 'number' && typeof e.y === 'number') {
      return clampToCanvas(e.x, e.y);
    }
    if (typeof e.layerX === 'number' && typeof e.layerY === 'number') {
      return clampToCanvas(e.layerX, e.layerY);
    }
    if (typeof e.offsetX === 'number' && typeof e.offsetY === 'number') {
      return clampToCanvas(e.offsetX, e.offsetY);
    }
    if (typeof e.clientX === 'number' && typeof e.clientY === 'number') {
      return mapToCanvas(
        e.clientX - (rect?.left || 0),
        e.clientY - (rect?.top || 0)
      );
    }
  }

  if (e.touches && e.touches.length > 0) {
    const touch = e.touches[0];
    
    // 2. 小程序/App 端 Canvas 特权：原生事件会直接挂载相对坐标 x/y
    // 这是最精准的，无视任何滚动和缩放
    if (touch.x !== undefined && touch.y !== undefined) {
      return clampToCanvas(touch.x, touch.y);
    }

    return mapToCanvas(
      touch.clientX - (rect?.left || 0),
      touch.clientY - (rect?.top || 0)
    );
  }
  
  return { x: 0, y: 0 };
};

/**
 * 触摸/鼠标：落笔
 */
const onTouchStart = (e: any) => {
  const { x, y } = getPointerPos(e);
  engine?.startStroke(x, y);
};
const onMouseDown = (e: any) => {
  isDrawing = true;
  attachGlobalMouseListeners();
  onTouchStart(e);
};

/**
 * 触摸/鼠标：行笔 (高频触发)
 */
const onTouchMove = (e: any) => {
  // 若是鼠标事件且未按下，直接忽略
  if (e.type.includes('mouse') && !isDrawing) return;
  const { x, y } = getPointerPos(e);
  engine?.moveStroke(x, y);
};
const onMouseMove = (e: any) => {
  // #ifdef H5
  return;
  // #endif
  onTouchMove(e);
};

/**
 * 触摸/鼠标：收笔
 */
const onTouchEnd = () => {
  engine?.endStroke();
};
const onMouseUp = () => {
  if (isDrawing) {
    isDrawing = false;
    onTouchEnd();
  }
  removeGlobalMouseListeners();
};

const onWindowMouseMove = (e: MouseEvent) => {
  if (!isDrawing) return;
  onTouchMove(e);
};

const onWindowMouseUp = () => {
  onMouseUp();
};

// 交互代理：直接委托底层的 Engine 去修改状态并重绘
const onUndo = () => engine?.undo();
const onClear = () => engine?.clear();

// 向外暴露核心方法，允许父组件跨组件调用直接清空画板
defineExpose({
  clearBoard: () => {
    onClear();
  }
});

onUnmounted(() => {
  removeGlobalMouseListeners();
  if (engine) {
    engine.clear();
    engine = null;
  }
  canvasRect = null;
  console.log('[TianGridCanvas] 书写画板已安全释放');
});

/**
 * 提交并提取数据：交给页面做结构分析
 */
const onSubmit = () => {
  const data = engine?.getStrokesData() || [];
  if (data.length === 0) {
    uni.showToast({ title: '还没有写任何笔画哦', icon: 'none' });
    return;
  }
  emit('submit', data);
};

onMounted(() => {
  // 延迟挂载：确保 DOM 已完全渲染至屏幕上，避免因获取不到布局宽高度导致触摸错位
  setTimeout(initEngine, 200);
});
</script>

<style scoped>
/* 画板容器框架 */
.canvas-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* 核心底座：白底红边，模拟规范字帖格式 */
.tian-grid {
  position: relative;
  background-color: #fff;
  overflow: hidden;
  box-shadow: inset 0 0 0 4rpx #c04848;
}

/* 所有的 CSS 辅助线 */
.grid-line {
  position: absolute;
  pointer-events: none; /* 穿透点按，交由上层的 Canvas 接收交互 */
  border-color: #eee;
  border-style: dashed;
}

/* 十字辅助：中心绝对居中 */
.horizontal { top: 50%; width: 100%; height: 1rpx; border-top-width: 1rpx; }
.vertical { left: 50%; height: 100%; width: 1rpx; border-left-width: 1rpx; }

/* 交叉辅助：使用超大长度配合旋转覆盖 */
.slash-left {
  top: 0; left: 0; width: 142%; height: 1rpx; border-top-width: 1rpx;
  transform: rotate(45deg); transform-origin: top left;
}
.slash-right {
  top: 0; right: 0; width: 142%; height: 1rpx; border-top-width: 1rpx;
  transform: rotate(-45deg); transform-origin: top right;
}

/* 绘画蒙版：堆叠至最顶部拦截动作 */
.write-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 10;
}

/* 面板底部工具栏 */
.action-bar {
  display: flex;
  gap: 30rpx;
  margin-top: 40rpx;
}

/* 提升可点按区域 */
.btn {
  min-width: 150rpx;
  font-weight: 500;
  letter-spacing: 2rpx;
}
</style>
