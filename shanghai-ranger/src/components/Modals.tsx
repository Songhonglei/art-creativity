import { Wardrobe } from './Wardrobe';
import { ActionIcon } from './ActionIcon';
import { HERO_MAX_LEVEL, heroUpgradeCost, heroUpgradeReward } from '../game/heroProgress';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, BookOpen, Check, Coins, Compass, Copy, Crosshair, Diamond, FileArrowDown, FileArrowUp, Gauge, GearSix, Hammer, Heart, List, LockSimple, MapPin, MapTrifold, MoonStars, PawPrint, Question, Shield, SlidersHorizontal, SpeakerHigh, Star, Sword, TShirt, Umbrella, Waveform, Wrench, Wind, CloudFog, CloudRain, WarningCircle, X } from '@phosphor-icons/react';
import { Emblem, MonsterGlyph, WeaponArt } from './Emblem';
import { Key, StatusContent } from './Hud';
import { WorldMap } from './WorldMap';
import { PetContent } from './PetContent';
import { ROSTER, WEAPONS, monsterBehavior, weaponUnlocked } from '../game/simulation';
import { districtName } from '../game/districts';
import type { Snapshot, Settings } from '../game/types';
import type { Engine } from '../game/engine';
import type { ModalName } from '../App';
import { readImportedProgress } from '../game/saveRepository';
import { availableRecoveryUpgrade, recoveryHint } from '../game/recovery';

type Props = { saveWarning?: ReactNode; modal: ModalName; s: Snapshot; engine: Engine | null; settings: Settings; setSettings: (s: Settings) => void; toggleSound: () => void; close: () => void; open: (m: ModalName) => void; retry?: () => void; upgradeReady: boolean; importSave: (raw: string) => Promise<void> };

const menuItems = [
  { modal: 'map', label: '街区地图', icon: MapTrifold },
  { modal: 'guide', label: '夜巡手册', icon: BookOpen },
  { modal: 'forge', label: '强化所', icon: Wrench },
  { modal: 'pets', label: '江湖宠物', icon: PawPrint },
  { modal: 'settings', label: '设置', icon: GearSix },
  { modal: 'help', label: '玩法说明', icon: Question },
] as const;

export function Modal({ modal, s, engine, settings, setSettings, toggleSound, close, open, saveWarning, retry, upgradeReady, importSave }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const list = Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex="0"]') ?? []).filter(el => {
        const closed = el.closest('details:not([open])');
        return (!closed || closed.querySelector('summary') === el) && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
      });
      if (!list?.length) return;
      const index = list.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      list[index < 0 ? e.shiftKey ? list.length - 1 : 0 : (index + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus();
    };
    document.addEventListener('keydown', trap); return () => { document.removeEventListener('keydown', trap); previous?.focus(); };
  }, [modal]);
  const titles = { map: '街区一览', guide: '夜巡手册', forge: '侠客强化所', wardrobe: '侠客衣橱', settings: '夜巡设置', help: '夜行指南', pets: '江湖宠物', menu: '夜巡菜单', status: '夜巡状态' };
  const labels = { map: '上海街区地图', guide: '街坊委托', forge: '强化所', wardrobe: '试穿与换装', settings: '', help: '侠客手册', pets: '伙伴成长', menu: '', status: '' };
  const icons = { map: Compass, guide: BookOpen, forge: Wrench, wardrobe: TShirt, settings: GearSix, help: Sword, pets: PawPrint, menu: List, status: Heart }; const Icon = icons[modal];
  return <div className="modal-backdrop" onPointerDown={e => { if (e.target === e.currentTarget) close(); }}>
    <div className={`modal-panel modal-${modal}`} role="dialog" aria-modal="true" aria-labelledby="modal-title" tabIndex={-1} ref={ref}>
      <div className="modal-header">
        <div>
          {labels[modal] && <span className="eyebrow gold"><Icon size={14} />{labels[modal]}</span>}
          <h2 id="modal-title">{modal === 'settings' && <Icon size={22} weight="light" aria-hidden="true" />}{titles[modal]}</h2>
        </div>
        <button className="close-button" onClick={close} aria-label="关闭菜单"><X size={20} /><Key>ESC</Key></button>
      </div>
      <div className="modal-scroll">
        {saveWarning}
        {modal === 'map' && <MapContent s={s} engine={engine} close={close} />}
        {modal === 'guide' && <GuideContent s={s} />}
        {(modal === 'forge' || modal === 'wardrobe') && <ForgeContent s={s} engine={engine} open={open} settings={settings} initialTab={modal === 'wardrobe' ? 'skins' : undefined} />}
        {modal === 'settings' && <SettingsContent settings={settings} setSettings={setSettings} toggleSound={toggleSound} open={open} engine={engine} importSave={importSave} />}
        {modal === 'help' && <HelpContent />}
        {modal === 'pets' && <PetContent s={s} engine={engine} />}
        {modal === 'menu' && <div className="touch-menu-list">{menuItems.map(({ modal: target, label, icon: ItemIcon }) =>
          <button key={target} type="button" onClick={() => open(target)}><ItemIcon size={20} />{label}{target === 'forge' && upgradeReady && <small>可强化</small>}</button>
        )}</div>}
        {modal === 'status' && <StatusContent s={s} engine={engine} open={open} />}
        <div className="modal-footer"><span><span className="tiny-dot" />夜巡已暂停</span>{s.dead ? <button className="primary-button recovery-forge-retry" onClick={retry}>再试一次<ArrowRight size={16}/></button> : s.questPhase === 'complete' ? <button className="text-button" onClick={() => { engine?.reset(); close(); }}>下一轮夜巡 <ArrowRight size={13} /></button> : <span>上海 · 夜色街区 <Diamond size={8} /></span>}</div>
      </div>
    </div>
  </div>;
}

