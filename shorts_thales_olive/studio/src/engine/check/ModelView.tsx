// Inspection sheet for one generated model: six views (front, 3/4, side, back, high, top) so a GLB can be judged before it goes into the set.
// npx remotion still out/bundle ModelView out/models/<n>.png --props='{"file":"art/models/<n>.glb"}'
import React, {useEffect, useState} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, continueRender, delayRender, staticFile} from 'remotion';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

const VIEWS: [number, number][] = [[0, 8], [35, 15], [90, 10], [180, 10], [-40, 40], [20, 70]];
const View: React.FC<{obj: THREE.Object3D; az: number; el: number; r: number; h: number}> = ({obj, az, el, r, h}) => {
  const a = az * Math.PI / 180, e = el * Math.PI / 180, d = r * 4.1;
  const o = React.useMemo(() => obj.clone(true), [obj]);
  return <ThreeCanvas width={640} height={640} camera={{fov: 30, near: 0.01, far: 100, position: [Math.sin(a) * Math.cos(e) * d, h / 2 + Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d]}}
    onCreated={({camera}) => camera.lookAt(0, h / 2, 0)}>
    <ambientLight intensity={1.6} /><directionalLight position={[3, 6, 4]} intensity={1.6} />
    <primitive object={o} /><gridHelper args={[4, 8, '#888', '#bbb']} />
  </ThreeCanvas>; };

export const ModelView: React.FC<{file: string; yaw?: number}> = ({file, yaw = -90}) => {
  const [m, setM] = useState<{obj: THREE.Object3D; r: number; h: number; info: string} | null>(null);
  const [h] = useState(() => delayRender('model', {timeoutInMilliseconds: 120000}));
  useEffect(() => { new GLTFLoader().loadAsync(staticFile(file)).then((g) => {
    g.scene.rotation.y = yaw * Math.PI / 180; g.scene.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g.scene), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    let tris = 0, tex = ''; g.scene.traverse((o) => { const me = o as THREE.Mesh; if (!me.isMesh) return; tris += (me.geometry.index ? me.geometry.index.count : me.geometry.attributes.position.count) / 3;
      const mp = (me.material as THREE.MeshStandardMaterial).map; const im = mp?.image as {width: number; height: number} | undefined; if (im) tex = `${im.width}x${im.height}`; });
    g.scene.position.set(-c.x, -b.min.y, -c.z); const w = new THREE.Group(); w.add(g.scene);
    setM({obj: w, r: s.length() / 2, h: s.y, info: `${file}  size ${s.x.toFixed(2)} x ${s.y.toFixed(2)} x ${s.z.toFixed(2)}  tris ${Math.round(tris)}  tex ${tex}`}); continueRender(h); },
    (e) => { console.error(e); continueRender(h); }); }, [file, h, yaw]);
  return <AbsoluteFill style={{background: '#e9e4da', display: 'flex', flexDirection: 'row', flexWrap: 'wrap'}}>
    {m && VIEWS.map(([az, el], i) => <div key={i} style={{width: 640, height: 640}}><View obj={m.obj} az={az} el={el} r={m.r} h={m.h} /></div>)}
    <div style={{position: 'absolute', left: 12, bottom: 8, font: '22px monospace', color: '#222'}}>{m?.info}</div>
  </AbsoluteFill>; };
