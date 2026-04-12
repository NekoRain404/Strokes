/**
 * =========================================================================
 * 【丝路书韵】架构服务层 - AI 能力聚合中台 (AI Service)
 * =========================================================================
 */
// #ifdef H5
import Tesseract from 'tesseract.js';
// #endif
import { baiduOcrConfig, isBaiduOcrConfigured } from '@/config/baiduOcr';
import { baiduSpeechConfig, isBaiduSpeechConfigured } from '@/config/baiduSpeech';

let baiduOcrAccessToken = '';
let baiduOcrAccessTokenExpiresAt = 0;
let baiduSpeechAccessToken = '';
let baiduSpeechAccessTokenExpiresAt = 0;
let innerAudioPlayer: any = null;
let h5AudioPlayer: HTMLAudioElement | null = null;
let h5AudioObjectUrl = '';
let unifiedRecorderManager: UniApp.RecorderManager | null = null;

type OCRMode = 'general' | 'handwriting';
type AudioPayload = {
  base64: string;
  byteLength: number;
  format: 'wav' | 'pcm' | 'amr' | 'm4a';
  rate: 16000 | 8000;
};

const getBaiduTokenEndpoint = (): string => {
  // #ifdef H5
  return '/__baidu_ocr_token';
  // #endif

  return baiduOcrConfig.tokenEndpoint;
};

const getBaiduSpeechTokenEndpoint = (): string => {
  // #ifdef H5
  return '/__baidu_ocr_token';
  // #endif

  return baiduSpeechConfig.tokenEndpoint;
};

const getBaiduOcrEndpoint = (mode: OCRMode): string => {
  const endpoint = mode === 'handwriting' ? baiduOcrConfig.handwritingEndpoint : baiduOcrConfig.generalEndpoint;

  // #ifdef H5
  const path = endpoint.replace('https://aip.baidubce.com', '');
  return `/__baidu_ocr_api?path=${encodeURIComponent(path)}`;
  // #endif

  return endpoint;
};

const getBaiduTtsEndpoint = (): string => {
  // #ifdef H5
  return '/__baidu_tts_api';
  // #endif

  return baiduSpeechConfig.ttsEndpoint;
};

const getBaiduSttEndpoint = (): string => {
  // #ifdef H5
  return '/__baidu_stt_api';
  // #endif

  return baiduSpeechConfig.sttEndpoint;
};

