export const BuildingStatus = {
  NoPower: 'no-power',
  NoRoadAccess: 'no-road-access',
  Ok: 'ok',
} as const;

export type BuildingStatusValue = (typeof BuildingStatus)[keyof typeof BuildingStatus];
