import { ServiceBuilding } from './serviceBuilding';
import { BuildingType } from '../buildingType';

export class PoliceStation extends ServiceBuilding {
  constructor() {
    super();
    this.type = BuildingType.policeStation;
    this.name = 'Police Station';
    this.serviceRadius = 12;
    this.power.required = 25;
  }
}
