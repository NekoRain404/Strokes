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
      <view class="header-right">
        <!-- 真实积分展示墙 -->
        <view class="points-badge" v-if="userPoints > 0">
          <text class="p-icon">🌟</text>
          <text class="p-num">{{ userPoints }}分</text>
        </view>
        <view class="lang-toggle" @click="toggleLang">
          <text class="lang-text">{{ currentLangName }}</text>
          <text class="lang-icon">🌐</text>
        </view>
      </view>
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
      
      <!-- 教材同步与生字本矩阵 -->
      <view class="sync-grid">
        <view class="sync-card primary" @click="goToFavorites">
          <text class="s-icon">⭐</text>
          <view class="s-info">
            <text class="s-title">我的生字本</text>
            <text class="s-sub">已收藏 {{ favCount }} 个字</text>
          </view>
        </view>
        <view class="sync-card secondary" @click="openTextbook">
          <text class="s-icon">📚</text>
          <view class="s-info">
            <text class="s-title">同步教材</text>
            <text class="s-sub">人教版 一年级上</text>
          </view>
        </view>
      </view>

      <!-- 书写闯关大作 (新增闭环场景) -->
      <view class="adventure-card card-base" @click="startAdventure">
        <view class="adv-info">
          <text class="adv-title">丝路奇遇记：汉字闯关</text>
          <text class="adv-desc">双游戏模式：手写闯关 + 语音造句</text>
          <view class="adv-mode-list">
            <view class="adv-mode-item">
              <view class="adv-mode-header">
                <text class="adv-mode-name">手写文字</text>
                <text class="adv-mode-text">{{ adventureProgressText }}</text>
              </view>
              <view class="adv-progress">
                <view class="progress-bar"><view class="fill" :style="{ width: adventureProgressPercent + '%' }"></view></view>
              </view>
              <text class="adv-current">当前字：{{ adventureCurrentChar }}</text>
            </view>
            <view class="adv-mode-item sentence-item">
              <view class="adv-mode-header">
                <text class="adv-mode-name sentence-name">语音造句</text>
                <text class="adv-mode-text">{{ sentenceAdventureProgressText }}</text>
              </view>
              <view class="adv-progress">
                <view class="progress-bar sentence-bar"><view class="fill sentence-fill" :style="{ width: sentenceAdventureProgressPercent + '%' }"></view></view>
              </view>
              <text class="adv-current">当前字：{{ sentenceAdventureCurrentChar }}</text>
            </view>
          </view>
        </view>
        <view class="adv-icon">🐪</view>
      </view>

      <!-- 历史记忆：横向滚动重温复习 -->
      <view class="section">
        <view class="section-header">
          <text class="section-title">最近练习</text>
          <text class="view-all" @click="goToRecord">查看全部档案 ›</text>
        </view>
        <scroll-view class="history-scroll" scroll-x>
          <view class="history-card" v-for="char in history" :key="char" @click="goToDetail(char)">
            <text class="h-char">{{ char }}</text>
            <text class="h-label">已练</text>
          </view>
        </scroll-view>
      </view>

      <!-- 核心 CTA 展板：今日推荐攻坚汉字 -->
      <view class="daily-hero-card" @click="checkAssignment">
        <view class="daily-bg-text">业</view>
        <view class="daily-content">
          <text class="daily-tag">今日必做</text>
          <text class="daily-char-title">{{ hasAssignment ? '班级新任务已送达' : '暂无老师作业' }}</text>
          <text class="daily-desc">{{ hasAssignment ? '老师刚刚布置了生字练习，快去完成吧！' : '太棒了，今天可以自由复习生字本的内容。' }}</text>
          <view class="daily-footer">
            <text class="daily-btn">{{ hasAssignment ? '去完成作业' : '逛逛生字本' }}</text>
          </view>
        </view>
      </view>
    </block>

    <!-- ========================================== -->
    <!-- 教材同步选字浮层 -->
    <!-- ========================================== -->
    <view class="textbook-modal" v-if="showTextbook" @click.self="showTextbook = false">
      <view class="textbook-content fade-in-up">
        <view class="tb-header">
          <text class="tb-title">语文 (人教版) 一年级上册</text>
          <text class="tb-close" @click="showTextbook = false">×</text>
        </view>
        <view class="tb-list">
          <view class="tb-item" v-for="char in textbookChars" :key="char" @click="goToDetail(char)">
            {{ char }}
          </view>
        </view>
      </view>
    </view>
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
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { onShow } from '@dcloudio/uni-app';
import { AIService } from '@/services/aiService';
import { StorageService } from '@/services/storageService';
import { ResourceService } from '@/services/resourceService';
import { pinyin } from 'pinyin-pro';
import { ADVENTURE_LEVELS, getAdventureLevelChar } from '@/constants/adventure';
// 静态导入离线庞大字库的拼音/字形微缩索引 JSON 
import charIndexData from '@/data/search_index.json';