function MapContent({ s, engine, close }: { s: Snapshot; engine: Engine | null; close: () => void }) {
  const clue = s.resources.find(r => r.kind === 'clue' && !r.collected);
  const clueDistance = clue ? Math.round(Math.hypot(clue.x - s.player.x, clue.z - s.player.z)) : 0;
  return <div className="map-content"><div className="map-canvas"><WorldMap snapshot={s} large /><span className="map-scale">0 ━━━━━ 50 米</span></div><aside className="map-info"><span className="eyebrow">上海 · {districtName(s.player.x, s.player.z)}</span><h3>{s.questDistrict}<small>夜巡委托</small></h3><p>脱战后跟地图红点和虚线找下一步。橙点是游荡目标，侠义二级起，紫点提示高级目标。奶茶有单独标记。</p><div className="map-info-weather"><MoonStars size={22} /><span>{s.weather}<small>{s.monsterElite ? `精英夜 · 悬赏 ${s.questReward} 元` : `当前天象 · 悬赏 ${s.questReward} 元`}</small></span></div><div className="map-legend"><span><MapPin />你的位置</span><span><Diamond />{s.questPhase === 'tracking' ? `下一处线索 · ${clueDistance} 米` : s.targetRevealed ? `${s.monsterName} · ${Math.round(s.monsterDistance)} 米` : '目标尚未现身'}</span><span><ActionIcon kind="heal"/>奶茶补给</span><span><Crosshair />橙点为游荡目标</span><span><Diamond />红点为下一步任务</span><span><Shield />街坊求助与大排档</span></div><button className="primary-button" disabled={s.combat} onClick={() => { engine?.returnToCamp(); close(); }}><ActionIcon kind="camp" size={20}/>{s.combat ? '交战中无法返回' : '回大排档吃夜宵'}<ArrowRight size={15} /></button><small className="muted">在大排档坐下可回满气血与奶茶，并推进天象变化。</small></aside></div>;
}

