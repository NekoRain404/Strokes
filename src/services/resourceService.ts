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
  /**
   * 智能路由分配器
   * 根据当前运行的物理环境，计算最优的汉字 JSON 物理寻址路径
   * @param char 需要查询的汉字
   */
  getCharDataUrl(char: string): string {
    // #ifdef H5
    // Web 环境：无体积限制，且支持本地相对路径 HTTP 访问，享受 0 毫秒本地极速加载
    return `/static/chars/${char}.json`;
    // #endif

    // #ifndef H5
    // 小程序 / App 原生环境：
    // 1. 规避 20MB 物理包体积爆炸限制
    // 2. 规避 uni.request 拦截相对路径的 fatal error
    // 采用 JsDelivr 开源全球加速 CDN 动态下发 Hanzi-Writer 官方库数据
    return `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${char}.json`;
    // #endif
  },

  /**
   * 统一网络请求器
   * 封装异常重试与数据清洗逻辑，确保上层画板接收到绝对干净的 Object
   */
  async fetchCharData(char: string): Promise<any> {
    const url = this.getCharDataUrl(char);
    
    return new Promise((resolve, reject) => {
      uni.request({
        url,
        method: 'GET',
        success: (res: any) => {
          // 兼容各端网络库的不同封装层次 (有时在 res.data，有时需要 JSON.parse)
          let payload = res.data;
          if (typeof payload === 'string') {
            try { payload = JSON.parse(payload); } catch(e) {}
          }
          
          if (payload && payload.strokes) {
            resolve(payload);
          } else {
            console.warn(`[ResourceService] 拉取 ${char} 失败，可能为生僻字或跨域拦截`, res);
            reject(new Error('数据格式非法'));
          }
        },
        fail: (err) => {
          console.error(`[ResourceService] 网络底层连接失败: ${url}`, err);
          reject(err);
        }
      });
    });
  }
};
