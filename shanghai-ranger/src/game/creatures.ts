import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ellipsoid, box, taperedTube, batchRigidParts } from './materials';
import type { Materials } from './materials';
import type { Pet, MonsterKind } from './types';
import type { Simulation } from './simulation';
import { chargeSeconds, windupSeconds } from './enemyProfiles';
import { petSkin } from './pets';
import { createCorgiAnatomy, createShibaAnatomy } from './petModels';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const standard = (color: string, roughness = .82, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

interface MonsterModel { root: THREE.Group; update(sim: Simulation, t: number, dt: number, target?: Simulation['monster'], flinch?: number): void }

function panel(parent: THREE.Object3D, material: THREE.Material, pos: number[], size: number[], radius = .035) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(size[0], size[1], size[2], 2, radius), material);
  mesh.position.set(pos[0], pos[1], pos[2]); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}

function capsule(parent: THREE.Object3D, material: THREE.Material, pos: number[], radius: number, length: number) {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 4, 8), material);
  mesh.position.set(pos[0], pos[1], pos[2]); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}

function attackPhase(enemy: Simulation['monster']) {
  const street = 'slot' in enemy;
  const duration = enemy.action === 'charge' ? chargeSeconds(enemy.kind, street) : windupSeconds(enemy.kind, street, enemy.enraged);
  return THREE.MathUtils.clamp(1 - enemy.timer / duration, 0, 1);
}

function plantOnGround(root: THREE.Group, body: THREE.Group, bounds: THREE.Box3) {
  root.updateMatrixWorld(true);
  bounds.setFromObject(body);
  body.position.y += Math.max(0, (root.position.y + .012 - bounds.min.y) / root.scale.y);
}

