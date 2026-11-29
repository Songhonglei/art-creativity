import { describe,expect,it,vi } from 'vitest';
import { createGameStorage } from './storage';
import { Simulation,DEFAULT_PROGRESS } from './simulation';
import { openSaveRepository, SAVE_SLOTS } from './saveRepository';

const confirmed = { errMsg: 'setStorage:ok' };
function browser(){const data=new Map<string,string>();return {getItem:vi.fn((key:string)=>data.get(key)??null),setItem:vi.fn((key:string,value:string)=>{data.set(key,value);})};}
const tick=()=>new Promise<void>(resolve=>setTimeout(resolve,0));
describe('小工具本地缓存与浏览器降级',()=>{
  it('普通浏览器读写同步持久化，拒绝读写准确报错',async()=>{const local=browser(),s=await createGameStorage(undefined,local);s.set('game','{}');expect(await s.get('game')).toBe('{}');local.setItem.mockImplementation(()=>{throw Error('quota');});expect(()=>s.set('game','[]')).toThrow();local.getItem.mockImplementation(()=>{throw Error('blocked');});await expect(s.get('game')).rejects.toThrow('原存档未覆盖');await expect((await createGameStorage()).get('game')).rejects.toThrow();});
  it('9.46以上优先原生API，忽略buildVersion末三位，未满足版本用浏览器',async()=>{const local=browser(),getStorage=vi.fn(async()=>({data:'native'})),setStorage=vi.fn(async()=>confirmed);const host={launchOptions:{miniToolEnv:{buildVersion:9462004}},miniTool:{getStorage,setStorage}};const native=await createGameStorage(host,local);expect(native.label).toBe('小工具本地缓存');expect(await native.get('game')).toBe('native');await native.set('game','{}');expect(setStorage).toHaveBeenCalledWith({key:'game',data:'{}'});expect(local.setItem).not.toHaveBeenCalled();host.launchOptions.miniToolEnv.buildVersion=9459999;expect((await createGameStorage(host,local)).label).toBe('本机浏览器');});
  it('查询异步版本，未知版本或新版接口缺失时禁止浏览器降级', async () => {
    const local = browser();
    const getLaunchOptions = vi.fn(async () => ({ miniToolEnv: { buildVersion: 9491004 } }));
    const api = { getLaunchOptions, getStorage: vi.fn(async () => ({ data: null })), setStorage: vi.fn(async () => confirmed) };
    expect((await createGameStorage({ miniTool: api }, local)).label).toBe('小工具本地缓存');
    await expect(createGameStorage({ launchOptions: { miniToolEnv: { buildVersion: 9491004 } } }, local)).rejects.toThrow('接口暂不可用');
    getLaunchOptions.mockRejectedValue(Error());
    await expect(createGameStorage({ miniTool: api }, local)).rejects.toThrow('接口暂不可用');
    expect(local.getItem).not.toHaveBeenCalled();
    expect(local.setItem).not.toHaveBeenCalled();
  });
  it('iOS 空字符串是空槽，可开新档并保存后重开', async () => {
    const data = new Map<string, string>();
    const native = await createGameStorage({
      launchOptions: { miniToolEnv: { buildVersion: '9550001' } },
      miniTool: {
        getStorage: async ({ key }) => ({ data: data.get(key) ?? '', errMsg: 'getStorage:ok' }),
        setStorage: async ({ key, data: raw }) => { data.set(key, raw); return confirmed; },
      },
    }, browser());
    const repository = await openSaveRepository(native);
    expect(repository.progress.level).toBe(1);
    await repository.save({ ...repository.progress, pet: 'shiba' });
    expect((await openSaveRepository(native)).progress.pet).toBe('shiba');
    expect(data.get(SAVE_SLOTS.primary)).toBe(data.get(SAVE_SLOTS.backup));
  });
  it('原生读失败不读浏览器旧档，空槽由迁移逻辑单独处理', async () => {
    const local = browser();
    local.setItem('game', 'old');
    const getStorage = vi.fn<() => Promise<{ data: string | null; errMsg?: string }>>(async () => ({ data: null }));
    const host = { launchOptions: { miniToolEnv: { buildVersion: 9460000 } }, miniTool: { getStorage, setStorage: async () => confirmed } };
    const storage = await createGameStorage(host, local);
    expect(await storage.get('game')).toBeNull();
    getStorage.mockResolvedValueOnce({ data: '', errMsg: 'getStorage:fail' });
    await expect(storage.get('game')).rejects.toThrow('原存档未覆盖');
    getStorage.mockRejectedValueOnce(Error('native-read'));
    await expect(openSaveRepository(storage)).rejects.toThrow('原存档未覆盖');
    expect(local.getItem).not.toHaveBeenCalled();
  });
  it('同一key串行提交不可变载荷，失败后仍可重试',async()=>{const calls:string[]=[],releases:(()=>void)[]=[];const s=await createGameStorage({launchOptions:{miniToolEnv:{buildVersion:9460000}},miniTool:{getStorage:async()=>({data:null}),setStorage:({data})=>{calls.push(data);return new Promise<typeof confirmed>(resolve=>releases.push(()=>resolve(confirmed)));}}},browser());const first=s.set('game','old'),second=s.set('game','new');await tick();expect(calls).toEqual(['old']);releases.shift()!();await first;await tick();expect(calls).toEqual(['old','new']);releases.shift()!();await second;});
  it('原生写失败不冒充保存成功，重试保存当前成长',async()=>{let fail=true,stored='';const storage=await createGameStorage({launchOptions:{miniToolEnv:{buildVersion:9460000}},miniTool:{getStorage:async()=>({data:null}),setStorage:async({data})=>{if(fail)return {errMsg:'setStorage:fail'};stored=data;return confirmed;}}},browser());const sim=new Simulation(DEFAULT_PROGRESS,undefined,p=>storage.set('game',JSON.stringify(p)));sim.setPet('corgi');expect(sim.saveStatus).toBe('saving');await sim.pendingSave;expect(sim.saveStatus).toBe('failed');sim.progress.pets.corgi.xp=12;fail=false;sim.retrySave();await sim.pendingSave;expect(sim.saveStatus).toBe('saved');expect(JSON.parse(stored).pets.corgi.xp).toBe(12);});
  it('较早保存的回执不能覆盖较新保存失败的状态',async()=>{let resolveFirst:()=>void=()=>{};let call=0;const sim=new Simulation(DEFAULT_PROGRESS,undefined,()=>++call===1?new Promise<void>(resolve=>{resolveFirst=resolve;}):Promise.reject(Error('quota')));sim.setPet('corgi');sim.setPet('shiba');await sim.pendingSave;expect(sim.saveStatus).toBe('failed');resolveFirst();await tick();expect(sim.saveStatus).toBe('failed');});
});
