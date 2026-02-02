import { Building } from '../building';
import { BuildingType } from '../buildingType';
import type { City } from '../../city';
import { DEG2RAD } from 'three/src/math/MathUtils.js';
import { getAssetManager } from '../../../assets/assetManager';

export class MainRoad extends Building {
  style = 'straight';

  constructor(x?: number, y?: number) {
    super();
    this.type = BuildingType.mainRoad;
    this.name = 'Main Road';
    this.hideTerrain = true;
    this.roadAccess.enabled = false;
  }

  private isRoadType(type: string | undefined): boolean {
    return type === BuildingType.road || type === BuildingType.mainRoad;
  }

  refreshView(city: City): void {
    // Check for any road neighbors (mainroad or regular road)
    const top = this.isRoadType(city.getTile(this.x, this.y - 1)?.building?.type);
    const bottom = this.isRoadType(city.getTile(this.x, this.y + 1)?.building?.type);
    const left = this.isRoadType(city.getTile(this.x - 1, this.y)?.building?.type);
    const right = this.isRoadType(city.getTile(this.x + 1, this.y)?.building?.type);

    // Four-way intersection
    if (top && bottom && left && right) {
      this.style = 'four-way';
      this.rotation.y = 0;
      // T intersection
    } else if (!top && bottom && left && right) {
      this.style = 'three-way';
      this.rotation.y = 0;
    } else if (top && !bottom && left && right) {
      this.style = 'three-way';
      this.rotation.y = 180 * DEG2RAD;
    } else if (top && bottom && !left && right) {
      this.style = 'three-way';
      this.rotation.y = 90 * DEG2RAD;
    } else if (top && bottom && left && !right) {
      this.style = 'three-way';
      this.rotation.y = 270 * DEG2RAD;
      // Corner
    } else if (top && !bottom && left && !right) {
      this.style = 'corner';
      this.rotation.y = 180 * DEG2RAD;
    } else if (top && !bottom && !left && right) {
      this.style = 'corner';
      this.rotation.y = 90 * DEG2RAD;
    } else if (!top && bottom && left && !right) {
      this.style = 'corner';
      this.rotation.y = 270 * DEG2RAD;
    } else if (!top && bottom && !left && right) {
      this.style = 'corner';
      this.rotation.y = 0;
      // Straight
    } else if (top && bottom && !left && !right) {
      this.style = 'straight';
      this.rotation.y = 0;
    } else if (!top && !bottom && left && right) {
      this.style = 'straight';
      this.rotation.y = 90 * DEG2RAD;
      // Dead end
    } else if (top && !bottom && !left && !right) {
      this.style = 'straight';
      this.rotation.y = 0;
    } else if (!top && bottom && !left && !right) {
      this.style = 'straight';
      this.rotation.y = 0;
    } else if (!top && !bottom && left && !right) {
      this.style = 'straight';
      this.rotation.y = 90 * DEG2RAD;
    } else if (!top && !bottom && !left && right) {
      this.style = 'straight';
      this.rotation.y = 90 * DEG2RAD;
    } else {
      // Default straight
      this.style = 'straight';
      this.rotation.y = 0;
    }

    this.modelName = `mainroad-${this.style}`;
    const mesh = getAssetManager().getModel(this.modelName, this);
    this.setMesh(mesh);
    city.vehicleGraph.updateTile(this.x, this.y, this);
  }

  toHTML(): string {
    let html = super.toHTML();
    html += `
    <span class="info-label">Style </span>
    <span class="info-value">${this.style}</span>
    <br>
    `;
    return html;
  }
}