function quadruped(m: Materials, color: string, opts: { ears: 'cat' | 'dog'; tail: 'cat' | 'dog'; size: number; mask?: boolean; belly?: string; stripe?: string }): MonsterModel {
  const fur = standard(color, .96), bellyMat = standard(opts.belly ?? '#c6b9a4', .98);
  const stripeMat = standard(opts.stripe ?? color, .98), pink = standard('#d89591', .9), noseMat = standard('#24232a', .42);
  const root = new THREE.Group(), body = new THREE.Group(); body.name = 'animalBody'; root.add(body);
  // Three overlapping volumes give a chest, ribcage and hindquarters instead of one pill.
  ellipsoid(body, fur, [0, .73, -.13], [.34, .32, .59]);
  ellipsoid(body, fur, [0, .78, .35], [.32, .37, .34]);
  ellipsoid(body, fur, [0, .72, -.54], [.37, .36, .3]);
  ellipsoid(body, bellyMat, [0, .56, .23], [.25, .22, .39]);
  ellipsoid(body, fur, [0, .91, .52], [.2, .27, .22]);
  if (opts.stripe) for (let i = 0; i < 4; i++) ellipsoid(body, stripeMat, [0, .98 - Math.abs(i - 1.5) * .035, .3 - i * .24], [.25, .035, .07]);
  const head = new THREE.Group(); head.name = 'head'; head.position.set(0, 1.02, .68); body.add(head);
  ellipsoid(head, fur, [0, 0, 0], [.23, .22, .21]);
  ellipsoid(head, bellyMat, [0, -.09, .13], [.16, .11, .13]);
  ellipsoid(head, bellyMat, [-.095, -.055, .17], [.09, .085, .09]);
  ellipsoid(head, bellyMat, [.095, -.055, .17], [.09, .085, .09]);
  ellipsoid(head, noseMat, [0, -.025, .245], [.042, .03, .028]);
  for (const side of [-1, 1]) {
    ellipsoid(head, m.eye, [side * .105, .045, .183], [.042, .047, .032]);
    ellipsoid(head, standard('#f6e6b0', .25), [side * .098, .057, .209], [.011, .013, .008]);
    if (opts.ears === 'cat') {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(.09, .21, 4), fur); ear.position.set(side * .13, .22, -.01); ear.rotation.z = side * -.12; head.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(.048, .12, 4), pink); inner.position.set(side * .13, .215, .025); inner.rotation.z = side * -.12; head.add(inner);
    } else {
      const ear = ellipsoid(head, stripeMat, [side * .2, .015, -.015], [.075, .19, .07]); ear.rotation.z = side * .35;
    }
  }
  if (opts.mask) ellipsoid(head, stripeMat, [0, .03, .118], [.208, .115, .1]);
  const jaw = new THREE.Group(); jaw.name = 'jaw'; jaw.position.set(0, -.11, .06); head.add(jaw);
  ellipsoid(jaw, bellyMat, [0, -.035, .094], [.115, .034, .11]);
  if (opts.ears === 'dog') {
    const teeth = standard('#e7e1cc', .83);
    for (const side of [-1, 1]) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(.021, .053, 5), teeth);
      tooth.position.set(side * .075, -.123, .22); tooth.rotation.x = Math.PI; head.add(tooth);
    }
  }
  const legs: { hip: THREE.Group; knee: THREE.Group; front: boolean; side: number }[] = [];
  for (const sx of [-.24, .24]) for (const sz of [-.43, .36]) {
    const hip = new THREE.Group(), knee = new THREE.Group();
    hip.name = sz > 0 ? 'foreleg' : 'hindleg';
    hip.position.set(sx, .63, sz); knee.position.set(0, -.30, 0);
    body.add(hip); hip.add(knee); legs.push({ hip, knee, front: sz > 0, side: Math.sign(sx) });
    capsule(hip, fur, [0, -.15, 0], .076, .20);
    capsule(knee, fur, [0, -.15, .025], .055, .20);
    ellipsoid(knee, bellyMat, [0, -.28, .062], [.085, .053, .12]);
    batchRigidParts(knee);
  }
  const tail = new THREE.Group(); tail.position.set(0, .85, -.68); body.add(tail);
  tail.add(taperedTube(opts.tail === 'cat' ? [v(0, 0, 0), v(.04, .28, -.25), v(.13, .58, -.28)] : [v(0, 0, 0), v(0, .22, -.28), v(.06, .4, -.36)], [.052, .036, .009], fur, 7, 12));
  batchRigidParts(body); batchRigidParts(head);
  root.scale.setScalar(opts.size);
  const floor = new THREE.Box3();
  let previousX = Number.NaN, previousZ = Number.NaN, gait = 0, gaitWeight = 0;
  return {
    root,
    update(sim: Simulation, t: number, dt: number, target?: Simulation['monster'], flinch = 0) {
      const enemy = target ?? sim.monster;
      const distance = Math.hypot(enemy.x - previousX, enemy.z - previousZ);
      previousX = enemy.x; previousZ = enemy.z;
      root.position.x = enemy.x; root.position.z = enemy.z; root.rotation.y = enemy.facing;
      const alive = enemy.health > 0 && enemy.action !== 'dead';
      const walk = alive && enemy.action === 'stalk' && distance > .001 && distance < 2;
      gaitWeight = THREE.MathUtils.damp(gaitWeight, Number(walk), 18, dt);
      if (walk) gait = (gait + distance * 3.8) % (2 * Math.PI);
      const phase = attackPhase(enemy);
      const windup = alive && enemy.action === 'windup' ? phase : 0;
      const strike = alive && enemy.action === 'charge';
      const recover = alive && enemy.action === 'recover';
      const leap = strike ? Math.sin(Math.PI * phase) : 0;
      const dog = opts.ears === 'dog';
      const rear = dog ? (strike ? .93 * leap : windup * .51) : 0;
      body.rotation.set(-rear + (dog ? 0 : windup * .16 - leap * .24) - (alive ? flinch : 0), 0,
        alive ? (dog && strike ? .08 * Math.sin(phase * Math.PI * 2) : 0) : -1.32);
      body.position.y = alive ? Math.abs(Math.sin(gait * 2)) * gaitWeight * .032 - windup * (dog ? .02 : .085) + (dog ? 0 : leap * .72) : -.17;
      legs.forEach(({ hip, knee, front, side }) => {
        const swing = Math.sin(gait + ((front === (side > 0)) ? Math.PI : 0));
        hip.rotation.set(swing * gaitWeight * .48, 0, 0);
        knee.rotation.x = -Math.max(0, swing) * gaitWeight * .7;
        if (!alive) { hip.rotation.x = front ? -.37 : .35; knee.rotation.x = -.48; }
        else if (windup > 0) { hip.rotation.x = (dog && front ? -.68 : .28) * windup; knee.rotation.x = -.38 * windup; }
        else if (strike) {
          hip.rotation.x = dog && front ? -.66 - Math.sin(phase * Math.PI * 2 + side * .7) * .5 : (front ? -.89 : .64) * leap;
          hip.rotation.z = dog && front ? side * .32 * leap : 0;
          knee.rotation.x = -leap * (front ? .25 : .7);
        }
      });
      head.rotation.x = windup * .16 - leap * .14 + (recover ? .06 : 0);
      jaw.rotation.x = (dog ? .2 : .08) * windup + leap * (dog ? .65 : .32);
      tail.rotation.y = alive ? Math.sin(t * 4.2) * (.14 + gaitWeight * .19) : 0;
      plantOnGround(root, body, floor);
    },
  };
}

