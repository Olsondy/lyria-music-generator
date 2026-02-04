// 后台视频渲染器 (AudioMotion 版本)
// 恢复酷炫可视化，保留所有针对 0KB 和重复播放的修复

import { VideoRecorder } from './videoRecorder';

export class BackgroundVideoRenderer {
  private container: HTMLDivElement | null = null; // AudioMotion 需要 div 容器
  private audioContext: AudioContext | null = null;
  private recorder: VideoRecorder | null = null;
  private visualizer: any | null = null; // AudioMotion instance
  private animationId: number | null = null; // 保留类型定义，虽然 AudioMotion 内部管理

  /**
   * 渲染音频为视频
   */
  async renderVideo(
    audioUrl: string,
    onProgress?: (progress: number) => void
  ): Promise<string> {
    console.log('🎬 Starting Background Renderer (AudioMotion Edition)...');
    onProgress?.(0);

    try {
      // 1. 创建 div 容器 (关键修复：AudioMotion 需要 div 容器，它会在内部创建 canvas)
      this.container = document.createElement('div');
      this.container.style.width = '1920px';
      this.container.style.height = '1080px';

      // 放到屏幕内，但几乎透明且在最底层
      // ⚠️ 关键：不能移出屏幕或 opacity: 0，否则 AudioMotion 的内部循环会被浏览器暂停
      this.container.style.position = 'fixed';
      this.container.style.left = '0';
      this.container.style.top = '0';
      this.container.style.zIndex = '-9999';
      this.container.style.opacity = '0.01'; // 保持微弱可见性以维持渲染循环
      this.container.style.pointerEvents = 'none';
      document.body.appendChild(this.container);

      onProgress?.(5);

      // 2. 下载并解码音频
      console.log('📥 Downloading audio...');
      const response = await fetch(audioUrl);
      const arrayBuffer = await response.arrayBuffer();

      this.audioContext = new AudioContext({ sampleRate: 48000 });
      // 关键修复：确保 context 运行
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
      onProgress?.(25);

      // 3. 音频路由配置
      const source = this.audioContext.createBufferSource();
      source.buffer = audioBuffer;

      // 分析器
      const analyser = this.audioContext.createAnalyser();
      analyser.fftSize = 2048; // AudioMotion 喜欢高的 fftSize

      // 录制目标 (只给 MediaRecorder 用)
      const destination = this.audioContext.createMediaStreamDestination();

      // 连接：source → analyser → destination (recorder)
      // ❌ 绝不连接到 audioContext.destination (speaker)
      source.connect(analyser);
      analyser.connect(destination);

      onProgress?.(35);

      // 4. 初始化 AudioMotion 可视化器
      const AudioMotionAnalyzer = (await import('audiomotion-analyzer')).default;

      // @ts-ignore
      this.visualizer = new AudioMotionAnalyzer(this.container, {
        audioCtx: this.audioContext,
        width: 1920,
        height: 1080,
        mode: 10,               // 10 频段模式 (经典)
        gradient: 'prism',      // 🌈 棱镜渐变
        barSpace: 0.1,
        lineWidth: 2.5,
        fillAlpha: 0.6,
        reflexRatio: 0.5,       // ✨ 倒影效果
        reflexAlpha: 0.25,
        smoothing: 0.8,
        linearBoost: 2.5,

        // 🛡️ 核心修复配置：
        bgAlpha: 1,             // 💡 不透明背景，防止视频无内容
        overlay: true,          // 叠加模式
        showScaleX: false,
        showScaleY: false,
        connectSpeakers: false, // 🔇 绝对禁止连接扬声器 (防止重复播放)
      });

      // 设置深色背景
      this.visualizer.setOptions({ backgroundColor: '#111827' });

      // 连接音频源 (Visualizer 从 Analyser 读取数据绘图)
      this.visualizer.connectInput(analyser);

      onProgress?.(45);

      // 5. 启动录制
      console.log('🎥 Starting recording...');
      this.recorder = new VideoRecorder();

      // 捕获 Canvas 流 (视频)
      // ✅ 修复：使用 AudioMotion 内部的 canvas，而非外层容器
      const canvasStream = this.visualizer.canvas.captureStream(30);

      // 合并视频流 + destination 的音频流
      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...destination.stream.getAudioTracks()
      ]);

      await this.recorder.startRecordingStream(combinedStream);
      onProgress?.(50);

      // 6. 开始播放 (BufferSource 开始推数据)
      source.start(0);

      // 7. 进度循环 (用于前端显示进度条)
      const duration = audioBuffer.duration;
      const startTime = this.audioContext.currentTime;

      const progressInterval = setInterval(() => {
        const elapsed = this.audioContext!.currentTime - startTime;
        const p = Math.min((elapsed / duration) * 100, 100);
        onProgress?.(50 + p * 0.45);
      }, 500);

      // 8. 等待播放结束
      await new Promise<void>((resolve) => {
        source.onended = () => {
          clearInterval(progressInterval);
          resolve();
        };
      });

      console.log('⏹️ Playback ended.');
      onProgress?.(95);

      // 9. 停止录制
      const videoUrl = await this.recorder.stopRecording();
      onProgress?.(100);

      console.log('✅ Video rendering complete:', videoUrl);
      return videoUrl;

    } catch (e) {
      console.error('Render failed:', e);
      throw e;
    } finally {
      this.cleanup();
    }
  }

  /**
   * 清理资源
   */
  private cleanup() {
    // 停止 AudioMotion
    if (this.visualizer) {
      try {
        // @ts-ignore
        if (this.visualizer.disconnectInput) this.visualizer.disconnectInput();
      } catch (e) { console.warn(e) }
      this.visualizer = null;
    }

    // 移除容器
    if (this.container?.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
    this.container = null;

    // 关闭 AudioContext
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }

    this.recorder = null;
  }

  /**
   * 取消渲染
   */
  cancel() {
    this.cleanup();
  }
}