function GuideContent({ s }: { s: Snapshot }) {
  const [tab, setTab] = useState<'quest' | 'monster' | 'story'>('quest');
  const entry = ROSTER[s.hunt % ROSTER.length];
  const behavior = monsterBehavior(entry.kind);
  const behaviorTip = behavior === 'vehicle' ? '转向慢、冲撞远。把它引到建筑或街角，撞墙后会硬直 2.6 秒。'
    : behavior === 'bruiser' ? '近身缠斗且会格挡。普攻会被大幅减伤，保留体力用重击破防。'
      : behavior === 'elite' ? '前摇短、收势快，低血量更早暴怒。不要盲目连击，配合宠物技寻找窗口。'
        : '转向灵活、扑击频繁。保持侧面移动，短前摇后立刻闪避。';
  return <><div className="panel-tabs"><button className={tab === 'quest' ? 'active' : ''} onClick={() => setTab('quest')}>当前委托</button><button className={tab === 'monster' ? 'active' : ''} onClick={() => setTab('monster')}>祸害档案</button><button className={tab === 'story' ? 'active' : ''} onClick={() => setTab('story')}>夜巡手记</button></div>
    {tab === 'quest' && <div className="guide-content"><div className="guide-plate"><Emblem /><span>街坊委托</span><span className="plate-number">{String(s.hunt + 1).padStart(3, '0')}</span><div className="plate-stars"><Star weight="fill" /><Star weight="fill" /><Star /></div></div><div className="guide-copy"><span className="eyebrow gold">上海夜巡 · {s.questDistrict}{s.monsterElite ? ' · 精英夜' : ''}</span><h3>夜色巡逻</h3><p>夜色里总有些讨厌东西出来祸害街坊：翻包的野猫、乱扑的野狗、无牌电驴、炸街鬼火、地痞流氓……循着痕迹找到它们，统统制伏。</p><blockquote>“这座城市不缺英雄，缺的是愿意多管闲事的人。”<cite>—— 大排档老板娘</cite></blockquote><div className="assignment-list"><div><span className={s.tracked === 3 ? 'complete' : ''}>{s.tracked === 3 ? <Check /> : '01'}</span><section><strong>读懂街区</strong><p>跟着金色光点走，靠近可疑痕迹后<span className="keyboard-hint">按 E</span><span className="touch-hint">点「交互」</span>收集线索。</p></section></div><div><span className={s.monsterHealth === 0 ? 'complete' : ''}>{s.monsterHealth === 0 ? <Check /> : '02'}</span><section><strong>制伏祸害</strong><p>看清前摇侧身闪避，等它收势的间隙再用重击狠砸。</p></section></div><div><span className={s.questPhase === 'complete' ? 'complete' : ''}>{s.questPhase === 'complete' ? <Check /> : '03'}</span><section><strong>收缴赃物</strong><p><span className="keyboard-hint">按 E</span><span className="touch-hint">靠近后点「交互」</span>收缴零件与悬赏现金，拿到强化所升级装备。</p></section></div></div><div className="quest-reward"><Coins size={18} /><span>{s.questReward} 元现金</span><span className="muted">{s.monsterElite ? '精英悬赏' : '基础悬赏'}</span><Diamond size={16} /><span>{s.monsterElite ? 6 : 4} 五金零件</span></div></div></div>}
    {tab === 'monster' && <div className="guide-content"><div className="guide-plate monster-plate"><MonsterGlyph /><span>本轮目标</span><span className="plate-number">{entry.name}</span><div className="plate-stars"><Star weight="fill" /><Star weight="fill" /><Star /></div></div><div className="guide-copy"><span className="eyebrow gold">城中祸害 · {entry.title}</span><h3>今晚它也在作恶</h3><p>每制伏一个祸害，下一个夜晚就会冒出更难缠的角色。今晚轮到它——别留情面。</p><div className="bestiary-facts"><div><strong>辨认路数</strong><p>{behaviorTip}</p></div><div><strong>抓住破绽</strong><p>冲撞后它需要收势，这期间你的伤害提高 30%。</p></div><div><strong>小心暴怒</strong><p>血量低于 40% 它会暴怒加速；在它收势时给一记重击可以将其打懵。</p></div></div><div className="material-drops"><span><Diamond />五金零件</span><span><Coins />悬赏现金</span></div></div></div>}
    {tab === 'story' && <div className="story-content"><span className="eyebrow gold">夜巡手记 · 第一章</span><h3>霓虹之下，<br />总有人要站出来。</h3><p>你是「夜鹰」，沪上的都市侠客。白天你是普通街坊，夜里披上巡城风衣，带上战术棍与长柄伞走进梧桐与霓虹之间。</p><p>你身边跟着一只捡来的江湖宠物，身后是城隍庙大排档为你留的一碗热馄饨。哪儿有祸害，哪儿就有你的身影。</p><div className="story-seasons"><div><MoonStars /><h4>晴夜</h4><p>月色正好，奶茶摊出摊，体力充沛。</p></div><div><CloudFog /><h4>雾霾</h4><p>雾气沉沉，体力恢复变慢。</p></div><div><CloudRain /><h4>暴雨</h4><p>雨夜路滑，祸害动作更快。</p></div></div><p className="story-note">每轮夜巡会前往不同风貌街区，每四夜出现一次高额精英委托。制伏祸害、帮助街坊，用零件强化自己，明天晚上接着巡。</p></div>}
  </>;
}

