// Mock Suno API 响应数据
// 基于真实 API 返回的数据结构

export const mockGenerateResponse = {
  "code": 200,
  "msg": "success",
  "data": {
    "taskId": 63708808
  }
};

// 完整的状态查询响应（从真实 API 复制）
export const mockStatusResponse = {
  "code": 200,
  "msg": "success",
  "data": {
    "status": "success",
    "taskId": 63708808,
    "creatAt": "1769805370",
    "finishAt": "1769805448",
    "data": [
      {
        "status": "complete",
        "title": "Electric Dreams",
        "id": "c00ca799-70de-4fd0-b446-54a81861e501",
        "audio_url": "https://cdn1.suno.ai/c00ca799-70de-4fd0-b446-54a81861e501.mp3",
        "image_url": "https://cdn2.suno.ai/image_c00ca799-70de-4fd0-b446-54a81861e501.jpeg",
        "metadata": {
          "prompt": "Upbeat electronic dance music with deep bass",
          "duration": 38.28
        }
      },
      {
        "status": "complete",
        "title": "",
        "id": "1d7fbee4-8ea8-47af-8cc5-d503d60b47cb",
        "audio_url": "https://cdn1.suno.ai/1d7fbee4-8ea8-47af-8cc5-d503d60b47cb.mp3",
        "image_url": "https://cdn2.suno.ai/image_1d7fbee4-8ea8-47af-8cc5-d503d60b47cb.jpeg",
        "metadata": {
          "prompt": "Upbeat electronic dance music with deep bass",
          "duration": 33.64
        }
      }
    ]
  }
};

// 模拟不同阶段的状态
export const mockStatusResponses = {
  // 处理中
  processing: {
    "code": 200,
    "msg": "success",
    "data": {
      "status": "processing",
      "taskId": 63708808,
      "progress": 50,
      "data": []
    }
  },

  // 完成（使用真实数据）
  completed: mockStatusResponse
};
