import { Building } from '../building';
import { getAssetManager } from '../../../assets/assetManager';
import type { City } from '../../city';

export class ServiceBuilding extends Building {
  serviceRadius = 10;

  constructor() {
    super();
    this.power.required = 20;
  }

  refreshView(_city?: City): void {
    this.modelName = this.type;
    const mesh = getAssetManager().getModel(this.modelName, this);
    this.setMesh(mesh);
  }

  toHTML(): string {
    let html = super.toHTML();
    html += `
      <span class="info-label">Service Radius</span>
      <span class="info-value">${this.serviceRadius} tiles</span>
      <br>
    `;
    return html;
  }
}