function ForgeContent({ s, engine, open, settings, initialTab }: { s: Snapshot; engine: Engine | null; open: (m: ModalName) => void; settings: Settings; initialTab?: 'skins' }) {
  const [tab, setTab] = useState<'weapons' | 'training' | 'skins'>(initialTab ?? (s.dead && availableRecoveryUpgrade(s.progress) === 'weapon' ? 'training' : 'weapons'));
  const level = s.progress.level;
  const max = level >= HERO_MAX_LEVEL, combatMax = level >= 5, cost = heroUpgradeCost(level);
  const canLevel = !max && s.progress.parts >= cost.parts && s.progress.cash >= cost.cash;
  return <><div className="forge-toolbar"><div className="panel-tabs"><button className={tab === 'weapons' ? 'active' : ''} onClick={() => setTab('weapons')}><Wrench size={16} />切换兵器</button><button className={tab === 'training' ? 'active' : ''} onClick={() => setTab('training')}><Hammer size={16} />全兵器精修</button><button className={tab === 'skins' ? 'active' : ''} onClick={() => setTab('skins')}><TShirt size={16} />侠客衣橱</button></div><span><Coins size={16} />{s.progress.cash.toLocaleString()} <small>元现金</small></span></div>
    {tab === 'weapons' ? <div className="forge-content"><div className="forge-preview"><div className="forge-art"><span className="forge-circle" /><WeaponArt type={s.progress.weapon} /><span className="preview-label">侠义 {String(level).padStart(2, '0')} 级</span></div><div className="weapon-choices">{WEAPONS.map(w => {
      const unlocked = weaponUnlocked(w.id, level);
      return <button key={w.id} disabled={s.combat || !unlocked} className={`${s.progress.weapon === w.id ? 'active' : ''} ${!unlocked ? 'locked' : ''}`} onClick={() => { engine?.simulation.equip(w.id); engine?.publish(); }}>
        {w.id === 'crowbar' ? <Hammer size={21} /> : w.id === 'umbrella' ? <Umbrella size={21} /> : <Sword size={21} />}<span>{w.name}<small>{unlocked ? w.desc : `侠义 ${w.unlockLevel} 级解锁`}</small></span>{s.progress.weapon === w.id ? <Check size={15} /> : !unlocked && <LockSimple size={15} />}
      </button>;
    })}</div></div>
      <div className="forge-details"><span className="eyebrow gold">城市装备 · 攻防一体</span><h3>{WEAPONS.find(w => w.id === s.progress.weapon)?.name}</h3><p>碳纤维战术棍沉稳重击，钛合金伸缩棍快速连击，长柄战术伞攻守均衡。1–5 级提升战力；6–10 级解锁等级皮肤。</p><div className="forge-stat"><span>攻击力</span><strong>{engine?.simulation.attackDamage}</strong><ArrowRight size={19} /><b>{engine ? engine.simulation.attackDamage + (combatMax ? 0 : 13) : 57}</b></div><div className="forge-stat"><span>气血上限</span><strong>{s.maxHealth}</strong><ArrowRight size={19} /><b>{s.maxHealth + (combatMax ? 0 : 18)}</b></div><p className="upgrade-reward">{max ? '侠义已满级，六套皮肤均已解锁。' : `升至 ${level + 1} 级 · ${heroUpgradeReward(level + 1).replace('已解锁：','解锁')}`}</p>{!max && <><div className="materials-heading"><span>所需材料</span><span>持有 / 需要</span></div><div className="materials-list"><div><Diamond size={18} /><span>五金零件</span><b className={s.progress.parts >= cost.parts ? 'enough' : ''}>{s.progress.parts} <small>/ {cost.parts}</small></b>{s.progress.parts >= cost.parts ? <Check size={13} /> : <span className="empty-check" />}</div><div><Coins size={18} /><span>现金</span><b className={s.progress.cash >= cost.cash ? 'enough' : ''}>{s.progress.cash.toLocaleString()} <small>/ {cost.cash.toLocaleString()}</small></b>{s.progress.cash >= cost.cash ? <Check size={13} /> : <span className="empty-check" />}</div></div></>}<button className="primary-button forge-button" disabled={!canLevel} onClick={() => { engine?.simulation.levelUp(); engine?.publish(); }}><Wrench size={18} />{max ? '已满级' : canLevel ? '提升侠义等级' : '材料不足'}<span>{max ? '' : `${cost.cash} 元`}</span></button><small className="muted">{max ? '你已是可以独当一面的大侠。' : canLevel ? '强化消耗材料，进度自动存档。' : '制伏祸害、翻找零件堆来攒材料。'}</small>{s.combat && <small className="forge-combat-note">交战中无法更换兵器。</small>}</div></div>
      : tab === 'training' ? <TrainingContent s={s} engine={engine} open={open} />
      : <Wardrobe s={s} engine={engine} settings={settings} upgrade={() => setTab('weapons')} />}
  </>;
}