interface HumanoidOpts { jacket: string; helmet?: boolean; hood?: boolean; bat?: boolean; axe?: boolean; variant?: 'drunk' | 'gangBoss' | 'smallZombie'; rider?: boolean; belly?: boolean | string; briefcase?: boolean; goldChain?: boolean; stripes?: string; cap?: boolean; tie?: boolean; faceMask?: boolean }
function humanoid(m: Materials, opts: HumanoidOpts): MonsterModel {
  const variant = opts.variant, zombie = variant === 'smallZombie', boss = variant === 'gangBoss', drunk = variant === 'drunk';
  const jacket = standard(opts.jacket, .88), pants = standard(zombie ? '#454a38' : '#293041', .95);
  const skin = standard(zombie ? '#8e9c80' : '#c99372', .88);
  const shirt = standard(opts.belly ? '#ded9ca' : '#7789a0', .88), shoe = standard('#202531', .65);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(.32, .25, .62, 8), jacket); torso.scale.z = .68; torso.position.set(0, 1.3, 0); torso.castShadow = true; body.add(torso);
  panel(body, shirt, [0, 1.35, .175], [.24, .43, .07]);
  for (const side of [-1, 1]) { const lapel = panel(body, jacket, [side * .13, 1.43, .22], [.14, .35, .055]); lapel.rotation.z = side * .16; }
  if (opts.belly) ellipsoid(body, standard(typeof opts.belly === 'string' ? opts.belly : '#ded9ca', .86), [0, 1.16, .11], [.28, .25, .17]);
  if (opts.tie) { const tie = panel(body, standard('#a63b46', .58), [0, 1.29, .225], [.065, .32, .035], .015); tie.rotation.x = .06; }
  if (opts.stripes) for (const side of [-1, 1]) panel(body, new THREE.MeshBasicMaterial({ color: opts.stripes }), [side * .22, 1.36, .14], [.035, .45, .04], .01);
  panel(body, standard('#3a2d2b', .85), [0, .98, .01], [.53, .1, .35]);
  const legs: THREE.Group[] = [], arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(side * .16, .96, 0); body.add(leg);
    capsule(leg, pants, [0, -.22, 0], .12, .3); capsule(leg, pants, [0, -.56, .015], .095, .28);
    panel(leg, shoe, [0, -.83, .085], [.22, .16, .36], .055);
    leg.name = side < 0 ? 'leftLeg' : 'rightLeg'; legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(side * .35, 1.52, 0); body.add(arm);
    capsule(arm, jacket, [side * .015, -.16, 0], .105, .22);
    capsule(arm, jacket, [side * .025, -.42, .035], .085, .22);
    ellipsoid(arm, skin, [side * .025, -.61, .055], [.085, .1, .075]);
    arm.name = side < 0 ? 'leftArm' : 'rightArm'; arms.push(arm);
  }
  capsule(body, skin, [0, 1.68, 0], .075, .08);
  ellipsoid(body, skin, [0, 1.85, .025], [.145, .18, .14]);
  ellipsoid(body, standard('#27232a', .95), [0, 1.96, -.015], [.15, .1, .145]);
  ellipsoid(body, skin, [0, 1.84, .16], [.035, .05, .035]);
  for (const side of [-1, 1]) { ellipsoid(body, m.dark, [side * .058, 1.89, .151], [.018, .014, .012]); const brow = box(body, m.dark, [side * .058, 1.925, .15], [.055, .012, .015]); brow.rotation.z = side * -.12; }
  if (opts.faceMask) panel(body, standard('#19202c', .9), [0, 1.79, .12], [.24, .12, .09]);
  if (opts.helmet) {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * .63), standard('#c93f54', .32, .35)); helm.position.set(0, 1.91, 0); body.add(helm);
    panel(body, standard('#152235', .18, .25), [0, 1.86, .17], [.25, .09, .045]);
    panel(body, new THREE.MeshBasicMaterial({ color: '#4fe4e8' }), [0, 2.015, .02], [.045, .11, .22], .015);
  } else if (opts.cap) {
    ellipsoid(body, standard('#773a4d', .85), [0, 1.985, -.005], [.16, .085, .15]);
    panel(body, standard('#773a4d', .85), [0, 1.94, .2], [.25, .035, .17], .015);
  } else if (opts.hood) {
    ellipsoid(body, jacket, [0, 1.89, -.085], [.21, .25, .16]);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.18, .035, 7, 18, Math.PI * 1.45), jacket); rim.position.set(0, 1.86, .04); rim.rotation.z = -.68; body.add(rim);
  }
  if (variant) {
    const trim = standard(boss ? '#bd9d62' : drunk ? '#a06b51' : '#596c51', .85);
    if (boss) {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) panel(body, trim, [side * (.19 + i * .035), 1.31, .191 - i * .01], [.008, .41, .012], .003);
        for (let i = 0; i < 2; i++) ellipsoid(arms[side > 0 ? 1 : 0], m.gold, [side * .055, -.46 - i * .04, .09], [.024, .022, .014]);
      }
      panel(body, standard('#ded2bd', .9), [.18, 1.46, .234], [.12, .045, .025], .006);
    } else if (drunk) {
      panel(body, trim, [0, 1.62, .17], [.44, .15, .12]);
      panel(body, trim, [.12, 1.47, .225], [.12, .32, .06]).rotation.z = -.22;
      for (const side of [-1, 1]) ellipsoid(body, standard('#b16b55', .92), [side * .081, 1.812, .145], [.048, .032, .008]);
    } else {
      for (let i = 0; i < 3; i++) panel(body, trim, [-.17 + i * .13, 1.05 + i * .04, .20], [.13, .115, .025], .015).rotation.z = .4;
      for (const side of [-1, 1]) ellipsoid(body, standard('#c0c9a1', .58), [side * .054, 1.886, .158], [.017, .014, .009]);
    }
  }
  if (opts.goldChain) { const chain = new THREE.Mesh(new THREE.TorusGeometry(.13, .018, 6, 16, Math.PI * 1.35), m.gold); chain.position.set(0, 1.54, .15); chain.rotation.set(1.22, 0, -.55); body.add(chain); }
  if (opts.bat) { const bat = new THREE.Group(); bat.position.set(.04, -.59, .09); bat.rotation.set(.8, 0, -.35); arms[1].add(bat); capsule(bat, standard('#8b5b36', .72), [0, .27, 0], .055, .56); }
  if (opts.axe) {
    const axe = new THREE.Group(); axe.name = 'axe'; axe.position.set(.04, -.6, .075); axe.rotation.z = -.24; arms[1].add(axe);
    capsule(axe, standard('#664832', .85), [0, .24, 0], .038, .63);
    panel(axe, m.darkMetal, [.11, .54, 0], [.33, .24, .08], .04);
    panel(axe, m.metal, [.265, .545, .003], [.069, .205, .085], .032);
    panel(axe, m.gold, [0, .46, 0], [.09, .08, .08], .012);
    batchRigidParts(axe);
  }
  if (drunk) {
    const bottle = new THREE.Group(); bottle.name = 'bottle'; bottle.position.set(.04, -.56, .11); arms[1].add(bottle);
    const glass = standard('#476651', .43, .12);
    capsule(bottle, glass, [0, .12, 0], .069, .18);
    capsule(bottle, glass, [0, .28, 0], .032, .115);
    panel(bottle, standard('#e2c17c', .82), [0, .12, .069], [.11, .095, .012], .01);
  }
  if (opts.briefcase) { panel(body, standard('#573b30', .72), [.48, .68, .03], [.34, .43, .13], .04); const handle = new THREE.Mesh(new THREE.TorusGeometry(.08, .018, 6, 12, Math.PI), m.gold); handle.position.set(.48, .93, .03); body.add(handle); }
  batchRigidParts(body); legs.forEach(j => batchRigidParts(j)); arms.forEach(j => batchRigidParts(j));
  if (boss) root.scale.setScalar(1.18);
  if (zombie) root.scale.setScalar(.77);
  const floor = new THREE.Box3();
  return {
    root,
    update(sim: Simulation, t: number, dt: number, target?: Simulation['monster'], flinch = 0) {
      const enemy = target ?? sim.monster;
      root.position.x = enemy.x; root.position.z = enemy.z; root.rotation.y = enemy.facing;
      const alive = enemy.health > 0 && enemy.action !== 'dead';
      const moving = alive && (enemy.action === 'stalk' || enemy.action === 'charge');
      const rate = enemy.action === 'charge' ? 11 : 5.4, stride = moving ? .52 : 0;
      const phase = attackPhase(enemy), load = enemy.action === 'windup' ? phase : 0;
      const strike = enemy.action === 'charge';
      const sweep = strike ? Math.sin(phase * Math.PI) : 0;
      legs.forEach((leg, i) => {
        leg.rotation.x = opts.rider ? -.2 : Math.sin(t * rate + i * Math.PI) * stride;
        leg.rotation.z = opts.rider ? (i ? .14 : -.14) : 0;
      });
      arms.forEach((arm, i) => {
        arm.rotation.set(opts.rider ? -.72 : moving ? Math.sin(t * rate + i * Math.PI + Math.PI) * stride * .6 : Math.sin(t * 1.2 + i) * .035, 0, 0);
      });
      body.position.y = opts.rider ? .035 : Math.abs(Math.sin(t * rate)) * (moving ? .045 : .006);
      const fall = alive ? 0 : THREE.MathUtils.damp(body.rotation.z, 1.45, 9, dt);
      body.rotation.set(-load * .22 + (strike ? .19 * sweep : 0) - flinch, 0, alive && drunk ? Math.sin(t * 2.5) * .14 : fall);
      if (zombie && alive) {
        arms.forEach((arm, i) => { arm.rotation.x = -1.03 - load * .48 - sweep * (.8 + i * .22); arm.rotation.z = (i ? -.18 : .18) * (1 + sweep); });
        body.rotation.x += .19 + sweep * .22;
      } else if ((opts.axe || opts.bat || drunk || opts.briefcase) && alive) {
        if (opts.axe) {
          if (load > 0) { arms[1].rotation.x = -2.55 * load; arms[1].rotation.z = -.32 * load; arms[0].rotation.x = -1.75 * load; }
          if (strike) { arms[1].rotation.x = THREE.MathUtils.lerp(-2.55, -.62, phase); arms[0].rotation.x = THREE.MathUtils.lerp(-1.75, -.25, phase); body.rotation.y = -.38 * sweep; }
        } else {
          if (load > 0) { arms[1].rotation.set(.9 * load, .3 * load, -.72 * load); body.rotation.y = -.62 * load; }
          if (strike) { arms[1].rotation.set(-1.26 * sweep - .25, -.45 * sweep, 1.01 * sweep - .24); arms[0].rotation.x = -.51 * sweep; body.rotation.y = .91 * sweep; }
        }
      }
      if (!alive) {
        plantOnGround(root, body, floor);
      }
    },
  };
}

