export interface Config {
  modules: {
    development: {
      abandonThreshold: number;
      abandonChance: number;
      constructionTime: number;
      levelUpChance: number;
      redevelopChance: number;
    };
    jobs: {
      maxWorkers: number;
    };
    residents: {
      maxResidents: number;
      residentMoveInChance: number;
    };
    roadAccess: {
      searchDistance: number;
    };
  };
  citizen: {
    minWorkingAge: number;
    retirementAge: number;
    maxJobSearchDistance: number;
  };
  vehicle: {
    speed: number;
    fadeTime: number;
    maxLifetime: number;
    spawnInterval: number;
  };
}

const config: Config = {
  modules: {
    development: {
      abandonThreshold: 10,
      abandonChance: 0.25,
      constructionTime: 3,
      levelUpChance: 0.05,
      redevelopChance: 0.25,
    },
    jobs: {
      maxWorkers: 2,
    },
    residents: {
      maxResidents: 2,
      residentMoveInChance: 0.5,
    },
    roadAccess: {
      searchDistance: 3,
    },
  },
  citizen: {
    minWorkingAge: 16,
    retirementAge: 65,
    maxJobSearchDistance: 4,
  },
  vehicle: {
    speed: 0.0008,
    fadeTime: 500,
    maxLifetime: 30000,
    spawnInterval: 200,
  },
};

export default config;
