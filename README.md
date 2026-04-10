# Strokes | 丝路书韵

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
