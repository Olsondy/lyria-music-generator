# Suno API 接入配置指南

## 1. 配置 API Token

编辑 `.env.local` 文件，将 `YOUR_TOKEN_HERE` 替换为你的真实 token：

```env
# Suno API Configuration
VITE_SUNO_API_URL=https://example.com/api/generator/suno
VITE_SUNO_API_TOKEN=你的真实token
```

## 2. 重启开发服务器

修改 `.env.local` 后需要重启：

```bash
# 停止当前服务器 (Ctrl+C)
# 重新启动
pnpm dev
```

## 3. 测试 API 连接

访问 `http://localhost:3001/?mode=suno`，点击 "Generate Music"。

查看浏览器控制台，应该看到：
```
🎵 Generating music with Suno API...
Prompt: xxx
Response: { taskId: 'xxx' }
⏳ Waiting for generation to complete, taskId: xxx
Polling (1/60): processing 25%
...
✅ Generation completed: https://cdn.xxx/audio.mp3
```

## 4. API 响应格式

### 生成请求响应

假设 API 返回以下格式之一：

**格式 A: 返回任务 ID**
```json
{
  "taskId": "abc123",
  "status": "pending"
}
```

**格式 B: 直接返回音频 URL**
```json
{
  "audioUrl": "https://cdn.xxx/audio.mp3"
}
```

### 状态查询响应

```json
{
  "taskId": "abc123",
  "status": "completed",
  "audioUrl": "https://cdn.xxx/audio.mp3",
  "progress": 100
}
```

## 5. 如果 API 响应格式不同

需要修改 `services/sunoService.ts` 中的映射逻辑：

### 修改任务 ID 提取

```typescript
// 在 generateMusic 函数中
const taskId = data.taskId || data.id || data.task_id || data.your_field_name;
```

### 修改状态查询端点

```typescript
// 在 checkGenerationStatus 函数中
const statusUrl = `你的实际状态查询端点`;
```

### 修改音频 URL 提取

```typescript
// 在 checkGenerationStatus 返回对象中
audioUrl: data.audioUrl || data.audio_url || data.url || data.your_field_name,
```

## 6. 调试 API 问题

### 开启详细日志

打开浏览器控制台 (F12)，查看：
- 🎵 开始生成
- ⏳ 轮询状态
- ✅ 生成完成
- ❌ 错误信息

### 常见错误

| 错误 | 原因 | 解决方案 |
|------|------|----------|
| `VITE_SUNO_API_TOKEN not set` | 未配置 token | 检查 `.env.local` |
| `API request failed: 401` | Token 无效 | 检查 token 是否正确 |
| `API request failed: 403` | 无权限 | 联系 API 提供商 |
| `No taskId received` | API 响应格式不符 | 调整映射逻辑 |
| `Generation timeout` | 生成超时 | 检查网络或增加 `maxAttempts` |

### 手动测试 API

使用你提供的 curl 命令测试：

```bash
curl -L 'https://example.com/api/generator/suno' \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json' \
  -H 'Authorization: 你的token' \
  -d '{
    "task": "generate",
    "model": "chirp-v3-5",
    "customMode": true,
    "makeInstrumental": false,
    "prompt": "测试提示词",
    "tags": "",
    "negativeTags": "",
    "title": "",
    "vocalGender": "neutral",
    "styleWeight": 1,
    "weirdnessConstraint": 0,
    "audioWeight": 1
  }'
```

检查返回的 JSON 格式，然后调整代码。

## 7. 高级配置

### 自定义参数

在 `SunoMusicDemo.tsx` 中添加更多配置选项：

```typescript
const [makeInstrumental, setMakeInstrumental] = useState(false);
const [vocalGender, setVocalGender] = useState<'male' | 'female' | 'neutral'>('neutral');
const [tags, setTags] = useState('');

// 调用时传入
const musicUrl = await generateMusic({
  prompt,
  makeInstrumental,
  vocalGender,
  tags,
});
```

### 调整轮询参数

```typescript
// 在 sunoService.ts 中
async function pollTaskStatus(
  taskId: string,
  maxAttempts = 120, // 增加到 120 次 (6 分钟)
  interval = 3000     // 每 3 秒检查一次
): Promise<string> {
  // ...
  await new Promise(resolve => setTimeout(resolve, interval));
}
```

## 8. 生产环境部署

### 环境变量配置

在生产环境设置：

```bash
# Vercel / Netlify / Railway
VITE_SUNO_API_URL=https://example.com/api/generator/suno
VITE_SUNO_API_TOKEN=生产环境token
```

### 安全建议

⚠️ **不要在前端代码中硬编码 token！**

推荐架构：
```
前端 → 你的后端 API → Suno API
```

创建一个后端代理：

```typescript
// 在你的 Node.js 后端
app.post('/api/music/generate', async (req, res) => {
  const { prompt } = req.body;
  
  // 从服务器环境变量读取 token (安全)
  const response = await fetch('https://example.com/api/generator/suno', {
    method: 'POST',
    headers: {
      'Authorization': process.env.SUNO_API_TOKEN,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ prompt, ... })
  });
  
  const data = await response.json();
  res.json(data);
});
```

然后在前端调用你自己的 API：
```typescript
const response = await fetch('/api/music/generate', {
  method: 'POST',
  body: JSON.stringify({ prompt })
});
```

## 9. 完整工作流程

```
用户输入提示词
    ↓
点击 Generate Music
    ↓
调用 Suno API (POST /suno)
    ↓
获取 taskId
    ↓
轮询状态 (GET /suno/{taskId})
    ↓
status = completed + audioUrl
    ↓
立即启动后台视频渲染
    ↓
用户可立即播放音频
    ↓
后台渲染完成
    ↓
显示 Download Video 按钮
```

## 10. 故障排除

如果生成失败，按以下步骤检查：

1. ✅ Token 是否正确配置？
2. ✅ 是否重启了开发服务器？
3. ✅ 浏览器控制台是否有错误？
4. ✅ 网络是否正常？
5. ✅ API 配额是否用完？
6. ✅ curl 命令能否成功？

如果以上都正常，但仍然失败：
- 复制控制台的完整 API 响应
- 检查 `sunoService.ts` 中的字段映射
- 根据实际响应调整代码
