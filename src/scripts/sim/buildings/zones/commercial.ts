import type { City } from '../../city';
import { Zone } from './zone';
import { JobsModule } from '../modules/jobs';
import { BuildingType } from '../buildingType';

const prefixes = [
  'Prime',
  'Elite',
  'Global',
  'Exquisite',
  'Vibrant',
  'Luxury',
  'Innovative',
  'Sleek',
  'Premium',
  'Dynamic',
];
const suffixes = [
  'Commerce',
  'Trade',
  'Marketplace',
  'Ventures',
  'Enterprises',
  'Retail',
  'Group',
  'Emporium',
  'Boutique',
  'Mall',
];
const businessSuffixes = ['LLC', 'Inc.', 'Co.', 'Corp.', 'Ltd.'];

function generateBusinessName(): string {
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
  const businessSuffix = businessSuffixes[Math.floor(Math.random() * businessSuffixes.length)];
  return prefix + ' ' + suffix + ' ' + businessSuffix;
}

export class CommercialZone extends Zone {
  jobs: JobsModule;

  constructor(x?: number, y?: number) {
    super(x, y);
    this.jobs = new JobsModule(this);
    this.name = generateBusinessName();
    this.type = BuildingType.commercial;
  }

  simulate(city: City): void {
    super.simulate(city);
    this.jobs.simulate(city);
  }

  dispose(): void {
    this.jobs.dispose();
    super.dispose();
  }

  toHTML(): string {
    let html = super.toHTML();
    html += this.jobs.toHTML();
    return html;
  }
}
