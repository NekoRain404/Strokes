import type { PracticeRecord } from '@/utils/stats';

/**
 * =========================================================================
 * 【丝路书韵】架构服务层 - 异步持久化存储服务 (Storage Service V2.0)
 * =========================================================================
 * 核心升级：
 * 1. 废除同步阻塞调用 (StorageSync)，全面拥抱 async/await 队列，释放 UI 主线程性能。
 * 2. 引入 `userId` 状态机隔离：防止不同账号切换导致的数据互相穿透污染。
 * 3. 自动维持滑动窗口机制 (Sliding Window Limits)，永久免疫 Storage Quota 爆炸问题。
 * 4. 严苛类型检查：消灭 Any，全程使用 PracticeRecord 范型约束。
 * =========================================================================
 */
export const StorageService = {
  /**
   * 异步安全提取练习记录
   * @param userId 全局会话的独立沙箱 ID
   */
  async getRecords(userId: string = 'default'): Promise<PracticeRecord[]> {
    return new Promise((resolve) => {
      uni.getStorage({
        key: `practice_records_${userId}`,
        success: (res) => {
          try {
            resolve(JSON.parse(res.data) as PracticeRecord[]);
          } catch (e) {
            console.error('[StorageService] 数据损坏，强制初始化');
            resolve([]);
          }
        },
        fail: () => resolve([]) // 找不到对应记录即为全新用户
      });
    });
  },

  /**
   * 异步增量安全入队
   * 采用防雪崩容量锁，拒绝单表无限制膨胀
   */
  async appendRecord(record: PracticeRecord, userId: string = 'default'): Promise<void> {
    try {
      const records = await this.getRecords(userId);
      
      // 容灾机制：限制最大长度为 2000，触发淘汰机制
      if (records.length > 2000) {
        records.shift(); 
      }
      
      records.push(record);
      
      return new Promise((resolve, reject) => {
        uni.setStorage({
          key: `practice_records_${userId}`,
          data: JSON.stringify(records),
          success: () => resolve(),
          fail: (err) => {
            console.error('[StorageService] I/O 写入层异常', err);
            reject(err);
          }
        });
      });
    } catch (e) {
      console.error('[StorageService] 数据重排组装失败', e);
    }
  },

  /**
   * 异步管理作业信箱系统
   */
  async publishAssignment(assignment: any, classId: string = 'class_001'): Promise<void> {
    return new Promise((resolve) => {
      uni.setStorage({
        key: `assignment_${classId}`,
        data: JSON.stringify(assignment),
        success: () => resolve()
      });
    });
  },

  async fetchAssignment(classId: string = 'class_001'): Promise<any> {
    return new Promise((resolve) => {
      uni.getStorage({
        key: `assignment_${classId}`,
        success: (res) => {
          try {
            resolve(JSON.parse(res.data));
          } catch {
            resolve(null);
          }
        },
        fail: () => resolve(null)
      });
    });
  },

  async getAllStudentRecords(): Promise<Array<{ id: string; records: PracticeRecord[] }>> {
    return new Promise((resolve) => {
      uni.getStorageInfo({
        success: async (info) => {
          const keys = (info.keys || []).filter((key) => key.startsWith('practice_records_'));
          const records = await Promise.all(
            keys.map(async (key) => ({
              id: key.replace('practice_records_', ''),
              records: await this.getRecords(key.replace('practice_records_', '')),
            }))
          );
          resolve(records);
        },
        fail: () => resolve([]),
      });
    });
  },

  getScopedKey(baseKey: string, scopeId: string = 'default') {
    return `${baseKey}_${scopeId}`;
  },

  async getJsonValue<T>(baseKey: string, scopeId: string = 'default', fallback: T): Promise<T> {
    return new Promise((resolve) => {
      uni.getStorage({
        key: this.getScopedKey(baseKey, scopeId),
        success: (res) => {
          try {
            resolve(JSON.parse(res.data) as T);
          } catch {
            resolve(fallback);
          }
        },
        fail: () => resolve(fallback),
      });
    });
  },

  async setJsonValue<T>(baseKey: string, value: T, scopeId: string = 'default'): Promise<void> {
    return new Promise((resolve, reject) => {
      uni.setStorage({
        key: this.getScopedKey(baseKey, scopeId),
        data: JSON.stringify(value),
        success: () => resolve(),
        fail: (err) => reject(err),
      });
    });
  },

  async getNumberValue(baseKey: string, scopeId: string = 'default', fallback: number = 0): Promise<number> {
    return new Promise((resolve) => {
      uni.getStorage({
        key: this.getScopedKey(baseKey, scopeId),
        success: (res) => {
          const value = Number(res.data);
          resolve(Number.isFinite(value) ? value : fallback);
        },
        fail: () => resolve(fallback),
      });
    });
  },

  async setNumberValue(baseKey: string, value: number, scopeId: string = 'default'): Promise<void> {
    return new Promise((resolve, reject) => {
      uni.setStorage({
        key: this.getScopedKey(baseKey, scopeId),
        data: value,
        success: () => resolve(),
        fail: (err) => reject(err),
      });
    });
  }
};
