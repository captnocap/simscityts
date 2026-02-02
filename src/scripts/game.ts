import * as THREE from 'three';
import { AssetManager } from './assets/assetManager';
import { CameraManager } from './camera';
import { InputManager } from './input';
import { City } from './sim/city';
import { CityGenerator } from './sim/cityGenerator';
import type { SimObject } from './sim/simObject';
import type { GameUI } from './ui';
import { getModelSize, isPropModel } from './assets/models';
import { SUB_TILES_PER_TILE } from './sim/subgrid';

// Use window.ui to ensure we use the same instance as the HTML onclick handlers
const getUI = (): GameUI => (window as any).ui;

const CITY_SIZE = 48;

export class Game {
  city!: City;
  focusedObject: SimObject | null = null;
  focusedTiles: SimObject[] = []; // For multi-tile building preview
  inputManager: InputManager;
  selectedObject: SimObject | null = null;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  cameraManager: CameraManager;
  raycaster: THREE.Raycaster;
  simulationInterval: number | null = null;

  // Placement state
  propRotation: number = 0; // 0-3 for 0/90/180/270 degrees
  lastRaycastHit: THREE.Vector3 | null = null; // World position of last raycast hit
  currentSubTile: { subX: number; subY: number } | null = null; // Current hovered sub-tile
  footprintPreview: THREE.Group | null = null; // Visual preview of placement footprint