function ebike(): MonsterModel {
  const frame = standard('#347b8c', .38, .5), rubber = standard('#181d28', .82), chrome = standard('#a9b6c6', .25, .8);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const wheelGeo = new THREE.TorusGeometry(.4, .075, 8, 20), wheels: THREE.Group[] = [];
  for (const z of [-.72, .72]) {
    const axle = new THREE.Group(); axle.name = 'wheel'; axle.position.set(0, .475, z); body.add(axle); wheels.push(axle);
    const tire = new THREE.Mesh(wheelGeo, rubber); tire.rotation.y = Math.PI / 2; axle.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .07, 12), chrome); hub.rotation.z = Math.PI / 2; axle.add(hub);
    for (let i = 0; i < 5; i++) { const spoke = box(axle, chrome, [0, 0, 0], [.025, .68, .025]); spoke.rotation.x = i * Math.PI / 5; }
    batchRigidParts(axle);
  }
  body.add(taperedTube([v(0, .48, -.66), v(0, .75, -.15), v(0, .92, .5)], [.075, .09, .06], frame, 8, 10));
  body.add(taperedTube([v(0, .52, .68), v(0, 1.15, .42)], [.055, .045], frame, 8, 4));
  panel(body, standard('#263447', .75), [0, .93, -.45], [.44, .16, .62], .07);
  panel(body, standard('#d6a83c', .72), [0, 1.13, -.9], [.55, .54, .48], .055);
  panel(body, standard('#fff0bf', .55), [0, 1.14, -1.15], [.38, .09, .025], .01);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .65, 8), chrome); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.19, .43); body.add(bar);
  for (const side of [-1, 1]) { panel(body, rubber, [side * .32, 1.19, .43], [.14, .07, .08]); const mirror = ellipsoid(body, chrome, [side * .28, 1.43, .4], [.07, .05, .025]); void mirror; box(body, chrome, [side * .26, 1.32, .4], [.018, .22, .018]); }
  const headlight = panel(body, new THREE.MeshBasicMaterial({ color: '#fff1ba' }), [0, 1.02, .7], [.22, .14, .08], .04); void headlight;
  panel(body, new THREE.MeshBasicMaterial({ color: '#ff4b5f' }), [0, .85, -.92], [.2, .07, .05], .02);
  batchRigidParts(body);
  return {
    root,
    update(sim: Simulation, _t: number, dt: number, target?: Simulation['monster'], flinch = 0) {
      const enemy = target ?? sim.monster;
      root.position.x = enemy.x; root.position.z = enemy.z; root.rotation.y = enemy.facing;
      const phase = attackPhase(enemy);
      const lift = enemy.action === 'windup' ? .31 * phase : enemy.action === 'charge' ? .32 * (1 - phase ** 2) : 0;
      wheels.forEach(wheel => { wheel.rotation.x += (enemy.action === 'charge' ? 22 : enemy.action === 'stalk' ? 8 : 0) * dt; });
      body.rotation.z = THREE.MathUtils.damp(body.rotation.z, enemy.action === 'dead' ? 1.2 : 0, 8, dt);
      body.rotation.x = -lift - flinch * .55;
      body.position.y = .72 * Math.sin(lift) + .475 * (1 - Math.cos(lift));
    },
  };
}

