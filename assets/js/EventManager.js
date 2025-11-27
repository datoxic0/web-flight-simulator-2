import { AIRPORTS } from '../data/Airports.js';
import { AIRCRAFT_CONFIGS } from '../data/AircraftData.js';
import * as THREE from 'three';

export class EventManager {
    constructor(game) {
        this.game = game;
    }

    init() {
        window.addEventListener('keydown', (e) => this.onKeyDown(e));
        window.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
        
        // Custom Game Events
        window.addEventListener('teleport-req', (e) => this.onTeleport(e));
        window.addEventListener('set-destination-req', (e) => this.onSetDestination(e));
    }

    onKeyDown(e) {
        if (e.key === 'Escape') {
            if (this.game.state === 'PLAYING') this.game.pauseGame();
            else if (this.game.state === 'PAUSED') this.game.resumeGame();
        }
        // Debug Key for Space Jump
        if (e.key === '0') {
            this.warpToSpace();
        }
    }

    warpToSpace() {
        if (!this.game.plane) return;
        
        // If not already in a spacecraft, switch to X-15 for survival
        if (this.game.selectedAircraftId !== 'x15' && this.game.selectedAircraftId !== 'saucer') {
            this.game.selectedAircraftId = 'x15';
            this.game.plane.loadAircraft('x15');
            this.game.ui.setAircraftType(AIRCRAFT_CONFIGS.X15);
            this.game.ui.showFlashMessage("VEHICLE SWAP: X-15 HYPERSONIC");
        }
        
        this.game.plane.mesh.position.y = 120000; // 120km up (Orbit)
        this.game.plane.velocity.set(0, 0, -7000); // Mach 20 orbital velocity
        
        // Level out
        const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), 0);
        this.game.plane.mesh.quaternion.copy(q);
        
        this.game.plane.flashMessage("ORBITAL INSERTION COMPLETE");
        if (this.game.instructor) this.game.instructor.speak("Orbit achieved. Switching to reaction control systems.", true);
    }

    onWheel(e) {
        if (this.game.sceneSetup && this.game.sceneSetup.cameraSystem) {
            this.game.sceneSetup.cameraSystem.handleZoom(e.deltaY);
        }
    }

    onTeleport(e) {
        const { lat, lon, ele } = e.detail;
        const elevation = ele !== undefined ? ele : 0;
        const safeAlt = Math.max(2000, elevation + 2000);
        
        this.game.world.setOrigin(lat, lon, elevation);
        this.game.ui.setOrigin(lat, lon);
        this.game.plane.reset(safeAlt, 0); 
        this.game.plane.velocity.z = -250; 
        if(this.game.state === 'PAUSED') this.game.resumeGame();
    }

    onSetDestination(e) {
        const nameStr = e.detail.icao;
        const apt = AIRPORTS.find(a => a.name === nameStr);
        if (apt) {
            this.game.destinationAirport = apt;
            this.game.ui.setDestination(apt);
            this.game.ui.showFlashMessage("WAYPOINT SET: " + apt.name.substring(0, 4));
            if (this.game.routeSystem) this.game.routeSystem.update(this.game.plane.mesh, apt, this.game.world);
        }
    }
}

