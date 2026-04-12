<template>
  <view class="ocr-result-page fade-in-up">
    <!-- ========================================== -->
    <!-- 头部导航 -->
    <!-- ========================================== -->
    <view class="header">
      <view class="back-btn" @click="goBack">‹</view>
      <text class="title">智能识别报告</text>
    </view>

    <!-- ========================================== -->
    <!-- 模块 1：显示 AI 识别到的原始完整文本 -->
    <!-- ========================================== -->
    <view class="card-base raw-text-card">
      <text class="section-title">🔍 原始识别内容</text>
      <text class="raw-text">{{ rawText || '未发现有效文本' }}</text>
    </view>

    <!-- ========================================== -->
    <!-- 模块 2：字库命中的生字矩阵 (可点击学习) -->
    <!-- ========================================== -->
    <view class="card-base chars-card" v-if="validChars.length > 0">
      <view class="title-row">
        <text class="section-title">📚 发现生字 ({{ validChars.length }}个)</text>
      </view>
      <text class="sub-tip">系统已自动为您提取字库包含的汉字，点击即可开始书写练习。</text>
      <view class="chars-grid">
        <view 
          class="char-box" 
          v-for="char in validChars" 
          :key="char"
          @click="goToDetail(char)"
        >
          {{ char }}
        </view>
      </view>
    </view>
    
    <!-- 空状态提示 -->
    <view class="empty-state" v-else>
      <text class="empty-icon">📂</text>
      <text>抱歉，识别到的文本中暂未包含本地字库所支持的汉字。</text>
    </view>
  </view>
</template>

<script setup lang="ts">
/**
 * =========================================================================
 * 【丝路书韵】学生端 - OCR 识别结果展示页
 * =========================================================================
 * 业务逻辑说明：
 * 1. 接收上一页通过 Query 参数传递过来的 base64 / URL encoded 文本串。
 * 2. 清洗、过滤非汉字字符，并通过 Set 集合机制完成字符去重。
 * 3. 动态比对内置的离线大字典 (9500+)，仅展示字库内存在的生字。
 * 4. 开放点击入口，直达单字教学页。
 * =========================================================================
 */
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import charIndexData from '@/data/search_index.json';

// --- 响应式状态模型 ---
const rawText = ref('');
const validChars = ref<string[]>([]);
const allChars: string[] = charIndexData; // 高速离线字形索引

/**
 * 页面装载拦截器
 */
onLoad((options) => {
  if (options?.text) {
    // 反解码前端传来的富文本字符
    rawText.value = decodeURIComponent(options.text);
    processText(rawText.value);
  }
});

/**
 * 纯函数：文本结构分析与生字过滤引擎
 */
const processText = (text: string) => {
  // 第一层正则清洗：粗暴剔除掉空格、换行、数字、标点符号等杂质
  const cleanText = text.replace(/[\s\n\r\t\d!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?a-zA-Z]/g, '');
  
  // 利用 Set 提供 O(1) 级别的防重保障
  const found = new Set<string>();
  
  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    // 第二层约束：必须是系统本地字库所能支持书写的规范汉字
    if (allChars.includes(char)) {
      found.add(char);
    }
  }
  
  // 冻结为前端可供 `v-for` 渲染的扁平数组
  validChars.value = Array.from(found);
};

/**
 * 路由：深入单字详情链
 */
const goToDetail = (char: string) => {
  uni.navigateTo({ url: `/pages_student/charDetail/charDetail?char=${char}` });
};

// 交互：退出网关
const goBack = () => uni.navigateBack();
</script>

<style scoped>
/* 页面级沉浸式容器 */
.ocr-result-page { padding: 40rpx; background-color: #fcf8f2; min-height: 100vh; }

.header { display: flex; align-items: center; margin-bottom: 50rpx; }
.back-btn { font-size: 54rpx; color: #666; margin-right: 20rpx; width: 60rpx; height: 60rpx; display: flex; align-items: center; justify-content: center; border-radius: 50%; background: #fff; box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.05); transition: opacity 0.2s;}
.back-btn:active { opacity: 0.7;}
.title { font-size: 36rpx; font-weight: bold; color: #333; }

/* 原始识别呈现卡片 */
.raw-text-card { padding: 40rpx; margin-bottom: 40rpx; border-left: 10rpx solid #3498db; }
.section-title { font-size: 28.8rpx; font-weight: bold; color: #333; display: block; margin-bottom: 20rpx; }
.raw-text { font-size: 27rpx; color: #555; line-height: 1.8; word-break: break-all; background: #f8f9fa; padding: 20rpx; border-radius: 15rpx; }

/* 生字提取矩阵 */
.chars-card { padding: 40rpx; border-left: 10rpx solid #c04848; }
.title-row { display: flex; justify-content: space-between; align-items: center; }
.sub-tip { font-size: 21.6rpx; color: #999; margin-bottom: 30rpx; display: block; }

.chars-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 25rpx; }
.char-box { 
  background: #fdf2f2; color: #c04848; font-size: 50.4rpx; font-weight: bold; 
  height: 140rpx; display: flex; align-items: center; justify-content: center; 
  border-radius: 25rpx; box-shadow: 0 6rpx 15rpx rgba(0,0,0,0.04);
  transition: transform 0.2s, background 0.2s;
}
.char-box:active { transform: scale(0.92); background: #f9e3e3;}

/* 空集预警态 */
.empty-state { text-align: center; color: #999; margin-top: 100rpx; display: flex; flex-direction: column; align-items: center; gap: 20rpx;}
.empty-icon { font-size: 72rpx; opacity: 0.8;}
</style>
