import * as THREE from 'three';
import { SimObject } from '../simObject';
import { BuildingStatus, type BuildingStatusValue } from './buildingStatus';
import { PowerModule } from './modules/power';
import { RoadAccessModule } from './modules/roadAccess';
import type { City } from '../city';
import type { BuildingTypeValue } from './buildingType';
import { getAssetManager } from '../../assets/assetManager';

export class Building extends SimObject {
  type: BuildingTypeValue | string = 'building';
  hideTerrain = false;
  power: PowerModule;
  roadAccess: RoadAccessModule;
  status: BuildingStatusValue = BuildingStatus.Ok;
  #statusIcon: THREE.Sprite;

  // Track which model is currently loaded
  modelName = '';

  // Multi-tile support
  width = 1;   // tiles wide (x-axis)
  depth = 1;   // tiles deep (z-axis)
  originX = 0; // the tile where this building was placed
  originY = 0;

  // Sub-tile placement (for precise positioning)
  placementId = ''; // Unique ID for sub-grid tracking
  subTileX = 0;     // Origin sub-tile X
  subTileY = 0;     // Origin sub-tile Y
  subTileWidth = 0; // Width in sub-tiles
  subTileDepth = 0; // Depth in sub-tiles

  constructor() {
    super();
    this.power = new PowerModule();
    this.roadAccess = new RoadAccessModule(this);
    this.#statusIcon = new THREE.Sprite();
    this.#statusIcon.visible = false;
    this.#statusIcon.material = new THREE.SpriteMaterial({ depthTest: false });
    this.#statusIcon.layers.set(1);
    this.#statusIcon.scale.set(0.5, 0.5, 0.5);
    this.add(this.#statusIcon);
  }

  setStatus(status: BuildingStatusValue | null): void {
    if (status !== this.status) {
      const assetManager = getAssetManager();
      switch (status) {
        case BuildingStatus.NoPower:
          this.#statusIcon.visible = true;
          this.#statusIcon.material.map = assetManager.statusIcons[BuildingStatus.NoPower];
          break;
        case BuildingStatus.NoRoadAccess:
          this.#statusIcon.visible = true;
          this.#statusIcon.material.map = assetManager.statusIcons[BuildingStatus.NoRoadAccess];
          break;
        default:
          this.#statusIcon.visible = false;
      }
    }
  }

  simulate(city: City): void {
    super.simulate(city);

    this.power.simulate(city);
    this.roadAccess.simulate(city);

    if (!this.power.isFullyPowered) {
      this.setStatus(BuildingStatus.NoPower);
    } else if (!this.roadAccess.value) {
      this.setStatus(BuildingStatus.NoRoadAccess);
    } else {
      this.setStatus(null);
    }
  }

  refreshView(_city?: City): void {
    // Override in subclass
  }

  dispose(): void {
    this.power.dispose();
    this.roadAccess.dispose();
    super.dispose();
  }

  toHTML(): string {
    let html = `
      <div class="info-heading">Building</div>
      <span class="info-label">Name </span>
      <span class="info-value">${this.name}</span>
      <br>
      <span class="info-label">Type </span>
      <span class="info-value">${this.type}</span>
      <br>
      <span class="info-label">Model </span>
      <span class="info-value">${this.modelName || 'none'}</span>
      <br>
      <span class="info-label">Road Access </span>
      <span class="info-value">${this.roadAccess.value}</span>
      <br>`;

    if (this.power.required > 0) {
      html += `
        <span class="info-label">Power (kW)</span>
        <span class="info-value">${this.power.supplied}/${this.power.required}</span>
        <br>`;
    }
    return html;
  }
}