  constructor() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
    });
    this.scene = new THREE.Scene();

    this.inputManager = new InputManager(getUI().gameWindow);
    this.cameraManager = new CameraManager(getUI().gameWindow, CITY_SIZE);

    this.renderer.setSize(getUI().gameWindow.clientWidth, getUI().gameWindow.clientHeight);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    getUI().gameWindow.appendChild(this.renderer.domElement);

    this.raycaster = new THREE.Raycaster();

    new AssetManager(() => {
      getUI().hideLoadingText();

      // Initialize building UI (icons, picker) after assets loaded
      getUI().initializeBuildingUI();

      this.city = new City(CITY_SIZE);
      this.initialize(this.city);
      this.start();

      this.simulationInterval = setInterval(this.simulate.bind(this), 1000);
    });

    window.addEventListener('resize', this.onResize.bind(this), false);
  }

  generateNewCity(): void {
    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
      this.simulationInterval = null;
    }

    this.selectedObject = null;
    this.focusedObject = null;
    this.focusedTiles = [];

    this.city = new City(CITY_SIZE);
    this.initialize(this.city);

    getUI().showLoadingText();

    CityGenerator.generate(this.city, () => {
      getUI().hideLoadingText();
      this.simulationInterval = setInterval(this.simulate.bind(this), 1000);
      getUI().updateTitleBar(this);
      getUI().updateInfoPanel(null);
    });
  }

  initialize(city: City): void {
    this.scene.clear();
    this.scene.add(city);
    this.#setupLights();
    this.#setupGrid(city);
  }

  #setupGrid(city: City): void {
    const assetManager = (window as any).assetManager;
    const gridMaterial = new THREE.MeshBasicMaterial({
      color: 0x000000,
      map: assetManager?.textures?.['grid'],
      transparent: true,
      opacity: 0.2,
    });

    if (gridMaterial.map) {
      gridMaterial.map.repeat = new THREE.Vector2(city.size, city.size);
      gridMaterial.map.wrapS = THREE.RepeatWrapping;
      gridMaterial.map.wrapT = THREE.RepeatWrapping;
    }

    const grid = new THREE.Mesh(
      new THREE.BoxGeometry(city.size, 0.1, city.size),
      gridMaterial
    );
    grid.position.set(city.size / 2 - 0.5, -0.04, city.size / 2 - 0.5);
    this.scene.add(grid);
  }

  #setupLights(): void {
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(-30, 50, 0);
    sun.castShadow = true;
    sun.shadow.camera.left = -60;
    sun.shadow.camera.right = 60;
    sun.shadow.camera.top = 60;
    sun.shadow.camera.bottom = -60;
    sun.shadow.mapSize.width = 4096;
    sun.shadow.mapSize.height = 4096;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 150;
    sun.shadow.normalBias = 0.01;
    this.scene.add(sun);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  }

  start(): void {
    this.renderer.setAnimationLoop(this.draw.bind(this));
  }

  stop(): void {
    this.renderer.setAnimationLoop(null);
  }

  draw(): void {
    this.city.draw();
    this.updateFocusedObject();

    if (this.inputManager.isLeftMouseDown) {
      this.useTool();
    }

    this.renderer.render(this.scene, this.cameraManager.camera);
  }

  simulate(): void {
    if (getUI().isPaused) return;

    this.city.simulate(1);

    getUI().updateTitleBar(this);
    getUI().updateInfoPanel(this.selectedObject);
  }

  useTool(): void {
    const toolId = getUI().activeToolId;

    switch (toolId) {
      case 'select':
        this.updateSelectedObject();
        getUI().updateInfoPanel(this.selectedObject);
        break;
      case 'bulldoze':
        if (this.focusedObject) {
          const { x, y } = this.focusedObject;
          this.city.bulldoze(x, y);
        }
        break;
      case 'road':
      case 'main-road':
        // Roads use the original tile-based placement
        if (this.focusedObject) {
          const { x, y } = this.focusedObject;
          this.city.placeBuilding(x, y, toolId);
        }
        break;
      default:
        // Place building/prop using sub-grid system
        if (this.lastRaycastHit) {
          const { subX, subY } = this.city.worldToSubTile(
            this.lastRaycastHit.x,
            this.lastRaycastHit.z
          );
          this.city.placeAtSubTile(subX, subY, toolId);
        }
        break;
    }
  }

  /**
   * Rotate prop placement by 90 degrees
   */
  rotateProp(): void {
    this.propRotation = (this.propRotation + 1) % 4;
  }

  /**
   * Reset prop rotation
   */
  resetPropRotation(): void {
    this.propRotation = 0;
  }

  updateSelectedObject(): void {
    this.selectedObject?.setSelected(false);
    this.selectedObject = this.focusedObject;
    this.selectedObject?.setSelected(true);
  }

  updateFocusedObject(): void {
    // Clear previous focus
    this.focusedObject?.setFocused(false);
    for (const tile of this.focusedTiles) {
      tile.setFocused(false);
    }
    this.focusedTiles = [];

    const newObject = this.#raycast();
    if (newObject !== this.focusedObject) {
      this.focusedObject = newObject;
    }

    // Track current sub-tile from raycast hit
    if (this.lastRaycastHit) {
      this.currentSubTile = this.city.worldToSubTile(
        this.lastRaycastHit.x,
        this.lastRaycastHit.z
      );
    } else {
      this.currentSubTile = null;
    }

    // For building placement tools, highlight tiles that will be affected
    const activeToolId = getUI().activeToolId;
    if (this.currentSubTile && activeToolId !== 'select' && activeToolId !== 'bulldoze' && activeToolId !== 'road' && activeToolId !== 'main-road') {
      // Get the actual tile placement info (snapped and consistent)
      const placement = this.city.getPlacementTiles(
        this.currentSubTile.subX,
        this.currentSubTile.subY,
        activeToolId
      );

      // Highlight all tiles that will be occupied
      for (let dx = 0; dx < placement.tilesWide; dx++) {
        for (let dy = 0; dy < placement.tilesDeep; dy++) {
          const tile = this.city.getTile(placement.originTileX + dx, placement.originTileY + dy);
          if (tile) {
            tile.setFocused(true);
            this.focusedTiles.push(tile);
          }
        }
      }
    } else {
      this.focusedObject?.setFocused(true);
    }
  }

  #raycast(): SimObject | null {
    const coords = new THREE.Vector2(
      (this.inputManager.mouse.x / this.renderer.domElement.clientWidth) * 2 - 1,
      -(this.inputManager.mouse.y / this.renderer.domElement.clientHeight) * 2 + 1
    );

    this.raycaster.setFromCamera(coords, this.cameraManager.camera);

    const intersections = this.raycaster.intersectObjects(this.city.root.children, true);
    if (intersections.length > 0) {
      // Store hit position for prop edge detection
      this.lastRaycastHit = intersections[0].point;
      const selectedObject = intersections[0].object.userData as SimObject;
      return selectedObject;
    } else {
      this.lastRaycastHit = null;
      return null;
    }
  }

  onResize(): void {
    this.cameraManager.resize(getUI().gameWindow);
    this.renderer.setSize(getUI().gameWindow.clientWidth, getUI().gameWindow.clientHeight);
  }
}

window.onload = () => {
  (window as any).game = new Game();
};
