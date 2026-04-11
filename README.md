<div align="center">
  <img src="src/static/logo.png" width="120" alt="logo" />
  <h1>Strokes | 丝路书韵</h1>
  <p><b>新疆小学汉字书写数字化教学平台 (V2.0 生产版)</b></p>
  <p>一款基于 UniApp + Vue 3 打造的全端、多语言、智能 AI 驱动的汉字书法教学引擎。</p>

  <p>
    <a href="https://v3.vuejs.org/"><img src="https://img.shields.io/badge/Vue.js-3.x-4FC08D?logo=vue.js&logoColor=white" alt="Vue"></a>
    <a href="https://uniapp.dcloud.net.cn/"><img src="https://img.shields.io/badge/UniApp-Multi--Platform-2b9939?logo=wechat&logoColor=white" alt="UniApp"></a>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-Ready-3178C6?logo=typescript&logoColor=white" alt="TypeScript"></a>
    <a href="https://tesseract.projectnaptha.com/"><img src="https://img.shields.io/badge/Tesseract-OCR-blue?logo=tesseract" alt="OCR"></a>
  </p>
</div>

---

## 📖 项目简介
针对少数民族地区汉语书写教学资源分布不均、家长辅导存在语言壁垒等痛点，**《丝路书韵》** 采用大前端架构与纯前端边缘算力，打造了一个完全摆脱重度后端依赖的“查字、学字、写字、测字、统字”全场景数字化闭环体系。

无论是学生端的沉浸式闯关练字，教师端的一键式学情雷达与课件下发，还是家长端基于汉/维/哈三语互译的 AI 智能周报，均可在一套代码基底上，**完美兼容微信小程序、Android App、iOS App 以及 H5 网页**。

## ✨ 核心特性 (V2.0 全面进化)

### 🎨 渲染层：真·宣纸级物理画笔引擎
*   **贝塞尔曲线仿真 (Quadratic Bezier Smoothing)**：通过对屏幕高频触控坐标（`touchmove/mousemove`）采样并运用二阶贝塞尔插值计算，彻底消除像素锯齿。
*   **动力学笔锋算法 (Brush Dynamics)**：通过实时测算两点间的物理距离与时间差，反推瞬时速度（`v = s / t`）。**写得快笔画细（飘逸），写得慢笔画粗（顿挫）**，完美还原真实毛笔的书法质感。
*   **跨端高保真画板 (Retina Ready)**：动态嗅探设备物理像素比 (`dpr`) 注入 Canvas 2D 矩阵，并在小程序端原生捕获触点坐标，绝对根除坐标漂移和高分屏模糊现象。

### 🧠 算法层：教育级防作弊与评价体系
*   **双向距离定锚 (Bipartite Alignment)**：智能识别“倒插笔”、“反向写”等极其隐蔽的恶性笔顺错误。
*   **向量相似度分析 (Cosine Vector)**：计算用户笔迹与标准中线的余弦夹角与中点偏移距，杜绝学生“头尾画圈”钻空子的作弊行为。
*   **毫秒级反馈**：依托纯前端的离线 `EvaluateEngine` 算出 0~100 分，并提供具体的靶向病理诊断词条。

### 🌐 资源层：端云一体化路由中台 (`ResourceService`)
*   面对庞大的 9500+ 个汉字（约 25MB）的高精度 SVG 动画矢量库：
    *   在 **H5 网页端**：直接直读本地 JSON 文件，实现 0 毫秒的闪电加载和全脱机运行。
    *   在 **小程序/App 端**：启动智能拦截，自动将其重定向至 `JsDelivr` 全球高速 CDN 动态下发单字模型，将最终发行包体积暴力**压缩至不到 2MB**，完美突破小程序审核死线。

### 🤖 AI 服务层：无缝外设接管与离线模型 (`AIService`)
*   **本地大模型图片识字 (OCR)**：原生调用相册或相机，拉起基于 WebAssembly 的 `tesseract.js`，纯前端进行文字提取。自带 8 秒物理超时熔断阀，防止弱网环境白屏。
*   **智能语音听写与造句 (STT / TTS)**：无缝融合 `Web Speech API`。无论是小学生的标准发音还是方言口音，都能瞬间听写并进入教学闭环；同时提供全局支持三语环境的字词合成朗读。
*   **百万级离线智能词库**：集成 `cnchar` 离线大词典引擎。针对 9500 个汉字的任意一字，能在一毫秒内交叉比对并提取出**最常用的 2 个两字词 + 2 个四字成语**，以及最权威的《新华字典》释义。

