import { useEffect, useState } from 'react';
import { withStorageTimeout } from '../game/latestWriter';
import type { MiniToolHost, MiniToolWindowInfo } from '../game/storage';

export const TOUCH_HUD_WIDTH = 144;

function contentInsets(info?: MiniToolWindowInfo) {
  const buttons = info?.menuButtons;
  const visible = (rect: NonNullable<typeof buttons>['capsule']): rect is NonNullable<typeof rect> =>
    Boolean(rect && rect.width > 0 && rect.height > 0 && Number.isFinite(rect.bottom));
  const areas = (visible(buttons?.capsule) ? [buttons.capsule] : [buttons?.back, buttons?.me, buttons?.share]).filter(visible);
  const bottom = areas.reduce((top, rect) => Math.max(top, rect.bottom), 0);
  const safe = info?.safeArea;
  const width = info?.windowWidth ?? window.innerWidth;
  const height = info?.windowHeight ?? window.innerHeight;
  const safeTop = Number.isFinite(safe?.top) ? Math.max(0, safe!.top) : 0;
  const nearInset = (edge: number | undefined, extent: number) =>
    edge !== undefined && edge > 0 && edge < extent ? edge : 0;
  const farInset = (edge: number | undefined, extent: number) =>
    edge !== undefined && edge > 0 && edge < extent ? extent - edge : 0;
  const gesture = info?.gestureArea;
  const gestureEdge = gesture?.left === 0 && gesture.height > 0 ? gesture.right : undefined;
  const left = nearInset(Math.max(safe?.left ?? 0, gestureEdge ?? 0), width);
  // Only native controls that cross the left HUD's footprint push it down.
  const hudBottom = areas.reduce((top, rect) => {
    const start = rect.left ?? (rect.right === undefined ? undefined : rect.right - rect.width);
    if (start !== undefined && (start >= left + 12 + TOUCH_HUD_WIDTH || start + rect.width <= left + 4)) return top;
    return Math.max(top, rect.bottom);
  }, safeTop);
  // Reserve the first row while the host is still laying out its menu buttons.
  return {
    top: bottom > 0 ? Math.max(bottom, safeTop) : safeTop + 44,
    hudTop: bottom > 0 ? hudBottom : safeTop + 44,
    left,
    right: farInset(safe?.right, width),
    bottom: farInset(safe?.bottom, height),
  };
}

export function useContainerInsets(host?: MiniToolHost) {
  const [insets, setInsets] = useState(() => host ? contentInsets(host.launchOptions?.miniToolEnv?.windowInfo) : null);
  useEffect(() => {
    const api = host?.miniTool;
    if (!api?.getWindowInfo) return;
    let request = 0;
    const refresh = async () => {
      const id = ++request;
      try {
        const info = await withStorageTimeout(api.getWindowInfo!());
        if (id === request) setInsets(contentInsets(info));
      } catch { /* Keep the launch-time or last measured safe area. */ }
    };
    void refresh();
    window.addEventListener('resize', refresh);
    window.addEventListener('orientationchange', refresh);
    window.visualViewport?.addEventListener('resize', refresh);
    return () => {
      request++;
      window.removeEventListener('resize', refresh);
      window.removeEventListener('orientationchange', refresh);
      window.visualViewport?.removeEventListener('resize', refresh);
    };
  }, [host]);
  return insets;
}
