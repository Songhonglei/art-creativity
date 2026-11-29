import { latestWriter, withStorageTimeout } from './latestWriter';

interface Rect { top: number; bottom: number; left?: number; right?: number; width: number; height: number }
export interface MiniToolWindowInfo {
  windowWidth?: number;
  windowHeight?: number;
  safeArea?: Rect;
  gestureArea?: Rect;
  menuButtons?: Partial<Record<'capsule' | 'back' | 'me' | 'share', Rect | null>>;
}
interface LaunchOptions { miniToolEnv?: { buildVersion?: number | string; windowInfo?: MiniToolWindowInfo } }
export interface MiniToolHost {
  launchOptions?: LaunchOptions;
  miniTool?: {
    getLaunchOptions?: () => Promise<LaunchOptions>;
    getWindowInfo?: () => Promise<MiniToolWindowInfo>;
    getStorage?: (options: { key: string }) => Promise<{ data: string | null; errMsg?: string }>;
    setStorage?: (options: { key: string; data: string }) => Promise<{ errMsg?: string } | undefined>;
  };
}
export interface GameStorage {
  label: string;
  get(key: string): Promise<string | null>;
  set(key: string, value: string): void | Promise<void>;
  readLegacy?(key: string): string | null;
}

const readError = '本地存档暂时读不到，请重新加载后重试。原存档未覆盖。';
const unavailable = '小红书本地存档接口暂不可用，请更新小红书 App 或重新打开小工具。原存档未覆盖。';

export async function createGameStorage(host?: MiniToolHost, browser?: Pick<Storage, 'getItem' | 'setItem'>): Promise<GameStorage> {
  const api = host?.miniTool;
  let build = Number(host?.launchOptions?.miniToolEnv?.buildVersion);
  if (!(build > 0 && Number.isSafeInteger(build)) && typeof api?.getLaunchOptions === 'function') {
    try {
      const options = await withStorageTimeout(api.getLaunchOptions());
      build = Number(options.miniToolEnv?.buildVersion);
    } catch {
      build = NaN;
    }
  }
  if (host && !(Number.isSafeInteger(build) && build > 0)) throw Error(unavailable);
  if (host && Math.floor(build / 1000) >= 9460) {
    if (typeof api?.getStorage !== 'function' || typeof api.setStorage !== 'function') throw Error(unavailable);
    const queues = new Map<string, ReturnType<typeof latestWriter<string>>>();
    return {
      label: '小工具本地缓存',
      async get(key) {
        try {
          const result = await withStorageTimeout(api.getStorage!({ key }));
          if (result?.errMsg !== undefined && result.errMsg !== 'getStorage:ok') throw Error(readError);
          if (result?.data === '' || result?.data === null) return null;
          if (typeof result?.data === 'string') return result.data;
        } catch { /* A failed native read must never fall back to browser storage. */ }
        throw Error(readError);
      },
      set(key, data) {
        let write = queues.get(key);
        if (!write) {
          write = latestWriter<string>(async value => {
            const result = await api.setStorage!({ key, data: value });
            if (result?.errMsg !== 'setStorage:ok') throw Error('本地存储未确认写入，请重试保存。');
          });
          queues.set(key, write);
        }
        return write(data);
      },
      readLegacy(key) {
        try { return browser?.getItem(key) ?? null; } catch { return null; }
      },
    };
  }
  return {
    label: '本机浏览器',
    async get(key) {
      try {
        if (!browser) throw Error('Storage unavailable');
        return browser.getItem(key);
      } catch {
        throw Error('本地存档暂时读不到，请检查存储权限后重新加载。原存档未覆盖。');
      }
    },
    set(key, value) {
      if (!browser) throw Error('Storage unavailable');
      browser.setItem(key, value);
    },
  };
}
