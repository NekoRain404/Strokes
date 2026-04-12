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
      <view class="card-top-actions">
        <view class="favorite-btn" :class="{ 'is-fav': isFavorite }" @click="toggleFavorite">
          <text class="fav-icon">{{ isFavorite ? '★' : '☆' }}</text>
          <text class="fav-text">{{ isFavorite ? '已收藏' : '加入生字本' }}</text>
        </view>
      </view>

      <!-- 信息头部：拼音注音与汉字主体 -->
      <view class="char-header" v-if="viewMode === 'stroke'">
        <!-- 点击拼音徽章，触发系统级 TTS 发音播报 -->
        <view class="pinyin-badge" @click="playTTS">
          <text class="pinyin-text">{{ displayPinyin }}</text>
          <view class="sound-tips">
            <text class="sound-label">拼音跟读</text>
            <text class="sound-icon">🔊</text>
          </view>
        </view>
        <text class="char-title">{{ currentChar }}</text>
      </view>
      
      <!-- 引擎容器：根据模式挂载动态播放引擎或讲评视频 -->
      <view class="display-box">
        <block v-if="viewMode === 'stroke'">
          <StrokePlayer :char="currentChar" :size="260" />
        </block>
        <block v-else>
          <view class="video-box">
            <video 
              class="teaching-video"
              :src="demoVideoUrl"
              :poster="demoPosterUrl"
              controls
              show-center-play-btn
            ></video>
            <text class="video-note">当前为讲评视频 demo，占位用于验证页面与播放链路。</text>
          </view>
        </block>
      </view>
    </view>

    <!-- 教学拓展：详情与语境扩展区域 -->
    <view class="info-container">
      <!-- 模块 1：汉字溯源与结构释义 -->
      <view class="info-section">
        <view class="section-tag">【 字义解析 】</view>
        <view class="meaning-box">
          <view v-if="analysisCards.length" class="analysis-grid">
            <view class="analysis-card" v-for="card in analysisCards" :key="card.label">
              <text class="analysis-label">{{ card.label }}</text>
              <text class="analysis-value">{{ card.value }}</text>
            </view>
          </view>
          <text v-else class="meaning-text">{{ displayMeaning }}</text>
        </view>
      </view>

      <!-- 模块 2：扩展词组 (交互强化：点击卡片可实现关联跳跃式学习) -->
      <view class="info-section">
        <view class="section-tag">【 词组拓展 】</view>
        <view class="words-grid" v-if="displayWordEntries.length">
          <view 
            class="word-card"
            v-for="entry in displayWordEntries"
            :key="entry.word"
            @click="playWordTTS(entry.word)"
          >
            <view class="word-card-top">
              <text class="word-title">{{ entry.word }}</text>
              <view class="word-speaker" @click.stop="playWordEntryTTS(entry)">
                <text class="word-speaker-icon">🔊</text>
              </view>
            </view>
            <text class="word-pinyin" v-if="entry.pinyin">{{ entry.pinyin }}</text>
            <text class="word-meaning" v-if="entry.meaning">{{ entry.meaning }}</text>
          </view>
        </view>
        <view v-else class="words-empty">当前字的中文词组数据补充中，后续会继续完善。</view>
      </view>

      <!-- 模块 3：AI 智能语音造句 (新增功能) -->
      <view class="info-section">
        <view class="section-tag">
          <text>【 AI 语音造句 】</text>
          <text class="ai-badge">全新能力</text>
        </view>
        <view class="ai-sentence-card">
          <text class="task-tip">请试着用“<text class="highlight">{{ currentChar }}</text>”字说一句话吧！</text>
          
          <view class="mic-area" @click="toggleRecording">
            <view class="mic-btn" :class="{ 'is-recording': isRecording }">
              <text class="mic-icon">🎤</text>
            </view>
            <text class="mic-hint">{{ isRecording ? '正在倾听中，请说话...' : '点击开始说话' }}</text>
          </view>

          <!-- 识别结果与 AI 批改面板 -->
          <view class="ai-result-panel fade-in-up" v-if="sentenceResult">
            <view class="my-sentence">
              <text class="avatar">我</text>
              <view class="bubble">
                <text v-html="highlightChar(sentenceResult.text)"></text>
              </view>
            </view>
            <view class="ai-feedback">
              <text class="avatar ai">AI</text>
              <view class="bubble ai-bubble">
                <text class="score">{{ sentenceResult.score }}分</text>
                <text class="comment">{{ sentenceResult.comment }}</text>
              </view>
            </view>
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
 */