const serializeRequestData = (data: UniApp.RequestOptions['data'], contentType?: string): string | undefined => {
  if (data == null) return undefined;
  if (typeof data === 'string') return data;

  if (contentType?.includes('application/x-www-form-urlencoded') && typeof data === 'object') {
    return Object.entries(data as Record<string, any>)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value ?? ''))}`)
      .join('&');
  }

  return JSON.stringify(data);
};

const request = <T>(options: UniApp.RequestOptions): Promise<T> => {
  return new Promise((resolve, reject) => {
    // #ifdef H5
    const headers = options.header || {};
    const contentType = String((headers as Record<string, any>)['content-type'] || (headers as Record<string, any>)['Content-Type'] || '');
    const method = String(options.method || 'GET').toUpperCase();
    const payload = serializeRequestData(options.data, contentType);

    fetch(String(options.url), {
      method,
      headers: headers as Record<string, string>,
      body: method === 'GET' ? undefined : payload,
    })
      .then(async (response) => {
        let data: any = null;
        try {
          data = await response.json();
        } catch (error) {
          throw new Error('响应解析失败');
        }

        if (response.ok) {
          resolve(data as T);
          return;
        }

        const message =
          data?.error_msg ||
          data?.error_description ||
          data?.errmsg ||
          `请求失败：${response.status}`;
        reject(new Error(String(message)));
      })
      .catch((error: any) => {
        reject(error instanceof Error ? error : new Error(error?.message || '浏览器网络请求失败'));
      });
    return;
    // #endif

    // #ifdef APP-PLUS
    try {
      const NativeXMLHttpRequest = plus?.net?.XMLHttpRequest;
      if (typeof plus !== 'undefined' && NativeXMLHttpRequest) {
        const xhr = new NativeXMLHttpRequest!();
        const method = String(options.method || 'GET').toUpperCase();
        const xhrMethod = method === 'POST' ? 'POST' : 'GET';
        const headers = options.header || {};
        const contentType = String((headers as Record<string, any>)['content-type'] || (headers as Record<string, any>)['Content-Type'] || '');
        const payload = serializeRequestData(options.data, contentType);

        xhr.timeout = 15000;
        xhr.onreadystatechange = function () {
          if (xhr.readyState !== 4) return;

          const statusCode = Number(xhr.status || 0);
          if (statusCode >= 200 && statusCode < 300) {
            try {
              const text = String(xhr.responseText || '');
              resolve((text ? JSON.parse(text) : {}) as T);
            } catch (error) {
              reject(new Error('响应解析失败'));
            }
            return;
          }

          try {
            const payload = xhr.responseText ? JSON.parse(xhr.responseText) : {};
            const message =
              payload?.error_msg ||
              payload?.error_description ||
              payload?.errmsg ||
              `请求失败：${statusCode || 'network'}`;
            reject(new Error(String(message)));
          } catch (error) {
            reject(new Error(`请求失败：${statusCode || 'network'}`));
          }
        };
        xhr.onerror = () => reject(new Error('App 网络请求失败，请检查当前网络或百度接口连通性'));
        xhr.ontimeout = () => reject(new Error('App 网络请求超时，请稍后重试'));
        xhr.open(xhrMethod, options.url);
        Object.entries(headers).forEach(([key, value]) => {
          if (value != null) {
            xhr.setRequestHeader(key, String(value));
          }
        });
        xhr.send(payload);
        return;
      }
    } catch (error) {
      reject(error instanceof Error ? error : new Error('App 网络层初始化失败'));
      return;
    }
    // #endif

    uni.request({
      ...options,
      success: (res) => {
        const statusCode = Number(res.statusCode || 0);
        if (statusCode >= 200 && statusCode < 300) {
          resolve(res.data as T);
          return;
        }
        const payload = res.data as any;
        const message =
          payload?.error_msg ||
          payload?.error_description ||
          payload?.errmsg ||
          `请求失败：${statusCode}`;
        reject(new Error(String(message)));
      },
      fail: (error: any) => reject(new Error(error?.errMsg || error?.message || '网络请求失败')),
    });
  });
};

const compressImageIfPossible = async (imagePath: string): Promise<string> => {
  if (typeof (uni as any).compressImage !== 'function') {
    return imagePath;
  }

  return new Promise((resolve) => {
    uni.compressImage({
      src: imagePath,
      quality: 70,
      success: (res) => resolve(res.tempFilePath || imagePath),
      fail: () => resolve(imagePath),
    });
  });
};

const base64ByteLength = (base64: string): number => {
  const normalized = String(base64 || '').replace(/\s/g, '');
  if (!normalized) return 0;
  const padding = normalized.endsWith('==') ? 2 : normalized.endsWith('=') ? 1 : 0;
  return Math.floor((normalized.length * 3) / 4) - padding;
};

const readAppFileAsBase64 = (filePath: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    // #ifdef APP-PLUS
    const rawPath = String(filePath || '').trim();
    const candidates = Array.from(
      new Set(
        [
          rawPath,
          decodeURI(rawPath),
          rawPath.startsWith('file://') ? rawPath.replace(/^file:\/\//, '') : '',
          rawPath.startsWith('/') ? `file://${rawPath}` : '',
          rawPath.startsWith('/') && plus.io?.convertAbsoluteFileSystem
            ? plus.io.convertAbsoluteFileSystem(rawPath)
            : '',
        ].filter(Boolean)
      )
    );

    const tryResolve = (index: number) => {
      const nextPath = candidates[index];
      if (!nextPath) {
        reject(new Error(`图片读取失败：无法访问本地文件 ${rawPath}`));
        return;
      }

      plus.io.resolveLocalFileSystemURL(
        nextPath,
        (entry: any) => {
          entry.file(
            (file: PlusIoFile) => {
              const reader = new plus.io.FileReader();
              reader.onloadend = () => {
                const result = String(reader.result || '');
                const base64 = result.includes(',') ? result.split(',')[1] : result;
                if (!base64) {
                  reject(new Error('图片读取失败：Base64 内容为空'));
                  return;
                }
                resolve(base64);
              };
              reader.onerror = () => reject(new Error('图片读取失败：文件转码失败'));
              reader.readAsDataURL(file);
            },
            () => tryResolve(index + 1)
          );
        },
        () => tryResolve(index + 1)
      );
    };

    tryResolve(0);
    // #endif

    // #ifndef APP-PLUS
    reject(new Error('当前环境不支持读取本地 App 文件'));
    // #endif
  });
};

