import { cameraBasis } from "./projection";
import { state } from "./state";
import { $ } from "./dom.js";

const F = () => cameraBasis(state.yaw, state.pitch).forward,
  R = () => cameraBasis(state.yaw, state.pitch).right,
  U = () => cameraBasis(state.yaw, state.pitch).up;
function light(b: number | boolean) {
  if (state.evening === b) return;
  state.evening = b;
  $("sun")!.textContent = b ? "晴天" : "夕阳";
  state.dirty = state.needShadow = true;
}

// Distances in the building model use the original survey grid. Horizontal spacing can be widened independently.

const metric = (v: number[]) => [v[0] * state.campusScale, v[1] * state.campusScale, v[2]];
const unscale = (v: number[]) => [v[0] / state.campusScale, v[1] / state.campusScale, v[2]];

export { unscale, F, metric, light, R, U };