const { t, locale } = useI18n();
const studentId = 'stu_001';

// 语言名称映射字典
const langMap: Record<string, string> = {
  'zh-Hans': '中文',
  'ug': 'ئۇيغۇرچە',
  'kk': 'Қазақша'
};
const currentLangName = computed(() => langMap[locale.value] || '中文');

const toggleLang = () => {
  uni.showActionSheet({
    itemList: ['简体中文', 'ئۇيغۇرچە (维语)', 'Қазақша (哈语)'],
    success: (res) => {
      const locales = ['zh-Hans', 'ug', 'kk'];
      const selected = locales[res.tapIndex];
      locale.value = selected;
      uni.setStorageSync('locale', selected);
    }
  });
};

// UI 驱动状态域
const searchKey = ref('');
const results = ref<string[]>([]);
const history = ref<string[]>(['我', '学', '习', '汉', '字']); // 默认兜底，随后动态覆盖
const favCount = ref(0);
const hasAssignment = ref(false);
const adventureCompletedCount = ref(0);
const adventureCurrentIndex = ref(0);
const sentenceAdventureCompletedCount = ref(0);
const sentenceAdventureCurrentIndex = ref(0);

// 每次回到首页时，更新全局与个人学情变量
const userPoints = ref(0);
const adventureTotalLevels = ADVENTURE_LEVELS.length;
const adventureProgressPercent = computed(() => {
  if (!adventureTotalLevels) return 0;
  return Math.round((adventureCompletedCount.value / adventureTotalLevels) * 100);
});
const adventureProgressText = computed(
  () => `第${Math.min(adventureCurrentIndex.value + 1, adventureTotalLevels)}关 / 共${adventureTotalLevels}关`
);
const adventureCurrentChar = computed(
  () => getAdventureLevelChar(adventureCurrentIndex.value) || ADVENTURE_LEVELS[0]
);
const sentenceAdventureProgressPercent = computed(() => {
  if (!adventureTotalLevels) return 0;
  return Math.round((sentenceAdventureCompletedCount.value / adventureTotalLevels) * 100);
});
const sentenceAdventureProgressText = computed(
  () => `第${Math.min(sentenceAdventureCurrentIndex.value + 1, adventureTotalLevels)}关 / 共${adventureTotalLevels}关`
);
const sentenceAdventureCurrentChar = computed(
  () => getAdventureLevelChar(sentenceAdventureCurrentIndex.value) || ADVENTURE_LEVELS[0]
);

