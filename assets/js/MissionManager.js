import * as THREE from 'three';
import { AIRCRAFT_CONFIGS } from '../data/AircraftData.js';

export class MissionManager {
    constructor(game) {
        this.game = game;
        this.state = 'MENU'; // MENU, PLAYING, PAUSED, CRASHED
        this.gameMode = 'ATMOSPHERE';
    }

    updateAircraftSelectionForMode(mode) {
        // Auto-select default for new mode to prevent invalid state
        let defaultId = 'f22';
        
        if (mode === 'SPACE') defaultId = 'x15';
        else if (mode === 'EARTH') defaultId = 'superc';
        else if (mode === 'OCEAN') defaultId = 'speedboat';
        
        this.game.selectedAircraftId = defaultId;
        if (this.game.menuSystem) this.game.menuSystem.setupMenu();
    }

    startGame() {
        const menu = document.getElementById('main-menu');
        if (menu) menu.style.display = 'none';
        
        this.state = 'PLAYING';
        if (this.game.menuSystem) this.game.menuSystem.deactivate();
        if (this.game.audio) this.game.audio.resume();
        this.game.clock.getDelta(); // Reset delta
        
        // Instructor welcome
        if(this.game.instructor) this.game.instructor.speak("Control, we are ready for departure.", true);
    }

    startMission() {
        const game = this.game;
        if (!game.world) return;
        try {
            // CHECK MODE
            if (window.selectedGameMode === 'SPACE') {
                // Force space vehicle if in space mode
                const current = game.selectedAircraftId;
                game.selectedAircraftId = (current === 'x15' || current === 'saucer') ? current : 'x15';
            }

            // Check AP Checkbox
            const apCheckbox = document.getElementById('start-with-ap');
            const startWithAP = apCheckbox ? apCheckbox.checked : false;

            // Load Aircraft
            if (game.plane && game.selectedAircraftId) {
                 const config = AIRCRAFT_CONFIGS[game.selectedAircraftId.toUpperCase()] || AIRCRAFT_CONFIGS.F22;
                 game.plane.loadAircraft(game.selectedAircraftId);
                 if (game.ui) game.ui.setAircraftType(config);
                 if (game.initialColor) game.plane.setPaintColor(game.initialColor);
            }

            // Align World Origin to Departure
            if (game.world.originLat !== game.departureAirport.lat || game.world.originLon !== game.departureAirport.lon) {
                const eleMeters = game.departureAirport.elevation * 0.3048;
                game.world.setOrigin(game.departureAirport.lat, game.departureAirport.lon, eleMeters);
                if (game.ui) game.ui.setOrigin(game.departureAirport.lat, game.departureAirport.lon);
                game.plane.reset(eleMeters, game.departureAirport.heading);
            }
            
            // START MISSION SPAWN LOGIC
            const mode = window.selectedGameMode;
            
            // Mode Specific Spawn Heights
            if (mode === 'EARTH') {
                // Ground level + wheel height
                const gH = game.world.getTerrainHeight(0,0);
                game.plane.reset(gH + 2, game.departureAirport.heading);
                // Ensure we are in Driving Physics Mode if auto-detect fails
                // But aerodynamics usually handles this by category
            } else if (mode === 'OCEAN') {
                // Sea level (approx 0 or water height)
                // Find nearby water? For now spawn at 2m MSL
                game.plane.reset(2, game.departureAirport.heading);
                // Velocity zero
                game.plane.velocity.set(0,0,0);
            } else if (mode === 'SPACE') {
                 game.plane.mesh.position.y = 150000; 
                 game.plane.velocity.set(0, 0, -7000); 
                 game.plane.autopilot.engaged = true; 
                 game.plane.autopilot.initialize();
                 game.plane.autopilot.blackboard.targets.targetAltitude = 150000;
                 game.plane.autopilot.mode = 'AUTO';
                 game.plane.flashMessage("ORBITAL INSERTION ESTABLISHED");
            } else {
                // Default Atmosphere
                const rwyEleMeters = game.departureAirport.elevation * 0.3048;
                
                if (startWithAP) {
                    // Air Start
                    const safeAlt = rwyEleMeters + 500; // 500m AGL start
                    game.plane.mesh.position.y = safeAlt;
                    const speed = 250; // Knots approx
                    
                    // Convert heading to vector
                    const rads = game.departureAirport.heading * (Math.PI / 180);
                    // Initial orientation
                    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rads + Math.PI, 0)); // +PI because model faces -Z? 
                    // Actually reset() sets heading. Let's just use reset then offset.
                    game.plane.reset(safeAlt, game.departureAirport.heading);
                    
                    // Set velocity
                    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(game.plane.mesh.quaternion);
                    game.plane.velocity.copy(forward.multiplyScalar(speed / 1.94)); // kts to m/s
                    
                    game.plane.autopilot.engaged = true;
                    game.plane.autopilot.initialize();
                    game.plane.autopilot.blackboard.targets.targetAltitude = safeAlt * 3.28084; // Target in Feet
                    game.plane.autopilot.mode = 'AUTO'; 
                    game.plane.flashMessage("AIR START: AUTOPILOT ENGAGED");
                } else {
                    // Runway start
                    game.plane.reset(rwyEleMeters, game.departureAirport.heading);
                }
            }

