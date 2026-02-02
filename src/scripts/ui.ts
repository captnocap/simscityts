import type { Game } from './game';
import type { SimObject } from './sim/simObject';
import { BuildingPicker } from './ui/buildingPicker';
import { getModelIcon } from './ui/modelIconRenderer';
import { isPropModel } from './assets/models';

const playIconUrl = '/icons/play-color.png';
const pauseIconUrl = '/icons/pause-color.png';

export class GameUI {
  activeToolId = 'select';
  selectedControl: HTMLElement | null = null;
  isPaused = false;
  buildingPicker: BuildingPicker | null = null;
  private iconsInitialized = false;

  get gameWindow(): HTMLElement {
    return document.getElementById('render-target')!;
  }

  /**
   * Initialize building picker and icons after assets are loaded
   */
  initializeBuildingUI(): void {
    if (this.iconsInitialized) return;
    this.iconsInitialized = true;

    // Create building picker
    this.buildingPicker = new BuildingPicker(this);

    // Render icons for toolbar buttons that have data-type
    this.renderToolbarIcons();
  }

  private renderToolbarIcons(): void {
    // Map of button data-type to model name for icon rendering
    const buttonModels: Record<string, string> = {
      'residential': 'residential-A1',
      'commercial': 'commercial-A1',
      'industrial': 'industrial-A1',
      'road': 'road-straight',
      'main-road': 'mainroad-straight',
      'power-plant': 'power-plant',
      'power-line': 'power-line',
      'hospital': 'hospital',
      'fire-station': 'fire-station',
      'police-station': 'police-station',
      'school': 'school',
      'train-station': 'train-station',
      'stadium': 'stadium',
    };

    for (const [dataType, modelName] of Object.entries(buttonModels)) {
      const button = document.querySelector(`[data-type="${dataType}"]`) as HTMLElement;
      if (button) {
        // Load icon asynchronously (checks pre-generated first)
        getModelIcon(modelName).then(icon => {
          if (icon) {
            // Remove existing content and use icon as background
            const existingIcon = button.querySelector('.toolbar-icon');
            const existingText = button.querySelector('.toolbar-text');
            if (existingIcon) existingIcon.remove();
            if (existingText) existingText.remove();

            button.style.backgroundImage = `url(${icon})`;
            button.style.backgroundSize = '80%';
            button.style.backgroundPosition = 'center';
            button.style.backgroundRepeat = 'no-repeat';
          }
        });
      }
    }
  }

  showLoadingText(): void {
    const loading = document.getElementById('loading');
    if (loading) loading.style.visibility = 'visible';
    this.setProgress(0, 'Generating...');
  }

  hideLoadingText(): void {
    const loading = document.getElementById('loading');
    if (loading) loading.style.visibility = 'hidden';
  }

  setProgress(percent: number, label?: string): void {
    const progressBar = document.getElementById('progress-bar');
    const progressLabel = document.getElementById('progress-label');
    const loadingText = document.getElementById('loading-text');

    if (progressBar) progressBar.style.width = `${percent}%`;
    if (progressLabel) progressLabel.textContent = `${Math.round(percent)}%`;
    if (loadingText && label) loadingText.textContent = label;
  }

  onToolSelected(event: Event): void {
    if (this.selectedControl) {
      this.selectedControl.classList.remove('selected');
    }
    // Use currentTarget to get the button, not the child element (like span)
    this.selectedControl = event.currentTarget as HTMLElement;
    this.selectedControl.classList.add('selected');

    this.activeToolId = this.selectedControl.getAttribute('data-type') || 'select';

    // Close building picker and hide tool indicator
    this.buildingPicker?.hide();
    this.hideCurrentTool();
  }

  /**
   * Open building picker for a specific category
   */
  openBuildingPicker(category: string): void {
    this.buildingPicker?.toggle(category);
  }

  closeBuildingPicker(): void {
    this.buildingPicker?.hide();
  }

  /**
   * Select a specific building type from the picker
   */
  selectBuildingType(buildingType: string): void {
    this.activeToolId = buildingType;

    // Update selected state - clear all toolbar selections
    if (this.selectedControl) {
      this.selectedControl.classList.remove('selected');
      this.selectedControl = null;
    }

    // Show current tool indicator
    this.showCurrentTool(buildingType);
  }

  /**
   * Show the current tool indicator
   */
  private showCurrentTool(toolName: string): void {
    const indicator = document.getElementById('current-tool');
    if (!indicator) return;

    const formattedName = toolName
      .split('-')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');

    // For props, show rotate button
    if (isPropModel(toolName)) {
      indicator.innerHTML = `Placing: ${formattedName} <button class="rotate-btn" onclick="ui.rotateProp()" title="Rotate 90°">↻</button>`;
    } else {
      indicator.textContent = `Placing: ${formattedName}`;
    }
    indicator.classList.add('visible');
  }

  /**
   * Rotate prop placement by 90 degrees
   */
  rotateProp(): void {
    const game = (window as any).game as Game;
    if (game) {
      game.rotateProp();
    }
  }

  /**
   * Hide the current tool indicator
   */
  private hideCurrentTool(): void {
    const indicator = document.getElementById('current-tool');
    if (indicator) {
      indicator.classList.remove('visible');
    }
  }

  togglePause(): void {
    this.isPaused = !this.isPaused;
    const pauseIcon = document.getElementById('pause-button-icon') as HTMLImageElement;
    const pausedText = document.getElementById('paused-text');

    if (this.isPaused) {
      if (pauseIcon) pauseIcon.src = playIconUrl;
      if (pausedText) pausedText.style.visibility = 'visible';
    } else {
      if (pauseIcon) pauseIcon.src = pauseIconUrl;
      if (pausedText) pausedText.style.visibility = 'hidden';
    }
  }

  generateCity(): void {
    const game = (window as any).game as Game;
    if (game) {
      game.generateNewCity();
    }
  }

  updateTitleBar(game: Game): void {
    const cityName = document.getElementById('city-name');
    const populationCounter = document.getElementById('population-counter');
    const simTime = document.getElementById('sim-time');

    if (cityName) cityName.innerHTML = game.city.name;
    if (populationCounter) populationCounter.innerHTML = String(game.city.population);

    const date = new Date('1/1/2023');
    date.setDate(date.getDate() + game.city.simTime);
    if (simTime) simTime.innerHTML = date.toLocaleDateString();
  }

  updateInfoPanel(object: SimObject | null): void {
    const infoElement = document.getElementById('info-panel');
    if (!infoElement) return;

    if (object) {
      infoElement.style.visibility = 'visible';
      infoElement.innerHTML = (object as any).toHTML?.() ?? '';
    } else {
      infoElement.style.visibility = 'hidden';
      infoElement.innerHTML = '';
    }
  }
}

export const ui = new GameUI();

// Make UI methods available globally for onclick handlers
(window as any).ui = ui;