onShow(async () => {
  const favs = await StorageService.getJsonValue<string[]>('favorite_chars', studentId, []);
  favCount.value = favs.length;
  
  // 彻底废除同步读取作业
  const assignment = await StorageService.fetchAssignment('class_001', studentId);
  hasAssignment.value = !!(assignment && assignment.pendingChars && assignment.pendingChars.length > 0);

  // 同步加载孩子的真实积分余额 (AI 语音造句等赚取的积分)
  userPoints.value = await StorageService.getNumberValue('student_points', studentId, 0);
  const adventureProgress = await StorageService.getJsonValue<{ completed: string[]; currentIndex: number }>(
    'adventure_progress',
    studentId,
    { completed: [], currentIndex: 0 }
  );
  adventureCompletedCount.value = Array.isArray(adventureProgress.completed) ? adventureProgress.completed.length : 0;
  adventureCurrentIndex.value = Math.max(
    0,
    Math.min(adventureTotalLevels - 1, Number(adventureProgress.currentIndex) || 0)
  );
  const sentenceProgress = await StorageService.getJsonValue<{ completed: string[]; currentIndex: number }>(
    'sentence_challenge_progress',
    studentId,
    { completed: [], currentIndex: 0 }
  );
  sentenceAdventureCompletedCount.value = Array.isArray(sentenceProgress.completed) ? sentenceProgress.completed.length : 0;
  sentenceAdventureCurrentIndex.value = Math.max(
    0,
    Math.min(adventureTotalLevels - 1, Number(sentenceProgress.currentIndex) || 0)
  );

  // 【核心修复】：不再用硬编码数组，真实抽取该学生隔离域里的最近练习汉字进行展示
  try {
    const records = await StorageService.getRecords('stu_001');
    if (records && records.length > 0) {
      // 提取最新的 5 个不同的字
      const recentChars = [...new Set(records.map((r: any) => r.char))].reverse().slice(0, 5);
      history.value = recentChars.length > 0 ? recentChars : ['我', '学', '习', '汉', '字'];
    }
  } catch (e) {
    console.error('Failed to load recent history', e);
  }

  // 后台预热核心字缓存，不影响首页交互
  ResourceService.prewarmCoreChars(10);
});

// AI 交互域
const isAiLoading = ref(false);
const aiMode = ref('');
// 高速字典游标引用
const allChars: string[] = charIndexData;

// --- 扩展模块状态 ---
const showTextbook = ref(false);
const textbookChars = ['天', '地', '人', '你', '我', '他', '一', '二', '三', '金', '木', '水', '火', '土'];

const openTextbook = () => {
  showTextbook.value = true;
};

const startAdventure = () => {
  uni.navigateTo({ url: '/pages_student/adventure/adventure' });
};

/**
 * 实时多维过滤搜索引擎：
 * 终极性能优化：引入防抖 (Debounce) 与 内存级拼音缓存 (Memoization Cache)
 * 解决输入时 O(N) 级别字典遍历导致低端安卓机主线程卡死、键盘掉帧的致命性能问题。
 */
let searchTimeout: any = null;
const pinyinCache = new Map<string, string>(); // 空间换时间：建立单例拼音缓存池
const maxSearchResults = 200;

const onSearch = () => {
  // 防抖锁：用户连续输入拼音时拦截无效计算，停顿 300ms 后再执行寻址
  if (searchTimeout) clearTimeout(searchTimeout);
  
  searchTimeout = setTimeout(() => {
    const key = searchKey.value.trim().toLowerCase();
    if (!key) { results.value = []; return; }
    
    // 1. 判断用户输入的是不是纯英文字母 (即：拼音搜索模式)
    const isPinyinSearch = /^[a-z]+$/.test(key);

    if (isPinyinSearch) {
      const matched: Array<{ char: string; score: number; index: number }> = [];
      for (let i = 0; i < allChars.length; i++) {
        const c = allChars[i];
        
        // O(1) 缓存读取，避免对 9500 个汉字反复调用极其耗时的底层 pinyin() 解析库
        let pyStr = pinyinCache.get(c);
        if (!pyStr) {
          // 若未缓存，则进行降维解析并写入缓存库
          pyStr = pinyin(c, { toneType: 'none', multiple: true });
          pinyinCache.set(c, pyStr);
        }
        
        // 只要该字的任何一个多音字读音以用户的输入开头，即算命中！
        const pinyins = pyStr
          .split(' ')
          .map((py: string) => py.trim())
          .filter(Boolean);

        let bestScore = Number.POSITIVE_INFINITY;
        for (const py of pinyins) {
          if (py === key) {
            bestScore = Math.min(bestScore, 0);
          } else if (py.startsWith(key)) {
            bestScore = Math.min(bestScore, 100 + (py.length - key.length));
          } else if (py.includes(key)) {
            bestScore = Math.min(bestScore, 200 + py.indexOf(key));
          }
        }

        if (Number.isFinite(bestScore)) {
          matched.push({ char: c, score: bestScore, index: i });
        }
      }
      matched.sort((a, b) => a.score - b.score || a.index - b.index);
      results.value = matched.map((item) => item.char);
    } else {
      // 【汉字引擎】：传统的中文直接匹配模式
      results.value = allChars.filter(c => c.includes(key)).slice(0, maxSearchResults);
    }
  }, 300); // 300ms 黄金防抖时间
};

