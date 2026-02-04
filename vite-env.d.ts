/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUNO_API_URL: string
  readonly VITE_SUNO_API_TOKEN: string
  readonly VITE_USE_MOCK_SUNO: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