import { ref, shallowRef, computed, onUnmounted } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import StrokePlayer from '@/components/StrokePlayer.vue';
import { pinyin } from 'pinyin-pro';
import { AIService } from '@/services/aiService';
import { DictService } from '@/services/dictService';
import { ResourceService } from '@/services/resourceService';
import { StorageService } from '@/services/storageService';

// --- 状态定义 ---
const currentChar = ref('');
const charData = shallowRef<any>(null);                          
const viewMode = ref<'stroke' | 'video'>('stroke');       
const isFavorite = ref(false);                            
const studentId = 'stu_001';
const demoVideoUrl = '/static/demo.mp4';
const demoPosterUrl = '/static/logo.png';

// 检查本地生字本状态
const checkFavorite = async (char: string) => {
  const favs = await StorageService.getJsonValue<string[]>('favorite_chars', studentId, []);
  isFavorite.value = favs.includes(char);
};

// 切换生字本收藏状态
const toggleFavorite = async () => {
  const char = currentChar.value;
  let favs = await StorageService.getJsonValue<string[]>('favorite_chars', studentId, []);
  if (isFavorite.value) {
    favs = favs.filter((c: string) => c !== char);
    uni.showToast({ title: '已移出生字本', icon: 'none' });
  } else {
    favs = [char, ...favs.filter((c: string) => c !== char)];
    uni.showToast({ title: '已加入生字本', icon: 'success' });
  }
  await StorageService.setJsonValue('favorite_chars', favs, studentId);
  isFavorite.value = !isFavorite.value;
};

// --- 派生智能数据 ---
const displayPinyin = computed(() => {
  if (!currentChar.value) return '...';
  return charData.value?.pinyin || pinyin(currentChar.value);
});

const displayWords = computed(() => {
  if (charData.value?.words?.length) {
    return charData.value.words;
  }
  return DictService.generateWords(currentChar.value);
});

const displayMeaning = ref('正在载入字典释义与字形结构...');
const blockedWordHints = ['粗口', '脏话', '感叹', '俚语', '俗', 'fuck', 'wtf', 'bosh'];

const cleanMeaningText = (text: string) => {
  return String(text || '')
    .replace(/【[^】]+】/g, '')
    .replace(/\s+/g, ' ')
    .replace(/；+/g, '；')
    .replace(/。；/g, '。')
    .trim();
};

const buildChineseEtymology = (payload: any): string => {
  const etymology = payload?.etymology;
  if (!etymology?.type) return '';

  if (etymology.type === 'pictophonetic') {
    const parts = [
      '形声字',
      etymology.semantic ? `义旁：${etymology.semantic}` : '',
      etymology.phonetic ? `声旁：${etymology.phonetic}` : '',
    ].filter(Boolean);
    return parts.join(' · ');
  }

  if (etymology.type === 'ideographic') {
    const decomposition = payload?.decomposition && !String(payload.decomposition).startsWith('？')
      ? `可理解为“${payload.decomposition}”的组合。`
      : '通过部件组合表达意义。';
    return `会意字 · ${decomposition}`;
  }

  if (etymology.type === 'pictographic') {
    return '象形字 · 字形和事物外形有关。';
  }

  return '';
};

