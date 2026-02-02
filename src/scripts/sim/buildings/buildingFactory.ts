import { BuildingType } from './buildingType';
import { CommercialZone } from './zones/commercial';
import { ResidentialZone } from './zones/residential';
import { IndustrialZone } from './zones/industrial';
import { Road } from './transportation/road';
import { MainRoad } from './transportation/mainRoad';
import { Building } from './building';
import { PowerPlant } from './power/powerPlant';
import { PowerLine } from './power/powerLine';
import { Hospital } from './services/hospital';
import { FireStation } from './services/fireStation';
import { PoliceStation } from './services/policeStation';
import { School } from './services/school';
import { TrainStation } from './services/trainStation';
import { Stadium } from './landmarks/stadium';
import { StaticBuilding } from './staticBuilding';
import models from '../../assets/models';

export function createBuilding(x: number, y: number, type: string): Building | undefined {
  // Check for built-in building types first
  switch (type) {
    case BuildingType.residential:
      return new ResidentialZone();
    case BuildingType.commercial:
      return new CommercialZone();
    case BuildingType.industrial:
      return new IndustrialZone();
    case BuildingType.road:
      return new Road();
    case BuildingType.mainRoad:
      return new MainRoad();
    case BuildingType.powerPlant:
      return new PowerPlant();
    case BuildingType.powerLine:
      return new PowerLine();
    case BuildingType.hospital:
      return new Hospital();
    case BuildingType.fireStation:
      return new FireStation();
    case BuildingType.policeStation:
      return new PoliceStation();
    case BuildingType.school:
      return new School();
    case BuildingType.trainStation:
      return new TrainStation();
    case BuildingType.stadium:
      return new Stadium();
  }

  // Check if it's a model name (for direct building placement)
  if (models[type]) {
    return new StaticBuilding(type);
  }

  console.error(`${type} is not a recognized building type.`);
  return undefined;
}
