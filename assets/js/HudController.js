export class HudController {
    constructor(game) {
        this.game = game;
    }

    init() {
        this.bindEvents();
    }

    bindEvents() {
        const bind = (id, fn) => {
            const el = document.getElementById(id);
            if(el) {
                const handler = (e) => { e.stopPropagation(); if(e.target.blur) e.target.blur(); fn(e); };
                el.onclick = handler;
                el.ontouchend = handler;
            }
        };

        const bindRole = (role, fn) => {
            const els = document.querySelectorAll(`[data-role="${role}"]`);
            els.forEach(el => {
                const handler = (e) => { e.stopPropagation(); if(e.target.blur) e.target.blur(); fn(e); };
                el.onclick = handler;
                el.ontouchend = handler;
            });
        };

        // HUD Controls
        bindRole('ai-comm', () => {
            if (this.game.plane && this.game.plane.autopilot) {
                this.game.plane.autopilot.requestReport();
                // Feedback
                document.querySelectorAll('[data-role="ai-comm"]').forEach(btn => {
                    btn.classList.add('active');
                    setTimeout(() => btn.classList.remove('active'), 500);
                });
            }
        });

        bind('pause-btn', () => {
            if (this.game.state === 'PLAYING') this.game.pauseGame();
            else if (this.game.state === 'PAUSED') this.game.resumeGame();
        });

        bind('cam-btn', () => this.game.cameraSystem.toggleMode(this.game.ui));

        // Toggles
        bindRole('ap-toggle', () => this.toggleAutopilot());
        bindRole('speed-lock', () => this.toggleSpeedLock());
        bindRole('learning', () => this.toggleLearning());
        bindRole('compass', () => { if (this.game.ui) this.game.ui.toggleCompass(); });
        bindRole('map-toggle', () => { 
            if (this.game.ui && this.game.ui.mapDisplay) {
                this.game.ui.mapDisplay.toggleExpand();
                this.closeDrawer();
            }
        });

        // Radio
        bindRole('radio-toggle', () => { if(this.game.audio && this.game.audio.radio) this.game.audio.radio.nextStation(); });
        bind('radio-prev', () => { if(this.game.audio && this.game.audio.radio) this.game.audio.radio.prevStation(); });
        bind('radio-next', () => { if(this.game.audio && this.game.audio.radio) this.game.audio.radio.nextStation(); });
        
        document.querySelectorAll('input[name="radio-mode"]').forEach(el => {
            el.addEventListener('change', (e) => {
                if(this.game.audio && this.game.audio.radio) {
                    this.game.audio.radio.setMode(e.target.value);
                }
            });
        });

        // Mobile Drawer
        bind('hud-menu-btn', () => this.toggleDrawer());
        bind('drawer-close-btn', () => this.closeDrawer());
        
        const drawer = document.getElementById('hud-mobile-drawer');
        if (drawer) {
            drawer.addEventListener('click', (e) => {
                if (e.target === drawer) this.closeDrawer();
            });
        }
    }

    toggleDrawer() {
        const d = document.getElementById('hud-mobile-drawer');
        if (d) d.classList.toggle('active');
    }

    closeDrawer() {
        const d = document.getElementById('hud-mobile-drawer');
        if (d) d.classList.remove('active');
    }

    toggleSpeedLock() {
        if (!this.game.plane || !this.game.plane.autopilot) return;
        const ap = this.game.plane.autopilot;
        ap.toggleSpeedLock();
        
        document.querySelectorAll('[data-role="speed-lock"]').forEach(btn => {
            const lblSpan = btn.querySelector('.btn-lbl') || btn.querySelector('span:not(.icon)');
            if (lblSpan) lblSpan.textContent = ap.speedLock ? "SPEED ON" : "SPEED OFF";
            
            if (ap.speedLock) btn.classList.add('active');
            else btn.classList.remove('active');
        });
    }

    toggleAutopilot() {
        if (!this.game.plane) return;
        const plane = this.game.plane;
        plane.autopilot.engaged = !plane.autopilot.engaged;
        if (plane.autopilot.engaged) {
            plane.autopilot.initialize();
            plane.flashMessage(`AUTOPILOT ENGAGED [${plane.autopilot.mode}]`);
        } else {
            plane.flashMessage("AUTOPILOT DISENGAGED");
        }
        this.updateAPButton();
    }

    toggleLearning() {
        if (!this.game.plane || !this.game.plane.autopilot) return;
        const ap = this.game.plane.autopilot;
        ap.learningEnabled = !ap.learningEnabled;
        
        document.querySelectorAll('[data-role="learning"]').forEach(btn => {
            if (ap.learningEnabled) btn.classList.add('active');
            else btn.classList.remove('active');
        });

        if (ap.learningEnabled) {
            this.game.plane.flashMessage("NEURAL OBSERVATION STARTED");
            if (ap.neural) ap.neural.say(ap.blackboard, "Observing pilot behavior. Patterns will be memorized.");
        } else {
            this.game.plane.flashMessage("NEURAL OBSERVATION PAUSED");
        }
    }

    updateAPButton() {
        const plane = this.game.plane;
        if (!plane) return;
        
        const engaged = plane.autopilot.engaged;
        
        document.querySelectorAll('[data-role="ap-toggle"]').forEach(btn => {
            if (engaged) btn.classList.add('active');
            else btn.classList.remove('active');
            
            const lbl = btn.querySelector('.btn-lbl');
            if (lbl) lbl.textContent = engaged ? `AP: ON` : `AP: OFF`;
        });
    }
}


