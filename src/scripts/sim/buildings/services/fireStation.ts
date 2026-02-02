import { ServiceBuilding } from './serviceBuilding';
import { BuildingType } from '../buildingType';

export class FireStation extends ServiceBuilding {
  constructor() {
    super();
    this.type = BuildingType.fireStation;
    this.name = 'Fire Station';
    this.serviceRadius = 12;
    this.power.required = 30;
  }
}