function scooterRacer(m: Materials): MonsterModel {
  const model = humanoid(m, { jacket: '#344d68', helmet: true, stripes: '#43e1df', rider: true });
  panel(model.root, standard('#28354a', .45, .4), [0, .18, .2], [.34, .1, .95], .04);
  for (const z of [-.35, .75]) { const wheel = new THREE.Mesh(new THREE.TorusGeometry(.16, .045, 7, 14), m.dark); wheel.position.set(0, .19, z); wheel.rotation.y = Math.PI / 2; model.root.add(wheel); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .72, 7), m.metal); pole.position.set(0, .52, .68); pole.rotation.x = -.3; model.root.add(pole);
  const root = new THREE.Group(); root.add(model.root);
  return {
    root,
    update(sim, t, dt, target, flinch) {
      const enemy = target ?? sim.monster;
      model.update(sim, t, dt, enemy, flinch);
      root.position.x = enemy.x; root.position.z = enemy.z; root.rotation.y = enemy.facing;
      model.root.position.set(0, 0, 0);
      const phase = attackPhase(enemy);
      const lift = enemy.action === 'windup' ? .33 * phase : enemy.action === 'charge' ? .33 * (1 - phase ** 2) : 0;
      model.root.rotation.set(-lift, 0, 0);
      model.root.position.y = .35 * Math.sin(lift);
    },
  };
}

export function createMonster(kind: MonsterKind, m: Materials): MonsterModel {
  switch (kind) {
    case 'cat': return quadruped(m, '#596274', { ears: 'cat', tail: 'cat', size: 1.02, belly: '#c1c0bd', stripe: '#363c4c' });
    case 'dog': return quadruped(m, '#80654d', { ears: 'dog', tail: 'dog', size: 1.18, mask: true, belly: '#c5ac8c', stripe: '#554338' });
    case 'ebike': return ebike();
    case 'racer': return scooterRacer(m);
    case 'hooligan': return humanoid(m, { jacket: '#83465b', cap: true, bat: true, belly: '#ded9ca', goldChain: true });
    case 'robber': return humanoid(m, { jacket: '#34453f', hood: true, axe: true, faceMask: true });
    case 'official': return humanoid(m, { jacket: '#3b4d6c', belly: true, tie: true, briefcase: true, goldChain: true });
    case 'drunk': return humanoid(m, { jacket: '#695064', cap: true, belly: '#a49575', stripes: '#876d68', variant: 'drunk' });
    case 'gangBoss': return humanoid(m, { jacket: '#292d3b', tie: true, goldChain: true, axe: true, variant: 'gangBoss' });
    case 'smallZombie': return humanoid(m, { jacket: '#586856', hood: true, variant: 'smallZombie' });
  }
}

export { createHunter } from './heroModel';

/** Scene, turntable and gallery share these exact species-specific models. */
export function createPet(pet: Pet, skinId = '') {
  const skin = petSkin(pet, skinId), root = new THREE.Group();
  const anatomy = pet === 'shiba' ? createShibaAnatomy() : pet === 'corgi' ? createCorgiAnatomy() : createCatAnatomy();
  root.add(anatomy);
  const bodyY = pet === 'shiba' ? .475 : pet === 'corgi' ? .285 : .33;
  const outfit = new THREE.Group(); outfit.name = 'pet-outfit'; root.add(outfit);
  dressPet(outfit, pet, skin.id, bodyY);
  root.userData.designParts = outfit.userData.designParts;
  root.name = `pet-${pet}-${skin.id}`; root.userData.pet = pet; root.userData.skin = skin.id;
  root.scale.setScalar(1.16); batchRigidParts(outfit); return root;
}

