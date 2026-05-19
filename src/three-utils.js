import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}

export function createScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c0f14);
  scene.fog = new THREE.FogExp2(0x0c0f14, 0.035);
  return scene;
}

export function createCamera() {
  const camera = new THREE.PerspectiveCamera(
    52,
    window.innerWidth / window.innerHeight,
    0.1,
    200
  );
  camera.position.set(6, 5, 8);
  return camera;
}

export function createControls(camera, domElement) {
  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 3;
  controls.maxDistance = 24;
  return controls;
}

export function addLights(scene) {
  scene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const key = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(5, 10, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x5eead4, 0.35);
  rim.position.set(-6, 4, -4);
  scene.add(rim);
}

export function makeAxes(size = 5, labels = ["X", "Y", "Z"]) {
  const group = new THREE.Group();
  const colors = [0x60a5fa, 0xfbbf24, 0xf87171];
  const dirs = [
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, 0, 1),
  ];

  dirs.forEach((dir, i) => {
    const mat = new THREE.LineBasicMaterial({
      color: colors[i],
      transparent: true,
      opacity: 0.55,
    });
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      dir.clone().multiplyScalar(size),
    ]);
    const line = new THREE.Line(geo, mat);
    group.add(line);
  });

  group.userData.labels = labels;
  return group;
}

export function makeGrid(size, divisions, color = 0x1e293b) {
  const grid = new THREE.GridHelper(size, divisions, color, color);
  grid.material.opacity = 0.35;
  grid.material.transparent = true;
  grid.position.y = -0.01;
  return grid;
}

export function makePoints(positions, color = 0xe8ecf4, size = 0.07) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );
  const mat = new THREE.PointsMaterial({
    color,
    size,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.92,
  });
  return new THREE.Points(geo, mat);
}

export function makeLine(points, color, opacity = 1, linewidth = 1) {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    linewidth,
  });
  return new THREE.Line(geo, mat);
}

export function makePlaneMesh(b0, b1, b2, span = 4, color = 0x5eead4) {
  const corners = [
    [-span, -span],
    [span, -span],
    [span, span],
    [-span, span],
  ];
  const positions = [];
  const indices = [0, 1, 2, 0, 2, 3];
  corners.forEach(([x1, x2]) => {
    const y = b0 + b1 * x1 + b2 * x2;
    positions.push(x1, y, x2);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    metalness: 0.1,
    roughness: 0.85,
  });
  return new THREE.Mesh(geo, mat);
}

export function disposeObject(obj) {
  obj.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else {
        child.material.dispose();
      }
    }
  });
}

export function fitCameraToGroup(camera, controls, group, padding = 1.35) {
  const box = new THREE.Box3().setFromObject(group);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 4);
  const dist = maxDim * padding;
  camera.position.set(center.x + dist * 0.75, center.y + dist * 0.55, center.z + dist);
  controls.target.copy(center);
  controls.update();
}
