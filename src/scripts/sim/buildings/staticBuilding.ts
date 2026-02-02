import { Building } from './building';
import { getAssetManager } from '../../assets/assetManager';
import { getModelSize } from '../../assets/models';
import type { City } from '../city';

/**
 * A building that displays a specific model directly.
 * Unlike zones, these don't develop or change over time.
 */
export class StaticBuilding extends Building {
  constructor(modelName: string) {
    super();
    this.modelName = modelName;
    this.name = this.formatName(modelName);
    this.type = 'static';
    this.power.required = 10;

    // Get size from model metadata
    const { width, depth } = getModelSize(modelName);
    this.width = width;
    this.depth = depth;
  }

  private formatName(modelName: string): string {
    return modelName
      .split('-')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  refreshView(_city?: City): void {
    const mesh = getAssetManager().getModel(this.modelName, this);
    this.setMesh(mesh);
  }

  toHTML(): string {
    let html = `
      <div class="info-heading">Building</div>
      <span class="info-label">Name </span>
      <span class="info-value">${this.name}</span>
      <br>
      <span class="info-label">Model </span>
      <span class="info-value">${this.modelName}</span>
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