const readMiniProgramFileAsBase64 = (filePath: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    // #ifdef MP-WEIXIN
    const fs = (globalThis as any).wx.getFileSystemManager();
    fs.readFile({
      filePath,
      encoding: 'base64',
      success: (res: any) => resolve(String(res.data || '')),
      fail: (error: any) => reject(new Error(error?.errMsg || '小程序文件读取失败')),
    });
    return;
    // #endif

    // #ifndef MP-WEIXIN
    reject(new Error('当前小程序平台未接入本地文件读取'));
    // #endif
  });
};

const readH5FileAsBase64 = async (filePath: string): Promise<string> => {
  const response = await fetch(filePath);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('图片读取失败'));
    reader.readAsDataURL(blob);
  });
};

const readImageAsBase64 = async (filePath: string): Promise<string> => {
  const normalizedPath = await compressImageIfPossible(filePath);

  // #ifdef APP-PLUS
  return readAppFileAsBase64(normalizedPath);
  // #endif

  // #ifdef H5
  return readH5FileAsBase64(normalizedPath);
  // #endif

  // #ifdef MP-WEIXIN
  return readMiniProgramFileAsBase64(normalizedPath);
  // #endif

  // #ifndef H5
  // #ifndef APP-PLUS
  // #ifndef MP-WEIXIN
  throw new Error('当前平台暂不支持图片转码');
  // #endif
  // #endif
  // #endif
};

const ensureBaiduAccessToken = async (): Promise<string> => {
  if (!isBaiduOcrConfigured()) {
    throw new Error('请先在 src/config/baiduOcr.ts 中填写百度 OCR 的 API Key 和 Secret Key');
  }

  if (baiduOcrAccessToken && Date.now() < baiduOcrAccessTokenExpiresAt) {
    return baiduOcrAccessToken;
  }

  const tokenUrl = `${getBaiduTokenEndpoint()}?grant_type=client_credentials&client_id=${encodeURIComponent(baiduOcrConfig.apiKey)}&client_secret=${encodeURIComponent(baiduOcrConfig.secretKey)}`;
  const tokenResponse = await request<{ access_token?: string; expires_in?: number; error_description?: string }>({
    url: tokenUrl,
    method: 'GET',
  });

  if (!tokenResponse.access_token) {
    throw new Error(tokenResponse.error_description || '百度 OCR access_token 获取失败');
  }

  baiduOcrAccessToken = tokenResponse.access_token;
  baiduOcrAccessTokenExpiresAt = Date.now() + Math.max((Number(tokenResponse.expires_in) || 0) - 300, 60) * 1000;
  return baiduOcrAccessToken;
};

const ensureBaiduSpeechAccessToken = async (): Promise<string> => {
  if (!isBaiduSpeechConfigured()) {
    throw new Error('请先在 src/config/baiduSpeech.ts 中填写百度语音的 AppID、API Key 和 Secret Key');
  }

  if (baiduSpeechAccessToken && Date.now() < baiduSpeechAccessTokenExpiresAt) {
    return baiduSpeechAccessToken;
  }

  const tokenUrl = `${getBaiduSpeechTokenEndpoint()}?grant_type=client_credentials&client_id=${encodeURIComponent(baiduSpeechConfig.apiKey)}&client_secret=${encodeURIComponent(baiduSpeechConfig.secretKey)}`;
  const tokenResponse = await request<{ access_token?: string; expires_in?: number; error_description?: string }>({
    url: tokenUrl,
    method: 'GET',
  });

  if (!tokenResponse.access_token) {
    throw new Error(tokenResponse.error_description || '百度语音 access_token 获取失败');
  }

  baiduSpeechAccessToken = tokenResponse.access_token;
  baiduSpeechAccessTokenExpiresAt = Date.now() + Math.max((Number(tokenResponse.expires_in) || 0) - 300, 60) * 1000;
  return baiduSpeechAccessToken;
};