function createCatAnatomy() {
  const root=new THREE.Group(),fur=standard('#df8b3f',.96),stripe=standard('#a85b27',.96),cream=standard('#f0dfc2',.96);
  const eye=standard('#191b22',.2),glint=new THREE.MeshBasicMaterial({color:'#fff8e8'}),nose=standard('#30272a',.38),pink=standard('#d89591',.9),y=.33;
  ellipsoid(root,fur,[0,y,-.03],[.17,.15,.3]);ellipsoid(root,fur,[0,y+.025,.2],[.16,.16,.16]);
  ellipsoid(root,cream,[0,y-.075,.13],[.12,.09,.18]);ellipsoid(root,fur,[0,y+.15,.31],[.125,.115,.115]);
  ellipsoid(root,cream,[0,y+.10,.38],[.085,.065,.065]);ellipsoid(root,nose,[0,y+.13,.435],[.021,.018,.018]);
  for(let i=0;i<3;i++)ellipsoid(root,stripe,[0,y+.13,.11-i*.14],[.11,.025,.055]);
  for(const side of[-1,1]){
    const ear=new THREE.Mesh(new THREE.ConeGeometry(.05,.115,4),fur);ear.position.set(side*.075,y+.28,.31);ear.rotation.z=side*-.1;root.add(ear);
    const inner=new THREE.Mesh(new THREE.ConeGeometry(.028,.07,4),pink);inner.position.set(side*.075,y+.275,.327);root.add(inner);
    ellipsoid(root,eye,[side*.052,y+.17,.41],[.021,.023,.017]);ellipsoid(root,glint,[side*.045,y+.18,.424],[.006,.007,.005]);
    for(const z of[-.16,.16]){capsule(root,fur,[side*.095,.18,z],.035,.16);ellipsoid(root,cream,[side*.095,.04,z+.025],[.04,.038,.055]);}
    for(const offset of[-.015,.015])root.add(taperedTube([v(side*.06,y+.09+offset,.426),v(side*.15,y+.10+offset,.43)],[.002,.001],cream,3,2));
  }
  const collar=new THREE.Mesh(new THREE.TorusGeometry(.105,.018,6,14),standard('#337d83',.6));collar.position.set(0,y+.08,.24);collar.rotation.x=Math.PI/2.7;root.add(collar);
  const tag=new THREE.Mesh(new THREE.OctahedronGeometry(.028),standard('#d2ac59',.35,.55));tag.position.set(0,y+.015,.34);root.add(tag);
  root.add(taperedTube([v(0,y+.06,-.28),v(.03,y+.20,-.38),v(.10,y+.34,-.37),v(.15,y+.35,-.31)],[.034,.030,.025,.018],fur,6,12));
  root.name='anatomy-orangeCat';batchRigidParts(root);return root;
}

