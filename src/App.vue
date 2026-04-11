<script setup lang="ts">
/**
 * =========================================================================
 * 【丝路书韵】根组件 (Root Component & App Lifecycle)
 * =========================================================================
 * 架构职责：
 * 1. 监听和响应应用程序级别的原生生命周期 (App Launch, Show, Hide)。
 * 2. 配置针对 Android/iOS 的底层硬件功能 (如：沉浸式状态栏、防误触返回键)。
 * 3. 定义全局 CSS 变量与跨页面的动画基类，构筑全端一致的 UI/UX 底座。
 * =========================================================================
 */
import { onLaunch, onShow, onHide } from "@dcloudio/uni-app";

/**
 * 生命周期：应用启动
 * 执行一次性的环境准备工作与原生拦截器的挂载。
 */
onLaunch(() => {
  console.log("[App Lifecycle] 应用启动 - App Launch");
  
  // #ifdef APP-PLUS
  // Android/iOS 特有特性配置：
  // 1. 状态栏字体配色翻转，使其在浅色背景下保持清晰可见
  plus.navigator.setStatusBarStyle('dark');
  
  // 2. 硬件返回键劫持逻辑 (防误触保护)
  let backButtonPress = 0;
  plus.key.addEventListener('backbutton', () => {
    const pages = getCurrentPages();
    const currentPage = pages[pages.length - 1];
    
    // 如果当前处于系统的最顶层入口页，开启“双击退出”保护
    if (currentPage.route === 'pages/index/index') {
      backButtonPress++;
      if (backButtonPress < 2) {
        uni.showToast({ title: '再按一次退出应用', icon: 'none' });
        // 2秒内未产生第二次点击，则重置计数器
        setTimeout(() => { backButtonPress = 0; }, 2000);
      } else {
        plus.runtime.quit(); // 释放应用
      }
    } else {
      // 位于子页面时，执行标准的单步回退动作
      uni.navigateBack();
    }
  }, false);
  // #endif
});

/**
 * 生命周期：应用从后台切入前台
 */
onShow(() => {
  console.log("[App Lifecycle] 应用唤醒 - App Show");
});

/**
 * 生命周期：应用切入后台
 */
onHide(() => {
  console.log("[App Lifecycle] 应用挂起 - App Hide");
});
</script>

<style>
/* ========================================================= */
/* 全局 CSS 样式基石 (Global Base Styles) */
/* ========================================================= */

/* 1. 页面级视口重置与字体堆栈定义 */
page {
  background-color: #fcf8f2; /* 丝路文化特有的护眼浅纸纹色调 */
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
  
  /* 针对现代异形屏 (刘海、水滴) 的顶部状态栏高度补齐 */
  padding-top: var(--status-bar-height);
  /* 针对全面屏底部手势横条的安全区高度补齐 */
  padding-bottom: env(safe-area-inset-bottom);
  
  /* 性能优化：在移动端切断滚动链，防止橡皮筋效应引发的页面穿透 */
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-y: none;
}

/* 2. 组件级复用：标准白色圆角拟物卡片 */
.card-base {
  background-color: #ffffff;
  border-radius: 30rpx;
  box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.05); /* 极弱的高级感阴影 */
}

/* 3. 交互反馈：全局按钮的点按微缩缩放态 */
button:active {
  transform: scale(0.96);
  opacity: 0.9;
}

/* ========================================================= */
/* 全局动画注册表 (Global Animations) */
/* ========================================================= */

/* 优雅的上浮淡入进场动画 */
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(30rpx); }
  to { opacity: 1; transform: translateY(0); }
}

.fade-in-up {
  animation: fadeInUp 0.6s ease-out both;
}
</style>
