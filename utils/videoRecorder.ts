
export class VideoRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private canvasStream: MediaStream | null = null;
  private audioDestination: MediaStreamAudioDestinationNode | null = null;

  /**
   * 从 Canvas + AudioContext 开始录制 (Lyria 使用)
   */
  async startRecording(
    canvas: HTMLCanvasElement,
    audioContext: AudioContext,
    audioSourceNode: AudioNode,
    fps: number = 30
  ): Promise<void> {
    // 捕获 canvas 视频流
    const canvasStream = canvas.captureStream(fps);

    // 创建音频目标节点用于录制
    this.audioDestination = audioContext.createMediaStreamDestination();
    audioSourceNode.connect(this.audioDestination);

    // 合并视频 + 音频流
    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...this.audioDestination.stream.getAudioTracks()
    ]);

    return this.startRecordingStream(combinedStream);
  }

  /**
   * 简化版：直接从 MediaStream 开始录制
   * @param stream - 已合并的音视频流
   */
  async startRecordingStream(stream: MediaStream): Promise<void> {
    this.recordedChunks = [];

    // 创建 MediaRecorder
    let options: MediaRecorderOptions = { videoBitsPerSecond: 2500000 };

    if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')) {
      options.mimeType = 'video/webm;codecs=vp9,opus';
    } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')) {
      options.mimeType = 'video/webm;codecs=vp8,opus';
    } else if (MediaRecorder.isTypeSupported('video/webm')) {
      options.mimeType = 'video/webm';
    }

    console.log(`🎥 MediaRecorder using mimeType: ${options.mimeType}`);
    this.mediaRecorder = new MediaRecorder(stream, options);

    // 监听数据事件
    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        this.recordedChunks.push(event.data);
      }
    };

    // 开始录制
    this.mediaRecorder.start(100); // chunk interval
  }

  /**
   * 停止录制并返回视频 Blob URL
   */
  async stopRecording(): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error('No recording in progress'));
        return;
      }

      this.mediaRecorder.onstop = () => {
        try {
          const blob = new Blob(this.recordedChunks, {
            type: this.mediaRecorder?.mimeType || 'video/webm'
          });

          console.log(`🎥 Recording stopped. Total size: ${blob.size} bytes`);

          const url = URL.createObjectURL(blob);

          // 清理
          this.mediaRecorder = null;
          this.recordedChunks = [];

          resolve(url);
        } catch (err) {
          reject(err);
        }
      };

      // 停止录制
      this.mediaRecorder.stop();
    });
  }

  /**
   * 检查是否正在录制
   */
  isRecording(): boolean {
    return !!this.mediaRecorder && this.mediaRecorder.state === 'recording';
  }
}