### 🔒 架构层：极其坚固的防御体系
*   **XSS 跨站脚本拦截墙**：在富文本渲染引擎中封死实体转义，防止任何通过语音或拍照输入的恶意代码劫持攻击。
*   **内存泄露强力斩杀 (Garbage Collection)**：在 Vue 的 `onUnmounted` 钩子中，强制剥离 V8 引擎底层指针，终结 SPA 单页应用频繁跳转导致的“僵尸递归动画”和 WebGL 内存溢出闪退。
*   **全局错误边界 (Error Boundary)**：捕获全局未知异常并抛出优雅提示，确保应用永不白屏。
*   **异步存储沙箱 (Storage Sandbox)**：采用具备 2000 条滑动窗口防雪崩机制的 `Promise` 存储队列，并隔离 `UserId`，彻底消灭同步读写造成的 UI 卡顿和多账号数据污染。

## 💻 详细技术栈 (Technology Stack)

本项目采用目前大前端领域最先进、最高效的开发组合，确保代码在各端的性能表现与扩展能力：

### 核心框架与构建
*   **[Vue 3 (Composition API)](https://vuejs.org/)**：采用 `<script setup>` 语法糖，提供极致的组件复用能力与逻辑组织。
*   **[UniApp (基于 Vite)](https://uniapp.dcloud.net.cn/)**：跨端框架底座，一套代码同时编译为 H5、微信小程序、App (Android/iOS)。
*   **[Vite](https://vitejs.dev/)**：下一代前端构建工具，提供毫秒级的冷启动和 HMR 热更新体验。
*   **[TypeScript](https://www.typescriptlang.org/)**：全项目强类型覆盖，确保接口规范、防范运行时属性错误。

### 状态管理与国际化
*   **[Pinia](https://pinia.vuejs.org/)**：Vue 官方推荐的新一代状态管线，完美替代 Vuex，天然支持 TS 类型推断。
*   **[Vue-i18n](https://kazupon.github.io/vue-i18n/)**：国际化基建，支持 简体中文、维吾尔文 (ug)、哈萨克文 (kk) 的动态热切换与本地持久化。

### AI 智能与算法引擎
*   **[Tesseract.js](https://tesseract.projectnaptha.com/)**：纯前端基于 WebAssembly 编译的 OCR 光学字符识别引擎，支持完全离线环境下的手写笔迹提取。
*   **Web Speech API**：浏览器原生的 STT（语音听写）与 TTS（语音合成）接口，实现零配置的 AI 语音造句交互。
*   **[Hanzi-Writer](https://hanziwriter.org/)** (数据内核)：基于其开源的 9575 个汉字的高精度 SVG 轨迹、分段中线 (Medians) 提供底层向量数据。

### 高级词典与数据中台
*   **[cnchar](https://github.com/theajack/cnchar)**：极客级中文处理引擎。结合 `cnchar-words`、`cnchar-idiom`、`cnchar-explain` 插件，在纯离线端实现 O(1) 复杂度的高阶组词、成语接龙及新华字典释义查询。
*   **[pinyin-pro](https://github.com/zh-ch/pinyin-pro)**：专业级拼音转换库。开启 `multiple: true` 矩阵模式，支持所有生僻字及多音字的无声调秒搜。

### 物理绘图与性能控制
*   **Canvas 2D API**：用于 `StrokePlayer` (动画重放) 与 `TianGridCanvas` (触摸手写)。通过监听设备 `devicePixelRatio` 实现 Retina 高分屏防模糊适配。
*   **Promise / Async-Await 熔断器**：自研 `StorageService` 与 `AIService`，结合 `Promise.race` 实现微秒级垃圾回收 (GC) 与断网超时降级 (Circuit Breaker)。

---

### 🎓 1. 学生端 (沉浸式闭环)
*   **极速引擎**：内置 O(1) 复杂度的防抖拼音缓存池 (`pinyinCache`)，在低端设备上输入字母亦能实现 60FPS 顺滑的多音字秒搜。
*   **学习闭环**：丝路闯关游戏 -> AI造句获积分 -> TianGridCanvas 真实测评 -> 高分生成专属作品海报炫耀。
*   **练字档案**：倒序展示的垂直时光轴，醒目的红绿分数节点。点开失败记录即可“跃迁”至虫洞重新攻克。

### 👨‍🏫 2. 教师端 (数据降维与自动化)
*   **班级学情雷达**：利用 `stats.ts` 中台将杂乱数据降维，瞬间呈现红绿双色标签预警名单（如：王浩宇 ↓12% 需关注）。
*   **自动化教案 PPT**：彻底告别备课。后台抽取当日错得最多的 Top 3 汉字，一键合成 16:9 横屏可交互、自动播放书写纠错动画的高级多媒体课件。
*   **资源中台**：布置任务、下载配套字帖、批阅统计一应俱全。

### 👪 3. 家长端 (打破语言辅导壁垒)
*   **全局三语切换**：全系统支持 简体中文 / ئ‍ۇيغۇرچە (维吾尔语) / Қазақша (哈萨克语) 一键热切换。
*   **双语错题本**：AI 找出的病理错误将同步显示双语对照文本，扫除牧区家庭辅导障碍。
*   **高奢级周报生成**：一键生成由 AI 汇总的积分、排名与柱状图相结合的图表化学情报表。

---

## 🛠️ 本地开发与多端编译

本项目基于现代化的 Vite 引擎与 UniApp 底层。确保您的本地 Node 版本 >= 16。

```bash
# 1. 安装核心依赖与周边插件字典
npm install

# 2. 启动 H5 (网页开发版)
npm run dev:h5

# 3. 编译发布为 微信小程序 生产版本
npm run build:mp-weixin

# 4. 编译发布为 H5 静态资源
npm run build:h5
```
> 小程序打包完成后，可通过微信开发者工具导入项目根目录下的 `dist/build/mp-weixin` 文件夹进行真机预览。

## 📜 许可证 (License)
MIT © 2026 Strokes Digital Education Project. All rights reserved. | 丝路书韵

**《丝路书韵》—— 新疆小学汉字书写数字化教学平台**

[![Platform](https://img.shields.io/badge/Platform-UniApp-green.svg)](https://uniapp.dcloud.net.cn/)
[![Vue](https://img.shields.io/badge/Vue-3.x-brightgreen.svg)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-orange.svg)](LICENSE)

## 🌟 项目简介

`Strokes (丝路书韵)` 是一款专为新疆地区小学汉字书写教学设计的数字化平台。项目采用 UniApp + Vue3 + TypeScript 开发，通过“三端一体（学生、教师、家长）”的架构，实现了汉字书写的“查、学、写、测、纠、记、统”全流程闭环。

针对新疆多语言教学环境，平台深度集成了**汉、维、哈三语实时切换**，并开发了高性能的离线评分与笔顺演示引擎，旨在提升偏远地区汉字书写教学的质量与效率。

> **Strokes** [stroʊks]：意为“笔画、律动”，象征汉字在纸间流淌的生命力与数字化教学的精准连接。

## 🚀 核心功能

### 1. 学生端 (Student Terminal)
- **智能搜字**：支持 9500+ 常用汉字的离线搜索，模拟 AI 拍照识别 (OCR) 与语音搜字流。
- **动态教学**：自研“笔画生长”引擎，真实还原毛笔书写轨迹，支持名师视频讲评。
- **沉浸练习**：基于二阶贝塞尔曲线的平滑书写引擎，提供极致的“跟手”体验。
- **智能测评**：在 1024 标准坐标系下进行多维度数学比对，即时反馈笔画、结构错误。

### 2. 教师端 (Teacher Terminal)
- **学情仪表盘**：全班平均分、及格率、易错字排行一目了然。
- **AI 讲评助手**：基于大数据分析，自动生成今日课堂讲评重点建议。
- **作业布置系统**：自由挑选生字下发任务，支持设置练习遍数与截止日期。
- **一键 AI PPT**：自动生成用于课堂演示的讲评幻灯片，集成数据统计与动态演示。

### 3. 家长端 (Parent Terminal)
- **成长日报**：可视化展示孩子每日练习成果、进步曲线。
- **维汉双语辅导**：为牧区家庭提供维吾尔语、哈萨克语辅导卡片，消除辅导语言障碍。

## 🛠️ 技术亮点

- **高性能自研引擎**：包含 `StrokeEngine` (笔顺)、`WriteEngine` (采集)、`EvaluateEngine` (评分) 三大核心驱动。
- **极致 Android 优化**：支持物理返回键拦截、PPT 横屏强制锁定、屏幕常亮、触感反馈 (Haptic Feedback)。
- **全语境适配**：集成 `vue-i18n`，实现 UI 与业务文案的动态多语言切换。
- **全量离线能力**：内置 9575 个汉字轨迹数据库，无需网络即可完成核心教学任务。

---
*本项目由 Gemini AI 协助构建，致力于教育数字化的丝路传承。*
