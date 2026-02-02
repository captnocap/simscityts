import { ServiceBuilding } from './serviceBuilding';
import { BuildingType } from '../buildingType';

export class Hospital extends ServiceBuilding {
  constructor() {
    super();
    this.type = BuildingType.hospital;
    this.name = 'Hospital';
    this.serviceRadius = 15;
    this.power.required = 50;
  }
}
