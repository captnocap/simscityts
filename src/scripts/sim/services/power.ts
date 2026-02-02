import { BuildingType } from '../buildings/buildingType';
import type { City } from '../city';
import type { PowerPlant } from '../buildings/power/powerPlant';
import type { Tile } from '../tile';
import { SimService } from './simService';

interface PowerPlantSearchItem {
  powerPlant: PowerPlant;
  frontier: Tile[];
  frontierHead: number;
  visited: Set<string>;
}

export class PowerService extends SimService {
  simulate(city: City): void {
    const powerPlantList: PowerPlantSearchItem[] = [];

    for (let x = 0; x < city.size; x++) {
      for (let y = 0; y < city.size; y++) {
        const tile = city.getTile(x, y);
        const building = tile?.building;
        if (building) {
          if (building.type === BuildingType.powerPlant) {
            const powerPlant = building as PowerPlant;
            powerPlant.powerConsumed = 0;
            const visited = new Set<string>();
            visited.add(tile!.tileId);
            powerPlantList.push({
              powerPlant,
              frontier: [tile!],
              frontierHead: 0,
              visited,
            });
          } else {
            building.power.supplied = 0;
          }
        }
      }
    }

    if (powerPlantList.length === 0) {
      return;
    }

    let searching = true;
    while (searching) {
      searching = false;

      for (const item of powerPlantList) {
        const { powerPlant, frontier, visited } = item;

        if (powerPlant.powerAvailable === 0) continue;

        if (item.frontierHead < frontier.length) {
          searching = true;

          const tile = frontier[item.frontierHead++];
          const building = tile.building;

          if (building && building.power.supplied < building.power.required) {
            const powerSupplied = Math.min(
              powerPlant.powerAvailable,
              building.power.required
            );
            powerPlant.powerConsumed += powerSupplied;
            building.power.supplied = powerSupplied;
          }

          const { x, y } = tile;

          const tryVisit = (t: Tile | null): void => {
            if (t !== null && !visited.has(t.tileId) && t.building !== null) {
              visited.add(t.tileId);
              frontier.push(t);
            }
          };

          tryVisit(city.getTile(x - 1, y));
          tryVisit(city.getTile(x + 1, y));
          tryVisit(city.getTile(x, y - 1));
          tryVisit(city.getTile(x, y + 1));
        }
      }
    }
  }
}
