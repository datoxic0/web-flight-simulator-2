import { getOverlayHTML } from './layout/OverlayLayout.js';
import { getDashboardHTML } from './layout/DashboardLayout.js';
import { getMenuHTML } from './layout/MenuLayout.js';

export class Layout {
    static create() {
        const uiLayer = document.getElementById('ui-layer');
        if (!uiLayer) {
            console.error("UI Layer not found!");
            return;
        }

        // removed massive HTML string literal
        // composed UI from modular layout files
        
        uiLayer.innerHTML = getOverlayHTML() + getDashboardHTML() + getMenuHTML();
    }
}

