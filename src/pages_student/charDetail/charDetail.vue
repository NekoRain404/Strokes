<template>
  <view class="char-detail-page fade-in-up">
    <!-- 背景大字水印：烘托文化气息的视觉修饰 -->
    <view class="watermark">{{ currentChar }}</view>

    <!-- 顶部核心导航：模式切换栏 (笔顺动态演示 vs 教师视频讲评) -->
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

    <!-- 核心区域：主展示卡片 -->
    <view class="main-card">
      <!-- 信息头部：拼音注音与汉字主体 -->
      <view class="char-header" v-if="viewMode === 'stroke'">
        <!-- 点击拼音徽章，触发系统级 TTS 发音播报 -->
        <view class="pinyin-badge" @click="playTTS">
          <text class="pinyin-text">{{ charData?.pinyin || '...' }}</text>
          <text class="sound-icon">🔊</text>
        </view>
        <text class="char-title">{{ currentChar }}</text>
      </view>
      
      <!-- 引擎容器：根据模式挂载动态播放引擎或讲评视频 -->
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

    <!-- 教学拓展：详情与语境扩展区域 -->
    <view class="info-container">
      <!-- 模块 1：汉字溯源与结构释义 -->
      <view class="info-section">
        <view class="section-tag">【 字义解析 】</view>
        <view class="meaning-box">
          <text class="meaning-text">“{{ currentChar }}”字在《说文解字》中有详细记载。在书法练习中，要注意其{{ charData?.strokes?.length || 0 }}画的承接关系与整体重心的平稳。</text>
        </view>
      </view>

      <!-- 模块 2：扩展词组 (交互强化：点击卡片可实现关联跳跃式学习) -->
      <view class="info-section">
        <view class="section-tag">【 词组拓展 】</view>
        <view class="words-grid">
          <view 
            class="word-card" 
            v-for="word in (charData?.words || ['基础', '练习', '进步'])" 
            :key="word"
            @click="onWordClick(word)"
          >
            {{ word }}
          </view>
        </view>
      </view>
    </view>

    <!-- 页面底部沉浸式行为呼召 (Call to Action) 面板 -->
    <view class="bottom-bar">
      <view class="secondary-btn" @click="goBack">返回上页</view>
      <view class="primary-btn" @click="goToWrite">
        <text>立即去实战书写</text>
        <text class="btn-sub">全量 AI 智能测评已启动</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
/**
 * =========================================================================
 * 【丝路书韵】学生端 - 学字详情容器 (CharDetail Page)
 * =========================================================================
 * 视图逻辑设计：
 * 1. 承接外部通过 URI Query 参数传入的汉字指令，进行组件化拼装。
 * 2. 集成封装好的 StrokePlayer 组件展示书法艺术美感。
 * 3. 实现交互式词频网络：允许学生点击组词关联跳转，拓展知识广度。
 * =========================================================================
 */
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import StrokePlayer from '@/components/StrokePlayer.vue';

// --- 状态定义 ---
const currentChar = ref('');                              // 当前承载的核心汉字
const charData = ref<any>(null);                          // 汉字完整百科信息
const viewMode = ref<'stroke' | 'video'>('stroke');       // 主显屏模式控制器

/**
 * 路由生命周期：拦截启动参数
 */
onLoad((options) => {
  if (options?.char) {
    currentChar.value = options.char;
    loadCharInfo(options.char);
  }
});

/**
 * 网络控制器：获取静态 JSON 包信息
 */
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
    // 页面加载完成后自动播报一次
    setTimeout(() => playTTS(), 500);
  } catch (e) {
    console.error('[CharDetail] 字库信息提取阻断:', e);
  }
};

/**
 * 原生 TTS 文字转语音播报
 * 基于 Web Speech API，实现无依赖零配置的汉语合成发音
 */
const playTTS = () => {
  if ('speechSynthesis' in window) {
    // 遇到播放请求时先清除可能存在的队列，确保即时响应
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(currentChar.value);
    utterance.lang = 'zh-CN'; // 强制指定中文普通话发音
    utterance.rate = 0.85;    // 稍微调慢语速，适合教学跟读
    utterance.pitch = 1.0;    // 正常音高
    
    window.speechSynthesis.speak(utterance);
    
    // UI 反馈
    uni.showToast({ title: '正在播报...', icon: 'none', duration: 1000 });
  } else {
    uni.showToast({ title: '当前设备不支持语音播报', icon: 'none' });
  }
};

/**
 * 界面导航系列函数
 */
const goBack = () => uni.navigateBack();

// 跳转进入核心写字引擎
const goToWrite = () => {
  uni.navigateTo({
    url: `/pages_student/writePractice/writePractice?char=${currentChar.value}`
  });
};

