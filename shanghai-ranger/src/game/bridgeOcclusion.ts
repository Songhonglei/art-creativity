import * as THREE from 'three';

interface BridgePanel {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  bounds: THREE.Box3;
  opaque: THREE.Material;
  faded: THREE.Material;
}

/** Fade individual bridge pieces that cross the camera's view of the player. */
export class BridgeOcclusion {
  readonly meshes: THREE.Mesh[] = [];
  private panels: BridgePanel[] = [];
  private sight = new THREE.Ray();
  private intersection = new THREE.Vector3();

  add(mesh: BridgePanel['mesh']) {
    mesh.updateWorldMatrix(true, false);
    const bounds = new THREE.Box3().setFromObject(mesh).expandByScalar(.16);
    const opaque = mesh.material;
    const faded = opaque.clone();
    faded.transparent = true;
    faded.depthWrite = false;
    this.meshes.push(mesh);
    this.panels.push({ mesh, bounds, opaque, faded });
  }

  nearBridge(x: number, z: number) {
    return this.panels.some(({ bounds }) =>
      x >= bounds.min.x - 3 && x <= bounds.max.x + 3 && z >= bounds.min.z - 4 && z <= bounds.max.z + 4);
  }

  update(camera: THREE.Vector3, x: number, feet: number, z: number, dt: number) {
    this.sight.origin.copy(camera);
    for (const { mesh, bounds, opaque, faded } of this.panels) {
      const blocked = [.18, .72, 1.28, 1.85].some(height => {
        this.sight.direction.set(x - camera.x, feet + height - camera.y, z - camera.z);
        const distance = this.sight.direction.length();
        if (distance === 0) return false;
        this.sight.direction.divideScalar(distance);
        const hit = this.sight.intersectBox(bounds, this.intersection);
        return hit !== null && hit.distanceToSquared(camera) < distance * distance;
      });
      if (blocked) {
        faded.opacity = .12;
        mesh.material = faded;
      } else if (mesh.material === faded) {
        faded.opacity = THREE.MathUtils.lerp(faded.opacity, opaque.opacity, 1 - Math.exp(-dt * 9));
        if (opaque.opacity - faded.opacity < .015) mesh.material = opaque;
      }
    }
  }

  dispose() {
    for (const { mesh, opaque, faded } of this.panels) {
      mesh.material = opaque;
      faded.dispose();
    }
  }
}