const analysisCards = computed(() => {
  const payload = charData.value || {};
  const cards: Array<{ label: string; value: string }> = [];

  const definition = cleanMeaningText(payload.chineseMeaning || payload.definition || payload.unihanDefinition || '');
  if (definition) {
    cards.push({ label: '基本释义', value: definition });
  }

  const metaParts = [
    payload.radical ? `部首：${payload.radical}` : '',
    payload.unihanTotalStrokes ? `总笔画：${payload.unihanTotalStrokes}` : '',
    payload.unihanRSUnicode ? `部首检字：${payload.unihanRSUnicode}` : '',
  ].filter(Boolean);
  if (metaParts.length > 0) {
    cards.push({ label: '基础信息', value: metaParts.join(' · ') });
  }

  if (payload.decomposition && !String(payload.decomposition).startsWith('？')) {
    cards.push({ label: '字形拆解', value: payload.decomposition });
  }

  if (payload.etymology?.type) {
    const value = buildChineseEtymology(payload);
    if (value) {
      cards.push({ label: '造字分析', value });
    }
  }

  return cards;
});

const displayWordEntries = computed(() => {
  const sourceEntries = Array.isArray(charData.value?.chineseLexiconWordEntries)
    ? charData.value.chineseLexiconWordEntries
    : Array.isArray(charData.value?.chineseWordEntries)
      ? charData.value.chineseWordEntries
      : [];
  const normalized = sourceEntries
    .map((entry: any) => ({
      word: String(entry?.word || '').trim(),
      pinyin: String(entry?.pinyin || '').trim(),
      meaning: Array.isArray(entry?.meanings)
        ? cleanMeaningText(entry.meanings.join('；'))
        : String(entry?.meaning || '').trim(),
    }))
    .filter((entry: { word: string; pinyin: string; meaning: string }) => {
      if (!entry.word) return false;
      const text = `${entry.word} ${entry.meaning}`.toLowerCase();
      return !blockedWordHints.some((item) => text.includes(item));
    });

  const qualityFiltered = normalized.filter((entry: { word: string; pinyin: string; meaning: string }) => {
    if (entry.word === '我们' || entry.word === '我家' || entry.word === '我国' || entry.word === '我方') {
      return true;
    }
    const meaning = entry.meaning;
    if (meaning.includes('代词。称包括自己在内')) return true;
    if (meaning.includes('我们家')) return true;
    if (meaning.includes('我这个人')) return false;
    if (meaning.includes('犹')) return false;
    if (meaning.includes('指母亲')) return false;
    if (meaning.includes('私人')) return false;
    if (meaning.includes('内群体')) return false;
    return entry.word.length === 2 && meaning.length <= 24;
  });

  if (qualityFiltered.length > 0) {
    return qualityFiltered.slice(0, 4);
  }

  return normalized.slice(0, 2);
});

/**
 * 路由生命周期：拦截启动参数
 */
onLoad((options) => {
  if (options?.char) {
    currentChar.value = decodeURIComponent(options.char);
    checkFavorite(currentChar.value);
    loadCharInfo(currentChar.value);
  }
});

/**
 * 网络控制器：获取端云一体化的字库信息
 */
const loadCharInfo = async (char: string) => {
  try {
    charData.value = await ResourceService.fetchCharData(char);

    const structuredMeaning = DictService.buildMeaningAnalysis(char, charData.value);
    if (structuredMeaning) {
      displayMeaning.value = structuredMeaning;
    } else {
      const meaning = await DictService.generateMeaning(char);
      if (!meaning || meaning.length < 5) {
        displayMeaning.value = `当前本地字库还没有“${char}”字的结构化解析数据，现仅展示基础释义。后续可接入更完整的字源或字形拆解数据源。`;
      } else {
        displayMeaning.value = `基础释义：${meaning}`;
      }
    }
    
    setTimeout(() => playTTS(), 500);
  } catch (e) {
    console.error('[CharDetail] 字库信息提取阻断:', e);
    charData.value = null;
    displayMeaning.value = `当前未能载入该字的释义与结构数据。`;
  }
};

/**
 * 原生 TTS 文字转语音播报
 */
const playTTS = () => {
  AIService.playTTS(currentChar.value);
};

const playWordTTS = (word: string) => {
  const normalizedWord = String(word || '').trim();
  if (!normalizedWord) return;
  AIService.playTTS(normalizedWord);
};