function TrainingContent({ s, engine, open }: { s: Snapshot; engine: Engine | null; open: (m: ModalName) => void }) {
  const cost = { parts: 4 + s.progress.weaponLevel * 3, cash: 600 + s.progress.weaponLevel * 500 };
  const canWeapon = s.progress.weaponLevel < 3 && s.progress.parts >= cost.parts && s.progress.cash >= cost.cash;
  return <div className="training-content"><section className="training-card"><Sword size={34} weight="light"/><h4>全兵器精修 {s.progress.weaponLevel}/3</h4><p><strong>三种兵器共用</strong>，切换兵器后加成仍有效。每级伤害 +5，当前 +{s.progress.weaponLevel * 5}</p><div className="training-cost"><span><Diamond/>{cost.parts} 零件</span><span><Coins/>{cost.cash} 元</span></div><button className="primary-button" disabled={!canWeapon} onClick={()=>{engine?.simulation.refineWeapon();engine?.publish();}}><Hammer size={17}/>{s.progress.weaponLevel>=3?'精修已满级':canWeapon?'提升全兵器伤害':'材料不足'}</button></section><button className="settings-help" onClick={()=>open('pets')}><span><strong>宠物成长</strong><small>伙伴通过夜巡获得经验，升级不消耗材料。</small></span><ArrowRight size={17}/></button></div>;
}

function SettingSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return <button type="button" className="settings-switch" role="switch" aria-label={label} aria-checked={checked} onClick={onChange}>
    <span className="settings-switch-track" aria-hidden="true">
      <span className="settings-switch-thumb" />
      <span className="settings-switch-state">{checked ? '开' : '关'}</span>
    </span>
  </button>;
}

