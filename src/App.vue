<script setup lang="ts">
import { onLaunch, onShow, onHide } from "@dcloudio/uni-app";

onLaunch(() => {
  console.log("App Launch");
  
  // #ifdef APP-PLUS
  // Android 沉浸式状态栏美化
  plus.navigator.setStatusBarStyle('dark');
  
  // 物理返回键监听 (仅在角色选择首页生效)
  let backButtonPress = 0;
  plus.key.addEventListener('backbutton', () => {
    const pages = getCurrentPages();
    const currentPage = pages[pages.length - 1];
    
    if (currentPage.route === 'pages/index/index') {
      backButtonPress++;
      if (backButtonPress < 2) {
        uni.showToast({ title: '再按一次退出应用', icon: 'none' });
        setTimeout(() => { backButtonPress = 0; }, 2000);
      } else {
        plus.runtime.quit();
      }
    } else {
      uni.navigateBack();
    }
  }, false);
  // #endif
});

onShow(() => {
  console.log("App Show");
});

onHide(() => {
  console.log("App Hide");
});
</script>

<style>
/* 全局基础样式 */
page {
  background-color: #fcf8f2;
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
  /* 适配刘海屏 */
  padding-top: var(--status-bar-height);
  /* 适配底部安全区 */
  padding-bottom: env(safe-area-inset-bottom);
  /* 优化 Android 滚动 */
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-y: none;
}

.card-base {
  background-color: #ffffff;
  border-radius: 30rpx;
  box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.05);
}

button:active {
  transform: scale(0.96);
  opacity: 0.9;
}

@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(30rpx); }
  to { opacity: 1; transform: translateY(0); }
}

.fade-in-up {
  animation: fadeInUp 0.6s ease-out both;
}
</style>
