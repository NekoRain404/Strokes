<template>
  <view class="canvas-wrapper">
    <view class="tian-grid" :style="{ width: size + 'px', height: size + 'px' }">
      <!-- 背景田字格 -->
      <view class="grid-line horizontal"></view>
      <view class="grid-line vertical"></view>
      <view class="grid-line slash-left"></view>
      <view class="grid-line slash-right"></view>

      <!-- 用户书写 Canvas -->
      <canvas
        id="writeCanvas"
        canvas-id="writeCanvas"
        class="write-canvas"
        :style="{ width: size + 'px', height: size + 'px' }"
        disable-scroll
        @touchstart="onTouchStart"
        @touchmove="onTouchMove"
        @touchend="onTouchEnd"
      ></canvas>
    </view>

    <!-- 操作按钮 -->
    <view class="action-bar">
      <button class="btn undo" size="mini" @click="onUndo">撤销</button>
      <button class="btn clear" size="mini" @click="onClear">清空</button>
      <button class="btn submit" type="primary" size="mini" @click="onSubmit">提交</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { WriteEngine, type Stroke } from '@/engine/writeEngine';

const props = defineProps({
  size: { type: Number, default: 300 }
});

const emit = defineEmits<{
  (e: 'submit', strokes: Stroke[]): void;
}>();

let engine: WriteEngine | null = null;
let canvasRect: any = null;

const initEngine = () => {
  const query = uni.createSelectorQuery();
  query.select('#writeCanvas')
    .fields({ node: true, size: true, context: true, rect: true })
    .exec((res) => {
      canvasRect = res[0];
      let ctx: CanvasRenderingContext2D;
      if (res[0].node) {
        ctx = res[0].node.getContext('2d');
      } else {
        ctx = uni.createCanvasContext('writeCanvas') as any;
      }
      engine = new WriteEngine(ctx, props.size);
    });
};

const getTouchPos = (e: TouchEvent) => {
  const touch = e.touches[0];
  return {
    x: touch.pageX - canvasRect.left,
    y: touch.pageY - canvasRect.top
  };
};

const onTouchStart = (e: any) => {
  const { x, y } = getTouchPos(e);
  engine?.startStroke(x, y);
};

const onTouchMove = (e: any) => {
  const { x, y } = getTouchPos(e);
  engine?.moveStroke(x, y);
};

const onTouchEnd = () => {
  engine?.endStroke();
};

const onUndo = () => engine?.undo();
const onClear = () => engine?.clear();
const onSubmit = () => {
  const data = engine?.getStrokesData() || [];
  emit('submit', data);
};

onMounted(() => {
  // 延迟一会初始化以确页面渲染完毕能拿到 rect
  setTimeout(initEngine, 200);
});
</script>

<style scoped>
.canvas-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.tian-grid {
  position: relative;
  background-color: #fff;
  border: 4rpx solid #c04848;
  overflow: hidden;
}

.grid-line {
  position: absolute;
  pointer-events: none;
  border-color: #eee;
  border-style: dashed;
}

.horizontal {
  top: 50%; width: 100%; height: 1rpx; border-top-width: 1rpx;
}
.vertical {
  left: 50%; height: 100%; width: 1rpx; border-left-width: 1rpx;
}
.slash-left {
  top: 0; left: 0; width: 142%; height: 1rpx; border-top-width: 1rpx;
  transform: rotate(45deg); transform-origin: top left;
}
.slash-right {
  top: 0; right: 0; width: 142%; height: 1rpx; border-top-width: 1rpx;
  transform: rotate(-45deg); transform-origin: top right;
}

.write-canvas {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 10;
}

.action-bar {
  display: flex;
  gap: 30rpx;
  margin-top: 40rpx;
}

.btn {
  min-width: 140rpx;
}
</style>
