import * as THREE from 'three';
import { riverX } from './materials';

export const RIVER_CORE_EXTENT = 140;

export function makeRiverStrip(from: number, to: number, columns: number, rows: number) {
  const strip = new THREE.PlaneGeometry(12.4, to - from, columns, rows);
  strip.rotateX(-Math.PI / 2);
  strip.translate(0, -.55, (from + to) / 2);
  const points = strip.attributes.position;
  for (let i = 0; i < points.count; i++) points.setX(i, points.getX(i) + riverX(points.getZ(i)));
  strip.computeBoundingSphere();
  return strip;
}

export function makeRiverMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uStorm: { value: 0 } },
    vertexShader: `
      varying vec3 vWorld;
      uniform float uTime;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        world.y += .036 * sin(world.x * .93 + world.z * .68 - uTime * 2.6)
          + .014 * sin(world.z * 1.81 + uTime * 1.7);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec3 vWorld;
      uniform float uTime;
      uniform float uStorm;
      void main() {
        float center = 25. + 8. * sin(vWorld.z * .033) + 3. * sin(vWorld.z * .082);
        float across = vWorld.x - center;
        float edge = abs(across);
        float downstream = vWorld.z - uTime * (2.55 + 1.7 * uStorm);
        float current = sin(downstream * .83 + 1.6 * sin(across * 1.9 + vWorld.z * .098)) * .5 + .5;
        float ripple = sin(downstream * 5.8 + across * 11. + sin(across * 13. - uTime * .67)) * .5 + .5;
        float streak = smoothstep(.68, .96, current) * (.24 + .76 * pow(ripple, 4.));
        float foam = smoothstep(4.25, 5.85, edge) * pow(current, 3.) * (.26 + ripple * .5);
        vec3 base = mix(vec3(.035, .089, .132), vec3(.062, .19, .229), current * .36 + ripple * .14);
        vec3 light = vec3(.31, .56, .58) * streak * .49 + vec3(.29, .49, .51) * foam * .43;
        gl_FragColor = vec4((base + light) * (1. - uStorm * .18), (1. - smoothstep(5.66, 6.19, edge)) * .91);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
