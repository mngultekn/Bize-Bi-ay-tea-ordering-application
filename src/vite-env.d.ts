/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  readonly VITE_WS_BASE_URL: string
  readonly VITE_DEV_MODE: string
  readonly VITE_DEBUG_LEVEL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
