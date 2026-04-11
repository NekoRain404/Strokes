/**
 * =========================================================================
 * 【丝路书韵】架构服务层 - AI 能力聚合中台 (AI Service)
 * =========================================================================
 */
// #ifdef H5
import Tesseract from 'tesseract.js';
// #endif

export const AIService = {
  /**
   * 图像文字识别 (OCR)
   */
  async recognizeImage(imagePath: string): Promise<string> {
    // #ifdef H5
    try {
      // Tesseract 在首次运行时会强制请求 CDN 下载中文训练模型 (chi_sim.traineddata)
      // 如果设备处于离线状态，此方法会永远挂起或抛出底层网络错误，导致页面假死。
      // 因此必须为其引入 8 秒绝对熔断保护机制！
      const ocrTask = async () => {
        const worker = await Tesseract.createWorker('chi_sim');
        const { data: { text } } = await worker.recognize(imagePath);
        await worker.terminate(); 
        return text.replace(/[\s\n\r\t!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/g, '');
      };

      const timeoutTask = new Promise<string>((_, reject) => {
        setTimeout(() => reject(new Error('网络连接超时，无法加载 AI 模型，请恢复网络后重试。')), 8000);
      });

      // 竞速执行：只要 8 秒拿不到结果，立刻抛出断网异常
      return await Promise.race([ocrTask(), timeoutTask]);
    } catch (e: any) {
      console.error('[AIService OCR Error]', e);
      throw new Error(e.message || 'OCR 引擎初始化失败');
    }
    // #endif

    // #ifndef H5
    throw new Error('APP/小程序端请接入云端或原生 OCR SDK');
    // #endif
  },

  /**
   * 语音识别听写 (STT)
   * 封装 Web Speech Recognition API
   */
  startVoiceRecognition(onResult: (text: string) => void, onError: (err: any) => void, onEnd: () => void): any {
    // #ifdef H5
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      onError(new Error('当前浏览器环境不支持语音引擎'));
      return null;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'zh-CN';
    recognition.interimResults = false;
    
    recognition.onresult = (event: any) => onResult(event.results[0][0].transcript);
    recognition.onerror = (err: any) => onError(err);
    recognition.onend = () => onEnd();
    
    recognition.start();
    return recognition;
    // #endif

    // #ifndef H5
    onError(new Error('小程序/App 端需接入微信同声传译插件'));
    return null;
    // #endif
  },

  /**
   * 文字转语音播报 (TTS)
   * 封装 Speech Synthesis API
   */
  playTTS(text: string): void {
    // #ifdef H5
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // 切断之前的播放队列
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'zh-CN';
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
      return;
    }
    // #endif
    
    // #ifndef H5
    uni.showToast({ title: '小程序/APP请加载网络发音包', icon: 'none' });
    // #endif
  },

  /**
   * 强制终止并释放资源
   */
  stopTTS(): void {
    // #ifdef H5
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    // #endif
  }
};
