
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import SunoMusicDemo from './components/SunoMusicDemo';
import './utils/sunoTaskRecovery'; // 加载任务恢复工具

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

// 简单路由：通过 URL 参数切换页面
const urlParams = new URLSearchParams(window.location.search);
const mode = urlParams.get('mode'); // ?mode=suno

const AppComponent = mode === 'suno' ? SunoMusicDemo : App;

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <div>
      {/* 页面切换器 */}
      <div className="fixed top-4 right-4 z-50 flex gap-2">
        <a
          href="?mode=lyria"
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${mode !== 'suno'
            ? 'bg-purple-600 text-white'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
        >
          Lyria (Streaming)
        </a>
        <a
          href="?mode=suno"
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${mode === 'suno'
            ? 'bg-purple-600 text-white'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
        >
          Suno (Mock)
        </a>
      </div>

      <AppComponent />
    </div>
  </React.StrictMode>
);
