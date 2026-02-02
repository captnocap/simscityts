import type { City } from '../../city';
import { JobsModule } from '../modules/jobs';
import { BuildingType } from '../buildingType';
import { Zone } from './zone';

const prefixes = [
  'Apex',
  'Vortex',
  'Elevate',
  'Zenith',
  'Nova',
  'Synapse',
  'Pulse',
  'Enigma',
  'Catalyst',
  'Axiom',
];
const suffixes = [
  'Dynamics',
  'Ventures',
  'Solutions',
  'Technologies',
  'Innovations',
  'Industries',
  'Enterprises',
  'Systems',
  'Mechanics',
  'Manufacturing',
];
const businessSuffixes = ['LLC', 'Inc.', 'Co.', 'Corp.', 'Ltd.'];

function generateBusinessName(): string {
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
  const businessSuffix = businessSuffixes[Math.floor(Math.random() * businessSuffixes.length)];
  return prefix + ' ' + suffix + ' ' + businessSuffix;
}

export class IndustrialZone extends Zone {
  jobs: JobsModule;

  constructor(x?: number, y?: number) {
    super(x, y);
    this.jobs = new JobsModule(this);
    this.name = generateBusinessName();
    this.type = BuildingType.industrial;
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
