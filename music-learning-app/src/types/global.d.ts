// Global type definitions
declare global {
  interface Navigator {
    vibrate?: (pattern: number | number[]) => boolean;
  }

  interface Window {
    AudioContext: typeof AudioContext;
    webkitAudioContext: typeof AudioContext;
  }
}

export {};