// Suno Task 恢复工具
// 用于手动查询和恢复之前的生成任务

import { checkGenerationStatus } from '../services/sunoService';

/**
 * 手动轮询任务状态
 * 使用方法：
 * 1. 打开浏览器控制台 (F12)
 * 2. 运行: window.pollSunoTask(63708808)
 */
export async function pollSunoTask(taskId: string | number) {
  console.log(`🔄 Manually polling task: ${taskId}`);

  try {
    const status = await checkGenerationStatus(String(taskId));

    console.log('📊 Task Status:', status);

    if (status.status === 'completed' && status.audioUrl) {
      console.log('✅ Task completed!');
      console.log('🎵 Audio URL:', status.audioUrl);
      console.log('\nYou can download it directly:');
      console.log(`%c${status.audioUrl}`, 'color: green; font-weight: bold;');

      // 自动下载
      const a = document.createElement('a');
      a.href = status.audioUrl;
      a.download = `suno-music-${taskId}.mp3`;
      a.click();

      return status.audioUrl;
    } else if (status.status === 'failed') {
      console.error('❌ Task failed:', status.error);
      return null;
    } else {
      console.log(`⏳ Task is ${status.status}, progress: ${status.progress || 'unknown'}%`);
      console.log('Run this command again in a few seconds to check again.');
      return null;
    }

  } catch (error: any) {
    console.error('❌ Error polling task:', error.message);
    return null;
  }
}

/**
 * 持续轮询直到完成
 */
export async function waitForSunoTask(taskId: string | number, maxAttempts = 60) {
  console.log(`🔄 Continuous polling for task: ${taskId}`);
  console.log(`Will check every 3 seconds, max ${maxAttempts} attempts`);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    console.log(`\n[Attempt ${attempt}/${maxAttempts}]`);

    try {
      const status = await checkGenerationStatus(String(taskId));
      console.log('Status:', status.status, status.progress ? `${status.progress}%` : '');

      if (status.status === 'completed' && status.audioUrl) {
        console.log('\n✅ Generation completed!');
        console.log('🎵 Audio URL:', status.audioUrl);

        // 自动下载
        const a = document.createElement('a');
        a.href = status.audioUrl;
        a.download = `suno-music-${taskId}.mp3`;
        a.click();

        return status.audioUrl;
      }

      if (status.status === 'failed') {
        console.error('\n❌ Generation failed:', status.error);
        return null;
      }

      // 等待 3 秒
      await new Promise(resolve => setTimeout(resolve, 3000));

    } catch (error: any) {
      console.error('Error:', error.message);
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }

  console.error('\n⏱️ Timeout: Task did not complete in time');
  return null;
}

// 挂载到 window 对象，方便控制台调用
if (typeof window !== 'undefined') {
  (window as any).pollSunoTask = pollSunoTask;
  (window as any).waitForSunoTask = waitForSunoTask;
  console.log('✅ Suno task recovery tools loaded!');
  console.log('Usage:');
  console.log('  - Check once: window.pollSunoTask(63708808)');
  console.log('  - Wait until done: window.waitForSunoTask(63708808)');
}
