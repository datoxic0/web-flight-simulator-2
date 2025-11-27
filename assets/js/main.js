import { Game } from './Game.js';
import { Layout } from './ui/Layout.js';

// Ensure DOM is fully loaded before starting
const init = () => {
    try {
        // Security Audit: Ensure no auto-wallet connections
        // Removed explicit window.ethereum access to prevent wallet extensions from triggering connection prompts
        
        console.log("Injecting Layout...");
        Layout.create();
        console.log("Starting Game Initialization...");
        window.game = new Game(); // Expose for debugging
    } catch (e) {
        console.error("Failed to initialize Game:", e);
        const load = document.getElementById('loading');
        if(load) {
            load.innerText = "CRITICAL INIT ERROR:\n" + e.message;
            load.style.color = "red";
        }
    }
};

if (document.readyState === 'complete' || document.readyState === 'interactive') {
    init();
} else {
    window.addEventListener('DOMContentLoaded', init);
}

