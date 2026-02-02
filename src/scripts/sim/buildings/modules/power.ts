import { SimModule } from './simModule';

export class PowerModule extends SimModule {
  supplied = 0;
  required = 0;

  constructor(powerRequired = 0) {
    super();
    this.required = powerRequired;
  }

  get isFullyPowered(): boolean {
    return this.supplied >= this.required;
  }
}
