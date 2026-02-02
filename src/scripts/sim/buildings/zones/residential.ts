import type { City } from '../../city';
import { Zone } from './zone';
import { ResidentsModule } from '../modules/residents';
import { BuildingType } from '../buildingType';

const prefixes = [
  'Emerald',
  'Ivory',
  'Crimson',
  'Opulent',
  'Celestial',
  'Enchanted',
  'Serene',
  'Whispering',
  'Stellar',
  'Tranquil',
];
const suffixes = [
  'Tower',
  'Residence',
  'Manor',
  'Court',
  'Plaza',
  'House',
  'Mansion',
  'Place',
  'Villa',
  'Gardens',
];

function generateBuildingName(): string {
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
  return prefix + ' ' + suffix;
}

export class ResidentialZone extends Zone {
  residents: ResidentsModule;

  constructor(x?: number, y?: number) {
    super(x, y);
    this.residents = new ResidentsModule(this);
    this.name = generateBuildingName();
    this.type = BuildingType.residential;
  }

  simulate(city: City): void {
    super.simulate(city);
    this.residents.simulate(city);
  }

  dispose(): void {
    this.residents.dispose();
    super.dispose();
  }

  toHTML(): string {
    let html = super.toHTML();
    html += this.residents.toHTML();
    return html;
  }
}
