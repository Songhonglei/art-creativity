import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { BridgeOcclusion } from './bridgeOcclusion';
import { frameCamera, orbitPosition, seesLowerBody } from './camera';
import { placeEnemyLabels } from './enemyLabels';
import { enemyAttackCue } from './enemyProfiles';

describe('bridge camera occlusion', () => {
  it('keeps the camera on a clear view when the raised bridge hides the legs', () => {
    const floor = (_x: number, z: number) => z >= 1 && z <= 4 ? 1.4 : -.8;
    const target = { x: 0, y: .75, z: 0 };
    const ankle = { x: 0, y: -.56, z: 0 };
    expect(seesLowerBody(ankle, orbitPosition(target, 0, .2, 8.2), floor)).toBe(false);

    const restored = frameCamera(target, 0, .2, 8.2, [], [], floor, undefined, ankle);
    expect(restored.distance).toBeGreaterThan(5);
    expect(restored.lowerBodyVisible).toBe(true);
    expect(seesLowerBody(ankle, restored.position, floor)).toBe(true);
  });

  it('reveals the player through a foreground rail and restores it once clear', () => {
    const bridge = new Group();
    bridge.position.set(30, 0, -12);
    const geometry = new BoxGeometry(20, .12, .12);
    const steel = new MeshStandardMaterial();
    const rail = new Mesh(geometry, steel);
    const otherRail = new Mesh(geometry, steel);
    rail.position.set(0, 1.75, 2.05);
    otherRail.position.set(0, 1.75, -2.05);
    bridge.add(rail, otherRail);
    const occlusion = new BridgeOcclusion();
    occlusion.add(rail);
    occlusion.add(otherRail);

    occlusion.update(new Vector3(30, 3, -5), 30, 1.4, -11.6, 1 / 60);
    expect(rail.material.opacity).toBeLessThan(.2);
    expect(rail.material.depthWrite).toBe(false);
    expect(otherRail.material).toBe(steel);
    occlusion.update(new Vector3(30, 4, -11.5), 30, 1.4, -11.6, 1);
    expect(rail.material).toBe(steel);

    occlusion.dispose();
    steel.dispose();
    geometry.dispose();
  });
});

describe('projected enemy labels', () => {
  it('separates a cluster on a short screen and keeps unrelated labels on their anchors', () => {
    expect(placeEnemyLabels([
      { x: 150, y: 75 }, { x: 162, y: 78 }, { x: 146, y: 79 }, { x: 630, y: 76 },
    ], 667, 320)).toEqual([
      { x: 150, y: 75 }, { x: 162, y: 108 }, { x: 146, y: 139 }, { x: 615, y: 76 },
    ]);
  });

  it('retains room for names and tracks even when two anchors are identical', () => {
    expect(placeEnemyLabels([{ x: 205, y: 380 }, { x: 205, y: 380 }], 402, 874))
      .toEqual([{ x: 205, y: 380 }, { x: 205, y: 350 }]);
  });
});

describe('attack telegraphs', () => {
  it('describes axe attacks, lunges and vehicle impacts separately', () => {
    expect(enemyAttackCue('robber', true)).toContain('挥斧');
    expect(enemyAttackCue('robber', false)).toContain('挥斧');
    expect(enemyAttackCue('cat', true)).toContain('扑击');
    expect(enemyAttackCue('dog', true)).toContain('前扑');
    expect(enemyAttackCue('ebike', true)).toContain('冲撞');
  });
});
