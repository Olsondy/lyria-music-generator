# 音视频处理指南

> 本文档提取自项目核心代码，用于开发新功能时直接参考。

---

## 1. 概述

项目使用 Web Audio API 处理实时音频流，并结合 MediaRecorder 实现视频录制导出。

| 模块 | 核心文件 | 功能 |
|------|---------|------|
| 音频解码 | `utils/audioUtils.ts` | Base64解码、PCM转换、WAV导出 |
| 音频可视化 | `components/AudioVisualizer.tsx` | audiomotion-analyzer 集成 |
| 视频录制 | `utils/videoRecorder.ts` | Canvas + Audio 合成 WebM |
| 特效处理 | `App.tsx` | Reverb/Echo 效果链 |

---

## 2. Web Audio 节点链路

### 2.1 完整音频图 (App.tsx:232-264)

```
AudioBufferSource
      ↓
  ┌───┴───┐
  ↓       ↓
dryNode  wetNode
  ↓       ↓
  │   Convolver (Reverb)
  │       或
  │   Delay + Feedback (Echo)
  └───┬───┘
      ↓
 masterGain
      ↓
   analyser
      ↓
  destination
```

### 2.2 Best Practice: 初始化音频上下文

```typescript
// App.tsx:232-264
const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
  sampleRate: 48000  // Lyria 输出采样率
});

// Master Gain
masterGainNodeRef.current = audioContext.createGain();

// Analyser（用于可视化）
const analyser = audioContext.createAnalyser();
analyser.fftSize = 256;
masterGainNodeRef.current.connect(analyser);
analyser.connect(audioContext.destination);

// Dry/Wet 混合节点
dryNodeRef.current = audioContext.createGain();
wetNodeRef.current = audioContext.createGain();
dryNodeRef.current.connect(masterGainNodeRef.current);
wetNodeRef.current.connect(masterGainNodeRef.current);

// Reverb（卷积器）
convolverNodeRef.current = audioContext.createConvolver();
const impulseResponse = await createReverbImpulseResponse(audioContext);
convolverNodeRef.current.buffer = impulseResponse;

// Echo（延迟 + 反馈）
delayNodeRef.current = audioContext.createDelay(1.0);
feedbackNodeRef.current = audioContext.createGain();
delayNodeRef.current.connect(feedbackNodeRef.current);
feedbackNodeRef.current.connect(delayNodeRef.current);
```

---

## 3. 音频编解码 (audioUtils.ts)

### 3.1 Best Practice: Base64 PCM 解码

```typescript
// utils/audioUtils.ts:2-33
export function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(
    numChannels,
    data.length / 2 / numChannels,
    sampleRate
  );

  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      // 反交织 PCM 数据
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
```

### 3.2 Best Practice: 合并多个 AudioBuffer

```typescript
// utils/audioUtils.ts:36-66
export function concatenateAudioBuffers(buffers: AudioBuffer[]): AudioBuffer | null {
  if (buffers.length === 0) return null;

  const { numberOfChannels, sampleRate } = buffers[0];

  let totalLength = 0;
  for (const buffer of buffers) {
    totalLength += buffer.length;
  }

  const context = new OfflineAudioContext(numberOfChannels, totalLength, sampleRate);
  const newBuffer = context.createBuffer(numberOfChannels, totalLength, sampleRate);

  let offset = 0;
  for (const buffer of buffers) {
    for (let channel = 0; channel < numberOfChannels; channel++) {
      newBuffer.getChannelData(channel).set(buffer.getChannelData(channel), offset);
    }
    offset += buffer.length;
  }

  return newBuffer;
}
```

### 3.3 Best Practice: 导出 WAV 文件

