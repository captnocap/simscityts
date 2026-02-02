import type { CommercialZone } from './buildings/zones/commercial';
import type { IndustrialZone } from './buildings/zones/industrial';
import type { ResidentialZone } from './buildings/zones/residential';
import config from '../config';
import type { City } from './city';

type CitizenState = 'idle' | 'school' | 'employed' | 'unemployed' | 'retired';

const firstNames = [
  'Emma', 'Olivia', 'Ava', 'Sophia', 'Isabella',
  'Liam', 'Noah', 'William', 'James', 'Benjamin',
  'Elizabeth', 'Margaret', 'Alice', 'Dorothy', 'Eleanor',
  'John', 'Robert', 'William', 'Charles', 'Henry',
  'Alex', 'Taylor', 'Jordan', 'Casey', 'Robin',
];

const lastNames = [
  'Smith', 'Johnson', 'Williams', 'Jones', 'Brown',
  'Davis', 'Miller', 'Wilson', 'Moore', 'Taylor',
  'Anderson', 'Thomas', 'Jackson', 'White', 'Harris',
  'Clark', 'Lewis', 'Walker', 'Hall', 'Young',
  'Lee', 'King', 'Wright', 'Adams', 'Green',
];

function generateRandomName(): string {
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  return firstName + ' ' + lastName;
}

export class Citizen {
  id: string;
  name: string;
  age: number;
  state: CitizenState = 'idle';
  stateCounter = 0;
  residence: ResidentialZone;
  workplace: CommercialZone | IndustrialZone | null = null;

  constructor(residence: ResidentialZone) {
    this.id = crypto.randomUUID();
    this.name = generateRandomName();
    this.age = 1 + Math.floor(100 * Math.random());
    this.residence = residence;
    this.#initializeState();
  }

  #initializeState(): void {
    if (this.age < config.citizen.minWorkingAge) {
      this.state = 'school';
    } else if (this.age >= config.citizen.retirementAge) {
      this.state = 'retired';
    } else {
      this.state = 'unemployed';
    }
  }

  simulate(city: City): void {
    switch (this.state) {
      case 'idle':
      case 'school':
      case 'retired':
        break;
      case 'unemployed':
        this.workplace = this.#findJob(city);
        if (this.workplace) {
          this.state = 'employed';
        }
        break;
      case 'employed':
        if (!this.workplace) {
          this.state = 'unemployed';
        }
        break;
      default:
        console.error(`Citizen ${this.id} is in an unknown state (${this.state})`);
    }
  }

  dispose(): void {
    const workerIndex = this.workplace?.jobs.workers.indexOf(this);
    if (workerIndex !== undefined && workerIndex > -1) {
      this.workplace?.jobs.workers.splice(workerIndex, 1);
    }
  }

  #findJob(city: City): CommercialZone | IndustrialZone | null {
    const tile = city.findTile(
      this.residence,
      (tile) => {
        if (
          tile.building?.type === 'industrial' ||
          tile.building?.type === 'commercial'
        ) {
          const building = tile.building as CommercialZone | IndustrialZone;
          if (building.jobs.availableJobs > 0) {
            return true;
          }
        }
        return false;
      },
      config.citizen.maxJobSearchDistance
    );

    if (tile) {
      const building = tile.building as CommercialZone | IndustrialZone;
      building.jobs.workers.push(this);
      return building;
    } else {
      return null;
    }
  }

  setWorkplace(workplace: CommercialZone | IndustrialZone | null): void {
    this.workplace = workplace;
  }

  toHTML(): string {
    return `
      <li class="info-citizen">
        <span class="info-citizen-name">${this.name}</span>
        <br>
        <span class="info-citizen-details">
          <span>
            <img class="info-citizen-icon" src="/icons/calendar.png">
            ${this.age}
          </span>
          <span>
            <img class="info-citizen-icon" src="/icons/job.png">
            ${this.state}
          </span>
        </span>
      </li>
    `;
  }
}
