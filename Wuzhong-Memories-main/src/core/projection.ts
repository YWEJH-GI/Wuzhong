import { PerspectiveCamera, Vector3 } from "three";

// Campus space uses +Z for height, +Y for north and clockwise yaw from north.
// The WebGL shaders expect the three camera axes separately for mirror passes.
const camera = new PerspectiveCamera(60, 1, 0.065, 2800);
const forward = new Vector3(), right = new Vector3(), up = new Vector3();
const axes = { forward: [0, 1, 0], right: [1, 0, 0], up: [0, 0, 1] };
let lastYaw = NaN, lastPitch = NaN;

export function cameraBasis(yaw: number, pitch: number) {
  if (lastYaw !== yaw || lastPitch !== pitch) {
    camera.rotation.set(Math.PI / 2 - pitch, 0, -yaw, "ZXY");
    camera.updateMatrixWorld();
    const { matrixWorld } = camera;
    forward.setFromMatrixColumn(matrixWorld, 2).negate().toArray(axes.forward);
    right.setFromMatrixColumn(matrixWorld, 0).toArray(axes.right);
    up.setFromMatrixColumn(matrixWorld, 1).toArray(axes.up);
    lastYaw = yaw;
    lastPitch = pitch;
  }
  return axes;
}

// Half the visible height at unit depth. Horizontal scaling follows the active render target.
export function halfHeight(fov: number): number {
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  return 1 / camera.projectionMatrix.elements[5];
}
