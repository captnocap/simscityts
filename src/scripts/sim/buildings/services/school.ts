import { ServiceBuilding } from './serviceBuilding';
import { BuildingType } from '../buildingType';

export class School extends ServiceBuilding {
  constructor() {
    super();
    this.type = BuildingType.school;
    this.name = 'School';
    this.serviceRadius = 10;
    this.power.required = 20;
  }
}
