# 组件模式与状态管理指南

> 本文档提取自项目核心代码，用于开发新功能时直接参考。

---

## 1. 概述

项目采用 React 19 + TypeScript 函数式组件，核心模式包括：

| 模式 | 使用场景 | 示例组件 |
|------|---------|---------|
| **状态机模式** | 复杂流程控制 | `App.tsx` (生成状态) |
| **Ref 暴露模式** | 子组件能力暴露 | `AudioVisualizer.tsx` |
| **受控组件模式** | 表单输入处理 | `MusicPlayer.tsx` |
| **回调 Props 模式** | 父子通信 | 所有组件 |

---

## 2. 状态机模式 (App.tsx)

### 2.1 状态类型定义

```typescript
// App.tsx:14-15
type Status = 'idle' | 'connecting' | 'generating' | 'stopping' | 'error';
type EffectType = 'none' | 'reverb' | 'echo';
```

### 2.2 Best Practice: 状态驱动 UI

```typescript
// App.tsx:29-45
const App: React.FC = () => {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [maxDuration, setMaxDuration] = useState(60);

  // 派生状态
  const isBusy = status === 'connecting' || status === 'generating' || status === 'stopping';

  // 状态同步到 ref（用于异步回调中读取最新值）
  const statusRef = useRef(status);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);
};
```

### 2.3 Best Practice: 状态转换流程

```typescript
// App.tsx:224-331 - 生成流程状态机
const handleGenerate = useCallback(async () => {
  if (isBusy) return;

  // 1. idle → connecting
  setError(null);
  setDownloadUrl(null);
  setVideoUrl(null);
  setStatus('connecting');

  try {
    // 初始化音频...
    const newSession = await startSession({
      onOpen: () => {
        // 2. connecting → generating
        setStatus('generating');
      },
      onError: (err) => {
        // any → error
        setStatus('error');
        handleStop();
      },
      onClose: () => {
        // 检查是否主动关闭
        if (statusRef.current !== 'stopping') {
          handleStop();
        }
      },
    });
  } catch (err) {
    // 3. connecting → error
    setStatus('error');
    cleanupAudio();
  }
}, [isBusy, cleanupAudio, handleStop]);

const handleStop = useCallback(async () => {
  // 4. generating → stopping → idle
  setStatus('stopping');
  // ... 清理资源
  setStatus('idle');
}, [cleanupAudio]);
```

---

## 3. Ref 暴露模式 (AudioVisualizer.tsx)

### 3.1 Best Practice: useImperativeHandle 暴露方法

```typescript
// components/AudioVisualizer.tsx:9-20
export interface AudioVisualizerRef {
  getCanvas: () => HTMLCanvasElement | null;
}

const AudioVisualizer = forwardRef<AudioVisualizerRef, AudioVisualizerProps>(
  ({ analyserNode }, ref) => {
    const motionRef = useRef<AudioMotionAnalyzer | null>(null);

    // 暴露 getCanvas 方法给父组件
    useImperativeHandle(ref, () => ({
      getCanvas: () => motionRef.current?.canvas || null
    }));

    // ...
  }
);
```

### 3.2 父组件使用

```typescript
// App.tsx:69, 147, 555
const audioVisualizerRef = useRef<AudioVisualizerRef>(null);

// 获取 canvas 用于视频录制
const canvas = audioVisualizerRef.current.getCanvas();

// JSX
<AudioVisualizer ref={audioVisualizerRef} analyserNode={analyserRef.current} />
```

---

## 4. 受控组件模式 (MusicPlayer.tsx)

### 4.1 Props 接口定义

```typescript
// components/MusicPlayer.tsx:4-8
interface MusicPlayerProps {
  audioUrl: string;
  onEnded?: () => void;
  autoPlay?: boolean;
}
```

### 4.2 Best Practice: 音频播放器状态管理

```typescript
// components/MusicPlayer.tsx:10-55
const MusicPlayer: React.FC<MusicPlayerProps> = ({ audioUrl, onEnded, autoPlay = true }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.src = audioUrl;
    audio.load();

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
      if (autoPlay) {
        audio.play()
          .then(() => setIsPlaying(true))
          .catch(err => console.error('Auto-play failed:', err));
      }
    };

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleEnded = () => {
      setIsPlaying(false);
      onEnded?.();
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.pause();
    };
  }, [audioUrl, onEnded, autoPlay]);

  // 派生状态
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
};
```

---

## 5. 资源清理模式

### 5.1 Best Practice: URL.revokeObjectURL 清理

```typescript
// App.tsx:90-106
useEffect(() => {
  const url = downloadUrl;
  return () => {
    if (url) {
      URL.revokeObjectURL(url);
    }
  };
}, [downloadUrl]);

useEffect(() => {
  const url = videoUrl;
  return () => {
    if (url) {
      URL.revokeObjectURL(url);
    }
  };
}, [videoUrl]);
```

### 5.2 Best Practice: 定时器清理

```typescript
// App.tsx:108-139
const cleanupAudio = useCallback(() => {
  // 清理自动停止定时器
  if (autoStopTimerRef.current) {
    clearTimeout(autoStopTimerRef.current);
    autoStopTimerRef.current = null;
  }
  if (elapsedTimerRef.current) {
    clearInterval(elapsedTimerRef.current);
    elapsedTimerRef.current = null;
  }

  // 停止视频录制
  if (videoRecorderRef.current?.isRecording()) {
    handleStopVideoRecording();
  }

  // 关闭 AudioContext
  if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
    sourcesRef.current.forEach(source => {
      try { source.stop(); } catch (e) {}
    });
    sourcesRef.current.clear();
    audioContextRef.current.close();
  }

  // 重置所有 ref
  audioContextRef.current = null;
  analyserRef.current = null;
  masterGainNodeRef.current = null;
  nextStartTimeRef.current = 0;
}, []);
```

---

## 6. Debounce 输入模式

### 6.1 Best Practice: 防抖更新提示词

```typescript
// App.tsx:361-371
useEffect(() => {
  const handler = setTimeout(() => {
    if (status === 'generating' && sessionRef.current && finalPrompt) {
      updatePrompt(sessionRef.current, finalPrompt);
    }
  }, 500); // 500ms 防抖

  return () => clearTimeout(handler);
}, [finalPrompt, status]);
```

---

## 7. 条件渲染模式

### 7.1 Best Practice: 基于状态的 UI 切换

```typescript
// App.tsx:553-565
<div className="h-40 bg-gray-900/50 rounded-lg flex items-center justify-center">
  {status === 'generating' && analyserRef.current ? (
    <AudioVisualizer ref={audioVisualizerRef} analyserNode={analyserRef.current} />
  ) : (
    <div className="text-center text-gray-500">
      {status === 'idle' && !downloadUrl && !videoUrl && 'Ready to generate music'}
      {status === 'idle' && (downloadUrl || videoUrl) && 'Generation finished. Ready to download.'}
      {status === 'connecting' && 'Connecting to Gemini...'}
      {status === 'error' && 'An error occurred'}
      {status === 'stopping' && 'Stopping generation...'}
    </div>
  )}
</div>

{/* 条件渲染底部播放器 */}
{downloadUrl && <MusicPlayer audioUrl={downloadUrl} autoPlay={false} />}
```
