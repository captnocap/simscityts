import config from '../../../config';
import type { City } from '../../city';
import type { Building } from '../building';
import { SimModule } from './simModule';
import { BuildingType } from '../buildingType';

export class RoadAccessModule extends SimModule {
  building: Building;
  enabled = true;
  value = false;

  constructor(building: Building) {
    super();
    this.building = building;
  }

  simulate(city: City): void {
    if (!this.enabled) {
      this.value = true;
    } else {
      const road = city.findTile(
        this.building,
        (tile) =>
          tile.building?.type === BuildingType.road ||
          tile.building?.type === BuildingType.mainRoad,
        config.modules.roadAccess.searchDistance
      );
      this.value = road !== null;
    }
  }
}