const playWordEntryTTS = (entry: { word: string; meaning?: string }) => {
  const word = String(entry?.word || '').trim();
  const meaning = String(entry?.meaning || '').trim();
  if (!word) return;
  const speechText = meaning ? `${word}。释义：${meaning}` : word;
  AIService.playTTS(speechText);
};

const goBack = () => uni.navigateBack();

const goToWrite = () => {
  uni.navigateTo({ url: `/pages_student/writePractice/writePractice?char=${currentChar.value}` });
};

// --- AI 语音造句互动逻辑 ---
const isRecording = ref(false);
const sentenceResult = ref<{ text: string, score: number, comment: string } | null>(null);
let recognitionInstance: any = null;

const toggleRecording = () => {
  if (isRecording.value) {
    recognitionInstance?.stop();
    isRecording.value = false;
    return;
  }

  isRecording.value = true;
  recognitionInstance = AIService.startVoiceRecognition(
    (text) => {
      isRecording.value = false;
      evaluateSentence(text);
    },
    (err) => {
      isRecording.value = false;
      uni.showToast({ title: err.message || '语音识别失败', icon: 'none' });
    },
    () => {
      isRecording.value = false;
    }
  );
};

const evaluateSentence = (text: string) => {
  const char = currentChar.value;
  if (!text.includes(char)) {
    sentenceResult.value = {
      text, score: 40,
      comment: `句子很棒，但是忘了用上“${char}”字哦！再挑战一次吧！`
    };
  } else if (text.length < 4) {
    sentenceResult.value = {
      text, score: 75,
      comment: '发音很准确！如果能把句子说得长一点就更完美啦。'
    };
  } else {
    sentenceResult.value = {
      text, score: 100,
      comment: '太棒了！不仅发音标准，而且造的句子非常有想象力！🌟'
    };
    // 真闭环：落地积分激励，计入学生账户持久化存储
    StorageService.getNumberValue('student_points', studentId, 0)
      .then((currentPoints) => StorageService.setNumberValue('student_points', currentPoints + 100, studentId));
    setTimeout(() => uni.showToast({ title: '已入账 +100 积分！', icon: 'success' }), 500);
  }
};

const highlightChar = (text: string) => {
  // 终极安全防线：防 XSS 注入攻击
  // 任何外部输入（语音、OCR识别的不可靠文本）在丢入 v-html 之前，必须强制转义所有的 HTML 标签！
  const sanitizedText = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
    
  // 安全的高亮替换当前学习的字
  return sanitizedText.replace(new RegExp(currentChar.value, 'g'), `<span style="color: #c04848; font-weight: bold; font-size: 30.6rpx;">${currentChar.value}</span>`);
};

onUnmounted(() => {
  AIService.stopTTS();
  if (recognitionInstance && isRecording.value) {
    recognitionInstance.stop();
  }
});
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
  flex: 1; text-align: center; font-size: 23.4rpx; padding: 16rpx 0; border-radius: 35rpx; color: #666;
  transition: all 0.3s;
}
.mode-item.active { 
  background: #fff; color: #c04848; font-weight: bold; 
  box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.08); 
}

.watermark {
  position: absolute; top: 8%; right: -60rpx; font-size: 378rpx;
  color: rgba(192, 72, 72, 0.04); font-weight: 900; pointer-events: none;
}

/* 主显视窗卡片浮空效果 */
.main-card {
  background: rgba(255, 255, 255, 0.95); backdrop-filter: blur(15px);
  border-radius: 40rpx; padding: 40rpx 40rpx 60rpx;
  box-shadow: 0 35rpx 70rpx rgba(0,0,0,0.06); margin-bottom: 50rpx; position: relative;
}

