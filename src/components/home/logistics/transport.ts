import * as THREE from "three";
import { headquarters, regions, type Region } from "./regions";
import { LAND_TOP, project } from "./geometry";
import { makePlane, makeTruck } from "./models";

type Transport = { model: THREE.Group; curve: THREE.CatmullRomCurve3; duration: number; offset: number; plane: boolean };

const routes: { code: Region["code"]; plane?: boolean; via: [number, number][] }[] = [
  { code: "MS", via: [[-84.8,31.35],[-86.9,31.65],[-88.5,32.05]] },
  { code: "AL", via: [[-84.95,32.2],[-86.3,32.6]] },
  { code: "GA", via: [[-83.75,32.2]] },
  { code: "FL", via: [[-83.05,30.5],[-82.25,29.05]] },
  { code: "SC", via: [[-82.1,32.0],[-80.9,32.6]] },
  { code: "NC", plane: true, via: [[-82.6,33.6]] },
  { code: "VA", plane: true, via: [[-81.0,34.8]] },
];

export function buildTransport(scene: THREE.Scene) {
  const result: Transport[] = [];
  for (const [index, route] of routes.entries()) {
    const region = regions.find(r => r.code === route.code)!;
    // Paths are illustrative and do not claim actual roads, air services or live shipment positions.
    const start = project(headquarters);
    const end = project(region.point);
    const pts = [start, ...route.via.map(project), end];
    pts.forEach((p,i) => {
      p.y = LAND_TOP + (route.plane ? 0.55 + Math.sin(i/(pts.length-1)*Math.PI)*0.9 : 0.07);
    });
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    const routeMaterial = new THREE.LineDashedMaterial({
      color: route.plane ? 0xffffff : 0x1586ab,
      dashSize: 0.1, gapSize: 0.11,
      opacity: route.plane ? .7 : .52, transparent: true,
      depthWrite: false,
    });
    const routeLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curve.getPoints(60).map(p => {
        if(route.plane) p.y = LAND_TOP + .025;
        return p;
      })), routeMaterial);
    routeLine.computeLineDistances();
    scene.add(routeLine);
    const model = route.plane ? makePlane() : makeTruck();
    model.scale.setScalar(route.plane ? .85 : .91);
    scene.add(model);
    result.push({model, curve, duration: 9 + index*1.6, offset: index*.28 + .12, plane: Boolean(route.plane)});
  }
  return result;
}

export function animateTransport(vehicles: Transport[], time: number) {
  for(const vehicle of vehicles) {
    const phase = (time/vehicle.duration + vehicle.offset)%2;
    const forward = phase < 1;
    const t = forward ? phase : 2-phase;
    // Smooth arrival / departure. All vehicles loop in both directions.
    const u = t*t*(3-2*t);
    const p = vehicle.curve.getPointAt(u);
    const tangent = vehicle.curve.getTangentAt(u);
    if(!forward) tangent.negate();
    vehicle.model.position.copy(p);
    const angle = Math.atan2(tangent.x, tangent.z);
    vehicle.model.rotation.set(vehicle.plane ? -Math.asin(THREE.MathUtils.clamp(tangent.y,-1,1))*.3 : 0,angle,0,"YXZ");
  }
}
