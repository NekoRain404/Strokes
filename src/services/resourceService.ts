/**
 * =========================================================================
 * 【丝路书韵】架构服务层 - 端云一体化资源路由中台 (Resource Service)
 * =========================================================================
 * 架构职责：
 * 1. 彻底解决微信小程序 2MB 打包体积红线问题，剥离 9500+ 个巨型本地 JSON。
 * 2. 解决 App/小程序端 uni.request 无法直接请求本地相对路径的底层 Bug。
 * 3. 采用智能环境嗅探：H5 走本地极速直读，移动端走公共高速 CDN 动态下发。
 * =========================================================================
 */

export const ResourceService = {
  _memoryCache: new Map<string, any>(),
  _cacheIndexKey: 'char_data_cache_lru_index',
  _cachePrefix: 'char_data_cache_',
  _offlinePackMetaKey: 'char_data_offline_pack_meta',
  _cacheSchemaVersion: 5,

  getCoreChars(): string[] {
    return ['一', '二', '三', '人', '口', '日', '月', '水', '火', '土', '木', '金', '天', '地', '你', '我', '他', '永', '学', '写', '字'];
  },

  isCoreChar(char: string): boolean {
    return this.getCoreChars().includes(char);
  },

  getCacheLimit(): number {
    const configured = Number(uni.getStorageSync('char_data_cache_limit'));
    if (Number.isFinite(configured) && configured > 20) {
      return Math.floor(configured);
    }
    return 300;
  },

  getCacheStorageKey(char: string): string {
    return `${this._cachePrefix}${char}`;
  },

  normalizeChar(char: string): string {
    return String(char || '').trim();
  },

  getCacheIndex(): string[] {
    const raw = uni.getStorageSync(this._cacheIndexKey);
    if (Array.isArray(raw)) {
      return raw.filter((item) => typeof item === 'string');
    }
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((item) => typeof item === 'string');
        }
      } catch (e) {}
    }
    return [];
  },

  setCacheIndex(index: string[]) {
    uni.setStorageSync(this._cacheIndexKey, index);
  },

  touchCacheIndex(char: string) {
    const index = this.getCacheIndex().filter((item) => item !== char);
    index.unshift(char);

    const limit = this.getCacheLimit();
    if (index.length > limit) {
      const removed = index.splice(limit);
      removed.forEach((key) => {
        uni.removeStorageSync(this.getCacheStorageKey(key));
        this._memoryCache.delete(key);
      });
    }

    this.setCacheIndex(index);
  },

  readCache(char: string): any | null {
    if (this._memoryCache.has(char)) {
      const payload = this._memoryCache.get(char);
      if (payload?._cacheSchemaVersion === this._cacheSchemaVersion) {
        this.touchCacheIndex(char);
        return payload;
      }
      this._memoryCache.delete(char);
    }

    const raw = uni.getStorageSync(this.getCacheStorageKey(char));
    if (!raw) return null;

    let payload: any = raw;
    if (typeof raw === 'string') {
      try {
        payload = JSON.parse(raw);
      } catch (e) {
        payload = null;
      }
    }

    if (payload && payload.strokes && payload._cacheSchemaVersion === this._cacheSchemaVersion) {
      this._memoryCache.set(char, payload);
      this.touchCacheIndex(char);
      return payload;
    }

    uni.removeStorageSync(this.getCacheStorageKey(char));

    return null;
  },

  writeCache(char: string, payload: any) {
    if (!payload || !payload.strokes) return;
    const nextPayload = {
      ...payload,
      _cacheSchemaVersion: this._cacheSchemaVersion,
    };
    this._memoryCache.set(char, nextPayload);
    uni.setStorageSync(this.getCacheStorageKey(char), JSON.stringify(nextPayload));
    this.touchCacheIndex(char);
  },

  clearCache() {
    const index = this.getCacheIndex();
    index.forEach((char) => {
      uni.removeStorageSync(this.getCacheStorageKey(char));
    });
    uni.removeStorageSync(this._cacheIndexKey);
    uni.removeStorageSync(this._offlinePackMetaKey);
    this._memoryCache.clear();
  },

  getCacheSummary(): { count: number; limit: number; chars: string[] } {
    const chars = this.getCacheIndex();
    return {
      count: chars.length,
      limit: this.getCacheLimit(),
      chars,
    };
  },

  getOfflinePackMeta(): { label: string; total: number; failed: number; updatedAt: number } | null {
    const raw = uni.getStorageSync(this._offlinePackMetaKey);
    if (!raw) return null;
    if (typeof raw === 'object') {
      return raw as { label: string; total: number; failed: number; updatedAt: number };
    }
    if (typeof raw === 'string') {
      try {
        return JSON.parse(raw);
      } catch (e) {
        return null;
      }
    }
    return null;
  },

  setOfflinePackMeta(meta: { label: string; total: number; failed: number; updatedAt: number }) {
    uni.setStorageSync(this._offlinePackMetaKey, JSON.stringify(meta));
  },

  async prewarmCoreChars(limit: number = 8) {
    const targets = this.getCoreChars().slice(0, Math.max(1, limit));
    for (const char of targets) {
      if (this.readCache(char)) continue;
      try {
        await this.fetchCharData(char);
      } catch (e) {
        // 预热失败不阻断主流程
      }
    }
  },

  getLocalCharDataUrl(char: string): string {
    // #ifdef H5
    return `/src/static/chars/${char}.json?v=${this._cacheSchemaVersion}`;
    // #endif

    // #ifndef H5
    return `/static/chars/${char}.json?v=${this._cacheSchemaVersion}`;
    // #endif
  },

  getCdnCharDataUrl(char: string): string {
    return `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${char}.json`;
  },

  /**
   * 资源加载策略：
   * - hybrid: 自动双路兜底（默认）
   * - local-only: 仅本地
   * - cdn-only: 仅 CDN
   */
  getStrategy(): 'hybrid' | 'local-only' | 'cdn-only' {
    const value = uni.getStorageSync('resource_strategy');
    if (value === 'local-only' || value === 'cdn-only' || value === 'hybrid') {
      return value;
    }
    return 'hybrid';
  },

  setStrategy(strategy: 'hybrid' | 'local-only' | 'cdn-only') {
    uni.setStorageSync('resource_strategy', strategy);
  },

  /**
   * 根据策略和平台生成候选加载地址（按优先级排序）
   * @param char 需要查询的汉字
   */
  getCandidateUrls(char: string): string[] {
    const normalizedChar = this.normalizeChar(char);
    const strategy = this.getStrategy();
    const localUrl = this.getLocalCharDataUrl(normalizedChar);
    const cdnUrl = this.getCdnCharDataUrl(normalizedChar);

    if (strategy === 'local-only') return [localUrl];
    if (strategy === 'cdn-only') return [cdnUrl];

    // 核心演示字优先本地，保障断网演示稳定
    if (this.isCoreChar(normalizedChar)) {
      return [localUrl, cdnUrl];
    }

    // #ifdef H5
    return [localUrl, cdnUrl];
    // #endif

    // #ifdef APP-PLUS
    return [localUrl, cdnUrl];
    // #endif

    // #ifndef H5
    return [cdnUrl, localUrl];
    // #endif
  },

  isLocalStaticUrl(url: string): boolean {
    return typeof url === 'string' && url.startsWith('/static/chars/');
  },

  async readAppLocalCharData(url: string): Promise<any> {
    return new Promise((resolve, reject) => {
      // #ifdef APP-PLUS
      const cleanUrl = String(url || '').split('?')[0];
      const localPath = cleanUrl.startsWith('/') ? `_www${cleanUrl}` : `_www/${cleanUrl}`;
      plus.io.resolveLocalFileSystemURL(
        localPath,
        (entry: any) => {
          entry.file(
            (file: PlusIoFile) => {
              const reader = new plus.io.FileReader();
              reader.onloadend = () => {
                try {
                  const payload = JSON.parse(String(reader.result || ''));
                  if (payload && payload.strokes) {
                    resolve(payload);
                    return;
                  }
                  reject(new Error('本地字库数据格式非法'));
                } catch (error) {
                  reject(new Error('本地字库 JSON 解析失败'));
                }
              };
              reader.onerror = () => reject(new Error('本地字库读取失败'));
              reader.readAsText(file, 'utf-8');
            },
            () => reject(new Error('本地字库文件不存在'))
          );
        },
        () => reject(new Error('本地字库路径解析失败'))
      );
      // #endif

      // #ifndef APP-PLUS
      reject(new Error('当前平台不支持 App 本地字库读取'));
      // #endif
    });
  },

  requestCharData(url: string): Promise<any> {
    return new Promise((resolve, reject) => {
      uni.request({
        url,
        method: 'GET',
        success: (res: any) => {
          let payload = res.data;
          if (typeof payload === 'string') {
            try {
              payload = JSON.parse(payload);
            } catch (e) {}
          }

          if (payload && payload.strokes) {
            resolve(payload);
            return;
          }

          reject(new Error('数据格式非法'));
        },
        fail: (err) => reject(err),
      });
    });
  },

  decodeArrayBufferToText(buffer: ArrayBuffer): string {
    if (!buffer) return '';
    try {
      if (typeof TextDecoder !== 'undefined') {
        return new TextDecoder('utf-8').decode(buffer);
      }
    } catch (e) {}

    const bytes = new Uint8Array(buffer);
    let result = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.subarray(i, i + chunkSize);
      result += String.fromCharCode.apply(null, Array.from(chunk));
    }
    try {
      return decodeURIComponent(escape(result));
    } catch (e) {
      return result;
    }
  },

  isArrayBufferLike(value: any): value is ArrayBuffer {
    if (!value) return false;
    if (typeof ArrayBuffer !== 'undefined' && value instanceof ArrayBuffer) {
      return true;
    }
    return Object.prototype.toString.call(value) === '[object ArrayBuffer]';
  },

  requestCharDataAsArrayBuffer(url: string): Promise<any> {
    return new Promise((resolve, reject) => {
      uni.request({
        url,
        method: 'GET',
        responseType: 'arraybuffer',
        success: (res: any) => {
          const buffer = res.data as ArrayBuffer;
          if (!this.isArrayBufferLike(buffer)) {
            reject(new Error('ArrayBuffer 响应非法'));
            return;
          }

          const text = this.decodeArrayBufferToText(buffer);
          if (!text) {
            reject(new Error('ArrayBuffer 解析失败'));
            return;
          }

          try {
            const payload = JSON.parse(text);
            if (payload && payload.strokes) {
              resolve(payload);
              return;
            }
            reject(new Error('数据格式非法'));
          } catch (e) {
            reject(new Error('JSON 解析失败'));
          }
        },
        fail: (err) => reject(err),
      });
    });
  },

  /**
   * 统一请求器：按策略尝试多个候选地址，直到命中为止
   */
  async fetchCharData(char: string): Promise<any> {
    const normalizedChar = this.normalizeChar(char);
    if (!normalizedChar) {
      throw new Error('[ResourceService] 汉字参数为空');
    }

    const cached = this.readCache(normalizedChar);
    if (cached) {
      return cached;
    }

    const candidates = this.getCandidateUrls(normalizedChar);
    const tried = new Set<string>();
    const errors: string[] = [];

    for (const url of candidates) {
      if (tried.has(url)) continue;
      tried.add(url);
      try {
        let payload: any;
        // #ifdef APP-PLUS
        if (this.isLocalStaticUrl(url)) {
          payload = await this.readAppLocalCharData(url);
        } else {
          payload = await this.requestCharData(url);
        }
        // #endif

        // #ifndef APP-PLUS
        payload = await this.requestCharData(url);
        // #endif
        this.writeCache(normalizedChar, payload);
        return payload;
      } catch (e: any) {
        errors.push(`${url} => ${e?.message || 'unknown error'}`);
      }
    }

    // 网络链路全部失败时，再次尝试缓存（应对运行中网络抖动）
    const fallbackCache = this.readCache(normalizedChar);
    if (fallbackCache) {
      return fallbackCache;
    }

    throw new Error(`[ResourceService] 无法加载汉字数据: ${normalizedChar}\n${errors.join('\n')}`);
  },

  /**
   * 使用 ArrayBuffer 通道下载并缓存单字数据
   */
  async fetchCharDataByArrayBuffer(char: string): Promise<any> {
    const normalizedChar = this.normalizeChar(char);
    if (!normalizedChar) {
      throw new Error('[ResourceService] 汉字参数为空');
    }

    const cached = this.readCache(normalizedChar);
    if (cached) return cached;

    const candidates = this.getCandidateUrls(normalizedChar);
    const tried = new Set<string>();
    const errors: string[] = [];

    for (const url of candidates) {
      if (tried.has(url)) continue;
      tried.add(url);
      try {
        let payload: any;
        // #ifdef APP-PLUS
        if (this.isLocalStaticUrl(url)) {
          payload = await this.readAppLocalCharData(url);
        } else {
          payload = await this.requestCharDataAsArrayBuffer(url);
        }
        // #endif

        // #ifndef APP-PLUS
        payload = await this.requestCharDataAsArrayBuffer(url);
        // #endif
        this.writeCache(normalizedChar, payload);
        return payload;
      } catch (e: any) {
        errors.push(`${url} => ${e?.message || 'unknown error'}`);
      }
    }

    // ArrayBuffer 失败时退回普通 JSON 通道，保证可用性
    try {
      return await this.fetchCharData(normalizedChar);
    } catch (e: any) {
      errors.push(`fallback(json) => ${e?.message || 'unknown error'}`);
    }

    throw new Error(`[ResourceService] ArrayBuffer 下发失败: ${normalizedChar}\n${errors.join('\n')}`);
  },

  /**
   * 批量下载常用字到本地缓存，优先走 ArrayBuffer 通道
   */
  async predownloadCharsAsArrayBuffer(
    chars: string[],
    onProgress?: (ctx: { total: number; completed: number; char: string; failed: number }) => void
  ): Promise<{ total: number; completed: number; failed: number }> {
    const uniqueChars = Array.from(new Set(chars.map((item) => this.normalizeChar(item)).filter((item) => item.length > 0)));
    let completed = 0;
    let failed = 0;

    for (const char of uniqueChars) {
      try {
        await this.fetchCharDataByArrayBuffer(char);
      } catch (e) {
        failed += 1;
      } finally {
        completed += 1;
        onProgress?.({ total: uniqueChars.length, completed, char, failed });
      }
    }

    return { total: uniqueChars.length, completed, failed };
  },

  markOfflinePackDownloaded(label: string, total: number, failed: number) {
    this.setOfflinePackMeta({
      label,
      total,
      failed,
      updatedAt: Date.now(),
    });
  }
};