/**
 * AI OCR 识别模块 (集成原生相册/相机)
 * 【核心重构】：利用 AIService 中台接管复杂调度，屏蔽底层实现细节
 */
let recognitionInstance: any = null;

const simulateAI = (mode: string) => {
  if (mode === 'OCR') {
    // 【OCR 流程】: 调起相机/相册 -> 交给 AI 服务提炼
    uni.chooseImage({
      count: 1, 
      sizeType: ['compressed'],
      sourceType: ['camera', 'album'],
      success: async (res) => {
        aiMode.value = 'OCR';
        isAiLoading.value = true;
        
        try {
          const imagePath = res.tempFilePaths[0];
          // 优雅调用底层中台
          const recognizedText = await AIService.recognizeImage(imagePath, 'general');
          isAiLoading.value = false;
          
          if (recognizedText && recognizedText.trim()) {
            uni.showToast({ title: '图像解析完成', icon: 'success' });
            setTimeout(() => {
              uni.navigateTo({ url: `/pages_student/ocrResult/ocrResult?text=${encodeURIComponent(recognizedText)}` });
            }, 500);
          } else {
            uni.showToast({ title: '未能在图片中提取到任何文本', icon: 'none' });
          }
        } catch (err: any) {
          isAiLoading.value = false;
          uni.showToast({ title: err.message || '识别遇到故障，请重试', icon: 'none' });
        }
      },
      fail: (err) => console.log('[OCR] User cancelled:', err)
    });

  } else if (mode === 'Voice') {
    // 【STT 流程】: 调用底层语音服务听写
    aiMode.value = 'Voice';
    isAiLoading.value = true;

    recognitionInstance = AIService.startVoiceRecognition(
      (transcript) => {
        isAiLoading.value = false;
        if (transcript) {
          uni.showToast({ title: '听写成功！', icon: 'success' });
          setTimeout(() => {
            uni.navigateTo({ url: `/pages_student/ocrResult/ocrResult?text=${encodeURIComponent(transcript)}` });
          }, 500);
        } else {
          uni.showToast({ title: '未听清内容', icon: 'none' });
        }
      },
      (err) => {
        isAiLoading.value = false;
        uni.showToast({ title: err.message || '语音识别出错', icon: 'none' });
      },
      () => {
        isAiLoading.value = false;
      }
    );
  }
};

/**
 * 下钻导航
 * 统一所有汉字进入细节观察与练习闭环的生命周期
 */
const goToDetail = (char: string) => {
  uni.navigateTo({ url: `/pages_student/charDetail/charDetail?char=${char}` });
};

const goToFavorites = () => {
  StorageService.getJsonValue<string[]>('favorite_chars', studentId, []).then((favs) => {
    if (!favs.length) {
      uni.showToast({ title: '生字本还是空的，先去收藏几个字吧', icon: 'none' });
      return;
    }

    uni.showActionSheet({
      itemList: favs.slice(0, 6),
      success: (res) => {
        const selectedChar = favs[res.tapIndex];
        if (selectedChar) {
          goToDetail(selectedChar);
        }
      }
    });
  });
};

const checkAssignment = async () => {
  const assignment = await StorageService.fetchAssignment('class_001', studentId);
  if (assignment && assignment.pendingChars && assignment.pendingChars.length > 0) {
    const nextChar = assignment.pendingChars[0];
    uni.showToast({ title: `开始今日作业：${nextChar}`, icon: 'none' });
    setTimeout(() => {
      goToDetail(nextChar);
    }, 1000);
  } else {
    uni.showToast({ title: '暂无待办作业，太棒啦！', icon: 'none' });
  }
};

/**
 * 访问个人学情档案页
 */
const goToRecord = () => {
  uni.navigateTo({ url: '/pages_student/record/record' });
};
</script>

