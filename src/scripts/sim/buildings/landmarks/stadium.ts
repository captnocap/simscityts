import { ServiceBuilding } from '../services/serviceBuilding';
import { BuildingType } from '../buildingType';

export class Stadium extends ServiceBuilding {
  constructor() {
    super();
    this.type = BuildingType.stadium;
    this.name = 'Stadium';
    this.serviceRadius = 30;
    this.power.required = 200;
  }
}
