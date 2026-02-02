import * as THREE from 'three';

const DEG2RAD = Math.PI / 180.0;
const RIGHT_MOUSE_BUTTON = 2;

const CAMERA_SIZE = 5;
const MIN_CAMERA_RADIUS = 0.1;
const MAX_CAMERA_RADIUS = 5;
const MIN_CAMERA_ELEVATION = 45;
const MAX_CAMERA_ELEVATION = 45;

const AZIMUTH_SENSITIVITY = 0.2;
const ELEVATION_SENSITIVITY = 0.2;
const ZOOM_SENSITIVITY = 0.002;
const PAN_SENSITIVITY = -0.01;
const KEYBOARD_PAN_SPEED = 0.3;

const Y_AXIS = new THREE.Vector3(0, 1, 0);

export class CameraManager {
  camera: THREE.OrthographicCamera;
  cameraOrigin: THREE.Vector3;
  cameraRadius = 0.5;
  cameraAzimuth = 225;
  cameraElevation = 45;

  keysPressed: Set<string> = new Set();

  constructor(gameWindow: HTMLElement, citySize = 16) {
    const aspect = gameWindow.clientWidth / gameWindow.clientHeight;
    const center = citySize / 2;
    this.cameraOrigin = new THREE.Vector3(center, 0, center);

    this.camera = new THREE.OrthographicCamera(
      (CAMERA_SIZE * aspect) / -2,
      (CAMERA_SIZE * aspect) / 2,
      CAMERA_SIZE / 2,
      CAMERA_SIZE / -2,
      1,
      1000
    );
    this.camera.layers.enable(1);

    this.updateCameraPosition();

    gameWindow.addEventListener('wheel', this.onMouseScroll.bind(this), false);
    gameWindow.addEventListener('mousedown', this.onMouseMove.bind(this), false);
    gameWindow.addEventListener('mousemove', this.onMouseMove.bind(this), false);

    window.addEventListener('keydown', this.onKeyDown.bind(this), false);
    window.addEventListener('keyup', this.onKeyUp.bind(this), false);

    this.startKeyboardLoop();
  }

  startKeyboardLoop(): void {
    const update = () => {
      this.updateKeyboardMovement();
      requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
  }

  updateKeyboardMovement(): void {
    if (this.keysPressed.size === 0) return;

    const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(Y_AXIS, this.cameraAzimuth * DEG2RAD);
    const right = new THREE.Vector3(-1, 0, 0).applyAxisAngle(Y_AXIS, this.cameraAzimuth * DEG2RAD);

    const speed = KEYBOARD_PAN_SPEED / this.cameraRadius;

    if (this.keysPressed.has('w') || this.keysPressed.has('arrowup')) {
      this.cameraOrigin.add(forward.clone().multiplyScalar(-speed));
    }
    if (this.keysPressed.has('s') || this.keysPressed.has('arrowdown')) {
      this.cameraOrigin.add(forward.clone().multiplyScalar(speed));
    }
    if (this.keysPressed.has('a') || this.keysPressed.has('arrowleft')) {
      this.cameraOrigin.add(right.clone().multiplyScalar(speed));
    }
    if (this.keysPressed.has('d') || this.keysPressed.has('arrowright')) {
      this.cameraOrigin.add(right.clone().multiplyScalar(-speed));
    }

    this.updateCameraPosition();
  }

  onKeyDown(event: KeyboardEvent): void {
    this.keysPressed.add(event.key.toLowerCase());
  }

  onKeyUp(event: KeyboardEvent): void {
    this.keysPressed.delete(event.key.toLowerCase());
  }

  updateCameraPosition(): void {
    this.camera.zoom = this.cameraRadius;
    this.camera.position.x =
      100 * Math.sin(this.cameraAzimuth * DEG2RAD) * Math.cos(this.cameraElevation * DEG2RAD);
    this.camera.position.y = 100 * Math.sin(this.cameraElevation * DEG2RAD);
    this.camera.position.z =
      100 * Math.cos(this.cameraAzimuth * DEG2RAD) * Math.cos(this.cameraElevation * DEG2RAD);
    this.camera.position.add(this.cameraOrigin);
    this.camera.lookAt(this.cameraOrigin);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  onMouseMove(event: MouseEvent): void {
    if (event.buttons & RIGHT_MOUSE_BUTTON && !event.ctrlKey) {
      this.cameraAzimuth += -(event.movementX * AZIMUTH_SENSITIVITY);
      this.cameraElevation += event.movementY * ELEVATION_SENSITIVITY;
      this.cameraElevation = Math.min(
        MAX_CAMERA_ELEVATION,
        Math.max(MIN_CAMERA_ELEVATION, this.cameraElevation)
      );
    }

    if (event.buttons & RIGHT_MOUSE_BUTTON && event.ctrlKey) {
      const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(
        Y_AXIS,
        this.cameraAzimuth * DEG2RAD
      );
      const left = new THREE.Vector3(1, 0, 0).applyAxisAngle(Y_AXIS, this.cameraAzimuth * DEG2RAD);
      this.cameraOrigin.add(forward.multiplyScalar(PAN_SENSITIVITY * event.movementY));
      this.cameraOrigin.add(left.multiplyScalar(PAN_SENSITIVITY * event.movementX));
    }

    this.updateCameraPosition();
  }

  onMouseScroll(event: WheelEvent): void {
    this.cameraRadius *= 1 - event.deltaY * ZOOM_SENSITIVITY;
    this.cameraRadius = Math.min(MAX_CAMERA_RADIUS, Math.max(MIN_CAMERA_RADIUS, this.cameraRadius));
    this.updateCameraPosition();
  }

  resize(gameWindow: HTMLElement): void {
    const aspect = gameWindow.clientWidth / gameWindow.clientHeight;
    this.camera.left = (CAMERA_SIZE * aspect) / -2;
    this.camera.right = (CAMERA_SIZE * aspect) / 2;
    this.camera.updateProjectionMatrix();
  }
}
