<template>
  <view class="student-home fade-in-up">
    <!-- 装饰元素：视觉分割线 -->
    <view class="decor-line"></view>

    <!-- ========================================== -->
    <!-- 模块 1：用户个人信息与问候头部 -->
    <!-- ========================================== -->
    <view class="header">
      <view class="user-info">
        <text class="greeting">你好，{{ t('role.student') }}！</text>
        <text class="subtitle">琴棋书画，字居其首</text>
      </view>
      <view class="avatar">笔</view>
    </view>

    <!-- ========================================== -->
    <!-- 模块 2：全能探索框 (支持文本/OCR/语音模拟) -->
    <!-- ========================================== -->
    <view class="search-box">
      <text class="search-icon">🔍</text>
      <!-- 高频防抖数据绑定：实时响应用户拼音或汉字输入 -->
      <input 
        class="search-input" 
        v-model="searchKey" 
        :placeholder="t('common.search')" 
        @input="onSearch"
      />
      <!-- AI 交互拓展区 -->
      <view class="ai-icons">
        <text class="ai-btn" @click="simulateAI('OCR')">📷</text>
        <text class="ai-btn" @click="simulateAI('Voice')">🎤</text>
      </view>
    </view>

    <!-- ========================================== -->
    <!-- 浮层：模拟 AI 高级能力处理中的反馈态 -->
    <!-- ========================================== -->
    <view class="ai-loading-overlay" v-if="isAiLoading">
      <view class="scan-line"></view>
      <view class="ai-status">
        <text class="ai-status-text">AI 正在{{ aiMode === 'OCR' ? '识别教材' : '分析语音' }}...</text>
        <text class="ai-status-sub">شىنجاڭ ئوقۇتقۇچىلار سۇپىسى</text>
      </view>
    </view>

    <!-- ========================================== -->
    <!-- 模块 3.1：局部状态 - 搜字命中结果列表 -->
    <!-- ========================================== -->
    <view class="results-container" v-if="searchKey">
      <scroll-view class="search-results-list" scroll-y>
        <view 
          class="result-item" 
          v-for="(char, index) in results" 
          :key="char"
          :style="{ animationDelay: index * 0.05 + 's' }"
          @click="goToDetail(char)"
        >
          <text class="char-icon">{{ char }}</text>
          <text class="char-action">进入学习</text>
          <text class="arrow">›</text>
        </view>
      </scroll-view>
    </view>

    <!-- ========================================== -->
    <!-- 模块 3.2：全局状态 - 默认浏览推荐内容 -->
    <!-- ========================================== -->
    <block v-if="!searchKey">
      <!-- 历史记忆：横向滚动重温复习 -->
      <view class="section">
        <view class="section-header">
          <text class="section-title">最近练习</text>
        </view>
        <scroll-view class="history-scroll" scroll-x>
          <view class="history-card" v-for="char in history" :key="char" @click="goToDetail(char)">
            <text class="h-char">{{ char }}</text>
            <text class="h-label">已练</text>
          </view>
        </scroll-view>
      </view>

      <!-- 核心 CTA 展板：今日推荐攻坚汉字 -->
      <view class="daily-hero-card" @click="goToDetail('永')">
        <view class="daily-bg-text">永</view>
        <view class="daily-content">
          <text class="daily-tag">今日推荐</text>
          <text class="daily-char-title">“永”字练习</text>
          <text class="daily-desc">永字八法，涵盖汉字基础笔画</text>
          <view class="daily-footer">
            <text class="daily-btn">立即挑战</text>
          </view>
        </view>
      </view>
    </block>
  </view>
</template>

<script setup lang="ts">
/**
 * =========================================================================
 * 【丝路书韵】学生端主页 (Student Dashboard)
 * =========================================================================
 * 业务逻辑说明：
 * 1. 搜字检索引擎：利用 import 装载全局 9000+ 离线大字典索引表。
 *    实现高频输入的 JS 数组级超高速过滤匹配。
 * 2. 混合路由能力：响应搜索结果跳跃、或接受 AI (如 OCR) 模块的结果推送。
 * 3. 内容推荐聚合：展示学习轨迹、作业催收和今日智能推字。
 * =========================================================================
 */
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import Tesseract from 'tesseract.js';
// 静态导入离线庞大字库的拼音/字形微缩索引 JSON 
import charIndexData from '@/data/char_index.json';

const { t } = useI18n();
// UI 驱动状态域
const searchKey = ref('');
const results = ref<string[]>([]);
const history = ref<string[]>(['我', '学', '习', '汉', '字']);

// AI 交互域
const isAiLoading = ref(false);
const aiMode = ref('');
// 高速字典游标引用
const allChars: string[] = charIndexData;

/**
 * 实时过滤搜索引擎：
 * 利用 Array.prototype.filter 实现纯客户端的无网毫秒级模糊查询
 * 截断为 top 10 以保证列表渲染极低内存消耗
 */
const onSearch = () => {
  const key = searchKey.value.trim();
  if (!key) { results.value = []; return; }
  results.value = allChars.filter(c => c.includes(key)).slice(0, 10);
};

/**
 * AI 拓展中心：集成 OCR (图像识别) 与 STT (语音听写)
 */