const requestBaiduOcr = async (base64Image: string, mode: OCRMode): Promise<string> => {
  const accessToken = await ensureBaiduAccessToken();
  const endpoint = getBaiduOcrEndpoint(mode);
  let requestHeaders: Record<string, string> = {
    'content-type': 'application/x-www-form-urlencoded',
  };
  // #ifdef H5
  requestHeaders = {
    'content-type': 'application/json',
  };
  // #endif
  const response = await request<{ words_result?: Array<{ words?: string }>; error_msg?: string }>({
    url: `${endpoint}${endpoint.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(accessToken)}`,
    method: 'POST',
    header: requestHeaders,
    data: {
      image: base64Image,
      detect_direction: 'false',
      paragraph: 'false',
      probability: 'false',
    },
  });

  if (response.error_msg) {
    throw new Error(`百度 OCR 识别失败：${response.error_msg}`);
  }

  return Array.isArray(response.words_result)
    ? response.words_result.map((item) => String(item?.words || '').trim()).filter(Boolean).join('\n')
    : '';
};

const buildBaiduTtsUrl = async (text: string): Promise<string> => {
  const accessToken = await ensureBaiduSpeechAccessToken();
  const endpoint = getBaiduTtsEndpoint();
  const params = new URLSearchParams({
    tex: text,
    tok: accessToken,
    cuid: 'strokes-app',
    ctp: '1',
    lan: 'zh',
    spd: '5',
    pit: '5',
    vol: '9',
    per: '0',
    aue: '3',
  });
  return `${endpoint}?${params.toString()}`;
};

const normalizeBaiduSpeechError = (message: string): string => {
  const normalized = String(message || '').trim();
  if (!normalized) return '百度语音服务调用失败';
  if (normalized.includes('No permission to access data') || normalized.includes('err_subcode') || normalized.includes('502')) {
    return '当前百度应用未开通语音能力，请在百度 AI 控制台为该应用开通语音合成/语音识别权限';
  }
  return normalized;
};

const requestBaiduStt = async (audio: AudioPayload): Promise<string> => {
  const accessToken = await ensureBaiduSpeechAccessToken();
  const response = await request<{ err_no?: number; err_msg?: string; result?: string[] }>({
    url: getBaiduSttEndpoint(),
    method: 'POST',
    header: {
      'content-type': 'application/json',
    },
    data: {
      format: audio.format,
      rate: audio.rate,
      dev_pid: 1537,
      channel: 1,
      cuid: 'strokes-app',
      token: accessToken,
      len: audio.byteLength,
      speech: audio.base64,
    },
  });

  if (Number(response.err_no || 0) !== 0) {
    throw new Error(response.err_msg || `百度语音识别失败：${response.err_no}`);
  }

  return Array.isArray(response.result)
    ? response.result.map((item) => String(item || '').trim()).filter(Boolean).join('')
    : '';
};

const mergeFloat32Chunks = (chunks: Float32Array[]): Float32Array => {
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const merged = new Float32Array(totalLength);
  let offset = 0;
  chunks.forEach((chunk) => {
    merged.set(chunk, offset);
    offset += chunk.length;
  });
  return merged;
};

const downsampleBuffer = (buffer: Float32Array, inputRate: number, outputRate: number): Float32Array => {
  if (inputRate === outputRate) return buffer;
  const ratio = inputRate / outputRate;
  const newLength = Math.round(buffer.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;

  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i += 1) {
      accum += buffer[i];
      count += 1;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult += 1;
    offsetBuffer = nextOffsetBuffer;
  }

  return result;
};

