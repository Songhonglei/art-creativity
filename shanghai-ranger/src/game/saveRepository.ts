import { readProgress, SAVE_KEY } from './simulation';
import { latestWriter } from './latestWriter';
import type { GameStorage } from './storage';
import type { Progress } from './types';

export const SAVE_SLOTS = { primary: 'shanghai-ranger-progress-v1', backup: 'shanghai-ranger-progress-v1-backup', migration: 'shanghai-ranger-legacy-import', quarantine: 'shanghai-ranger-damaged-save' } as const;
interface Envelope { format: 1; savedAt: number; progress: Progress; checksum: string }
function checksum(savedAt: number, progress: Progress) {
  const payload = JSON.stringify({ savedAt, progress }); let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) hash = Math.imul(hash ^ payload.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16);
}
export function encodeSave(progress: Progress, savedAt: number) {
  return JSON.stringify({ format: 1, savedAt, progress, checksum: checksum(savedAt, progress) } satisfies Envelope);
}
function decode(raw: string): Envelope {
  const value = JSON.parse(raw);
  if (value?.format !== 1 || !Number.isFinite(value.savedAt) || !value.progress) throw Error('存档版本或内容异常');
  if (value.checksum !== checksum(value.savedAt, value.progress)) throw Error('存档校验不一致');
  return { format: 1, savedAt: value.savedAt, progress: readProgress(JSON.stringify(value.progress)), checksum: value.checksum };
}
export class SaveReadError extends Error {
  constructor(message: string, readonly originals: Record<string, string | null>) { super(message); }
}
function readCopies(originals: Record<string, string | null>) {
  const valid: { slot: string; data: Envelope; raw: string }[] = [];
  for (const [slot, raw] of Object.entries(originals)) if (raw !== null) {
    try { valid.push({ slot, data: decode(raw), raw }); } catch { /* Preserve unreadable copies. */ }
  }
  // A format from a future application must not be overwritten by this version.
  const future = Object.values(originals).some(raw => {
    try { if (raw === null) return false; const value = JSON.parse(raw); return (value?.format !== undefined && value.format !== 1) || (value?.progress?.version !== undefined && ![1, 2, 3].includes(value.progress.version)); }
    catch { return false; }
  });
  if (future) throw new SaveReadError('存档来自其他版本。原存档未覆盖，请使用对应版本，或粘贴有效存档恢复。', originals);
  if (!valid.length && Object.values(originals).some(raw => raw !== null)) {
    throw new SaveReadError('存档暂时无法读取，原始内容已保留。请留存原始内容，或粘贴有效存档恢复。', originals);
  }
  return valid.sort((a, b) => b.data.savedAt - a.data.savedAt);
}

export async function openSaveRepository(storage: GameStorage) {
  const [primary, backup] = await Promise.all([storage.get(SAVE_SLOTS.primary), storage.get(SAVE_SLOTS.backup)]);
  const originals = { [SAVE_SLOTS.primary]: primary, [SAVE_SLOTS.backup]: backup };
  const valid = readCopies(originals);
  const current = valid[0];
  let progress: Progress, notice = '', migration: string | null = null;
  let lastStamp = current?.data.savedAt ?? 0;
  let repairSlot: keyof typeof originals | null = null;
  if (current) {
    progress = current.data.progress;
    const other = current.slot === SAVE_SLOTS.primary ? SAVE_SLOTS.backup : SAVE_SLOTS.primary;
    if (originals[other] !== current.raw) {
      repairSlot = other;
      if (other === SAVE_SLOTS.primary) notice = '已从最近有效备份恢复进度。';
    }
  } else {
    const nativeLegacy = await storage.get(SAVE_KEY);
    const browserCopy = nativeLegacy === null ? readCopies({
      [SAVE_SLOTS.primary]: storage.readLegacy?.(SAVE_SLOTS.primary) ?? null,
      [SAVE_SLOTS.backup]: storage.readLegacy?.(SAVE_SLOTS.backup) ?? null,
    })[0] : undefined;
    migration = nativeLegacy ?? browserCopy?.raw ?? storage.readLegacy?.(SAVE_KEY) ?? null;
    lastStamp = browserCopy?.data.savedAt ?? 0;
    try { progress = browserCopy?.data.progress ?? readProgress(migration); }
    catch (error) { throw new SaveReadError(error instanceof Error ? error.message : '旧存档无法读取。', { ...originals, [SAVE_KEY]: migration }); }
  }
  let protect = repairSlot !== null && originals[repairSlot] !== null && valid.length === 1;
  const verify = async (key: string, raw: string) => {
    if (await storage.get(key) !== raw) throw Error('本地存档读回校验失败，请重试保存。');
  };
  const write = latestWriter<{ raw: string | null; restoreText?: string }>(async ({ raw, restoreText }) => {
    if (restoreText) {
      const [primary, backup] = await Promise.all([storage.get(SAVE_SLOTS.primary), storage.get(SAVE_SLOTS.backup)]);
      await restoreSaveFile(storage, restoreText, { [SAVE_SLOTS.primary]: primary, [SAVE_SLOTS.backup]: backup });
      return;
    }
    if (protect) {
      await storage.set(SAVE_SLOTS.quarantine, JSON.stringify(originals));
      protect = false;
    }
    if (repairSlot && current) {
      await storage.set(repairSlot, current.raw);
      await verify(repairSlot, current.raw);
      repairSlot = null;
    }
    if (raw === null) return;
    // The older primary is still readable if the app closes between the two writes.
    await storage.set(SAVE_SLOTS.backup, raw);
    await storage.set(SAVE_SLOTS.primary, raw);
    if (migration !== null) {
      await Promise.all([verify(SAVE_SLOTS.primary, raw), verify(SAVE_SLOTS.backup, raw)]);
      await storage.set(SAVE_SLOTS.migration, migration);
      migration = null;
    }
  }, 12000);
  const save = (value: Progress) => {
    lastStamp = Math.max(Date.now(), lastStamp + 1);
    return write({ raw: encodeSave(value, lastStamp) });
  };
  return {
    progress, notice, save,
    restore: (text: string) => write({ raw: null, restoreText: text }),
    initialize: () => migration !== null ? save(progress) : repairSlot ? write({ raw: null }) : undefined,
  };
}

export function readImportedProgress(text: string) {
  if (!text.trim() || text.length > 1024 * 1024) throw Error('存档内容无效');
  const parsed = JSON.parse(text);
  return parsed?.format === 1 ? decode(text).progress : readProgress(text);
}

export async function restoreSaveFile(storage: GameStorage, text: string, originals: Record<string, string | null>) {
  const raw = encodeSave(readImportedProgress(text), Date.now());
  await storage.set(SAVE_SLOTS.quarantine, JSON.stringify(originals));
  try {
    await storage.set(SAVE_SLOTS.backup, raw);
    await storage.set(SAVE_SLOTS.primary, raw);
    if (await storage.get(SAVE_SLOTS.primary) !== raw || await storage.get(SAVE_SLOTS.backup) !== raw) throw Error('存档读回校验失败');
  } catch (error) {
    await Promise.allSettled([SAVE_SLOTS.primary, SAVE_SLOTS.backup].map(slot => {
      const previous = originals[slot];
      return previous == null ? undefined : storage.set(slot, previous);
    }));
    throw error;
  }
}
