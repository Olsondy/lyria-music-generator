// Suno API 认证格式测试工具
// 用于快速测试不同的 Authorization header 格式

const SUNO_API_URL = import.meta.env.VITE_SUNO_API_URL || 'https://example.com/api/generator/suno';
const SUNO_API_TOKEN = import.meta.env.VITE_SUNO_API_TOKEN;

/**
 * 测试不同的认证格式
 */
export async function testAuthFormats() {
  const testPrompt = 'Test music generation';

  const formats = [
    { name: 'Bearer', value: `Bearer ${SUNO_API_TOKEN}` },
    { name: 'Direct', value: SUNO_API_TOKEN },
    { name: 'API-Key', value: `API-Key ${SUNO_API_TOKEN}` },
    { name: 'Token', value: `Token ${SUNO_API_TOKEN}` },
    { name: 'Basic Bearer', value: `Bearer ${btoa(SUNO_API_TOKEN || '')}` },
  ];

  console.log('🧪 Testing different Authorization formats...\n');

  for (const format of formats) {
    try {
      console.log(`Testing: ${format.name}`);
      console.log(`Header: Authorization: ${format.value.substring(0, 30)}...`);

      const response = await fetch(SUNO_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': format.value,
        },
        body: JSON.stringify({
          task: 'generate',
          prompt: testPrompt,
          model: 'chirp-v3-5',
        }),
      });

      const status = response.status;
      const text = await response.text();

      console.log(`✅ Status: ${status}`);
      console.log(`Response: ${text.substring(0, 200)}\n`);

      if (status === 200 || status === 201) {
        console.log(`🎉 SUCCESS! Use format: ${format.name}`);
        return format.name;
      }

    } catch (error: any) {
      console.log(`❌ Error: ${error.message}\n`);
    }
  }

  console.log('❌ All formats failed. Please check your token or API documentation.');
  return null;
}

/**
 * 在浏览器控制台使用:
 * 
 * import { testAuthFormats } from './services/authTester';
 * await testAuthFormats();
 */
