import { Building } from '../building';
import { BuildingType } from '../buildingType';
import { getAssetManager } from '../../../assets/assetManager';

export class PowerPlant extends Building {
  powerCapacity = 100;
  powerConsumed = 0;

  constructor(x?: number, y?: number) {
    super();
    this.type = BuildingType.powerPlant;
  }

  get powerAvailable(): number {
    if (this.roadAccess.value) {
      return this.powerCapacity - this.powerConsumed;
    } else {
      return 0;
    }
  }

  refreshView(): void {
    this.modelName = this.type;
    const mesh = getAssetManager().getModel(this.modelName, this);
    this.setMesh(mesh);
  }

  toHTML(): string {
    let html = super.toHTML();
    html += `
      <div class="info-heading">Power</div>
      <span class="info-label">Power Capacity (kW)</span>
      <span class="info-value">${this.powerCapacity}</span>
      <br>
      <span class="info-label">Power Consumed (kW)</span>
      <span class="info-value">${this.powerConsumed}</span>
      <br>
      <span class="info-label">Power Available (kW)</span>
      <span class="info-value">${this.powerAvailable}</span>
      <br>
    `;
    return html;
  }
}
