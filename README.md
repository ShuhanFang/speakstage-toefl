# SpeakStage

手机优先的新版托福口语训练产品。核心闭环是：能力诊断、每日专项训练、反馈后重录、延迟复练、阶段测评和晋级。

## 当前版本

- 响应式手机网页和 PWA 基础配置
- 题库按官方授权真题、官方公开样题和原创仿真题分类
- 浏览器播放英文题目并录音
- 演示版即时反馈与重录流程
- 五阶段成长路线和周进步报告
- 每日题目自动轮换、提前解锁新题和旧题复练进度
- Supabase 数据库、匿名登录与录音存储接口
- 微信等内置浏览器通过 Supabase Edge Function 调用阿里云百炼语音识别
- GitHub Pages 自动构建和部署工作流

> 当前评分为产品交互演示，不是 ETS 官方评分。仓库只包含原创仿真题。

## 本地运行

```bash
npm install
cp .env.example .env.local
npm run dev
```

不配置 Supabase 时，网站以演示模式运行，训练记录保存在浏览器 `localStorage`。

## 连接 Supabase

1. 创建 Supabase 项目。
2. 在 SQL Editor 执行 `supabase/migrations/202612020001_initial.sql`。
3. 在 Authentication 中启用 Anonymous Sign-Ins。
4. 将项目 URL 和 public anon key 写入 `.env.local`。
5. 不要把 service role key 放在网页或 GitHub 仓库中。

### 部署语音转写函数

1. 在阿里云百炼创建中国（北京）地域的 API Key，并获取对应的 Workspace ID。
2. 在 Supabase 项目的 Edge Functions Secrets 中添加：
   - `DASHSCOPE_API_KEY`
   - `DASHSCOPE_WORKSPACE_ID`
3. 部署 `supabase/functions/transcribe-audio`。
4. 网页会使用匿名 Supabase 会话调用函数；函数内部也会再次校验当前用户会话。

阿里云 API Key 只能保存在 Supabase Secrets 中，不要添加到 `.env.local`、GitHub Pages 或前端构建变量。标准答案不会作为识别提示词发送，避免转写结果被答案污染。

## GitHub Pages

1. 将代码推送到 GitHub，默认分支使用 `main`。
2. 在仓库 Settings → Pages 中选择 GitHub Actions。
3. 在 Settings → Secrets and variables → Actions 中添加：
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. 推送到 `main` 后，工作流会自动构建并部署网页。

GitHub Pages 负责托管前端；Supabase 负责用户、题库、训练记录和录音。后续的真实语音评分应部署为服务端函数，不能把模型密钥放进前端。

## 内容来源规则

- `official_licensed`：具备书面授权的官方真题
- `official_public`：ETS 公开材料，必须记录链接和许可范围
- `simulated`：原创仿真题

未核实来源和授权的内容不得标记为官方真题。
