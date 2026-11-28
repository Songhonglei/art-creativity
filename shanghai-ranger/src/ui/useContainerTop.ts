import { useEffect, useState } from 'react';
import { withStorageTimeout } from '../game/latestWriter';
import type { MiniToolHost, MiniToolWindowInfo } from '../game/storage';

function contentTop(info?: MiniToolWindowInfo) {
  const buttons = info?.menuButtons;
  const visible = (rect: NonNullable<typeof buttons>['capsule']) =>
    rect && rect.width > 0 && rect.height > 0 && Number.isFinite(rect.bottom);
  const areas = visible(buttons?.capsule) ? [buttons?.capsule] : [buttons?.back, buttons?.me, buttons?.share];
  const bottom = areas.reduce((top, rect) => visible(rect) ? Math.max(top, rect!.bottom) : top, 0);
  const top = info?.safeArea?.top ?? 0;
  const safeTop = Number.isFinite(top) ? Math.max(0, top) : 0;
  // Reserve the first row while the host is still laying out its menu buttons.
  return bottom > 0 ? Math.max(bottom, safeTop) : safeTop + 44;
}

export function useContainerTop(host?: MiniToolHost) {
  const [top, setTop] = useState(() => host ? contentTop(host.launchOptions?.miniToolEnv?.windowInfo) : null);
  useEffect(() => {
    const api = host?.miniTool;
    if (!api?.getWindowInfo) return;
    let request = 0;
    const refresh = async () => {
      const id = ++request;
      try {
        const info = await withStorageTimeout(api.getWindowInfo!());
        if (id === request) setTop(contentTop(info));
      } catch { /* Keep the launch-time or last measured safe area. */ }
    };
    void refresh();
    window.addEventListener('resize', refresh);
    return () => {
      request++;
      window.removeEventListener('resize', refresh);
    };
  }, [host]);
  return top;
}