            if (game.ui) game.ui.setRoute(game.departureAirport, game.destinationAirport);
            if (game.audio) game.audio.startEngine();
            
            this.startGame();
        } catch (e) {
            console.error("Start Mission Failed:", e);
        }
    }

    pauseGame() {
        if (this.state !== 'PLAYING') return;
        this.state = 'PAUSED';
        const pm = document.getElementById('pause-menu');
        if(pm) pm.style.display = 'flex';
        
        if(this.game.menuSystem) this.game.menuSystem.activate('pause-menu');
        if(this.game.audio) this.game.audio.suspend();
    }

    resumeGame() {
        if (this.state !== 'PAUSED') return;
        this.state = 'PLAYING';
        const pm = document.getElementById('pause-menu');
        if(pm) pm.style.display = 'none';
        
        if(this.game.menuSystem) this.game.menuSystem.deactivate();
        if(this.game.audio) this.game.audio.resume();
        this.game.clock.getDelta(); 
    }

    resetGame() {
        if(this.game.plane) {
            this.game.plane.reset(this.game.departureAirport.elevation, this.game.departureAirport.heading);
        }
        if(this.game.instructor) this.game.instructor.hasTakenOff = false;
    }
    
    resumeFromSave(data) {
        const game = this.game;
        if (!data) return;
        
        try {
            // 1. Set Aircraft
            game.selectedAircraftId = data.aircraft || 'f22';
            const config = AIRCRAFT_CONFIGS[game.selectedAircraftId.toUpperCase()] || AIRCRAFT_CONFIGS.F22;
            game.plane.loadAircraft(game.selectedAircraftId);
            if (game.ui) game.ui.setAircraftType(config);

            // 2. Set Origin/Location
            const safeLat = data.lat || 0;
            const safeLon = data.lon || 0;
            const safeAlt = data.alt || 2000;
            
            game.world.setOrigin(safeLat, safeLon, 0);
            if (game.ui) game.ui.setOrigin(safeLat, safeLon);
            
            // 3. Set Plane State
            game.plane.reset(safeAlt, data.heading || 0);
            game.plane.mesh.position.set(0, safeAlt, 0); // Override reset position
            
            // Velocity
            const speed = data.speed || 200;
            const heading = data.heading || 0;
            
            // Convert Heading Deg to Rad for Quaternion
            // Note: Heading is usually compass (0=N, 90=E). 
            // Three.js -Z is North? It depends on setup. Assuming standard:
            // Plane mesh forward is -Z.
            // Heading 0 means pointing -Z.
            // Rotation Y.
            const headingRad = heading * (Math.PI/180);
            const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -headingRad, 0)); // Inverted for compass logic
            
            game.plane.mesh.quaternion.copy(q);
            
            const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
            game.plane.velocity.copy(forward.multiplyScalar(speed));
            
            game.plane.throttle = data.throttle || 0.5;
            
            // 4. Restore Autopilot if airborne
            if (safeAlt > 500) {
                game.plane.autopilot.engaged = true;
                game.plane.autopilot.initialize();
                game.plane.autopilot.blackboard.targets.targetAltitude = safeAlt;
                game.plane.autopilot.blackboard.targets.targetHeading = heading;
                game.plane.flashMessage("SIMULATION RESTORED");
            }

            // 5. Start
            this.startGame();
        } catch(e) {
            console.error("Save Restore Failed", e);
            this.startMission(); // Fallback
        }
    }

    returnToMenu() {
        const pm = document.getElementById('pause-menu');
        if(pm) pm.style.display = 'none';
        
        const mm = document.getElementById('main-menu');
        if(mm) mm.style.display = 'flex';
        
        this.state = 'MENU';
        if(this.game.menuSystem) this.game.menuSystem.activate('main-menu');
        if(this.game.audio) this.game.audio.suspend();
        
        if(this.game.plane) {
            this.game.plane.velocity.set(0,0,0);
            this.game.plane.angularVelocity.set(0,0,0);
        }
    }

    handleCrash() {
        this.state = 'CRASHED';
        if(this.game.interface) this.game.interface.showCrashMenu(this.game.plane.crashReason);
        if(this.game.audio) this.game.audio.suspend();
        if (this.game.instructor) this.game.instructor.speak("Critical failure. We are going down.", true);
    }
}


