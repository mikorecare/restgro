import * as THREE from "three";
import boundaries from "./boundaries.json";
import { regions } from "./regions";

export const LAND_TOP = 0.25;
export function project([longitude, latitude]: readonly number[]) {
  return new THREE.Vector3(longitude + 84.5, LAND_TOP, (32.1 - latitude) * 1.12);
}

function outline(ring: number[][]) {
  return ring.map((coordinate) => {
    const point = project(coordinate);
    return new THREE.Vector2(point.x, -point.z);
  });
}

export function buildMap(scene: THREE.Scene) {
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 100),
    new THREE.MeshStandardMaterial({ color: 0x91dbf1, roughness: 0.83 }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.22;
  scene.add(sea);

  const sides = new THREE.MeshStandardMaterial({ color: 0x5c9db0, roughness: 0.9 });
  const activeBorder = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 1,
  });

  const inactiveBorder = new THREE.LineBasicMaterial({
    color: 0x789ca6,
    transparent: true,
    opacity: 0.9,
  });

  for (const state of boundaries) {
    const region = regions.find((item) => item.fips === state.id);
    const top = new THREE.MeshStandardMaterial({
      color: region?.color ?? 0xd5e9e8,
      roughness: 0.9,
    });
    for (const polygon of state.polygons) {
      const shape = new THREE.Shape(outline(polygon[0]));
      for (const hole of polygon.slice(1)) shape.holes.push(new THREE.Path(outline(hole)));
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: LAND_TOP + 0.15, bevelEnabled: false, curveSegments: 1 });
      geometry.rotateX(-Math.PI / 2);
      geometry.translate(0, -0.15, 0);
      const mesh = new THREE.Mesh(geometry, [top, sides]);
      scene.add(mesh);

      const line = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(polygon[0].map(p => {
          const v = project(p); v.y = LAND_TOP + 0.013; return v;
        })),
        region ? activeBorder : inactiveBorder,
      );
      scene.add(line);
    }
  }
}
