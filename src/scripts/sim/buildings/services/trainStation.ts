import { ServiceBuilding } from './serviceBuilding';
import { BuildingType } from '../buildingType';

export class TrainStation extends ServiceBuilding {
  constructor() {
    super();
    this.type = BuildingType.trainStation;
    this.name = 'Train Station';
    this.serviceRadius = 20;
    this.power.required = 40;
  }
}