// 处理关联扩展词汇的点击事件，形成无限网状学习
const onWordClick = (word: string) => {
  const firstChar = word[0]; // 提取目标词首字
  // 压入路由栈，保留浏览器历史感
  uni.navigateTo({
    url: `/pages_student/charDetail/charDetail?char=${firstChar}`
  });
};
</script>

<style scoped>
/* 页面级沉浸式布局与调色板基调 */
.char-detail-page { padding: 40rpx; background-color: #fcf8f2; min-height: 100vh; position: relative; }

/* 顶部交互式切换胶囊 */
.mode-switcher {
  display: flex; background: #eee; border-radius: 40rpx; padding: 8rpx;
  width: 440rpx; margin: 0 auto 40rpx;
}
.mode-item {
  flex: 1; text-align: center; font-size: 26rpx; padding: 16rpx 0; border-radius: 35rpx; color: #666;
  transition: all 0.3s;
}
.mode-item.active { 
  background: #fff; color: #c04848; font-weight: bold; 
  box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.08); 
}

/* 极致美感设计的汉字水印背景 */
.watermark {
  position: absolute; top: 8%; right: -60rpx; font-size: 420rpx;
  color: rgba(192, 72, 72, 0.04); font-weight: 900; pointer-events: none;
}

/* 主显视窗卡片浮空效果 */
.main-card {
  background: rgba(255, 255, 255, 0.95); backdrop-filter: blur(15px);
  border-radius: 40rpx; padding: 60rpx 40rpx;
  box-shadow: 0 35rpx 70rpx rgba(0,0,0,0.06); margin-bottom: 50rpx;
}

.display-box { width: 100%; display: flex; justify-content: center; min-height: 400rpx; align-items: center; }
.teaching-video { width: 100%; height: 400rpx; border-radius: 20rpx; box-shadow: 0 10rpx 30rpx rgba(0,0,0,0.1); }

.char-header { display: flex; flex-direction: column; align-items: center; margin-bottom: 40rpx; }
.pinyin-badge { background: #fdf2f2; padding: 12rpx 35rpx; border-radius: 40rpx; margin-bottom: 25rpx; }
.pinyin-text { color: #c04848; font-size: 38rpx; font-weight: bold; letter-spacing: 2rpx; }
.char-title { font-size: 150rpx; color: #333; font-weight: 800; text-shadow: 0 10rpx 20rpx rgba(0,0,0,0.05); }

/* 解析与扩展网格系统 */
.info-container { margin-bottom: 220rpx; }
.info-section { margin-bottom: 50rpx; }
.section-tag { font-size: 30rpx; color: #c04848; font-weight: bold; margin-bottom: 24rpx; display: flex; align-items: center; }
.section-tag::before { content: ''; width: 10rpx; height: 32rpx; background: linear-gradient(180deg, #c04848, #e57373); margin-right: 18rpx; border-radius: 5rpx; }

.meaning-box { background: #fff; padding: 35rpx; border-radius: 28rpx; box-shadow: 0 6rpx 20rpx rgba(0,0,0,0.03); }
.meaning-text { font-size: 28rpx; color: #555; line-height: 1.8; text-align: justify; }

.words-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24rpx; }
.word-card { 
  background: #fff; padding: 30rpx; border-radius: 25rpx; 
  text-align: center; font-size: 32rpx; color: #333; font-weight: 500;
  box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.03);
  transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
/* 点击波纹按压反馈，强化交互深度 */
.word-card:active {
  background: #fdf2f2;
  color: #c04848;
  transform: scale(0.92);
  box-shadow: 0 2rpx 5rpx rgba(0,0,0,0.02);
}

/* 吸底防阻挡操控面板 */
.bottom-bar { 
  position: fixed; bottom: 60rpx; left: 40rpx; right: 40rpx; 
  display: flex; gap: 30rpx; z-index: 100;
}
.secondary-btn { 
  width: 180rpx; height: 110rpx; background: #fff; border-radius: 40rpx; 
  display: flex; align-items: center; justify-content: center; 
  color: #666; font-size: 30rpx; font-weight: bold;
  box-shadow: 0 10rpx 30rpx rgba(0,0,0,0.06);
}
.secondary-btn:active { background: #f5f5f5; }

.primary-btn { 
  flex: 1; height: 110rpx; 
  background: linear-gradient(135deg, #c04848, #9a2b2b); 
  border-radius: 40rpx; display: flex; flex-direction: column; 
  align-items: center; justify-content: center; color: #fff; 
  box-shadow: 0 15rpx 40rpx rgba(192, 72, 72, 0.35); 
}
.primary-btn:active { opacity: 0.9; transform: translateY(4rpx); }
.btn-sub { font-size: 20rpx; opacity: 0.85; margin-top: 6rpx; letter-spacing: 1rpx; }
</style>
