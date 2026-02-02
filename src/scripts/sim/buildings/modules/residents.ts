import config from '../../../config';
import { Citizen } from '../../citizen';
import type { City } from '../../city';
import { DevelopmentState } from './development';
import { SimModule } from './simModule';
import type { ResidentialZone } from '../zones/residential';

export class ResidentsModule extends SimModule {
  #zone: ResidentialZone;
  #residents: Citizen[] = [];

  constructor(zone: ResidentialZone) {
    super();
    this.#zone = zone;
  }

  get count(): number {
    return this.#residents.length;
  }

  get maximum(): number {
    return Math.pow(config.modules.residents.maxResidents, this.#zone.development.level);
  }

  simulate(city: City): void {
    if (this.#zone.development.state === DevelopmentState.abandoned && this.#residents.length > 0) {
      this.#evictAll();
    } else if (this.#zone.development.state === DevelopmentState.developed) {
      if (
        this.#residents.length < this.maximum &&
        Math.random() < config.modules.residents.residentMoveInChance
      ) {
        this.#residents.push(new Citizen(this.#zone));
      }
    }

    for (const resident of this.#residents) {
      resident.simulate(city);
    }
  }

  #evictAll(): void {
    for (const resident of this.#residents) {
      resident.dispose();
    }
    this.#residents = [];
  }

  dispose(): void {
    this.#evictAll();
  }

  toHTML(): string {
    let html = `<div class="info-heading">Residents (${this.#residents.length}/${this.maximum})</div>`;
    html += '<ul class="info-citizen-list">';
    for (const resident of this.#residents) {
      html += resident.toHTML();
    }
    html += '</ul>';
    return html;
  }
}
