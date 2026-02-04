# Suno Demo 使用说明

## 页面访问

- **Lyria 流式生成**: `http://localhost:3001/?mode=lyria` (默认)
- **Suno Mock 演示**: `http://localhost:3001/?mode=suno`

右上角有切换按钮可以快速切换。

---

## 功能演示

### Suno Mock 模式

1. **输入音乐描述**
   - 输入框已预填示例文本
   - 可以自由修改

2. **点击 "Generate Music"**
   - 模拟 2 秒延迟（实际 Suno API 需要 30-60 秒）
   - 返回一个测试音频 URL

3. **后台自动渲染视频**
   - 生成音乐后立即开始
   - 显示实时进度条 (0-100%)
   - 分阶段显示：
     - 0-5%: 创建 Canvas
     - 5-15%: 下载音频
     - 15-25%: 解码音频
     - 25-35%: 设置音频图
     - 35-45%: 初始化可视化器
     - 45-50%: 启动录制
     - 50-95%: 播放录制中
     - 95-100%: 完成处理

4. **用户交互**
   - **Play Audio**: 立即播放音乐（不影响后台渲染）
   - **Download Audio**: 下载原始音频文件
   - **Download Video**: 等待渲染完成后可下载

---

## 关键特性

### ✅ 已实现

- [x] Mock Suno API (2秒延迟模拟)
- [x] 后台离屏视频渲染
- [x] 实时进度显示
- [x] 静音播放（用户听不到后台渲染）
- [x] 分离用户播放和后台录制
- [x] 自动清理资源
- [x] 错误处理

### 🔄 待替换

```typescript
// services/mockSunoService.ts
export const generateMusic = async (request: SunoGenerateRequest): Promise<string> => {
  // ❌ 当前: Mock 实现
  await new Promise(resolve => setTimeout(resolve, 2000));
  return 'https://test-audio.wav';
  
  // ✅ 未来: 真实 API
  const response = await fetch('/api/suno/generate', {
    method: 'POST',
    body: JSON.stringify(request)
  });
  const { taskId } = await response.json();
  // ... 轮询等待
  return audioUrl;
};
```

---

## 接入真实 Suno API

### 步骤 1: 修改 `mockSunoService.ts`

```typescript
// 取消注释并实现
export const generateMusicWithRealAPI = async (request: SunoGenerateRequest): Promise<string> => {
  const response = await fetch('/api/suno/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });
  
  const { taskId } = await response.json();
  
  // 轮询生成状态
  while (true) {
    await new Promise(r => setTimeout(r, 3000));
    const status = await checkGenerationStatus(taskId);
    
    if (status.status === 'completed' && status.audioUrl) {
      return status.audioUrl;
    } else if (status.status === 'failed') {
      throw new Error('Music generation failed');
    }
  }
};
```

### 步骤 2: 更新 `SunoMusicDemo.tsx`

```typescript
// 替换导入
import { generateMusicWithRealAPI as generateMusic } from '../services/mockSunoService';
```

### 步骤 3: 完成！

其他代码**无需修改**，包括：
- `BackgroundVideoRenderer`
- UI 组件
- 进度显示
- 下载功能

---

## 技术细节

### 后台渲染原理

```
1. 创建离屏 Canvas (1920x1080)
   ↓
2. 下载并解码音频
   ↓
3. 创建静音音频图 (gainNode.gain = 0)
   ↓
4. 初始化 AudioMotion 可视化器
   ↓
5. MediaRecorder 录制 Canvas + Audio
   ↓
6. 开始静默播放（用户听不到）
   ↓
7. 播放结束后停止录制
   ↓
8. 返回视频 Blob URL
```

### 资源管理

- 自动关闭 AudioContext
- 清理离屏 Canvas
- 释放 MediaRecorder
- 使用完后调用 `URL.revokeObjectURL()`

---

## 测试 URL

当前使用的测试音频:
```
https://www2.cs.uic.edu/~i101/SoundFiles/BabyElephantWalk60.wav
```

特点:
- 公开可访问
- 约 60 秒时长
- WAV 格式（高质量）
- 适合测试可视化效果

---

## 常见问题

### Q: 为什么视频渲染需要这么久？
A: 视频渲染时长 = 音频时长。60秒音频需要 60秒渲染，因为需要完整播放一遍来捕获可视化。

### Q: 能否加速渲染？
A: 前端无法加速（需要实时音频分析）。可以使用服务端 FFmpeg 加速渲染。

### Q: 视频格式是什么？
A: WebM (VP8/VP9 + Opus)，浏览器原生支持，文件小。

### Q: 如何修改可视化样式？
A: 修改 `BackgroundVideoRenderer.ts` 中的 AudioMotion 配置，参考 `VISUALIZER_CONFIG.md`。

---

## 下一步

1. **接入真实 Suno API**
   - 替换 mock 服务
   - 添加轮询机制
   - 处理生成失败

2. **优化用户体验**
   - 添加取消功能
   - 保存渲染历史
   - 支持多个音乐同时生成

3. **高级功能**
   - 自定义可视化样式
   - 服务端渲染选项
   - 社交分享集成

4. **性能优化**
   - Service Worker 后台渲染
   - IndexedDB 缓存视频
   - WebAssembly 加速