const encodeWav = (samples: Float32Array, sampleRate: number): ArrayBuffer => {
  const bytesPerSample = 2;
  const blockAlign = bytesPerSample;
  const buffer = new ArrayBuffer(44 + samples.length * bytesPerSample);
  const view = new DataView(buffer);

  const writeString = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * bytesPerSample, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, samples.length * bytesPerSample, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const value = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, value < 0 ? value * 0x8000 : value * 0x7fff, true);
    offset += 2;
  }

  return buffer;
};

const arrayBufferToBase64 = async (buffer: ArrayBuffer): Promise<string> => {
  // #ifdef H5
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
  // #endif

  // #ifndef H5
  return new Promise((resolve, reject) => {
    try {
      const blob = new Blob([buffer], { type: 'audio/wav' });
      const reader = new plus.io.FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || '');
        resolve(result.includes(',') ? result.split(',')[1] : result);
      };
      reader.onerror = () => reject(new Error('音频转码失败'));
      reader.readAsDataURL(blob as any);
    } catch (error) {
      reject(error);
    }
  });
  // #endif
};

const recordAudioOnH5 = (onResult: (text: string) => void, onError: (err: any) => void, onEnd: () => void) => {
  let mediaStream: MediaStream | null = null;
  let audioContext: AudioContext | null = null;
  let processor: ScriptProcessorNode | null = null;
  let sourceNode: MediaStreamAudioSourceNode | null = null;
  const chunks: Float32Array[] = [];
  let stopped = false;
  let autoStopTimer: ReturnType<typeof setTimeout> | null = null;

  const finish = async () => {
    if (stopped) return;
    stopped = true;

    if (autoStopTimer) {
      clearTimeout(autoStopTimer);
      autoStopTimer = null;
    }

    try {
      processor?.disconnect();
      sourceNode?.disconnect();
      mediaStream?.getTracks().forEach((track) => track.stop());
      await audioContext?.close();
    } catch {}

    try {
      const merged = mergeFloat32Chunks(chunks);
      const downsampled = downsampleBuffer(merged, audioContext?.sampleRate || 44100, 16000);
      const wavBuffer = encodeWav(downsampled, 16000);
      const base64 = await arrayBufferToBase64(wavBuffer);
      const text = await requestBaiduStt({
        base64,
        byteLength: wavBuffer.byteLength,
        format: 'wav',
        rate: 16000,
      });
      onResult(text);
    } catch (error) {
      onError(error);
    } finally {
      onEnd();
    }
  };

  navigator.mediaDevices
    .getUserMedia({ audio: true })
    .then((stream) => {
      mediaStream = stream;
      const Context = (window.AudioContext || (window as any).webkitAudioContext);
      audioContext = new Context();
      sourceNode = audioContext.createMediaStreamSource(stream);
      processor = audioContext.createScriptProcessor(4096, 1, 1);
      processor.onaudioprocess = (event) => {
        chunks.push(new Float32Array(event.inputBuffer.getChannelData(0)));
      };
      sourceNode.connect(processor);
      processor.connect(audioContext.destination);
      autoStopTimer = setTimeout(() => {
        finish();
      }, 6000);
    })
    .catch((error) => {
      onError(error instanceof Error ? error : new Error('浏览器录音权限获取失败'));
      onEnd();
    });

  return {
    stop: finish,
  };
};

const readAudioPayloadFromLocalFile = async (filePath: string): Promise<AudioPayload> => {
  // #ifdef APP-PLUS
  const appBase64 = await readAppFileAsBase64(filePath);
  return {
    base64: appBase64,
    byteLength: base64ByteLength(appBase64),
    format: 'wav',
    rate: 16000,
  };
  // #endif

  // #ifdef MP-WEIXIN
  const mpBase64 = await readMiniProgramFileAsBase64(filePath);
  return {
    base64: mpBase64,
    byteLength: base64ByteLength(mpBase64),
    format: 'wav',
    rate: 16000,
  };
  // #endif

  throw new Error('当前平台暂不支持本地音频读取');
};

