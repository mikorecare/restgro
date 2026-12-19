import * as THREE from "three";
import { buildMap, project } from "./geometry";
import { makeLandmark, makeHeadquarters, clearModelCache } from "./models";
import { regions, headquarters } from "./regions";
import { animateTransport, buildTransport } from "./transport";

type Anchor = { id: string; position: THREE.Vector3 };

export interface LogisticsScene {
  setVisible(visible: boolean): void;
  setPaused(paused: boolean): void;
  dispose(): void;
}

export function createLogisticsScene(
  host: HTMLDivElement,
  onProject: (id: string, x: number, y: number) => void,
  onContextLoss: () => void,
): LogisticsScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "low-power" });
  const scene = new THREE.Scene();
  let resizeObserver: ResizeObserver | undefined;
  let frame = 0, disposed = false, visible = true, paused = false, elapsed = 0, lastTime = 0;

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    resizeObserver?.disconnect();
    renderer.domElement.removeEventListener("webglcontextlost", lost);
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();
    scene.traverse(object => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
        geometries.add(object.geometry);
        const list = Array.isArray(object.material) ? object.material : [object.material];
        list.forEach(value => {
          materials.add(value);
          if ("map" in value && value.map instanceof THREE.Texture) textures.add(value.map);
        });
      }
    });
    for(const texture of textures) texture.dispose();
    for(const value of materials) value.dispose();
    for(const geometry of geometries) geometry.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    clearModelCache();
  }

  function lost(event: Event) {
    event.preventDefault();
    dispose();
    onContextLoss();
  }

  try {
    renderer.setClearColor(0x91dbf1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.cssText="display:block;width:100%;height:100%;";
    renderer.domElement.addEventListener("webglcontextlost",lost);
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x94b2c3, 2.0));
    const sun = new THREE.DirectionalLight(0xfff5e7, 2.1);
    sun.position.set(-9,14,6);
    scene.add(sun);
    buildMap(scene);

    const anchors: Anchor[] = [];
    for(const region of regions) {
      const model = makeLandmark(region.code);
      model.position.copy(project(region.point));
      model.scale.setScalar(1.18);
      scene.add(model);
      anchors.push({id:region.code,position:model.position.clone().add(new THREE.Vector3(0, .05, 0.83))});
    }
    const hub = makeHeadquarters();
    hub.position.copy(project(headquarters));
    scene.add(hub);
    anchors.push({id:"HQ",position:hub.position.clone().add(new THREE.Vector3(.14,.05,.77))});

    const vehicles = buildTransport(scene);
    const camera = new THREE.OrthographicCamera(-12,12,7,-7,.1,100);
    // Fixed north-up elevated view. No orbit controls.
    const target = new THREE.Vector3(0,0,-.05);
    camera.position.set(target.x,20,13.0);
    camera.lookAt(target);
    const projected = new THREE.Vector3();

    function draw() {
      renderer.render(scene,camera);
    }
    function resize() {
      if(disposed) return;
      const w=host.clientWidth,h=host.clientHeight;
      if(!w || !h) return;
      const aspect=w/h;
      // Keep the entire southeast and Florida visible at all widths.
      const viewHeight=Math.max(14.25,24.0/aspect);
      camera.left=-viewHeight*aspect/2;camera.right=viewHeight*aspect/2;
      camera.top=viewHeight/2;camera.bottom=-viewHeight/2;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      renderer.setSize(w,h,false);
      for(const anchor of anchors){
        projected.copy(anchor.position).project(camera);
        onProject(anchor.id,(projected.x+1)*50,(1-projected.y)*50);
      }
      if(visible) draw();
    }
    function loop(now: number) {
      frame=0;
      if(disposed || !visible || paused) return;
      if(lastTime) elapsed += Math.min((now-lastTime)/1000,.05);
      lastTime=now;
      animateTransport(vehicles,elapsed);
      draw();
      frame=requestAnimationFrame(loop);
    }
    function sync() {
      cancelAnimationFrame(frame);frame=0;lastTime=0;
      if(!disposed && visible) {
        draw();
        if(!paused) frame=requestAnimationFrame(loop);
      }
    }

    animateTransport(vehicles,0);
    resizeObserver=new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();
    sync();
    return {
      setVisible(value){ if(value!==visible){visible=value;sync();} },
      setPaused(value){ if(value!==paused){paused=value;sync();} },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