const simulateAI = (mode: string) => {
  if (mode === 'OCR') {
    // 【OCR 流程】: 调起相机/相册 -> 提取图片路径 -> 交给 Tesseract 分析
    uni.chooseImage({
      count: 1, 
      sizeType: ['compressed'],
      sourceType: ['camera', 'album'],
      success: async (res) => {
        aiMode.value = 'OCR';
        isAiLoading.value = true;
        
        try {
          const imagePath = res.tempFilePaths[0];
          const worker = await Tesseract.createWorker('chi_sim');
          const { data: { text } } = await worker.recognize(imagePath);
          await worker.terminate();

          isAiLoading.value = false;
          const recognizedText = text.trim();
          
          if (recognizedText) {
            uni.showToast({ title: '图像解析完成', icon: 'success' });
            setTimeout(() => {
              uni.navigateTo({ url: `/pages_student/ocrResult/ocrResult?text=${encodeURIComponent(recognizedText)}` });
            }, 500);
          } else {
            uni.showToast({ title: '未能在图片中提取到任何文本', icon: 'none' });
          }
        } catch (err) {
          isAiLoading.value = false;
          uni.showToast({ title: 'OCR 识别失败', icon: 'error' });
          console.error('[OCR Error]', err);
        }
      },
      fail: (err) => console.log('[OCR] User cancelled:', err)
    });

  } else if (mode === 'Voice') {
    // 【STT 流程】: 调用浏览器原生 SpeechRecognition API 进行实时语音听写
    // 兼容 Chrome / Edge 等现代浏览器
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = 'zh-CN'; // 设置识别语言为中文
      recognition.interimResults = false; // 关闭过程返回，仅要最终结果
      recognition.maxAlternatives = 1;    // 只要置信度最高的一个结果

      // 生命周期：麦克风激活开始录音
      recognition.onstart = () => {
        aiMode.value = 'Voice';
        isAiLoading.value = true;
      };

      // 生命周期：识别成功返回文本流
      recognition.onresult = (event: any) => {
        isAiLoading.value = false;
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          uni.showToast({ title: '听写成功！', icon: 'success' });
          setTimeout(() => {
            // 复用 OCR 的结果分发页面，展示听写出的文本并提炼生字
            uni.navigateTo({ url: `/pages_student/ocrResult/ocrResult?text=${encodeURIComponent(transcript)}` });
          }, 500);
        } else {
          uni.showToast({ title: '未听清内容', icon: 'none' });
        }
      };

      // 生命周期：发生错误或超时
      recognition.onerror = (event: any) => {
        isAiLoading.value = false;
        uni.showToast({ title: '语音识别出错或未授权', icon: 'none' });
        console.error('[STT Error]', event.error);
      };

      // 生命周期：麦克风安全关闭
      recognition.onend = () => {
        isAiLoading.value = false;
      };

      // 启动引擎，开始收音
      recognition.start();

    } else {
      // 优雅降级：不支持的浏览器环境
      uni.showToast({ title: '当前浏览器环境不支持语音识别', icon: 'none' });
    }
  }
};

/**
 * 下钻导航
 * 统一所有汉字进入细节观察与练习闭环的生命周期
 */
const goToDetail = (char: string) => {
  uni.navigateTo({ url: `/pages_student/charDetail/charDetail?char=${char}` });
};
</script>

<style scoped>
/* 继承全局体系并增加局部组件精调 */
.student-home { padding: 60rpx 40rpx; background-color: #fcf8f2; min-height: 100vh; position: relative; }
.header { display: flex; justify-content: space-between; margin-bottom: 60rpx; }
.greeting { font-size: 52rpx; font-weight: 800; }
.avatar { width: 90rpx; height: 90rpx; border-radius: 50%; background: #c04848; color: #fff; display: flex; align-items: center; justify-content: center; }

/* 宽屏圆角搜索浮板 */
.search-box { background: #fff; border-radius: 30rpx; padding: 25rpx 40rpx; display: flex; align-items: center; box-shadow: 0 10rpx 40rpx rgba(0,0,0,0.04); margin-bottom: 60rpx; }
.search-input { flex: 1; font-size: 30rpx; }
.ai-icons { display: flex; gap: 30rpx; }
.ai-btn { font-size: 40rpx; }

/* AI 处理中的科幻风黑色遮罩层 */
.ai-loading-overlay {
  position: fixed; top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.8); z-index: 1000;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
}

/* AI 扫描线动画器 */
.scan-line {
  width: 80%; height: 4rpx; background: #c04848;
  box-shadow: 0 0 20rpx #c04848;
  animation: scan 2s infinite ease-in-out;
}

@keyframes scan {
  0% { transform: translateY(-200rpx); }
  50% { transform: translateY(200rpx); }
  100% { transform: translateY(-200rpx); }
}

.ai-status { margin-top: 60rpx; text-align: center; }
.ai-status-text { color: #fff; font-size: 32rpx; display: block; }
.ai-status-sub { color: #666; font-size: 24rpx; margin-top: 10rpx; }

/* 搜索下拉列表序列 */
.result-item { display: flex; align-items: center; padding: 30rpx; border-bottom: 1rpx solid #f5f5f5; }
.char-icon { font-size: 50rpx; color: #c04848; margin-right: 40rpx; }

/* 历史模块横向滚动轴 */
.history-scroll { white-space: nowrap; width: 100%; }
.history-card { display: inline-flex; flex-direction: column; align-items: center; width: 140rpx; height: 180rpx; background: #fff; border-radius: 25rpx; margin-right: 30rpx; justify-content: center; }
.h-char { font-size: 56rpx; }

/* 主力 CTA (Call To Action) 卡片，利用绝对定位创造大型水印叠加艺术 */
.daily-hero-card { background: linear-gradient(135deg, #c04848, #9a2b2b); border-radius: 40rpx; padding: 50rpx; color: #fff; position: relative; overflow: hidden; }
.daily-bg-text { position: absolute; right: -40rpx; bottom: -60rpx; font-size: 300rpx; color: rgba(255,255,255,0.1); }
.daily-btn { background: #fff; color: #c04848; padding: 15rpx 40rpx; border-radius: 30rpx; font-size: 26rpx; display: inline-block; margin-top: 20rpx; }
</style>
