import { AIRCRAFT_CONFIGS } from '../../data/AircraftData.js';
import * as THREE from 'three';

export class MenuController {
    constructor(game) {
        this.game = game;
    }

    init() {
        this.setupMenu();
        this.setupCustomization();
        this.bindEvents();
    }

    setupMenu() {
        // Populate Aircraft Selector based on Mode
        this.populateAircraftSelector();
        
        const modeBtns = document.querySelectorAll('#mode-selector .ac-select-btn');
        modeBtns.forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                modeBtns.forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                const mode = btn.dataset.mode;
                window.selectedGameMode = mode;
                window.dispatchEvent(new CustomEvent('mode-change', { detail: mode }));
            }
        });
        
        window.addEventListener('mode-change', () => this.populateAircraftSelector());
        
        // Delay population to ensure DOM
        setTimeout(() => this.populateAircraftSelector(), 500);

        if (this.game.navigation) {
            try {
                this.game.navigation.initMenu(
                    (newDep) => { this.game.departureAirport = newDep; },
                    (newDest) => { 
                        this.game.destinationAirport = newDest; 
                        if (this.game.ui) this.game.ui.setDestination(newDest); 
                    }
                );
            } catch(e) { console.warn("Nav Menu Init Error", e); }
        }
    }

    populateAircraftSelector() {
        const selector = document.getElementById('aircraft-selector');
        const statsEl = document.getElementById('aircraft-stats');
        const mode = window.selectedGameMode || 'ATMOSPHERE';

        if (selector) {
            selector.innerHTML = ''; 
            
            let allConfigs = Object.values(AIRCRAFT_CONFIGS);
            let filteredConfigs = [];

            const getCat = (ac) => (ac.physics && ac.physics.category) ? ac.physics.category : 'FIXED_WING';

            if (mode === 'SPACE') {
                filteredConfigs = allConfigs.filter(ac => getCat(ac) === 'SPACECRAFT');
            } else if (mode === 'EARTH') {
                filteredConfigs = allConfigs.filter(ac => getCat(ac) === 'GROUND');
            } else if (mode === 'OCEAN') {
                filteredConfigs = allConfigs.filter(ac => getCat(ac) === 'WATER' || getCat(ac) === 'SUBMARINE');
            } else {
                // Atmosphere
                filteredConfigs = allConfigs.filter(ac => {
                    const cat = getCat(ac);
                    return cat === 'FIXED_WING' || cat === 'ROTARY' || cat === 'SPACECRAFT';
                });
                
                // Ensure Balloon shows up
                const balloon = allConfigs.find(c => c.id === 'balloon');
                if (balloon && !filteredConfigs.includes(balloon)) filteredConfigs.push(balloon);
                
                const xwing = allConfigs.find(c => c.id === 'xwing');
                if (xwing && !filteredConfigs.includes(xwing)) filteredConfigs.push(xwing);
            }
            
            if (filteredConfigs.length === 0) {
                filteredConfigs = allConfigs;
            }

            filteredConfigs.forEach((ac) => {
                const btn = document.createElement('button');
                btn.className = 'ac-select-btn';
                if (ac.id === this.game.selectedAircraftId) btn.classList.add('selected');
                
                const cat = getCat(ac);
                let icon = '✈️';
                if (cat === 'GROUND') icon = '🚗';
                if (cat === 'WATER') icon = '🚤';
                if (cat === 'SUBMARINE') icon = '⚓';
                if (cat === 'SPACECRAFT') icon = '🚀';
                if (cat === 'ROTARY') icon = '🚁';
                if (ac.uiType === 'BALLOON') icon = '🎈';

                btn.innerHTML = `<span class="ac-name">${icon} ${ac.name}</span><span class="ac-desc">${ac.type}</span>`;
                
                btn.onclick = () => {
                    document.querySelectorAll('#aircraft-selector .ac-select-btn').forEach(b => b.classList.remove('selected'));
                    btn.classList.add('selected');
                    this.game.selectedAircraftId = ac.id;
                    this.updateAircraftStats(ac, statsEl);
                };
                selector.appendChild(btn);
            });
            
            const currentExists = filteredConfigs.find(c => c.id === this.game.selectedAircraftId);
            if (!currentExists && filteredConfigs.length > 0) {
                this.game.selectedAircraftId = filteredConfigs[0].id;
                setTimeout(() => {
                    const btns = document.querySelectorAll('#aircraft-selector .ac-select-btn');
                    if(btns.length > 0) btns[0].classList.add('selected');
                }, 50);
            }

            const current = Object.values(AIRCRAFT_CONFIGS).find(c => c.id === this.game.selectedAircraftId) || AIRCRAFT_CONFIGS.F22;
            this.updateAircraftStats(current, statsEl);
            
            if(this.game.menuSystem) this.game.menuSystem.setupMenu();
        }
    }

    updateAircraftStats(config, el) {
        if (!el || !config) return;
        el.innerHTML = `
            SPEED: <span style="color:#fff">${config.stats.speed}</span> | 
            RANGE: <span style="color:#fff">${config.stats.range}</span> | 
            AGILITY: <span style="color:#fff">${config.stats.agility}</span>
        `;
    }

    setupCustomization() {
        const chips = document.querySelectorAll('.paint-chip');
        chips.forEach(chip => {
            chip.addEventListener('click', (e) => {
                chips.forEach(c => c.classList.remove('selected'));
                e.target.classList.add('selected');
                const colorHex = parseInt(e.target.dataset.color);
                if (this.game.plane) this.game.plane.setPaintColor(colorHex);
                this.game.initialColor = colorHex;
                localStorage.setItem('wfs_plane_color', colorHex);
            });
        });
        const saved = localStorage.getItem('wfs_plane_color');
        if (saved) this.game.initialColor = parseInt(saved);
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

        // --- Volume Control Logic ---
        const updateVolume = (val) => {
            const v = parseFloat(val);
            if(this.game.audio) this.game.audio.setMasterVolume(v);
            
            // Sync UI
            const mSlider = document.getElementById('menu-vol-slider');
            const pSlider = document.getElementById('pause-vol-slider');
            const pDisplay = document.getElementById('pause-vol-display');
            
            if(mSlider && mSlider.value != v) mSlider.value = v;
            if(pSlider && pSlider.value != v) pSlider.value = v;
            if(pDisplay) pDisplay.textContent = Math.round(v * 100) + '%';
            
            localStorage.setItem('wfs_volume', v);
        };

        const updateRadioVolume = (val) => {
            const v = parseFloat(val);
            if(this.game.audio) this.game.audio.setRadioVolume(v);
            
            const rSlider = document.getElementById('radio-vol-slider');
            const prSlider = document.getElementById('pause-radio-slider');
            const prDisplay = document.getElementById('pause-radio-display');
            
            if(rSlider && rSlider.value != v) rSlider.value = v;
            if(prSlider && prSlider.value != v) prSlider.value = v;
            if(prDisplay) prDisplay.textContent = Math.round(v * 100) + '%';
            
            localStorage.setItem('wfs_radio_volume', v);
        };

        const bindVol = (id, isRadio) => {
            const el = document.getElementById(id);
            if(el) {
                el.addEventListener('input', (e) => {
                    e.stopPropagation();
                    if(isRadio) updateRadioVolume(e.target.value);
                    else updateVolume(e.target.value);
                });
            }
        };
        
        bindVol('menu-vol-slider', false);
        bindVol('pause-vol-slider', false);
        bindVol('radio-vol-slider', true);
        bindVol('pause-radio-slider', true);
        
        // Initialize Volume
        const savedVol = localStorage.getItem('wfs_volume');
        if(savedVol !== null) {
            updateVolume(savedVol);
        } else {
            updateVolume(0.5); // Default 50%
        }

        const savedRadioVol = localStorage.getItem('wfs_radio_volume');
        if(savedRadioVol !== null) {
            updateRadioVolume(savedRadioVol);
        } else {
            updateRadioVolume(0.5);
        }

        // Main Menu Actions
        bind('start-btn', () => this.game.startMission());
        
        // Save/Resume
        bind('save-data-btn', () => {
            if (this.game.plane && this.game.plane.autopilot && this.game.plane.autopilot.neural) {
                this.game.plane.autopilot.neural.loadFromCloud(this.game.plane.autopilot.blackboard).then(() => {
                    this.game.plane.autopilot.neural.saveToCloud(this.game.plane.autopilot.blackboard, true);
                });
            }
        });

        const resumeBtn = document.getElementById('resume-flight-btn');
        window.addEventListener('save-found', () => {
            if (resumeBtn) {
                resumeBtn.style.display = 'block';
                resumeBtn.textContent = "RESUME LAST SORTIE (" + (this.game.availableSaveData.aircraft || 'UNKNOWN') + ")";
            }
        });

        bind('resume-flight-btn', () => {
            if (this.game.availableSaveData) {
                this.game.resumeFromSave(this.game.availableSaveData);
            }
        });

        // Pause Menu Actions
        bind('resume-btn', () => this.game.resumeGame());
        bind('restart-btn', () => {
            const safeAlt = this.game.world.getTerrainHeight(0,0) + 1500;
            this.game.plane.reset(safeAlt, this.game.departureAirport.heading);
            this.game.resumeGame();
        });
        bind('change-loc-btn', () => this.game.returnToMenu());

        // Crash Menu
        bind('crash-restart-btn', () => {
            document.getElementById('crash-menu').style.display = 'none';
            const safeAlt = this.game.world.getTerrainHeight(0,0) + 1500;
            this.game.plane.reset(safeAlt, this.game.departureAirport.heading);
            this.game.plane.velocity.add(new THREE.Vector3(0, 0, -150).applyQuaternion(this.game.plane.mesh.quaternion));
            this.game.startGame();
        });

        // Airport Intel Modal
        const openModal = () => {
            document.getElementById('airport-modal').style.display = 'flex';
            this.game.menuSystem.activate('airport-modal');
        };
        bind('airport-intel-btn', openModal);
        bind('airport-intel-main-btn', openModal);
        
        bind('close-airport-btn', () => {
            document.getElementById('airport-modal').style.display = 'none';
            if (document.getElementById('main-menu').style.display === 'flex') {
                this.game.menuSystem.activate('main-menu');
            } else {
                this.game.menuSystem.activate('pause-menu');
            }
        });
    }

    showCrashMenu(reason) {
        document.getElementById('crash-menu').style.display = 'flex';
        this.game.menuSystem.activate('crash-menu');
        const reasonEl = document.getElementById('crash-reason');
        if (reasonEl) reasonEl.textContent = reason || "CRITICAL FAILURE";
    }
}