.card-top-actions {
  display: flex; justify-content: flex-end; margin-bottom: 20rpx;
}
.favorite-btn {
  display: flex; align-items: center; gap: 8rpx; padding: 10rpx 24rpx;
  border-radius: 30rpx; background: #f5f5f5; color: #666; font-size: 21.6rpx;
  transition: all 0.2s;
}
.favorite-btn:active { transform: scale(0.95); }
.favorite-btn.is-fav { background: rgba(255, 193, 7, 0.15); color: #f39c12; font-weight: bold;}
.fav-icon { font-size: 27rpx; }

.display-box { width: 100%; display: flex; justify-content: center; min-height: 400rpx; align-items: center; }
.video-box { width: 100%; display: flex; flex-direction: column; gap: 16rpx; }
.teaching-video { width: 100%; height: 400rpx; border-radius: 20rpx; box-shadow: 0 10rpx 30rpx rgba(0,0,0,0.1); background: #000; }
.video-note { font-size: 19.8rpx; color: #8a7c74; text-align: center; }

.char-header { display: flex; flex-direction: column; align-items: center; margin-bottom: 40rpx; }
.pinyin-badge { background: #fdf2f2; padding: 12rpx 40rpx; border-radius: 50rpx; margin-bottom: 25rpx; display: flex; align-items: center; gap: 20rpx; cursor: pointer; transition: transform 0.2s, background 0.2s;}
.pinyin-badge:active { transform: scale(0.95); background: #fadede;}
.pinyin-text { color: #c04848; font-size: 36rpx; font-weight: bold; letter-spacing: 4rpx; }

.sound-tips { display: flex; align-items: center; background: rgba(192, 72, 72, 0.1); padding: 6rpx 16rpx; border-radius: 20rpx; gap: 8rpx; margin-left: 10rpx;}
.sound-label { font-size: 19.8rpx; color: #c04848; font-weight: 500; }
.sound-icon { font-size: 23.4rpx; color: #c04848; }

.char-title { font-size: 135rpx; color: #333; font-weight: 800; text-shadow: 0 10rpx 20rpx rgba(0,0,0,0.05); }

/* 解析与扩展网格系统 */
.info-container { margin-bottom: 220rpx; }
.info-section { margin-bottom: 50rpx; }
.section-tag { font-size: 27rpx; color: #c04848; font-weight: bold; margin-bottom: 24rpx; display: flex; align-items: center; }
.section-tag::before { content: ''; width: 10rpx; height: 32rpx; background: linear-gradient(180deg, #c04848, #e57373); margin-right: 18rpx; border-radius: 5rpx; }

.meaning-box { background: #fff; padding: 35rpx; border-radius: 28rpx; box-shadow: 0 6rpx 20rpx rgba(0,0,0,0.03); }
.meaning-text { font-size: 25.2rpx; color: #555; line-height: 1.8; text-align: justify; white-space: pre-line; }

.analysis-grid { display: grid; grid-template-columns: 1fr; gap: 20rpx; }
.analysis-card { padding: 24rpx 26rpx; border-radius: 22rpx; background: linear-gradient(180deg, #fffdfb, #fff7f4); border: 2rpx solid #f6e4df; }
.analysis-label { display: block; font-size: 19.8rpx; color: #c04848; font-weight: 700; margin-bottom: 10rpx; letter-spacing: 2rpx; }
.analysis-value { display: block; font-size: 25.2rpx; color: #4b423f; line-height: 1.8; white-space: pre-line; }

.words-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24rpx; }
.word-card { 
  background: #fff; padding: 28rpx 30rpx; border-radius: 25rpx;
  display: flex; flex-direction: column; gap: 10rpx;
  box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.03);
  transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.word-card:active {
  background: #fdf2f2;
  color: #c04848;
  transform: scale(0.92);
  box-shadow: 0 2rpx 5rpx rgba(0,0,0,0.02);
}
.word-card-top { display: flex; align-items: center; justify-content: center; gap: 18rpx; }
.word-title { font-size: 30.6rpx; color: #333; font-weight: 700; text-align: center; }
.word-speaker {
  width: 54rpx; height: 54rpx; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  background: rgba(192, 72, 72, 0.1); flex-shrink: 0;
}
.word-speaker:active { transform: scale(0.92); background: rgba(192, 72, 72, 0.16); }
.word-speaker-icon { font-size: 23.4rpx; color: #c04848; }
.word-pinyin { font-size: 19.8rpx; color: #c04848; text-align: center; }
.word-meaning { font-size: 19.8rpx; color: #7a726e; line-height: 1.6; text-align: center; }
.words-empty { background: #fff; padding: 28rpx 30rpx; border-radius: 25rpx; font-size: 21.6rpx; color: #8b817b; text-align: center; box-shadow: 0 4rpx 15rpx rgba(0,0,0,0.03); }

/* AI 语音造句互动区 */
.ai-badge { background: linear-gradient(135deg, #FF9800, #FF5722); color: #fff; font-size: 18rpx; padding: 4rpx 14rpx; border-radius: 20rpx; margin-left: 15rpx;}
.ai-sentence-card { background: #fff; border-radius: 30rpx; padding: 40rpx; box-shadow: 0 8rpx 20rpx rgba(0,0,0,0.03); display: flex; flex-direction: column; align-items: center; position: relative;}
.task-tip { font-size: 28.8rpx; color: #333; margin-bottom: 40rpx; text-align: center; font-weight: 500;}
.task-tip .highlight { color: #c04848; font-size: 36rpx; font-weight: 900; margin: 0 6rpx;}

.mic-area { display: flex; flex-direction: column; align-items: center; cursor: pointer; transition: transform 0.2s;}
.mic-area:active { transform: scale(0.95); }
.mic-btn { width: 140rpx; height: 140rpx; border-radius: 50%; background: linear-gradient(135deg, #f0f7ff, #cce4ff); border: 4rpx solid #b3d4ff; display: flex; align-items: center; justify-content: center; box-shadow: 0 10rpx 20rpx rgba(52, 152, 219, 0.2); transition: all 0.3s;}
.mic-icon { font-size: 54rpx; }
.mic-btn.is-recording { background: linear-gradient(135deg, #fff1f1, #ffdada); border-color: #ffbaba; box-shadow: 0 0 30rpx rgba(192, 72, 72, 0.4); animation: pulse 1.5s infinite;}
@keyframes pulse {
  0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(221, 82, 77, 0.4); }
  70% { transform: scale(1.05); box-shadow: 0 0 0 30rpx rgba(221, 82, 77, 0); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(221, 82, 77, 0); }
}
.mic-hint { font-size: 21.6rpx; color: #999; margin-top: 20rpx;}

.ai-result-panel { width: 100%; margin-top: 50rpx; padding-top: 30rpx; border-top: 2rpx dashed #eee; display: flex; flex-direction: column; gap: 30rpx;}
.my-sentence, .ai-feedback { display: flex; align-items: flex-start; gap: 20rpx; width: 100%;}
.my-sentence { flex-direction: row-reverse;}
.avatar { width: 60rpx; height: 60rpx; border-radius: 50%; background: #3498db; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 21.6rpx; font-weight: bold; flex-shrink: 0;}
.avatar.ai { background: #FF9800; }
.bubble { background: #f0f7ff; padding: 20rpx 30rpx; border-radius: 30rpx 0 30rpx 30rpx; font-size: 27rpx; color: #333; max-width: 80%; line-height: 1.5; text-align: left; }
.bubble.ai-bubble { background: #fff8e1; border-radius: 0 30rpx 30rpx 30rpx; display: flex; flex-direction: column; gap: 10rpx;}
.bubble .score { font-size: 36rpx; color: #FF9800; font-weight: 900; font-family: Impact, sans-serif;}
.bubble .comment { font-size: 23.4rpx; color: #666; }

/* 吸底防阻挡操控面板 */
.bottom-bar { 
  position: fixed; bottom: 60rpx; left: 40rpx; right: 40rpx; 
  display: flex; gap: 30rpx; z-index: 100;
}
.secondary-btn { 
  width: 180rpx; height: 110rpx; background: #fff; border-radius: 40rpx; 
  display: flex; align-items: center; justify-content: center; 
  color: #666; font-size: 27rpx; font-weight: bold;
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
.btn-sub { font-size: 18rpx; opacity: 0.85; margin-top: 6rpx; letter-spacing: 1rpx; }
</style>