/** Additive outfit construction: each rank retains and upgrades the previous rank's garment classes. */
function dressPet(root: THREE.Group, pet: Pet, id: string, y: number) {
  const definition=petSkin(pet,id),rank=definition.level;
  const parts:string[]=[];root.userData.designParts=parts;
  const cloth=standard(definition.colors[0],.88),accent=standard(definition.colors[1],.75),trim=standard(definition.colors[2],.48,.35);
  const gold=standard('#caa14e',.42,.56),cream=standard('#eee0bf',.9),leather=standard('#4c3b31',.85);
  cloth.side=accent.side=trim.side=THREE.DoubleSide;
  const tile=(m:THREE.Material,p:number[],size:number[],name:string)=>{parts.push(name);return panel(root,m,p,size,.012);};
  const ring=(m:THREE.Material,p:number[],radius:number,tube:number,name:string)=>{
    parts.push(name);const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,5,16),m);mesh.position.set(p[0],p[1],p[2]);mesh.castShadow=true;root.add(mesh);return mesh;
  };
  const fabric=(m:THREE.Material,vertices:number[],name:string)=>{
    parts.push(name);const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,m);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);return mesh;
  };
  const line=(m:THREE.Material,points:number[][],radius:number,name:string)=>{
    parts.push(name);root.add(taperedTube(points.map(p=>v(p[0],p[1],p[2])),points.map(()=>radius),m,4,Math.max(4,points.length*3)));
  };
  const jewel=(p:number[],size:number,name:string)=>{
    parts.push(name);const mesh=new THREE.Mesh(new THREE.OctahedronGeometry(size),gold);mesh.position.set(p[0],p[1],p[2]);mesh.scale.z=.45;root.add(mesh);
  };
  /** Curved textile fitted over the back, with hanging sides and a shaped hem. */
  const coat=(m:THREE.Material,width:number,length:number,drop:number,name:string,lift=0)=>{
    const sections=[{z:.19,w:width*.75,base:.015,rise:.18},{z:-.025,w:width,base:-drop,rise:.21+drop},{z:-length*.65,w:width*.98,base:-drop-.015,rise:.20+drop},{z:-length,w:width*.78,base:-drop*.85,rise:.16+drop*.85}];
    const points:number[]=[];
    const at=(i:number,j:number)=>{const s=sections[i],a=-Math.PI/2+j*Math.PI/6;return[Math.sin(a)*s.w,y+s.base+Math.cos(a)*s.rise+lift,s.z];};
    for(let i=0;i<sections.length-1;i++)for(let j=0;j<6;j++)points.push(...at(i,j),...at(i+1,j),...at(i,j+1),...at(i,j+1),...at(i+1,j),...at(i+1,j+1));
    fabric(m,points,name);
    for(const side of[-1,1])line(trim,sections.map(s=>[side*s.w,y+s.base+lift,s.z]),rank===10?.009:.006,`${name}-hem`);
    line(trim,[[-width*.78,y-drop*.85+lift,-length],[0,y+.16+lift,-length],[width*.78,y-drop*.85+lift,-length]],.007,`${name}-rear-edge`);
    return (z:number)=>{
      for(let i=1;i<sections.length;i++)if(z>=sections[i].z){const a=sections[i-1],b=sections[i],t=(a.z-z)/(a.z-b.z);return y+lift+THREE.MathUtils.lerp(a.base+a.rise,b.base+b.rise,t);}
      const last=sections[sections.length-1];return y+lift+last.base+last.rise;
    };
  };
  const scarf=(long=false)=>{
    const neckY=pet==='shiba'?y+.14:y+.085,neckZ=pet==='shiba'?.255:.28;
    const collar=ring(cloth,[0,neckY,neckZ],pet==='corgi'?.13:.105,.018,'neck-scarf');collar.rotation.x=.25;
    fabric(cloth,[-.10,neckY-.02,neckZ+.075,.10,neckY-.02,neckZ+.075,0,neckY-.15,neckZ+.095],'front-scarf');
    if(long)fabric(cloth,[-.11,neckY-.01,.20,-.19,y+.12,-.13,-.25,y+.035,-.27,-.11,neckY-.01,.20,-.25,y+.035,-.27,-.18,y+.16,-.09],'scarf-tail');
  };
  const bottle=(x:number,z:number,name:string)=>{
    parts.push(name);const body=new THREE.Mesh(new THREE.CylinderGeometry(.034,.032,.14,8),accent);body.position.set(x,y+.075,z);root.add(body);
    tile(trim,[x,y+.155,z],[.041,.022,.041],`${name}-cap`);tile(cloth,[x,y+.065,z+.03],[.054,.045,.014],`${name}-band`);
  };
  if(pet!=='orangeCat'){
    const collar=ring(rank===1?standard('#337d83',.7):leather,[0,y+.12,pet==='shiba'?.245:.27],pet==='shiba'?.10:.135,.014,'everyday-collar');collar.rotation.x=.18;
    jewel([0,y+.04,.35],.023,'everyday-tag');
  }
  if(rank===1)return;

  if(pet==='orangeCat'){
    // Lv4 foundation: scarf and talisman remain present underneath later outfits.
    scarf();jewel([0,y-.025,.365],.028,'peace-talisman');
    if(rank===4){for(const side of[-1,1])ring(trim,[side*.019,y+.005,.37],.018,.006,'peace-knot');return;}
    // Lv7 complete guardian vest and breastplate.
    coat(cloth,.205,.285,.085,'guardian-jacket');
    for(const side of[-1,1]){
      const shoulder=tile(accent,[side*.145,y+.145,.12],[.09,.045,.18],'guardian-shoulder');shoulder.rotation.z=side*-.28;
      tile(trim,[side*.18,y+.045,.10],[.025,.075,.04],'guardian-fastener');
      tile(accent,[side*.12,y-.035,.23],[.065,.09,.08],'guardian-sleeve');
    }
    tile(leather,[0,y+.015,.335],[.145,.15,.025],'breastplate-backing');
    const shield=tile(rank===10?gold:trim,[0,y+.02,.355],[.12,.125,.025],'guardian-breastplate');shield.rotation.z=Math.PI/4;
    jewel([0,y+.02,.38],.033,'guardian-crest');
    if(rank===7)return;
    // Lv10 keeps the entire jacket, plate and sleeves, then adds ceremonial tailoring.
    const capeTop=coat(cloth,.235,.34,.12,'brocade-cape',.035);
    for(const side of[-1,1]){
      const shoulder=tile(gold,[side*.155,y+.18,.115],[.11,.03,.185],'gold-layered-pauldrons');shoulder.rotation.z=side*-.25;
      tile(cloth,[side*.105,y+.13,.255],[.055,.115,.025],'ceremonial-standing-collar');
      parts.push('guardian-bell');ellipsoid(root,gold,[side*.085,y-.075,.38],[.028,.032,.028]);ring(leather,[side*.085,y-.075,.405],.017,.003,'bell-seam');
      line(gold,[[side*.12,y+.21,.13],[side*.165,y+.18,-.06],[side*.17,y+.09,-.25]],.007,'cape-braid');
    }
    for(const z of[-.06,-.18,-.28]){parts.push('brocade-back-inlay');const pin=new THREE.Mesh(new THREE.OctahedronGeometry(.025),gold);pin.scale.y=.20;pin.position.set(0,capeTop(z)+.003,z);root.add(pin);}
  }else if(pet==='corgi'){
    // The expedition kit keeps the harness, two supply panniers and their white patches.
    for(const side of[-1,1])line(cloth,[[side*.15,y-.045,.22],[side*.14,y+.17,.045],[-side*.14,y+.17,-.20]],.019,'cross-harness');
    tile(trim,[0,y+.195,.045],[.065,.025,.055],'harness-buckle');
    if(rank===4){bottle(.235,-.10,'water-flask');return;}
    coat(cloth,.215,.30,.025,'supply-saddle-pad');
    const center=.225,w=rank===10?.14:.12,h=rank===10?.22:.18,depth=rank===10?.32:.275;
    for(const side of[-1,1]){
      tile(cloth,[side*center,y+.025,-.075],[w,h,depth],'supply-pannier');
      tile(accent,[side*center,y+h/2+.035,-.075],[w+.015,.035,depth+.012],'pannier-lid');
      const x=side*(center+w/2+.008);
      tile(cream,[x,y+.025,-.065],[.01,.085,.025],'supply-cross-vertical');tile(cream,[x,y+.025,-.065],[.012,.025,.085],'supply-cross-horizontal');
      tile(leather,[side*center,y+.055,-.17],[w+.02,.11,.025],'reinforced-pack-strap');
      tile(trim,[x,y+.065,-.17],[.018,.04,.045],'pack-buckle');
      if(rank===10){line(trim,[[x,y-h/2+.025,.07],[x,y-h/2+.025,-.23],[x,y+h/2+.025,-.23]],.005,'pack-edge-piping');}
    }
    bottle(.255,.15,'water-flask');
    if(rank===7)return;
    bottle(-.255,.15,'second-water-flask');
    parts.push('rolled-expedition-blanket');const roll=new THREE.Mesh(new THREE.CylinderGeometry(.061,.061,.36,10),accent);roll.rotation.z=Math.PI/2;roll.position.set(0,y+.25,-.18);root.add(roll);
    for(const side of[-1,1]){const binding=ring(leather,[side*.105,y+.25,-.18],.064,.008,'blanket-binding');binding.rotation.y=Math.PI/2;tile(trim,[side*.105,y+.315,-.18],[.034,.015,.04],'blanket-clasp');}
    tile(accent,[0,y+.24,.045],[.11,.065,.095],'sealed-ration-tin');line(trim,[[-.052,y+.275,.045],[.052,y+.275,.045]],.006,'ration-tin-clasp');
  }else{
    scarf(true);
    const compass=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.013,12),gold);compass.rotation.x=Math.PI/2;compass.position.set(0,y+.06,.36);root.add(compass);parts.push('compass-medallion');
    const needle=tile(accent,[0,y+.06,.37],[.012,.047,.008],'compass-needle');needle.rotation.z=.55;
    if(rank===4)return;
    coat(cloth,.202,rank===10?.32:.285,rank===10?.125:.10,'detective-tailored-coat');
    for(const side of[-1,1]){
      const hem=y-(rank===10?.135:.105);
      fabric(cloth,[side*.015,y+.11,.353,side*.115,y+.12,.295,side*.135,hem,.325,side*.015,y+.11,.353,side*.135,hem,.325,side*.012,hem,.375],'double-breasted-front');
      fabric(accent,[side*.025,y+.115,.362,side*.115,y+.13,.302,side*.075,y-.015,.374],'detective-lapel');
      line(trim,[[side*.012,y+.10,.368],[side*.012,hem,.38],[side*.13,hem,.33]],rank===10?.006:.004,'coat-front-piping');
      for(const height of (rank===10?[.015,-.05,-.105]:[.005,-.065]))jewel([side*.04,y+height,.38],rank===10?.011:.008,'coat-buttons');
      tile(leather,[side*.205,y-.045,-.08],[.035,.11,.135],'detective-pocket');
      tile(trim,[side*.225,y-.02,-.065],[.012,.018,.035],'pocket-clasp');
    }
    // Both ranks retain a fitted deerstalker; the top rank adds a band, stitch and insignia.
    parts.push('deerstalker-crown');ellipsoid(root,cloth,[0,.807,.27],[.13,.047,.12]);
    for(const z of[.16,.39]){const brim=tile(leather,[0,.786,z],[.185,.015,.08],'deerstalker-brim');brim.rotation.x=z>.3?.12:-.12;}
    for(const x of[-.065,0,.065])line(accent,[[x,.82,.18],[x,.852,.27],[x,.82,.36]],.004,'deerstalker-check-stitch');
    for(const side of[-1,1])tile(cloth,[side*.12,.79,.255],[.027,.06,.09],'deerstalker-ear-flap');
    if(rank===7)return;
    const mantleTop=coat(cloth,.23,.23,.035,'inspector-shoulder-mantle',.048);
    for(const side of[-1,1]){
      const epaulette=tile(accent,[side*.15,y+.19,.14],[.08,.028,.13],'inspector-epaulette');epaulette.rotation.z=side*-.22;
      jewel([side*.15,y+.21,.16],.018,'epaulette-pin');
      tile(trim,[side*.16,y-.05,.17],[.06,.035,.035],'sleeve-rank-band');
    }
    line(gold,[[-.118,.816,.21],[0,.842,.175],[.118,.816,.21]],.007,'deerstalker-gold-band');
    tile(accent,[0,.811,.383],[.04,.055,.018],'hat-insignia-backing');jewel([0,.818,.399],.018,'hat-insignia');jewel([-.063,y+.04,.365],.035,'inspector-breast-badge');
    ring(gold,[.067,.714,.414],.025,.004,'monocle-rim');line(gold,[[.09,.71,.414],[.135,.62,.35],[.10,.54,.33]],.0028,'monocle-chain');
    for(const z of[-.025,-.15])tile(gold,[0,mantleTop(z)+.003,z],[.045,.012,.045],'mantle-back-fastener');
  }
}
