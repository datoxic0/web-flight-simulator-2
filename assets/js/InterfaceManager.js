import { MenuController } from '../ui/controllers/MenuController.js';
import { HudController } from '../ui/controllers/HudController.js';
import { EncyclopediaController } from '../ui/controllers/EncyclopediaController.js';

export class InterfaceManager {
    constructor(game) {
        this.game = game;
        
        // Sub-controllers
        this.menuCtrl = new MenuController(game);
        this.hudCtrl = new HudController(game);
        this.encyclopediaCtrl = new EncyclopediaController(game);
    }

    init() {
        this.menuCtrl.init();
        this.hudCtrl.init();
        this.encyclopediaCtrl.init();
    }

    // Delegations for external calls (Buttons, Keyboard shortcuts)
    toggleSpeedLock() { 
        if(this.hudCtrl) this.hudCtrl.toggleSpeedLock();
    }

    updateAPButton() {
        if(this.hudCtrl) this.hudCtrl.updateAPButton();
    }

    showCrashMenu(reason) {
        if(this.menuCtrl) this.menuCtrl.showCrashMenu(reason);
    }

    showLoadingError(err) {
        const loadEl = document.getElementById('loading');
        if(loadEl) {
            loadEl.innerText = "CRITICAL FAILURE:\n" + err.message + "\n\nCheck Console for details.";
            loadEl.style.color = '#ff3333';
            loadEl.style.whiteSpace = 'pre-wrap';
            loadEl.style.padding = '20px';
            loadEl.style.zIndex = '10000';
        }
    }

    removeLoader() {
        const loadEl = document.getElementById('loading');
        if(loadEl) {
            loadEl.style.opacity = 0;
            setTimeout(() => {
                if(loadEl.parentNode) loadEl.remove();
            }, 500);
        }
    }
}