const recordAudioOnUni = (onResult: (text: string) => void, onError: (err: any) => void, onEnd: () => void) => {
  if (!unifiedRecorderManager) {
    unifiedRecorderManager = uni.getRecorderManager();
  }

  const recorder = unifiedRecorderManager;
  let stopped = false;

  recorder.onStop(async (res: any) => {
    if (stopped) return;
    stopped = true;
    try {
      const payload = await readAudioPayloadFromLocalFile(String(res?.tempFilePath || ''));
      const text = await requestBaiduStt(payload);
      onResult(text);
    } catch (error) {
      onError(error);
    } finally {
      onEnd();
    }
  });

  recorder.onError((error: any) => {
    if (stopped) return;
    stopped = true;
    onError(error instanceof Error ? error : new Error(error?.errMsg || '录音失败'));
    onEnd();
  });

  recorder.start({
    duration: 6000,
    sampleRate: 16000,
    format: 'wav',
  });

  return {
    stop() {
      if (!stopped) {
        recorder.stop();
      }
    },
  };
};

const playBaiduTtsOnH5 = async (text: string): Promise<void> => {
  const url = await buildBaiduTtsUrl(text);
  const response = await fetch(url);
  const contentType = response.headers.get('content-type') || '';

  if (!response.ok) {
    throw new Error(`TTS 请求失败：${response.status}`);
  }

  if (!contentType.startsWith('audio/')) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(normalizeBaiduSpeechError(payload?.err_msg || payload?.error_msg || '百度 TTS 返回了非音频内容'));
  }

  const blob = await response.blob();
  if (h5AudioPlayer) {
    h5AudioPlayer.pause();
  }
  if (h5AudioObjectUrl) {
    URL.revokeObjectURL(h5AudioObjectUrl);
  }
  h5AudioObjectUrl = URL.createObjectURL(blob);
  h5AudioPlayer = new Audio(h5AudioObjectUrl);
  await h5AudioPlayer.play();
};

const tryReadDownloadedFileText = async (filePath: string): Promise<string | null> => {
  // #ifdef APP-PLUS
  return new Promise((resolve) => {
    plus.io.resolveLocalFileSystemURL(
      filePath,
      (entry: any) => {
        entry.file(
          (file: PlusIoFile) => {
            const reader = new plus.io.FileReader();
            reader.onloadend = () => resolve(String(reader.result || ''));
            reader.onerror = () => resolve(null);
            reader.readAsText(file, 'utf-8');
          },
          () => resolve(null)
        );
      },
      () => resolve(null)
    );
  });
  // #endif

  // #ifdef MP-WEIXIN
  return new Promise((resolve) => {
    const fs = (globalThis as any).wx.getFileSystemManager();
    fs.readFile({
      filePath,
      encoding: 'utf8',
      success: (res: any) => resolve(String(res.data || '')),
      fail: () => resolve(null),
    });
  });
  // #endif

  return null;
};

const assertDownloadedTtsFileIsAudio = async (filePath: string) => {
  const text = await tryReadDownloadedFileText(filePath);
  const trimmed = String(text || '').trim();
  if (!trimmed.startsWith('{')) return;

  try {
    const payload = JSON.parse(trimmed);
    if (payload?.err_msg || payload?.error_msg) {
      throw new Error(normalizeBaiduSpeechError(payload.err_msg || payload.error_msg));
    }
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
  }
};

const playBaiduTtsOnUni = async (text: string): Promise<void> => {
  const url = await buildBaiduTtsUrl(text);
  const downloadResult = await new Promise<UniApp.DownloadSuccessData>((resolve, reject) => {
    uni.downloadFile({
      url,
      success: (res) => {
        if (Number(res.statusCode || 0) === 200 && res.tempFilePath) {
          resolve(res);
          return;
        }
        reject(new Error(`TTS 下载失败：${res.statusCode || 'network'}`));
      },
      fail: (error: any) => reject(new Error(error?.errMsg || error?.message || 'TTS 下载失败')),
    });
  });
  await assertDownloadedTtsFileIsAudio(downloadResult.tempFilePath);

  if (!innerAudioPlayer) {
    innerAudioPlayer = uni.createInnerAudioContext();
  }

  innerAudioPlayer.stop?.();
  innerAudioPlayer.src = downloadResult.tempFilePath;
  innerAudioPlayer.autoplay = true;
  innerAudioPlayer.play();
};

