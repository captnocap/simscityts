export const BuildingType = {
  residential: 'residential',
  commercial: 'commercial',
  industrial: 'industrial',
  road: 'road',
  mainRoad: 'main-road',
  powerPlant: 'power-plant',
  powerLine: 'power-line',
  // Service Buildings
  hospital: 'hospital',
  fireStation: 'fire-station',
  policeStation: 'police-station',
  school: 'school',
  trainStation: 'train-station',
  // Landmarks
  stadium: 'stadium',
} as const;

export type BuildingTypeValue = (typeof BuildingType)[keyof typeof BuildingType];
