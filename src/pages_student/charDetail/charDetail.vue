<template>
  <view class="char-detail-page fade-in-up">
    <!-- 背景大字水印 -->
    <view class="watermark">{{ currentChar }}</view>

    <!-- 模式切换 (笔顺/视频) -->
    <view class="mode-switcher">
      <view 
        class="mode-item" 
        :class="{ active: viewMode === 'stroke' }"
        @click="viewMode = 'stroke'"
      >笔顺演示</view>
      <view 
        class="mode-item" 
        :class="{ active: viewMode === 'video' }"
        @click="viewMode = 'video'"
      >讲评视频</view>
    </view>

    <!-- 主展示区 -->
    <view class="main-card">
      <view class="char-header" v-if="viewMode === 'stroke'">
        <view class="pinyin-badge">
          <text class="pinyin-text">{{ charData?.pinyin || '...' }}</text>
        </view>
        <text class="char-title">{{ currentChar }}</text>
      </view>
      
      <!-- 引擎展示区 -->
      <view class="display-box">
        <block v-if="viewMode === 'stroke'">
          <StrokePlayer :char="currentChar" :size="260" />
        </block>
        <block v-else>
          <video 
            class="teaching-video"
            src="https://qiniu-web-assets.dcloud.net.cn/unidoc/zh/2min-demo.mp4"
            poster="https://img.yzcdn.cn/vant/cat.jpeg"
            controls
          ></video>
        </block>
      </view>
    </view>

    <!-- 详情内容 -->
    <view class="info-container">
      <view class="info-section">
        <view class="section-tag">【 字义解析 】</view>
        <view class="meaning-box">
          <text class="meaning-text">“{{ currentChar }}”字在《说文解字》中有详细记载。在书法练习中，要注意其{{ charData?.strokes?.length || 0 }}画的承接关系。</text>
        </view>
      </view>

      <view class="info-section">
        <view class="section-tag">【 词组拓展 】</view>
        <view class="words-grid">
          <view class="word-card" v-for="word in (charData?.words || ['基础', '练习', '进步'])" :key="word">
            {{ word }}
          </view>
        </view>
      </view>
    </view>

    <!-- 底部操作 -->
    <view class="bottom-bar">
      <view class="secondary-btn" @click="goBack">返回</view>
      <view class="primary-btn" @click="goToWrite">
        <text>开始书写</text>
        <text class="btn-sub">智能测评已开启</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import StrokePlayer from '@/components/StrokePlayer.vue';

const currentChar = ref('');
const charData = ref<any>(null);
const viewMode = ref<'stroke' | 'video'>('stroke');

onLoad((options) => {
  if (options?.char) {
    currentChar.value = options.char;
    loadCharInfo(options.char);
  }
});

const loadCharInfo = async (char: string) => {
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
    console.error('加载失败', e);
  }
};

const goBack = () => uni.navigateBack();
const goToWrite = () => {
  uni.navigateTo({
    url: `/pages_student/writePractice/writePractice?char=${currentChar.value}`
  });
};
</script>

<style scoped>
.char-detail-page { padding: 40rpx; background-color: #fcf8f2; min-height: 100vh; position: relative; }

.mode-switcher {
  display: flex; background: #eee; border-radius: 40rpx; padding: 6rpx;
  width: 400rpx; margin: 0 auto 40rpx;
}
.mode-item {
  flex: 1; text-align: center; font-size: 24rpx; padding: 15rpx 0; border-radius: 35rpx; color: #666;
}
.mode-item.active { background: #fff; color: #c04848; font-weight: bold; box-shadow: 0 4rpx 10rpx rgba(0,0,0,0.05); }

.watermark {
  position: absolute; top: 10%; right: -50rpx; font-size: 400rpx;
  color: rgba(192, 72, 72, 0.03); font-weight: 900; pointer-events: none;
}

.main-card {
  background: rgba(255, 255, 255, 0.9); backdrop-filter: blur(10px);
  border-radius: 50rpx; padding: 60rpx 40rpx;
  box-shadow: 0 30rpx 60rpx rgba(0,0,0,0.05); margin-bottom: 50rpx;
}

.display-box { width: 100%; display: flex; justify-content: center; min-height: 400rpx; align-items: center; }
.teaching-video { width: 100%; height: 400rpx; border-radius: 20rpx; }

.char-header { display: flex; flex-direction: column; align-items: center; margin-bottom: 40rpx; }
.pinyin-badge { background: #fdf2f2; padding: 10rpx 30rpx; border-radius: 30rpx; margin-bottom: 20rpx; }
.pinyin-text { color: #c04848; font-size: 36rpx; font-weight: bold; }
.char-title { font-size: 140rpx; color: #333; font-weight: 800; }

.info-container { margin-bottom: 200rpx; }
.info-section { margin-bottom: 50rpx; }
.section-tag { font-size: 28rpx; color: #c04848; font-weight: bold; margin-bottom: 20rpx; display: flex; align-items: center; }
.section-tag::before { content: ''; width: 8rpx; height: 30rpx; background: #c04848; margin-right: 15rpx; border-radius: 4rpx; }

.meaning-box { background: #fff; padding: 30rpx; border-radius: 24rpx; box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.02); }
.meaning-text { font-size: 28rpx; color: #666; line-height: 1.8; }

.words-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20rpx; }
.word-card { background: #fff; padding: 25rpx; border-radius: 20rpx; text-align: center; font-size: 30rpx; color: #333; }

.bottom-bar { position: fixed; bottom: 60rpx; left: 40rpx; right: 40rpx; display: flex; gap: 25rpx; }
.secondary-btn { width: 160rpx; height: 110rpx; background: #fff; border-radius: 35rpx; display: flex; align-items: center; justify-content: center; color: #666; font-size: 28rpx; }
.primary-btn { flex: 1; height: 110rpx; background: #c04848; border-radius: 35rpx; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #fff; box-shadow: 0 15rpx 35rpx rgba(192, 72, 72, 0.3); }
.btn-sub { font-size: 20rpx; opacity: 0.8; margin-top: 4rpx; }
</style>
