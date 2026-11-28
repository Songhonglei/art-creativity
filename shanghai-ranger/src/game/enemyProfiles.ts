import { combatLevel } from './heroProgress';
import { random } from './materials';
import type { MonsterKind } from './types';

export const ROSTER = [
  { kind: 'cat', name: '野猫', title: '窜逃翻包的野猫', hp: 420 },
  { kind: 'dog', name: '不栓绳的野狗', title: '不栓绳的野狗', hp: 560 },
  { kind: 'ebike', name: '无牌电驴', title: '逆行乱窜的无牌电驴', hp: 700 },
  { kind: 'racer', name: '鬼火少年', title: '深夜炸街的鬼火少年', hp: 860 },
  { kind: 'hooligan', name: '地痞流氓', title: '收保护费的地痞流氓', hp: 1020 },
  { kind: 'robber', name: '强盗', title: '持斧抢劫的强盗', hp: 1200 },
  { kind: 'official', name: '贪官', title: '连夜外逃的贪官', hp: 1460 },
] as const;

const rareEnemies = [
  { kind: 'drunk', name: '醉酒大叔', hp: 345, damage: 22, cash: 76 },
  { kind: 'gangBoss', name: '黑帮老大', hp: 445, damage: 29, cash: 100 },
  { kind: 'smallZombie', name: '小型僵尸', hp: 390, damage: 25, cash: 88 },
] as const;
const rareEnemy = (kind: MonsterKind) => rareEnemies.find(enemy => enemy.kind === kind);
export const isRareEnemy = (kind: MonsterKind) => rareEnemy(kind) !== undefined;
export const isMonsterKind = (kind: unknown): kind is MonsterKind =>
  ROSTER.some(enemy => enemy.kind === kind) || rareEnemies.some(enemy => enemy.kind === kind);
export const enemyName = (kind: MonsterKind) => ROSTER.find(enemy => enemy.kind === kind)?.name ?? rareEnemy(kind)?.name ?? '街区目标';

export const monsterBehavior = (kind: MonsterKind) => kind === 'cat' || kind === 'dog' ? 'skirmisher'
  : kind === 'ebike' || kind === 'racer' ? 'vehicle' : kind === 'hooligan' || kind === 'robber' || kind === 'drunk' ? 'bruiser' : 'elite';

export function enemyAttackCue(kind: MonsterKind, windup: boolean) {
  let move: string;
  switch (kind) {
    case 'cat': move = '扑击'; break;
    case 'dog': move = '前扑'; break;
    case 'ebike':
    case 'racer': move = '冲撞'; break;
    case 'hooligan': move = '挥棍'; break;
    case 'robber':
    case 'gangBoss': move = '挥斧'; break;
    case 'official': move = '挥包'; break;
    case 'drunk': move = '挥击'; break;
    case 'smallZombie': move = '伸手抓击'; break;
  }
  return windup ? `准备${move} —— 注意闪避！` : `${move}中，拉开距离。`;
}

export function nextStreetKind(serial: number, slot: number, level: number, allowRare: boolean, rareMisses = 0): MonsterKind {
  if (allowRare && level >= 2) {
    const roll = random(serial ^ Math.imul(slot + 1, 0x04da47cd));
    if (roll() < Math.min(.20, .10 + (level - 2) * .015) || rareMisses >= 7) return rareEnemies[Math.floor(roll() * rareEnemies.length)].kind;
  }
  return ROSTER[(serial * 2 + slot * 2 + Math.floor(serial / 3)) % 6].kind;
}

export function commissionHealth(hunt: number, level: number, includeElite = true) {
  const entry = ROSTER[hunt % ROSTER.length];
  const elite = (hunt + 1) % 4 === 0 || entry.kind === 'official';
  const base = entry.hp + Math.floor(hunt / ROSTER.length) * 220 + Math.min(hunt % ROSTER.length, 4) * 60;
  return Math.round(base * (elite && includeElite ? 1.3 : 1) * (1 + (level - 1) * .045));
}

export function streetHealth(kind: MonsterKind, level: number) {
  const variant = rareEnemy(kind);
  const base = variant?.hp ?? (150 + ROSTER.findIndex(entry => entry.kind === kind) * 24);
  return base + (level - 1) * (variant ? 17 : 12);
}

export function enemyDamage(kind: MonsterKind, level: number, hunt: number, street: boolean) {
  const behavior = monsterBehavior(kind);
  const base = street
    ? (rareEnemy(kind)?.damage ?? (behavior === 'vehicle' ? 15 : behavior === 'skirmisher' ? 9 : 12))
    : (behavior === 'skirmisher' ? 18 : behavior === 'vehicle' ? 26 : behavior === 'elite' ? 28 : 24);
  const defense = (combatLevel(level) - 1) * 3;
  return Math.round(base + defense + (level - 1) * (street ? 1.1 : 1.45) + Math.min(hunt, 14) * (street ? .35 : .65));
}

export function windupSeconds(kind: MonsterKind, street: boolean, enraged: boolean) {
  const behavior = monsterBehavior(kind);
  const base = street ? (behavior === 'vehicle' ? 1.25 : behavior === 'skirmisher' ? .85 : 1)
    : (behavior === 'vehicle' ? 1.4 : behavior === 'skirmisher' ? .95 : behavior === 'elite' ? .85 : 1.1);
  return base * (enraged ? .82 : 1);
}

export function chargeSeconds(kind: MonsterKind, street: boolean) {
  const behavior = monsterBehavior(kind);
  if (kind === 'dog') return street ? .64 : .73;
  if (street) return behavior === 'vehicle' ? .8 : .48;
  return behavior === 'vehicle' ? 1.05 : behavior === 'skirmisher' ? .58 : behavior === 'elite' ? .72 : .65;
}

export function streetReward(kind: MonsterKind) {
  return rareEnemy(kind)?.cash ?? Math.max(24, 24 + ROSTER.findIndex(entry => entry.kind === kind) * 4);
}
