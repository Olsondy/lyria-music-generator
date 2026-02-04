# AI 服务集成指南

> 本文档提取自项目核心代码，用于开发新功能时直接参考。

---

## 1. 概述

项目集成了两种 AI 音乐生成服务：

| 服务 | 类型 | 特点 |
|------|------|------|
| **Google Lyria** | 实时流式生成 | WebSocket 连接，48kHz 立体声 |
| **Suno API** | 异步任务生成 | REST API + 轮询，支持多模型 |

---

## 2. Lyria 实时流式连接 (geminiService.ts)

### 2.1 核心接口定义

```typescript
// 会话启动参数 (services/geminiService.ts:24-33)
interface StartSessionParams {
  prompt: string;
  config: Omit<LiveMusicGenerationConfig, 'sampleRateHz'>;
  onAudioChunk: (audioBuffer: AudioBuffer) => void;
  onOpen: () => void;
  onError: (error: ErrorEvent) => void;
  onClose: (event: CloseEvent) => void;
}
```

### 2.2 Best Practice: 建立实时会话

```typescript
// services/geminiService.ts:35-87
export const startSession = async ({
  prompt,
  config,
  onAudioChunk,
  onOpen,
  onError,
  onClose,
}: StartSessionParams): Promise<LiveMusicSession> => {
  const aiInstance = getAi(true); // alpha 版本

  const session = await aiInstance.live.music.connect({
    model: 'models/lyria-realtime-exp',
    callbacks: {
      onmessage: async (message) => {
        if (message.serverContent?.audioChunks) {
          for (const chunk of message.serverContent.audioChunks) {
            const audioData = chunk.data;
            const decodedBytes = decode(audioData);
            // Lyria 输出 48kHz 立体声
            const audioBuffer = await decodeAudioData(decodedBytes, 48000, 2);
            onAudioChunk(audioBuffer);
          }
        }
      },
      onerror: onError,
      onclose: onClose,
    },
  });

  onOpen();

  // 设置初始提示词
  await session.setWeightedPrompts({
    weightedPrompts: [{ text: prompt, weight: 1.0 }],
  });

  // 设置音乐配置
  await session.setMusicGenerationConfig({
    musicGenerationConfig: { ...config },
  });

  await session.play();
  return session;
};
```

### 2.3 Best Practice: 实时更新配置

```typescript
// services/geminiService.ts:89-112
// 更新音乐参数（播放期间可调）
export const updateMusicConfig = async (
  session: LiveMusicSession,
  config: Omit<LiveMusicGenerationConfig, 'sampleRateHz'>
) => {
  await session.setMusicGenerationConfig({
    musicGenerationConfig: { ...config },
  });
};

// 更新提示词（播放期间可调）
export const updatePrompt = async (session: LiveMusicSession, prompt: string) => {
  await session.setWeightedPrompts({
    weightedPrompts: [{ text: prompt, weight: 1.0 }],
  });
};
```

### 2.4 Best Practice: 安全关闭会话

```typescript
// services/geminiService.ts:114-121
export const closeSession = async (session: LiveMusicSession) => {
  try {
    await session.stop();
    session.close();
  } catch (e) {
    console.error("Error closing session:", e);
  }
};
```

---

## 3. Suno API 异步生成 (sunoService.ts)

### 3.1 核心接口定义

```typescript
// services/sunoService.ts:4-26
interface SunoGenerateRequest {
  prompt: string;
  task?: string;
  model?: "suno_v35" | "suno_v40" | "suno_v45" | "suno_v45_plus" | "suno_v50";
  customMode?: boolean;
  makeInstrumental?: boolean;
  tags?: string;
  negativeTags?: string;
  title?: string;
  vocalGender?: 'male' | 'female' | 'neutral';
  styleWeight?: number;
}

interface SunoGenerateResponse {
  taskId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  audioUrl?: string;
  videoUrl?: string;
  progress?: number;
  error?: string;
}
```

### 3.2 Best Practice: 发起生成请求

```typescript
// services/sunoService.ts:38-89
export const generateMusic = async (request: SunoGenerateRequest): Promise<string> => {
  // 1. 发起请求
  const response = await fetch(`${SUNO_API_URL}/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SUNO_API_TOKEN}`,
    },
    body: JSON.stringify({
      prompt: request.prompt?.substring(0, 100), // 限制长度
      style: request.tags || '',
      title: request.title || '',
      model: request.model || 'suno_v35',
      custom_mode: request.customMode ?? true,
      instrumental: request.makeInstrumental ?? false,
    }),
  });

  const data = await response.json();
  const taskId = data.data?.taskId;

  // 2. 轮询等待完成
  return await pollTaskStatus(taskId);
};
```

### 3.3 Best Practice: 轮询状态模式

```typescript
// services/sunoService.ts:91-127
async function pollTaskStatus(taskId: string, maxAttempts = 60): Promise<string> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const status = await checkGenerationStatus(taskId);

    if (status.status === 'completed' && status.audioUrl) {
      return status.audioUrl;
    }

    if (status.status === 'failed') {
      throw new Error(status.error || 'Generation failed');
    }

    // 等待 3 秒后重试
    await new Promise(resolve => setTimeout(resolve, 3000));
  }

  throw new Error('Generation timeout');
}
```

---

## 4. 配置参数参考

### Lyria 音乐配置 (App.tsx:17-22)

```typescript
interface MusicConfig {
  bpm: number;        // 60-200, 默认 120
  density: number;    // 0-1, 复杂度
  brightness: number; // 0-1, 明亮度
  guidance: number;   // 0-6, 引导强度, 默认 4.0
}
```

### 环境变量 (.env.local)

```bash
API_KEY=your_gemini_api_key          # Gemini/Lyria
VITE_SUNO_API_TOKEN=your_suno_token  # Suno API
VITE_SUNO_API_URL=https://example.com/api/generator/suno
```

---

## 5. 错误处理模式

```typescript
// App.tsx:300-311 - 会话错误处理
onError: (err: ErrorEvent) => {
  console.error('Session error:', err);
  setError(`An error occurred: ${err.message}`);
  setStatus('error');
  handleStop();
},
onClose: (_event: CloseEvent) => {
  if (statusRef.current !== 'stopping') {
    handleStop(); // 非主动关闭时清理资源
  }
},
```
