
import React, { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import AudioMotionAnalyzer from 'audiomotion-analyzer';

interface AudioVisualizerProps {
  analyserNode: AnalyserNode;
}

export interface AudioVisualizerRef {
  getCanvas: () => HTMLCanvasElement | null;
}

const AudioVisualizer = forwardRef<AudioVisualizerRef, AudioVisualizerProps>(({ analyserNode }, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const motionRef = useRef<AudioMotionAnalyzer | null>(null);

  // 暴露 canvas 给父组件（用于视频录制）
  useImperativeHandle(ref, () => ({
    getCanvas: () => motionRef.current?.canvas || null
  }));

  useEffect(() => {
    if (!containerRef.current) return;

    try {
      // 获取现有的 audioContext（避免创建新的）
      const audioContext = analyserNode.context as AudioContext;

      // 创建 AudioMotion 实例，传入现有的 audioContext
      motionRef.current = new AudioMotionAnalyzer(containerRef.current, {
        // 使用现有的 AudioContext
        audioCtx: audioContext,

        // 画布尺寸
        width: containerRef.current.clientWidth || 600,
        height: 160,

        // 显示模式
        mode: 10,                   // 10 = Line graph (线条模式，更平滑)

        // 渐变配置
        gradient: 'prism',          // 棱镜渐变（比 rainbow 更鲜艳）

        // 柱状图配置
        barSpace: 0.1,              // 更小的柱间距
        ledBars: false,             // 关闭 LED 风格
        lumiBars: true,             // 亮度响应

        // 线条配置（mode 10）
        lineWidth: 2.5,             // 线条宽度
        fillAlpha: 0.6,             // 填充透明度

        // 峰值显示
        showPeaks: false,           // 关闭峰值（线条模式下更好看）

        // 倒影效果
        reflexRatio: 0.5,           // 倒影强度增加到 50%
        reflexAlpha: 0.25,          // 倒影透明度增加
        reflexBright: 1.2,          // 倒影亮度增加
        reflexFit: true,            // 倒影适配容器

        // 平滑度
        smoothing: 0.8,             // 更高的平滑度

        // 振幅响应
        linearAmplitude: true,      // 线性振幅
        linearBoost: 2.5,           // 振幅增益提高到 2.5x

        // 音量控制
        volume: 1,                  // 音量

        // 背景
        bgAlpha: 0,                 // 透明背景

        // 性能
        loRes: false,               // 高分辨率

        // 频率范围
        minFreq: 20,                // 最低频率 20Hz
        maxFreq: 16000,             // 最高频率 16kHz

        // 其他
        showScaleX: false,          // 隐藏 X 轴刻度
        showScaleY: false,          // 隐藏 Y 轴刻度
        ansiBands: false,           // 关闭 ANSI 频段
        channelLayout: 'single',    // 单声道布局
      });

      console.log('✅ AudioMotion initialized:', {
        canvas: motionRef.current.canvas,
        canvasWidth: motionRef.current.canvas.width,
        canvasHeight: motionRef.current.canvas.height,
        audioContext: audioContext
      });

      // 直接连接现有的 analyserNode
      motionRef.current.connectInput(analyserNode);

      console.log('✅ AudioMotion connected to analyserNode');

    } catch (error) {
      console.error('❌ Failed to initialize AudioMotion:', error);
    }

    return () => {
      if (motionRef.current) {
        motionRef.current.disconnectInput();
        motionRef.current.destroy();
        motionRef.current = null;
      }
    };
  }, [analyserNode]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full rounded-lg overflow-hidden bg-gray-900"
      style={{
        width: '100%',
        height: '160px',
        position: 'relative'
      }}
    />
  );
});

AudioVisualizer.displayName = 'AudioVisualizer';

export default AudioVisualizer;
