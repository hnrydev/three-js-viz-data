import {
  createRenderer,
  createScene,
  createCamera,
  createControls,
  addLights,
  fitCameraToGroup,
} from "./three-utils.js";
import { concepts, buildConcept, getDefaultParams, disposeGroup } from "./concepts.js";

const canvas = document.getElementById("canvas");
const conceptNav = document.getElementById("concepts");
const controlsEl = document.getElementById("controls");
const conceptText = document.getElementById("concept-text");
const formulaEl = document.getElementById("formula");

const renderer = createRenderer(canvas);
const scene = createScene();
const camera = createCamera();
const controls = createControls(camera, canvas);
addLights(scene);

let activeId = concepts[0].id;
let params = getDefaultParams(concepts[0]);
let contentGroup = null;
let statsEl = null;

function renderNav() {
  conceptNav.innerHTML = "";
  concepts.forEach((c) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `concept-btn${c.id === activeId ? " active" : ""}`;
    btn.innerHTML = `${c.title}<span>${c.tagline}</span>`;
    btn.addEventListener("click", () => selectConcept(c.id));
    conceptNav.appendChild(btn);
  });
}

function renderControls(concept) {
  controlsEl.innerHTML = "";
  concept.controls.forEach((ctrl) => {
    const wrap = document.createElement("div");
    wrap.className = "control";
    const label = document.createElement("label");
    label.textContent = ctrl.label;
    const output = document.createElement("output");
    output.textContent = Number(params[ctrl.id]).toFixed(2);
    label.appendChild(output);

    const input = document.createElement("input");
    input.type = "range";
    input.min = ctrl.min;
    input.max = ctrl.max;
    input.step = ctrl.step;
    input.value = params[ctrl.id];
    input.addEventListener("input", () => {
      params[ctrl.id] = Number(input.value);
      output.textContent = Number(input.value).toFixed(2);
      rebuildScene();
    });

    wrap.append(label, input);
    controlsEl.appendChild(wrap);
  });

  if (!statsEl) {
    statsEl = document.createElement("div");
    statsEl.id = "stats";
    statsEl.style.cssText =
      "margin-top:0.5rem;padding:0.55rem;border-radius:0.45rem;border:1px solid rgba(255,255,255,0.08);background:rgba(255,255,255,0.03);font-family:'IBM Plex Mono',monospace;font-size:0.75rem;line-height:1.6;color:#8b95a8;";
    controlsEl.appendChild(statsEl);
  }
}

function renderExplanation(concept) {
  conceptText.textContent = concept.explanation;
  formulaEl.innerHTML = "";
  concept.formulas.forEach((f) => {
    const dt = document.createElement("dt");
    dt.textContent = f.label;
    const dd = document.createElement("dd");
    dd.textContent = f.value;
    formulaEl.append(dt, dd);
  });
}

function rebuildScene() {
  if (contentGroup) {
    scene.remove(contentGroup);
    disposeGroup(contentGroup);
    contentGroup = null;
  }

  const result = buildConcept(activeId, params);
  if (!result) return;

  contentGroup = result.group;
  scene.add(contentGroup);

  if (result.stats && statsEl) {
    statsEl.innerHTML = Object.entries(result.stats)
      .map(([k, v]) => `<div><span style="color:#5eead4">${k}</span>: ${v}</div>`)
      .join("");
  }

  if (result.cameraHint) {
    const { pos, target } = result.cameraHint;
    camera.position.set(...pos);
    controls.target.set(...target);
    controls.update();
  } else {
    fitCameraToGroup(camera, controls, contentGroup);
  }
}

function selectConcept(id) {
  activeId = id;
  const concept = concepts.find((c) => c.id === id);
  params = getDefaultParams(concept);
  renderNav();
  renderControls(concept);
  renderExplanation(concept);
  rebuildScene();
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

renderNav();
renderControls(concepts[0]);
renderExplanation(concepts[0]);
rebuildScene();
window.addEventListener("resize", onResize);
animate();
