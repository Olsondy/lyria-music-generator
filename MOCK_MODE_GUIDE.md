# Mock Mode 使用指南

## 🎯 为什么需要 Mock模式？

- ✅ **节省 API 费用** - 调试时不消耗真实 API 配额
- ✅ **更快的开发** - 立即返回响应，无需等待真实生成
- ✅ **可重复测试** - 使用相同的测试数据
- ✅ **离线开发** - 无需网络连接

---

## 🔧 如何切换模式？

### 启用 Mock 模式

编辑 `.env.local`：
```env
VITE_USE_MOCK_SUNO=true
```

### 使用真实 API

编辑 `.env.local`：
```env
VITE_USE_MOCK_SUNO=false
```

**重要**: 修改后需要重启开发服务器（Ctrl+C，然后 `pnpm dev`）

---

## 📊 Mock 数据结构

### 1. 查看当前 Mock 数据

文件位置: `services/mockSunoData.ts`

```typescript
export const mockGenerateResponse = {
  "code": 200,
  "msg": "success",
  "data": {
    "taskId": 99999999
  }
};

export const mockStatusResponses = {
  pending: { ... },
  processing_25: { ... },
  processing_50: { ... },
  processing_75: { ... },
  completed: { ... }
};
```

### 2. 替换为真实API响应

如果你有真实的 API 响应数据，直接替换：

```typescript
// 步骤1: 复制真实的生成响应
export const mockGenerateResponse = {
  // 粘贴你的真实 API 响应
  "code": 200,
  "msg": "success",
  "data": {
    "taskId": 63708808  // 真实的 taskId
  }
};

// 步骤2: 复制真实的状态响应
export const mockStatusResponses = {
  completed: {
    "code": 200,
    "msg": "success",
    "data": {
      "taskId": 63708808,
      "status": "completed",
      "audioUrl": "https://cdn.suno.ai/xxx.mp3"  // 真实的音频URL
    }
  }
};
```

---

## 🧪 Mock 模式工作流程

### 模拟轮询序列

Mock 模式会模拟完整的轮询过程：

1. **第 1 次轮询** - 返回 `pending` (进度 0%)
2. **第 2 次轮询** - 返回 `processing` (进度 25%)
3. **第 3 次轮询** - 返回 `processing` (进度 50%)
4. **第 4 次轮询** - 返回 `processing` (进度 75%)
5. **第 5 次轮询** - 返回 `completed` (进度 100% + audioUrl)

每次轮询间隔 **2 秒**（比真实 API 的 3 秒更快）

### 总时间

- Mock 模式: 约 **10 秒**完成
- 真实 API: 约 **30-60 秒**完成

---

## 📝 控制台日志

### Mock 模式日志

启用 Mock 后，所有日志都带 `[Mock]` 前缀：

```
🔧 Mock Mode Enabled - No API calls will be made
🎵 [Mock] Generating music with prompt: xxx
📦 [Mock] API Response: { ... }
⏳ [Mock] Waiting for generation to complete, taskId: 99999999
🔍 [Mock] Checking status for taskId: 99999999
📊 [Mock] Status Response: { status: "pending", progress: 0 }
...
✅ [Mock] Generation completed: https://xxx/audio.wav
```

### 真实 API 日志

真实模式日志不带前缀：

```
✅ Real Suno API
🎵 Generating music with prompt: xxx
📦 Full API Response: { ... }
⏳ Waiting for generation to complete, taskId: 63708808
...
```

---

## 🎵 默认测试音频

Mock 模式使用公开的测试音频：

```
https://www2.cs.uic.edu/~i101/SoundFiles/BabyElephantWalk60.wav
```

特点:
- 时长: 约 60 秒
- 格式: WAV
- 大小: 约 600KB
- 公开可访问

你可以在 `mockSunoData.ts` 中替换为你自己的音频 URL。

---

## 🔄 在两种模式间切换

### 开发时

1. 使用 **Mock 模式** 快速测试 UI 和流程
2. 确认没问题后，切换到**真实 API** 验证

### 部署时

确保 `.env.production` 或生产环境变量中：
```env
VITE_USE_MOCK_SUNO=false
```

---

## ⚙️ 自定义 Mock 行为

### 修改轮询次数

在 `sunoServiceWithMock.ts` 中：

```typescript
// 更快完成（2 次轮询）
if (mockPollCount === 1) {
  mockResponse = mockStatusResponses.processing_50;
} else {
  mockResponse = mockStatusResponses.completed;
}

// 更慢完成（7 次轮询）
if (mockPollCount === 1) {
  mockResponse = mockStatusResponses.pending;
} else if (mockPollCount < 7) {
  mockResponse = mockStatusResponses.processing_50;
} else {
  mockResponse = mockStatusResponses.completed;
}
```

### 模拟失败场景

```typescript
// 在第 3 次轮询时失败
if (mockPollCount === 3) {
  mockResponse = mockStatusResponses.failed;
}
```

### 修改延迟时间

```typescript
// 在 generateMusicMock 中
await new Promise(resolve => setTimeout(resolve, 2000)); // 改为 2 秒

// 在 pollTaskStatusMock 中
await new Promise(resolve => setTimeout(resolve, 5000)); // 改为 5 秒
```

---

## 📋 快速测试清单

使用 Mock 模式测试以下场景：

- [ ] 生成成功 → 音频显示 → 开始渲染视频
- [ ] 播放音频功能
- [ ] 下载音频功能
- [ ] 视频渲染进度显示
- [ ] 视频渲染完成 → 下载按钮出现
- [ ] 下载视频功能
- [ ] UI 响应式布局
- [ ] 错误处理

全部通过后，切换到真实 API 进行最终验证。

---

## 🚀 实战建议

1. **大部分时间用 Mock** - 开发 UI、调试逻辑
2. **偶尔用真实 API** - 验证字段映射、测试实际响应
3. **部署前关闭 Mock** - 确保生产环境使用真实 API

这样可以节省大量 API 费用！💰
