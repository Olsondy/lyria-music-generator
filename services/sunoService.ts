// Real Suno API Service
// API 文档: https://example.com/api/generator/suno

export interface SunoGenerateRequest {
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
  weirdnessConstraint?: number;
  audioWeight?: number;
}

export interface SunoGenerateResponse {
  taskId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  audioUrl?: string;
  videoUrl?: string;
  progress?: number;
  error?: string;
}

const SUNO_API_URL = import.meta.env.VITE_SUNO_API_URL || 'https://example.com/api/generator/suno';
const SUNO_API_TOKEN = import.meta.env.VITE_SUNO_API_TOKEN;

if (!SUNO_API_TOKEN || SUNO_API_TOKEN === 'YOUR_TOKEN_HERE') {
  console.warn('⚠️ VITE_SUNO_API_TOKEN not set in .env.local');
}

/**
 * 生成音乐
 */
export const generateMusic = async (request: SunoGenerateRequest): Promise<string> => {
  console.log('🎵 Generating music with Suno API...');
  console.log('Prompt:', request.prompt);

  try {
    // 1. 发起生成请求
    const response = await fetch(`${SUNO_API_URL}/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${SUNO_API_TOKEN}`,
      },
      body: JSON.stringify({
        prompt: request.prompt?.substring(0, 100),
        promptLength: request.prompt?.length,
        style: request.tags || '',
        title: request.title || '',
        model: request.model || 'suno_v35', // 使用正确的模型名
        custom_mode: request.customMode ?? true,
        instrumental: request.makeInstrumental ?? false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API request failed: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    console.log('📦 Full API Response:', JSON.stringify(data, null, 2));

    // API 返回格式: { code: 200, msg: "success", data: { taskId: xxx } }
    const taskId = data.data?.taskId || data.data?.id || data.taskId || data.id;

    if (!taskId) {
      console.error('❌ Could not find taskId in response. Available fields:', Object.keys(data));
      if (data.data) {
        console.error('Available fields in data.data:', Object.keys(data.data));
      }
      throw new Error('No taskId received from API');
    }

    // 2. 轮询等待生成完成
    console.log('⏳ Waiting for generation to complete, taskId:', taskId);
    return await pollTaskStatus(taskId);

  } catch (error: any) {
    console.error('❌ Suno API error:', error);
    throw new Error(`Failed to generate music: ${error.message}`);
  }
};

/**
 * 轮询任务状态
 */
async function pollTaskStatus(taskId: string, maxAttempts = 60): Promise<string> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const status = await checkGenerationStatus(taskId);

      console.log(`Polling (${attempt + 1}/${maxAttempts}):`, status.status, status.progress ? `${status.progress}%` : '');

      if (status.status === 'completed' && status.audioUrl) {
        console.log('✅ Generation completed:', status.audioUrl);
        return status.audioUrl;
      }

      if (status.status === 'failed') {
        throw new Error(status.error || 'Generation failed');
      }

      // 等待 3 秒后重试
      await new Promise(resolve => setTimeout(resolve, 3000));

    } catch (error: any) {
      console.error(`Polling error (attempt ${attempt + 1}):`, error);

      // 如果是最后一次尝试，抛出错误
      if (attempt === maxAttempts - 1) {
        throw error;
      }

      // 否则继续尝试
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }

  throw new Error('Generation timeout: exceeded maximum polling attempts');
}

/**
 * 检查生成状态
 */
export const checkGenerationStatus = async (taskId: string): Promise<SunoGenerateResponse> => {
  // 状态查询端点
  const statusUrl = `${SUNO_API_URL}/sunoInfo?taskId=${taskId}`;

  console.log('🔍 Checking status:', statusUrl);

  const response = await fetch(statusUrl, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${SUNO_API_TOKEN}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Status check failed: ${response.status}`);
  }

  const data = await response.json();
  console.log('📊 Status Response:', JSON.stringify(data, null, 2));

  // 根据实际 API 响应格式调整映射
  // 格式: { code: 200, data: { status: "success", data: [{audio_url: "..."}] } }
  const responseData = data.data || data;

  // data.data[] 是歌曲数组，取第一首
  const songs = responseData.data || [];
  const firstSong = songs[0];

  return {
    taskId: String(taskId),
    status: mapStatus(responseData.status || data.status || 'pending'),
    audioUrl: firstSong?.audio_url,
    videoUrl: firstSong?.video_url,
    progress: responseData.progress || (firstSong ? 100 : 0),
    error: data.msg === 'success' ? undefined : data.msg,
  };
};

/**
 * 映射 API 状态到标准状态
 */
function mapStatus(apiStatus: string): 'pending' | 'processing' | 'completed' | 'failed' {
  const status = apiStatus?.toLowerCase() || 'pending';

  if (status.includes('complete') || status.includes('success')) {
    return 'completed';
  }
  if (status.includes('fail') || status.includes('error')) {
    return 'failed';
  }
  if (status.includes('process') || status.includes('running')) {
    return 'processing';
  }
  return 'pending';
}

/**
 * 取消生成任务
 */
export const cancelGeneration = async (taskId: string): Promise<void> => {
  try {
    await fetch(`${SUNO_API_URL}/${taskId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': SUNO_API_TOKEN!,
      },
    });
    console.log('🛑 Task cancelled:', taskId);
  } catch (error) {
    console.error('Failed to cancel task:', error);
  }
};