function SettingsContent({ settings, setSettings, toggleSound, open, engine, importSave }: {
  settings: Settings; setSettings: (s: Settings) => void; toggleSound: () => void;
  open: (m: ModalName) => void; engine: Engine | null; importSave: (raw: string) => Promise<void>;
}) {
  const soundscapes = [
    { id: 'neon', name: '电子夜脉', detail: '霓虹合成器' },
    { id: 'jazz', name: '梧桐爵士', detail: '摇摆和弦' },
    { id: 'river', name: '江畔氛围', detail: '水岸空灵' },
    { id: 'radio', name: '老城电台', detail: '复古旋律' },
  ] as const;
  const qualities = [
    { id: 'low', label: '流畅' }, { id: 'balanced', label: '均衡' }, { id: 'high', label: '高画质' },
  ] as const;
  return <div className="settings-content">
    <div className="settings-row">
      <div><SpeakerHigh size={20} /><span><strong>游戏声音</strong><small>播放音乐、战斗音效和街区环境音。</small></span></div>
      <SettingSwitch label="游戏声音" checked={settings.sound} onChange={toggleSound} />
    </div>
    <label className="settings-row">
      <div><SlidersHorizontal size={20} /><span><strong>主音量</strong><small>{Math.round(settings.volume * 100)}%</small></span></div>
      <input aria-label="主音量" type="range" min="0" max="1" step=".05" value={settings.volume} onChange={e => {
        const volume = Number(e.target.value);
        engine?.audio.setVolume(volume, settings.sound);
        engine?.audio.unlock();
        setSettings({ ...settings, volume });
      }} />
    </label>
    <div className="settings-row soundscape-row">
      <div><Waveform size={20} /><span><strong>城市声景</strong><small>{settings.sound ? '选择夜巡时的背景音乐。' : '开启声音后播放所选声景。'}</small></span></div>
      <div className="soundscape-picker" role="group" aria-label="城市声景">
        {soundscapes.map(item => <button key={item.id} type="button" className={settings.soundscape === item.id ? 'active' : ''} aria-pressed={settings.soundscape === item.id} onClick={() => {
          engine?.audio.setSoundscape(item.id);
          engine?.audio.unlock();
          setSettings({ ...settings, soundscape: item.id });
        }}><strong>{item.name}</strong><small>{item.detail}</small></button>)}
      </div>
    </div>
    <div className="settings-row quality-row">
      <div><Gauge size={20} /><span><strong>画质</strong><small>根据设备性能选择。</small></span></div>
      <div className="segmented" role="group" aria-label="画质">
        {qualities.map(({ id, label }) => <button key={id} type="button" className={settings.quality === id ? 'active' : ''} aria-pressed={settings.quality === id} onClick={() => setSettings({ ...settings, quality: id })}>{label}</button>)}
      </div>
    </div>
    <label className="settings-row">
      <div><Compass size={20} /><span><strong>镜头灵敏度</strong><small>{settings.sensitivity.toFixed(1)}× · 拖动环顾</small></span></div>
      <input aria-label="镜头灵敏度" type="range" min=".3" max="2" step=".1" value={settings.sensitivity} onChange={e => setSettings({ ...settings, sensitivity: Number(e.target.value) })} />
    </label>
    <div className="settings-row">
      <div><Wind size={20} /><span><strong>稳定镜头</strong><small>减少战斗中的镜头晃动。</small></span></div>
      <SettingSwitch label="稳定镜头" checked={settings.reducedMotion} onChange={() => setSettings({ ...settings, reducedMotion: !settings.reducedMotion })} />
    </div>
    <div className="settings-row">
      <div><Crosshair size={20} /><span><strong>怪物血条</strong><small>显示附近目标的头顶血条和战斗血量。</small></span></div>
      <SettingSwitch label="怪物血条" checked={settings.enemyHealthBars} onChange={() => setSettings({ ...settings, enemyHealthBars: !settings.enemyHealthBars })} />
    </div>
    <div className="settings-row">
      <div><SlidersHorizontal size={20} /><span><strong>自动调节画质</strong><small>画面变慢时降低细节，流畅后逐步恢复。</small></span></div>
      <SettingSwitch label="自动调节画质" checked={settings.autoQuality !== false} onChange={() => setSettings({ ...settings, autoQuality: settings.autoQuality === false })} />
    </div>
    <button type="button" className="settings-help" onClick={() => open('pets')}><span><strong>江湖宠物</strong><small>查看伙伴的成长、特性和皮肤。</small></span><ArrowRight size={17} /></button>
    <button type="button" className="settings-help" onClick={() => open('help')}><span><strong>玩法说明</strong><small>查看触屏操作和键位。</small></span><ArrowRight size={17} /></button>
    <SaveControls engine={engine} importSave={importSave} />
    <p className="local-save-note"><Heart size={13} />进度保存在{engine?.storageLabel ?? '本机'}，不会跨设备同步。</p>
  </div>;
}

