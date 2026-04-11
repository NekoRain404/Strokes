/**
 * =========================================================================
 * 【丝路书韵】核心状态商店 (Pinia App Store)
 * =========================================================================
 * 架构职责：
 * 1. 托管整个应用生命周期中最顶层的业务状态 (用户角色、语言环境)。
 * 2. 封装状态变更行为 (Actions)，并自动实现本地缓存 (Storage) 的持久化镜像。
 * 3. 确保跨终端应用重新启动时，核心偏好配置能够无缝恢复。
 * =========================================================================
 */
import { defineStore } from 'pinia';

export const useAppStore = defineStore('app', {
  // 定义集中式的响应式状态树
  state: () => ({
    // 角色身份：决定应用的路由走向及功能显隐 (学生/教师/家长)
    // 优先从缓存读取以支持断点恢复
    role: (uni.getStorageSync('role') as 'student' | 'teacher' | 'parent') || null,
    
    // 国际化语言包标记 (目前集成：简体中文 zh-Hans，维吾尔语 ug，哈萨克语 kk)
    locale: uni.getStorageSync('locale') || 'zh-Hans',
  }),
  
  // 变更状态的唯一规范入口
  actions: {
    /**
     * 写入并持久化当前用户的身份角色
     * @param role 终端身份标签
     */
    setRole(role: 'student' | 'teacher' | 'parent') {
      this.role = role;
      uni.setStorageSync('role', role); // 同步写盘，保障重启状态不丢失
    },
    
    /**
     * 切换应用的系统语言并执行持久化存储
     * @param locale 语言包键名
     */
    setLocale(locale: string) {
      this.locale = locale;
      uni.setStorageSync('locale', locale); // 同步写盘
    },
  },
});
