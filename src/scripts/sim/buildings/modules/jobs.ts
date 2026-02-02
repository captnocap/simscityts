import config from '../../../config';
import type { Citizen } from '../../citizen';
import type { City } from '../../city';
import { DevelopmentState } from './development';
import { SimModule } from './simModule';
import type { Zone } from '../zones/zone';

export class JobsModule extends SimModule {
  #zone: Zone;
  workers: Citizen[] = [];

  constructor(zone: Zone) {
    super();
    this.#zone = zone;
  }

  get maxWorkers(): number {
    if (this.#zone.development.state !== DevelopmentState.developed) {
      return 0;
    } else {
      return Math.pow(config.modules.jobs.maxWorkers, this.#zone.development.level);
    }
  }

  get availableJobs(): number {
    return this.maxWorkers - this.workers.length;
  }

  get filledJobs(): number {
    return this.workers.length;
  }

  simulate(_city: City): void {
    if (this.#zone.development.state === DevelopmentState.abandoned) {
      this.#layOffWorkers();
    }
  }

  #layOffWorkers(): void {
    for (const worker of this.workers) {
      worker.setWorkplace(null);
    }
    this.workers = [];
  }

  dispose(): void {
    this.#layOffWorkers();
  }

  toHTML(): string {
    let html = `<div class="info-heading">Workers (${this.filledJobs}/${this.maxWorkers})</div>`;
    html += '<ul class="info-citizen-list">';
    for (const worker of this.workers) {
      html += worker.toHTML();
    }
    html += '</ul>';
    return html;
  }
}