function SaveControls({ engine, importSave }: { engine: Engine | null; importSave: (text: string) => Promise<void> }) {
  const [backup, setBackup] = useState(''), [raw, setRaw] = useState('');
  const [notice, setNotice] = useState(''), [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const output = useRef<HTMLTextAreaElement>(null);
  const copy = async () => {
    try {
      if (!navigator.clipboard) throw Error();
      await navigator.clipboard.writeText(backup);
      setNotice('备份已复制');
    } catch {
      output.current?.focus(); output.current?.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* The selected text can still be copied manually. */ }
      setNotice(copied ? '备份已复制' : '已选中备份，请手动复制');
    }
  };
  const check = () => {
    try {
      const progress = readImportedProgress(raw);
      setPreview(`侠义等级 ${progress.level} · 已完成委托 ${progress.hunts} 次`);
      setNotice('');
    } catch { setPreview(''); setNotice('无法读取这份备份，请检查内容'); }
  };
  const restore = async () => {
    setBusy(true);
    try { await importSave(raw); }
    catch { setNotice('加载失败，请重试'); setBusy(false); }
  };
  return <details className="save-backup">
    <summary>存档与备份</summary>
    <p>进入游戏时自动续档。换设备或找回旧进度时，可以加载备份</p>
    <div className="save-buttons">
      <button type="button" disabled={!engine || busy} className="secondary-button save-action" onClick={() => { setBackup(engine?.exportProgress() ?? ''); setNotice('备份已生成'); }}><FileArrowDown size={17} />生成备份</button>
      {backup && <button type="button" disabled={busy} className="secondary-button save-action" onClick={copy}><Copy size={17} />一键复制</button>}
    </div>
    {backup && <label>备份内容<textarea ref={output} aria-label="存档备份内容" readOnly value={backup} onFocus={event => event.target.select()} /></label>}
    <label>粘贴备份<textarea aria-label="加载备份内容" disabled={busy} maxLength={1024 * 1024} value={raw} onChange={event => { setRaw(event.target.value); setPreview(''); setNotice(''); }} /></label>
    {preview ? <>
      <p className="save-confirm">{preview}<br/>确认后将使用这份备份，当前存档会先保留一份</p>
      <button type="button" className="primary-button save-action" disabled={busy} onClick={restore}><FileArrowUp size={17} />{busy ? '正在加载' : '确认加载'}</button>
    </> : <button type="button" className="secondary-button save-action" disabled={!raw.trim() || busy} onClick={check}><FileArrowUp size={17} />检查备份</button>}
    {notice && <p className="save-notice" role="status">{notice}</p>}
  </details>;
}

function HelpContent() {
  const controls: [string, string][] = [['W A S D', '在街区里移动'], ['SHIFT', '疾跑 · 消耗体力'], ['拖动', '围绕角色环顾与俯仰'], ['滚轮', '调整镜头距离'], ['V', '镜头归位到角色身后'], ['点击 / J', '攻击 · 可三连'], ['右键 / K', '重击 · 耗体力更多伤害更高'], ['空格', '向左后或右后闪避 · 短暂无敌'], ['Q', '锁定目标'], ['E', '查看 / 拿取 / 制伏 / 坐下'], ['R / 1', '喝杯奶茶回血'], ['C', '释放宠物主动技'], ['P', '查看宠物成长与皮肤'], ['M', '打开街区地图'], ['F / G', '强化所 / 夜巡手册']];
  return <div className="help-content"><div className="help-intro"><Emblem /><div><h3>看清路数，再出手。</h3><p>脱战后看地图红点找下一个任务地点。读懂祸害的动作，抓住收势的间隙一击制胜。</p></div></div><div className="controls-grid">{controls.map(([key, label]) => <div key={key}><Key>{key}</Key><span>{label}</span></div>)}</div><div className="help-tip"><Heart size={19} /><p><strong>耐心是侠客的老朋友。</strong> 停下攻击和疾跑，体力就会恢复。闪过冲撞，等它收势时再用重击狠狠招呼。</p></div><p className="muted">手机左手摇杆移动，右手拖动空白场景环顾；双指在场景中张合缩放，右下按钮出招。锁定时可手动环顾，松手稍候跟回目标。打开菜单会暂停夜巡。</p></div>;
}

