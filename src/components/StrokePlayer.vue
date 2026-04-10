<template>
  <view class="stroke-player-wrapper">
    <view class="canvas-area" :style="{ width: size + 'px', height: size + 'px' }">
      <canvas 
        id="strokeCanvas" 
        canvas-id="strokeCanvas" 
        class="stroke-canvas card-base"
        :style="{ width: size + 'px', height: size + 'px' }"
      ></canvas>
      <view class="loading-tag" v-if="isLoading">加载数据...</view>
    </view>
    <view class="controls" v-if="showControls">
      <view class="ctrl-btn" @click="handleReplay">
        <text class="btn-icon">🔄</text>
        <text class="btn-txt">重播</text>
      </view>
      <view class="ctrl-btn" @click="handlePlayNext">
        <text class="btn-icon">✍️</text>
        <text class="btn-txt">逐笔</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { StrokeEngine } from '@/engine/strokeEngine';

const props = defineProps({
  char: { type: String, required: true },
  size: { type: Number, default: 300 },
  speed: { type: Number, default: 800 },
  showControls: { type: Boolean, default: true }
});

let engine: StrokeEngine | null = null;
let charData: any = null;
let currentStrokeIndex = 0;
let isAnimating = false;
const isLoading = ref(false);

const initEngine = () => {
  const query = uni.createSelectorQuery();
  query.select('#strokeCanvas')
    .fields({ node: true, size: true, context: true })
    .exec((res) => {
      let ctx: CanvasRenderingContext2D;
      if (res[0] && res[0].node) {
        ctx = res[0].node.getContext('2d');
      } else {
        ctx = uni.createCanvasContext('strokeCanvas') as any;
      }
      engine = new StrokeEngine(ctx, props.size);
      loadCharData();
    });
};

const loadCharData = async () => {
  if (!props.char) return;
  isLoading.value = true;
  uni.request({
    url: `/static/chars/${props.char}.json`,
    success: (res: any) => {
      if (res.data && res.data.strokes) {
        charData = res.data;
        handleReplay();
      }
    },
    fail: () => {
      console.error('无法加载汉字数据:', props.char);
    },
    complete: () => {
      isLoading.value = false;
    }
  });
};

const handleReplay = () => {
  if (!engine || !charData || isAnimating) return;
  currentStrokeIndex = 0;
  engine.clear();
  engine.drawTianGrid();
  startAnimation();
};

const startAnimation = async () => {
  isAnimating = true;
  for (let i = 0; i < charData.strokes.length; i++) {
    if (!isAnimating) break; 
    await animateStroke(i);
  }
  isAnimating = false;
};

const animateStroke = (index: number) => {
  return new Promise((resolve) => {
    if (!engine) return resolve(null);
    let progress = 0;
    const step = () => {
      progress += 0.15;
      engine!.clear();
      engine!.drawTianGrid();
      for(let j=0; j<index; j++) {
        engine!.drawStroke(charData.strokes[j], 1, '#333');
      }
      engine!.drawStroke(charData.strokes[index], progress, '#c04848');
      
      if (progress < 1) {
        setTimeout(step, 20);
      } else {
        setTimeout(resolve, 300);
      }
    };
    step();
  });
};

const handlePlayNext = () => {
  if (!engine || !charData || isAnimating) return;
  if (currentStrokeIndex === 0) engine.clear();
  if (currentStrokeIndex < charData.strokes.length) {
    engine.drawStroke(charData.strokes[currentStrokeIndex], 1, '#333');
    currentStrokeIndex++;
  } else {
    currentStrokeIndex = 0;
    handleReplay();
  }
};

onMounted(initEngine);
watch(() => props.char, loadCharData);
</script>

<style scoped>
.stroke-player-wrapper { display: flex; flex-direction: column; align-items: center; }
.canvas-area { position: relative; margin-bottom: 40rpx; }
.stroke-canvas { background-color: #fff; border: 2rpx solid #f0f0f0; }
.loading-tag { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 24rpx; color: #999; }
.controls { display: flex; gap: 40rpx; }
.ctrl-btn { display: flex; flex-direction: column; align-items: center; gap: 10rpx; }
.btn-icon { font-size: 40rpx; background: #fff; width: 80rpx; height: 80rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.05); }
.btn-txt { font-size: 22rpx; color: #999; }
</style>