const requestAndroidPermission = (permission: string): Promise<boolean> => {
  return new Promise((resolve) => {
    // #ifdef APP-PLUS
    if (typeof plus === 'undefined' || plus.os?.name !== 'Android' || !plus.android?.requestPermissions) {
      resolve(true);
      return;
    }
    plus.android.requestPermissions(
      [permission],
      (result: any) => {
        const deniedAlways = Array.isArray(result?.deniedAlways) ? result.deniedAlways : [];
        const deniedPresent = Array.isArray(result?.deniedPresent) ? result.deniedPresent : [];
        resolve(deniedAlways.length === 0 && deniedPresent.length === 0);
      },
      () => resolve(false)
    );
    // #endif

    // #ifndef APP-PLUS
    resolve(true);
    // #endif
  });
};

export const AIService = {
  /**
   * 图像文字识别 (OCR)
   */
  async recognizeImage(imagePath: string, mode: OCRMode = 'general'): Promise<string> {
    if (isBaiduOcrConfigured()) {
      const base64Image = await readImageAsBase64(imagePath);
      const recognized = await requestBaiduOcr(base64Image, mode);
      if (recognized.trim()) {
        return recognized;
      }
      throw new Error('OCR 未识别到有效文字');
    }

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

    // #ifdef APP-PLUS
    throw new Error('请先在 src/config/baiduOcr.ts 中填写百度 OCR 的 API Key 和 Secret Key');
    // #endif

    // #ifndef APP-PLUS
    throw new Error('当前平台暂不支持 OCR');
    // #endif
  },

  /**
   * 语音识别听写 (STT)
   * 封装 Web Speech Recognition API
   */
  startVoiceRecognition(onResult: (text: string) => void, onError: (err: any) => void, onEnd: () => void): any {
    // #ifdef H5
    return recordAudioOnH5(onResult, onError, onEnd);
    // #endif

    // #ifdef APP-PLUS
    let delegate: any = null;
    let stopRequestedBeforeReady = false;
    requestAndroidPermission('android.permission.RECORD_AUDIO').then((granted) => {
      if (!granted) {
        onError(new Error('麦克风权限未开启，请到系统设置中允许录音权限'));
        onEnd();
        return;
      }
      delegate = recordAudioOnUni(onResult, onError, onEnd);
      if (stopRequestedBeforeReady) {
        delegate.stop?.();
      }
    });
    return {
      stop() {
        if (delegate) {
          delegate.stop?.();
          return;
        }
        stopRequestedBeforeReady = true;
      },
    };
    // #endif

    return recordAudioOnUni(onResult, onError, onEnd);
  },

  /**
   * 文字转语音播报 (TTS)
   * 封装 Speech Synthesis API
   */
  playTTS(text: string): void {
    if (!text) return;
    if (!isBaiduSpeechConfigured()) {
      uni.showToast({ title: '请先配置百度语音 Key', icon: 'none' });
      return;
    }

    // #ifdef H5
    playBaiduTtsOnH5(text).catch((error) => {
      console.error('[AIService TTS Error]', error);
      uni.showToast({ title: error?.message || '百度 TTS 播放失败', icon: 'none' });
    });
    return;
    // #endif

    playBaiduTtsOnUni(text).catch((error) => {
      console.error('[AIService TTS Error]', error);
      uni.showToast({ title: error?.message || '百度 TTS 播放失败', icon: 'none' });
    });
  },

  /**
   * 强制终止并释放资源
   */
  stopTTS(): void {
    // #ifdef H5
    if (h5AudioPlayer) {
      h5AudioPlayer.pause();
      h5AudioPlayer.currentTime = 0;
    }
    if (h5AudioObjectUrl) {
      URL.revokeObjectURL(h5AudioObjectUrl);
      h5AudioObjectUrl = '';
    }
    // #endif

    if (innerAudioPlayer) {
      innerAudioPlayer.stop?.();
    }
  }
};