export function ResultOverlay({ s, retry, forge, continueHunt, saveWarning }: { saveWarning?: ReactNode; s: Snapshot; retry: () => void; forge: () => void; continueHunt: () => void }) {
  const dead = s.dead;
  const completedHunt = Math.max(0, s.progress.hunts - 1);
  const completedElite = completedHunt > 0 && (completedHunt + 1) % 4 === 0 || ROSTER[completedHunt % ROSTER.length].kind === 'official';
  const completedCash = Math.round((800 + completedHunt * 100) * (completedElite ? 1.5 : 1));
  const resultRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    (resultRef.current?.querySelector<HTMLButtonElement>('[data-recovery-retry]') ?? resultRef.current?.querySelector('button'))?.focus();
    const trap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const buttons = resultRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), summary');
      if (!buttons?.length) return;
      if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons[buttons.length - 1].focus(); }
      else if (!event.shiftKey && (document.activeElement === buttons[buttons.length - 1] || !resultRef.current?.contains(document.activeElement))) { event.preventDefault(); buttons[0].focus(); }
    };
    document.addEventListener('keydown', trap); return () => { document.removeEventListener('keydown', trap); previous?.focus(); };
  }, []);
  if (dead) return <div className="recovery-backdrop"><section ref={resultRef} className="recovery-card" role="dialog" aria-modal="true" aria-labelledby="result-title" aria-describedby="recovery-summary">
    <div className="recovery-heading"><span className="recovery-emblem"><Shield size={25} weight="light"/></span><div><span className="recovery-label">夜巡暂歇</span><h2 id="result-title">暂时倒下了</h2></div></div>
    <p id="recovery-summary" className="recovery-summary">调查进度和已获得的物品都保留。</p>
    <div className="recovery-tip"><Sword size={18}/><p>{recoveryHint(s.death?.source ?? '')}</p></div>
    <details className="recovery-details"><summary>查看倒地原因</summary><p>{s.death?.source ?? '街区袭击'}造成 {s.death?.damage ?? 0} 点伤害，本次救援已用完。</p></details>
    {saveWarning}<div className="recovery-actions"><button className="primary-button" data-recovery-retry onClick={retry}>再试一次<ArrowRight size={18}/></button>{availableRecoveryUpgrade(s.progress) && <button className="secondary-button" onClick={forge}><Wrench size={17}/>去强化</button>}</div>
    <p className="recovery-rule">恢复气血与体力，就近继续。未制伏的主目标将恢复满血。</p>
  </section></div>;
  return <div className="result-backdrop"><section ref={resultRef} className="result-panel" role="dialog" aria-modal="true" aria-labelledby="result-title">
    <div className="result-crest"><Star size={48} weight="light"/></div><span className="eyebrow gold">本轮夜巡完成</span><h2 id="result-title">街坊们睡了个好觉。</h2><p>祸害已制伏，悬赏和零件可以用来强化装备。</p>
    <div className="result-rewards"><div><Diamond size={24}/><strong>{completedElite?6:4}</strong><span>五金零件</span></div><div><Coins size={24}/><strong>{completedCash}</strong><span>{completedElite?'精英悬赏现金':'悬赏现金'}</span></div><div><Shield size={24}/><strong>LV.{s.progress.level}</strong><span>侠义等级</span></div></div>
    <div className="result-meta"><span>第 {String(completedHunt+1).padStart(2,'0')} 夜</span><span>下一位祸害已冒头</span><span className={s.saveStatus==='failed'?'save-failed':''}>{s.saveStatus==='saved'?<Check size={12}/>:<WarningCircle size={12}/>} {s.saveStatus==='saved'?'进度已存档':s.saveStatus==='saving'?'正在保存':'进度未保存'}</span></div>
    {saveWarning}<div className="result-actions"><button className="primary-button" onClick={forge}><Wrench size={18}/>去强化所<ArrowRight size={17}/></button><button className="secondary-button" onClick={retry}>下一轮夜巡<ArrowRight size={16}/></button></div><button className="text-button" onClick={continueHunt}>在街区里再逛逛</button><div className="result-line"><span/><Diamond size={9}/><span/></div>
  </section></div>;
}
