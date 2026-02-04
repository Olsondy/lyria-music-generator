// Mock Suno API Service
// 实际接入时替换为真实 API 调用

export interface SunoGenerateRequest {
  prompt: string;
  duration?: number; // 音频时长（秒）
}

export interface SunoGenerateResponse {
  taskId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  audioUrl?: string;
  progress?: number; // 0-100
}

/**
 * 模拟生成音乐
 */
export const generateMusic = async (request: SunoGenerateRequest): Promise<string> => {
  console.log('🎵 [Mock] Generating music with prompt:', request.prompt);

  // 模拟 API 调用延迟
  await new Promise(resolve => setTimeout(resolve, 2000));

  // 返回一个公开的测试音频 URL
  // 这里使用一个短音频作为演示
  const mockAudioUrl = 'https://www2.cs.uic.edu/~i101/SoundFiles/BabyElephantWalk60.wav';

  console.log('✅ [Mock] Music generated:', mockAudioUrl);
  return mockAudioUrl;
};

/**
 * 检查生成状态（轮询用）
 */
export const checkGenerationStatus = async (taskId: string): Promise<SunoGenerateResponse> => {
  // Mock 实现：直接返回完成状态
  return {
    taskId,
    status: 'completed',
    audioUrl: 'https://www2.cs.uic.edu/~i101/SoundFiles/BabyElephantWalk60.wav',
    progress: 100
  };
};

/**
 * 真实 Suno API 接入示例（注释掉）
 */
/*
export const generateMusicWithRealAPI = async (request: SunoGenerateRequest): Promise<string> => {
  // 1. 调用后端代理
  const response = await fetch('/api/suno/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });
  
  const { taskId } = await response.json();
  
  // 2. 轮询等待生成完成
  while (true) {
    await new Promise(r => setTimeout(r, 3000)); // 每3秒检查一次
    
    const status = await checkGenerationStatus(taskId);
    
    if (status.status === 'completed' && status.audioUrl) {
      return status.audioUrl;
    } else if (status.status === 'failed') {
      throw new Error('Music generation failed');
    }
    
    console.log(`Progress: ${status.progress}%`);
  }
};
*/
