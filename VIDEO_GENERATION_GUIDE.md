# Suno Music Generator - Video Generation & Audio Visualization Guide

此文档详细记录了音乐生成器应用中，后台视频生成、音频可视化及录制功能的技术实现细节和关键问题的解决方案。

## 🏗️ 架构概览

为了实现优质的用户体验，我们将音乐播放、界面交互与视频生成解耦：

*   **UI层 (`SunoMusicDemo.tsx`)**: 处理用户交互、状态显示（生成进度、下载按钮）。
*   **播放层 (`MusicPlayer.tsx`)**: 位于底部的独立播放器，负责**有声**播放，用户可控制。
*   **渲染层 (`BackgroundRenderer.ts`)**: 负责在后台静默生成可视化视频。
*   **录制层 (`VideoRecorder.ts`)**: 负责将 Canvas 动画和音频流录制为 WebM 视频。

---

## 🔧 核心技术实现

### 1. 静默录制 (解决重复播放)

我们必须确保后台渲染视频时，用户不会听到额外的声音（避免与 `MusicPlayer` 产生“重音”）。

**音频路由设计**:
```mermaid
graph LR
    A[解码的 AudioBuffer] --> B[BufferSource]
    B --> C[AnalyserNode]
    C --> D[MediaStreamDestination]
    D --> E[VideoRecorder]
    
    style B fill:#f9f,stroke:#333
    style D fill:#bbf,stroke:#333
    style E fill:#bfb,stroke:#333
    
    subgraph "❌ 绝对不连接"
    F[AudioContext.destination] 
    end
    
    B -.-> F
```

*   **关键点**: `source` 和 `analyser` 节点**绝不连接**到 `audioContext.destination`（扬声器）。
*   **AudioMotion 配置**: 设置 `connectSpeakers: false`，防止库内部自动连接扬声器。

### 2. 后台渲染保活 (解决视频无画面/0KB)

浏览器通常会暂停不可见页面或元素的 `requestAnimationFrame` 循环，导致录制失败。

**解决方案**: "可见性欺骗"
我们将渲染容器挂载到 DOM，但使其对用户“不可见”，同时对浏览器“可见”。

```typescript
this.container = document.createElement('div');
this.container.style.position = 'fixed';
this.container.style.left = '0';
this.container.style.top = '0';
this.container.style.zIndex = '-9999'; // 最底层
this.container.style.opacity = '0.01'; // ⚠️ 关键：不能为 0，必须微弱可见
this.container.style.pointerEvents = 'none'; // 不阻挡交互
document.body.appendChild(this.container);
```

*   **为什么不用 `opacity: 0`?**: Chrome 等浏览器对于完全透明的元素也会进行渲染优化（停止绘制）。0.01 是既看不见又能触发渲染的临界值。
*   **为什么不用 `left: -9999px`?**: 移出视口的元素同样会被停止渲染。

### 3. AudioMotion 集成 (解决 Canvas 捕获问题)

**容器模式**:
不要手动创建 `<canvas>` 传给 `AudioMotionAnalyzer`。相反，创建一个 `<div>` 容器，让库自己管理内部的 Canvas。

```typescript
// ✅ 正确做法
this.container = document.createElement('div');
this.visualizer = new AudioMotionAnalyzer(this.container, options);

// 🎥 捕获流时，直接访问库内部的 canvas
const stream = this.visualizer.canvas.captureStream(30);
```

### 4. 视频完整性 (解决 0KB 截断)

在 `VideoRecorder.stopRecording()` 中，必须确保所有数据块都已写入。

*   **强制刷新**: 调用 `mediaRecorder.requestData()`。
*   **事件监听**: 使用 Promise 等待 `onstop` 事件触发后再 resolve，而不是直接 `stop()` 后立即返回。

---

## 🎨 可视化风格配置

目前在 `utils/backgroundRenderer.ts` 中使用了 Prism 风格配置：

```javascript
{
  mode: 10,             // 1/10 倍频程模式
  gradient: 'prism',    // 🌈 彩虹棱镜渐变
  reflexRatio: 0.5,     // 倒影高度比例
  bgAlpha: 1,           // 💡 必须设为 1，确保视频背景不透明
  overlay: true,        // 叠加模式
  showScaleX: false,    // 隐藏坐标轴
  showScaleY: false
}
```

## ⚠️ 维护注意事项

1.  **AudioContext 状态**: 现代浏览器要求用户交互后才能 Resume AudioContext。我们在后台启动时会检查 `if (state === 'suspended') await ctx.resume();`。
2.  **资源清理**: `cleanup()` 方法必须移除 DOM 容器、断开可视化器连接并关闭 AudioContext，防止内存泄漏。
3.  **浏览器兼容性**: `Canvas.captureStream()` 在不同浏览器支持度不同，目前主要在 Chrome/Edge 上表现最佳。FireFox 支持但实现细节略有差异。

## 🛠️ 常见问题排查

| 现象 | 可能原因 | 检查点 |
|------|----------|--------|
| **有声音但无画面** | Canvas 渲染循环停止 | 检查 `opacity` 是否太低(0) 或移出了视口 |
| **视频 0KB** | 录制过早停止或无数据流 | 检查是否调用了 `requestData()`，检查 `stream` 是否活跃 |
| **声音重叠 (回声)** | 音频路由泄露 | 检查 `connectSpeakers` 是否为 false，确认未连接 `destination` |
| **画面黑屏** | 背景透明 | 检查 `bgAlpha` 是否为 1，以及是否有设置 `backgroundColor` |