```typescript
// utils/audioUtils.ts:90-128
export function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numOfChan = buffer.numberOfChannels;
  const length = buffer.length * numOfChan * 2;
  const sampleRate = buffer.sampleRate;

  const arrayBuffer = new ArrayBuffer(44 + length);
  const view = new DataView(arrayBuffer);

  // WAV 文件头
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);               // PCM 格式
  view.setUint16(22, numOfChan, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numOfChan * 2, true);
  view.setUint16(32, numOfChan * 2, true);
  view.setUint16(34, 16, true);              // 16-bit
  writeString(view, 36, 'data');
  view.setUint32(40, length, true);

  // 写入音频数据...
  return new Blob([view], { type: 'audio/wav' });
}
```

---

## 4. 视频录制 (videoRecorder.ts)

### 4.1 核心类结构

```typescript
// utils/videoRecorder.ts:2-6
export class VideoRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private audioDestination: MediaStreamAudioDestinationNode | null = null;
}
```

### 4.2 Best Practice: Canvas + Audio 合并录制

```typescript
// utils/videoRecorder.ts:11-31
async startRecording(
  canvas: HTMLCanvasElement,
  audioContext: AudioContext,
  audioSourceNode: AudioNode,
  fps: number = 30
): Promise<void> {
  // 捕获 Canvas 视频流
  const canvasStream = canvas.captureStream(fps);

  // 创建音频目标节点
  this.audioDestination = audioContext.createMediaStreamDestination();
  audioSourceNode.connect(this.audioDestination);

  // 合并视频 + 音频流
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...this.audioDestination.stream.getAudioTracks()
  ]);

  return this.startRecordingStream(combinedStream);
}
```

### 4.3 Best Practice: MediaRecorder 编码配置

```typescript
// utils/videoRecorder.ts:37-62
async startRecordingStream(stream: MediaStream): Promise<void> {
  this.recordedChunks = [];

  let options: MediaRecorderOptions = { videoBitsPerSecond: 2500000 };

  // 按优先级选择编码格式
  if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')) {
    options.mimeType = 'video/webm;codecs=vp9,opus';
  } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')) {
    options.mimeType = 'video/webm;codecs=vp8,opus';
  } else if (MediaRecorder.isTypeSupported('video/webm')) {
    options.mimeType = 'video/webm';
  }

  this.mediaRecorder = new MediaRecorder(stream, options);

  this.mediaRecorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      this.recordedChunks.push(event.data);
    }
  };

  this.mediaRecorder.start(100); // 每 100ms 一个 chunk
}
```

---

## 5. 音频可视化 (AudioVisualizer.tsx)

### 5.1 Best Practice: AudioMotion 配置

```typescript
// components/AudioVisualizer.tsx:30-86
motionRef.current = new AudioMotionAnalyzer(containerRef.current, {
  audioCtx: audioContext,          // 复用现有上下文
  
  // 显示模式
  mode: 10,                        // Line graph 线条模式
  gradient: 'prism',               // 棱镜渐变
  
  // 线条配置
  lineWidth: 2.5,
  fillAlpha: 0.6,
  
  // 倒影效果
  reflexRatio: 0.5,
  reflexAlpha: 0.25,
  reflexBright: 1.2,
  
  // 振幅响应
  linearAmplitude: true,
  linearBoost: 2.5,
  smoothing: 0.8,
  
  // 频率范围
  minFreq: 20,
  maxFreq: 16000,
  
  // 背景透明
  bgAlpha: 0,
});

// 连接 AnalyserNode
motionRef.current.connectInput(analyserNode);
```

### 5.2 Best Practice: 暴露 Canvas ref（用于视频录制）

```typescript
// components/AudioVisualizer.tsx:9-20
export interface AudioVisualizerRef {
  getCanvas: () => HTMLCanvasElement | null;
}

const AudioVisualizer = forwardRef<AudioVisualizerRef, AudioVisualizerProps>(
  ({ analyserNode }, ref) => {
    useImperativeHandle(ref, () => ({
      getCanvas: () => motionRef.current?.canvas || null
    }));
    // ...
  }
);
```