<style scoped>
/* 继承全局体系并增加局部组件精调 */
.student-home { padding: 60rpx 40rpx; background-color: #fcf8f2; min-height: 100vh; position: relative; }
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 60rpx; }
.greeting { font-size: 46.8rpx; font-weight: 800; display: block; margin-bottom: 5rpx;}
.subtitle { font-size: 21.6rpx; color: #999; }
.header-right { display: flex; flex-direction: column; align-items: flex-end; gap: 15rpx;}

.points-badge { display: flex; align-items: center; background: linear-gradient(135deg, #fff7eb, #ffe0b2); padding: 8rpx 20rpx; border-radius: 30rpx; box-shadow: 0 4rpx 10rpx rgba(240, 173, 78, 0.2); }
.p-icon { font-size: 21.6rpx; margin-right: 6rpx;}
.p-num { font-size: 21.6rpx; font-weight: bold; color: #c8811a;}

.lang-toggle { display: flex; align-items: center; gap: 10rpx; background: #fff; padding: 12rpx 24rpx; border-radius: 40rpx; box-shadow: 0 4rpx 10rpx rgba(0,0,0,0.03); transition: transform 0.2s; cursor: pointer;}
.lang-toggle:active { transform: scale(0.95); }
.lang-text { font-size: 21.6rpx; color: #666; font-weight: bold;}
.lang-icon { font-size: 25.2rpx; color: #c04848; }

/* 宽屏圆角搜索浮板 */
.search-box { background: #fff; border-radius: 30rpx; padding: 25rpx 40rpx; display: flex; align-items: center; box-shadow: 0 10rpx 40rpx rgba(0,0,0,0.04); margin-bottom: 50rpx; }
.search-input { flex: 1; font-size: 27rpx; }
.ai-icons { display: flex; gap: 30rpx; }
.ai-btn { font-size: 36rpx; }

/* 双核入口：教材同步与生字本 */
.sync-grid { display: flex; gap: 30rpx; margin-bottom: 50rpx;}
.sync-card { flex: 1; padding: 30rpx; border-radius: 30rpx; display: flex; align-items: center; gap: 20rpx; box-shadow: 0 10rpx 20rpx rgba(0,0,0,0.04); transition: transform 0.2s;}
.sync-card:active { transform: scale(0.96); }
.sync-card.primary { background: linear-gradient(135deg, #fff7eb, #ffe0b2); border: 2rpx solid #fbe9cf;}
.sync-card.secondary { background: linear-gradient(135deg, #f0f7ff, #cce4ff); border: 2rpx solid #e1f0ff;}
.s-icon { font-size: 45rpx; }
.s-info { display: flex; flex-direction: column; }
.s-title { font-size: 25.2rpx; font-weight: bold; color: #333; margin-bottom: 6rpx;}
.s-sub { font-size: 18rpx; color: #888; }

/* 书写闯关卡片 */
.adventure-card { display: flex; align-items: center; justify-content: space-between; padding: 40rpx; margin-bottom: 50rpx; background: linear-gradient(135deg, #fff, #f9f0f0); transition: transform 0.2s; border-left: 10rpx solid #c04848;}
.adventure-card:active { transform: scale(0.98); }
.adv-info { flex: 1; display: flex; flex-direction: column; gap: 10rpx;}
.adv-title { font-size: 30.6rpx; font-weight: bold; color: #333;}
.adv-desc { font-size: 21.6rpx; color: #666; margin-bottom: 10rpx;}
.adv-mode-list { display: flex; flex-direction: column; gap: 18rpx; }
.adv-mode-item { background: rgba(255,255,255,0.7); border-radius: 20rpx; padding: 18rpx 20rpx; }
.adv-mode-item.sentence-item { background: rgba(240,247,255,0.9); }
.adv-mode-header { display: flex; align-items: center; justify-content: space-between; gap: 16rpx; }
.adv-mode-name { font-size: 21.6rpx; font-weight: bold; color: #8a3d3d; }
.adv-mode-name.sentence-name { color: #2b6cb0; }
.adv-mode-text { font-size: 18rpx; color: #888; }
.adv-progress { display: flex; align-items: center; gap: 20rpx; margin-top: 12rpx; }
.progress-bar { flex: 1; height: 12rpx; background: #eee; border-radius: 6rpx; overflow: hidden;}
.progress-bar .fill { height: 100%; background: #c04848; border-radius: 6rpx;}
.progress-bar.sentence-bar { background: #d9e6f5; }
.progress-bar .fill.sentence-fill { background: #2b6cb0; }
.adv-current { display: block; margin-top: 10rpx; font-size: 18rpx; color: #7a6f69; }
.adv-icon { font-size: 72rpx; opacity: 0.9; margin-left: 20rpx; filter: drop-shadow(0 4rpx 10rpx rgba(0,0,0,0.1));}

/* 教材同步浮层 */
.textbook-modal { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; flex-direction: column; justify-content: flex-end; backdrop-filter: blur(5px);}
.textbook-content { background: #fff; height: 70vh; border-radius: 40rpx 40rpx 0 0; padding: 40rpx;}
.tb-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2rpx solid #eee; padding-bottom: 30rpx; margin-bottom: 30rpx;}
.tb-title { font-size: 30.6rpx; font-weight: bold; color: #333;}
.tb-close { font-size: 45rpx; color: #999; padding: 0 20rpx;}
.tb-list { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20rpx; overflow-y: auto; max-height: calc(100% - 100rpx);}
.tb-item { background: #f9f9f9; height: 100rpx; display: flex; align-items: center; justify-content: center; font-size: 36rpx; font-weight: bold; color: #333; border-radius: 20rpx; box-shadow: 0 4rpx 10rpx rgba(0,0,0,0.02); transition: all 0.2s;}
.tb-item:active { background: #c04848; color: #fff; transform: scale(0.95);}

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
.ai-status-text { color: #fff; font-size: 28.8rpx; display: block; }
.ai-status-sub { color: #666; font-size: 21.6rpx; margin-top: 10rpx; }

/* 搜索下拉列表序列 */
.result-item { display: flex; align-items: center; padding: 30rpx; border-bottom: 1rpx solid #f5f5f5; }
.char-icon { font-size: 45rpx; color: #c04848; margin-right: 40rpx; }

/* 历史模块横向滚动轴 */
.section-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 30rpx; }
.section-title { font-size: 28.8rpx; font-weight: bold; color: #333; }
.view-all { font-size: 21.6rpx; color: #c04848; font-weight: 500; }

.history-scroll { white-space: nowrap; width: 100%; margin-bottom: 60rpx;}
.history-card { display: inline-flex; flex-direction: column; align-items: center; width: 140rpx; height: 180rpx; background: #fff; border-radius: 25rpx; margin-right: 30rpx; justify-content: center; box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.03); transition: transform 0.2s;}
.history-card:active { transform: scale(0.95); }
.h-char { font-size: 50.4rpx; font-weight: bold; color: #333;}
.h-label { font-size: 19.8rpx; color: #999; margin-top: 15rpx;}

/* 主力 CTA (Call To Action) 卡片，利用绝对定位创造大型水印叠加艺术 */
.daily-hero-card { background: linear-gradient(135deg, #c04848, #9a2b2b); border-radius: 40rpx; padding: 50rpx; color: #fff; position: relative; overflow: hidden; box-shadow: 0 20rpx 40rpx rgba(192, 72, 72, 0.3); transition: transform 0.2s;}
.daily-hero-card:active { transform: scale(0.98); }
.daily-bg-text { position: absolute; right: -40rpx; bottom: -60rpx; font-size: 270rpx; color: rgba(255,255,255,0.1); }
.daily-tag { font-size: 19.8rpx; background: rgba(255,255,255,0.2); padding: 6rpx 20rpx; border-radius: 20rpx; display: inline-block; margin-bottom: 20rpx;}
.daily-char-title { font-size: 36rpx; font-weight: bold; display: block; margin-bottom: 10rpx;}
.daily-desc { font-size: 21.6rpx; opacity: 0.8; display: block; margin-bottom: 30rpx;}
.daily-btn { background: #fff; color: #c04848; padding: 18rpx 45rpx; border-radius: 40rpx; font-size: 23.4rpx; font-weight: bold; display: inline-block; box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.1); }
</style>
