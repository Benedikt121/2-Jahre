/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APPLE_MAPKIT_TOKEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
