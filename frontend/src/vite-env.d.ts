/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_VIDEO_ORIGINALE_URL?: string;
  readonly VITE_VIDEO_YOLO_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}