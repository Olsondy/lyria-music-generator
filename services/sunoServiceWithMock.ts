// Suno API 服务（支持 Mock 模式）
// 使用环境变量 VITE_USE_MOCK_SUNO 控制是否使用 Mock

import { SunoGenerateRequest, SunoGenerateResponse } from './sunoService';
import { mockGenerateResponse, mockStatusResponses } from './mockSunoData';

// Mock 开关：在 .env.local 中设置 VITE_USE_MOCK_SUNO=true
const USE_MOCK = import.meta.env.VITE_USE_MOCK_SUNO === 'true';

// Mock 状态序列（模拟轮询过程）
let mockPollCount = 0;

if (USE_MOCK) {
  console.log('🔧 Mock Mode Enabled - No API calls will be made');
}

/**
 * 生成音乐（支持 Mock）
 */
export async function generateMusicWithMock(request: SunoGenerateRequest): Promise<string> {
  if (USE_MOCK) {
    return generateMusicMock(request);
  } else {
    // 导入真实服务
    const { generateMusic } = await import('./sunoService');
    return generateMusic(request);
  }
}

/**
 * Mock 实现：生成音乐
 */
async function generateMusicMock(request: SunoGenerateRequest): Promise<string> {
  console.log('🎵 [Mock] Generating music with prompt:', request.prompt);

  // 模拟网络延迟
  await new Promise(resolve => setTimeout(resolve, 1000));

  console.log('📦 [Mock] API Response:', JSON.stringify(mockGenerateResponse, null, 2));

  const taskId = mockGenerateResponse.data.taskId;

  // 重置 mock 轮询计数
  mockPollCount = 0;

  // 开始轮询
  console.log('⏳ [Mock] Waiting for generation to complete, taskId:', taskId);
  return await pollTaskStatusMock(String(taskId));
}

/**
 * Mock 实现：轮询任务状态
 */
async function pollTaskStatusMock(taskId: string, maxAttempts = 60): Promise<string> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const status = await checkGenerationStatusMock(taskId);

      console.log(`[Mock] Polling (${attempt + 1}/${maxAttempts}):`, status.status, status.progress ? `${status.progress}%` : '');

      if (status.status === 'completed' && status.audioUrl) {
        console.log('✅ [Mock] Generation completed:', status.audioUrl);
        return status.audioUrl;
      }

      if (status.status === 'failed') {
        throw new Error(status.error || 'Generation failed');
      }

      // 等待 2 秒后重试（Mock 更快）
      await new Promise(resolve => setTimeout(resolve, 2000));

    } catch (error: any) {
      console.error(`[Mock] Polling error (attempt ${attempt + 1}):`, error);

      if (attempt === maxAttempts - 1) {
        throw error;
      }

      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  throw new Error('[Mock] Generation timeout');
}

/**
 * Mock 实现：检查生成状态
 */
async function checkGenerationStatusMock(taskId: string): Promise<SunoGenerateResponse> {
  console.log('🔍 [Mock] Checking status for taskId:', taskId);

  // 模拟网络延迟
  await new Promise(resolve => setTimeout(resolve, 500));

  // 根据轮询次数返回不同状态
  mockPollCount++;

  let mockResponse;
  if (mockPollCount < 3) {
    mockResponse = mockStatusResponses.processing;
  } else {
    mockResponse = mockStatusResponses.completed;
  }

  console.log('📊 [Mock] Status Response:', JSON.stringify(mockResponse, null, 2));

  const responseData = mockResponse.data;

  // 解析真实 API 格式: data.data[] 是歌曲数组
  const songs = responseData.data || [];
  const firstSong = songs[0]; // 取第一首歌

  return {
    taskId: String(taskId),
    status: mapStatusMock(responseData.status || 'pending'),
    audioUrl: firstSong?.audio_url, // 从歌曲对象中提取
    videoUrl: firstSong?.video_url,
    progress: responseData.progress || (firstSong ? 100 : 0),
    error: mockResponse.msg === 'success' ? undefined : mockResponse.msg,
  };
}

/**
 * 状态映射
 */
function mapStatusMock(apiStatus: string): 'pending' | 'processing' | 'completed' | 'failed' {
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
 * 获取当前模式
 */
export function isMockMode(): boolean {
  return USE_MOCK;
}
