import React, { useState } from 'react';
import { generateMusicWithMock as generateMusic, isMockMode } from '../services/sunoServiceWithMock';
import { BackgroundVideoRenderer } from '../utils/backgroundRenderer';
import { PlayIcon, DownloadIcon, LoadingIcon, MagicWandIcon, VideoIcon } from './Icons';
import MusicPlayer from './MusicPlayer';

const SunoMusicDemo: React.FC = () => {
  const [prompt, setPrompt] = useState('Upbeat electronic dance music with deep bass');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generatingTitle, setGeneratingTitle] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isRenderingVideo, setIsRenderingVideo] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);

  const rendererRef = React.useRef<BackgroundVideoRenderer | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setAudioUrl(null);
    setVideoUrl(null);
    setRenderProgress(0);
    setGenerationProgress(0);

    // 生成假标题（基于prompt前几个词）
    const words = prompt.split(' ').slice(0, 3);
    const fakeTitle = words.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    setGeneratingTitle(fakeTitle || 'Untitled Song');

    try {
      // 模拟初始进度
      setGenerationProgress(10);

      // 1. 生成音乐
      console.log('🎵 Generating music...');

      // 启动进度模拟
      const progressInterval = setInterval(() => {
        setGenerationProgress(prev => {
          if (prev >= 90) return prev;
          return prev + Math.random() * 10;
        });
      }, 1000);

      const musicUrl = await generateMusic({ prompt });

      clearInterval(progressInterval);
      setGenerationProgress(100);
      setAudioUrl(musicUrl);

      // 2. 立即在后台开始渲染视频
      startBackgroundRendering(musicUrl);

    } catch (error: any) {
      console.error('Generation failed:', error);
      alert(`Failed to generate music: ${error.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const startBackgroundRendering = async (audioUrl: string) => {
    setIsRenderingVideo(true);

    try {
      rendererRef.current = new BackgroundVideoRenderer();
      const videoBlob = await rendererRef.current.renderVideo(
        audioUrl,
        (progress) => setRenderProgress(progress)
      );

      setVideoUrl(videoBlob);
      console.log('✅ Background video ready!');
    } catch (error) {
      console.error('❌ Background rendering failed:', error);
    } finally {
      setIsRenderingVideo(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4 pb-24">
      <div className="w-full max-w-2xl bg-gray-800 rounded-2xl shadow-2xl p-6 md:p-8 space-y-6">
        <header className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
            Suno AI Music Demo
          </h1>
          <p className="text-gray-400 mt-2 text-sm">
            {isMockMode() ? '🔧 Mock Mode (No API Costs)' : '✅ Real Suno API'}
          </p>
        </header>

        {/* 输入区 */}
        <div className="space-y-4">
          <div>
            <label htmlFor="prompt" className="block text-sm font-medium text-gray-300 mb-2">
              Music Prompt
            </label>
            <textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isGenerating}
              placeholder="Describe the music you want..."
              className="w-full h-24 p-3 bg-gray-700 border-2 border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors disabled:opacity-50"
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={isGenerating || !prompt}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg shadow-lg hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isGenerating ? <LoadingIcon /> : <MagicWandIcon />}
            {isGenerating ? 'Generating... (may take 30-60s)' : 'Generate Music'}
          </button>

          {/* 生成进度条 */}
          {isGenerating && (
            <div className="bg-gray-700/50 rounded-lg p-4 space-y-2">
              {/* 标题 */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <LoadingIcon />
                  <span className="text-sm font-medium text-gray-200">
                    {generatingTitle}
                  </span>
                </div>
                <span className="text-xs font-mono text-purple-400">
                  {Math.round(generationProgress)}%
                </span>
              </div>

              {/* 进度条 */}
              <div className="w-full bg-gray-600 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${generationProgress}%` }}
                />
              </div>

              {/* 提示文字 */}
              <p className="text-xs text-gray-400">
                Creating your music... This may take 30-60 seconds
              </p>
            </div>
          )}
        </div>

        {/* 结果区 */}
        {audioUrl && (
          <div className="space-y-4 pt-4 border-t border-gray-700">
            <div className="flex flex-wrap gap-3 justify-center">
              {/* 下载音频 */}
              <a
                href={audioUrl}
                download="music.mp3"
                className="flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors"
              >
                <DownloadIcon />
                Download Audio
              </a>

              {/* 分享视频（仅在完成时显示） */}
              {videoUrl && (
                <a
                  href={videoUrl}
                  download="music-video.webm"
                  className="flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white bg-gradient-to-r from-orange-600 to-red-600 rounded-lg hover:from-orange-700 hover:to-red-700 transition-all shadow-lg"
                >
                  <VideoIcon />
                  Share Video
                </a>
              )}
            </div>

            {/* 仅在视频完成时显示提示 */}
            {videoUrl && !isRenderingVideo && (
              <div className="bg-green-900/20 border border-green-700 rounded-lg p-3">
                <p className="text-sm text-green-400">
                  ✅ Video is ready to share!
                </p>
              </div>
            )}
          </div>
        )}

        {/* 说明 */}
        <div className="bg-blue-900/20 border border-blue-700 rounded-lg p-4 text-sm text-blue-200">
          <p className="font-semibold mb-2">💡 How it works:</p>
          <ol className="list-decimal list-inside space-y-1 text-xs">
            <li>Click "Generate Music" → Suno API creates audio (~30-60s)</li>
            <li>Music auto-plays in bottom player</li>
            <li>Video renders silently in background</li>
            <li>Once video is ready, share button appears!</li>
          </ol>
        </div>

        <div className="bg-green-900/20 border border-green-700 rounded-lg p-4 text-sm text-green-200">
          <p className="font-semibold mb-1">✅ {isMockMode() ? 'Mock Mode' : 'Real API Connected'}!</p>
          <p className="text-xs">
            {isMockMode()
              ? 'Using mock data for testing (no API costs)'
              : 'Using model: suno_v35'
            }
          </p>
        </div>
      </div>

      {/* 底部音乐播放器 */}
      {audioUrl && <MusicPlayer audioUrl={audioUrl} />}
    </div>
  );
};

export default SunoMusicDemo;
