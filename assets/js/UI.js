import { PFD } from './ui/PFD.js';
import { ECAM } from './ui/ECAM.js';
import { MapDisplay } from './ui/MapDisplay.js';
import { HUD } from './ui/HUD.js';
import { NavDiagnostics } from './systems/NavDiagnostics.js';
import { DashboardManager } from './ui/DashboardManager.js';
import * as THREE from 'three';

export class UI {
    constructor(lat, lon) {
        this.masterWarning = document.getElementById('master-warning');
        this.controlsOverlay = document.getElementById('controls-overlay');
        this.dashboard = document.getElementById('dashboard');
        
        if (this.controlsOverlay) this.controlsOverlay.style.display = 'none';

        // Refactored Dashboard Logic into Manager
        this.dashboardMgr = new DashboardManager('dashboard');

        this.pfd = new PFD();
        this.ecam = new ECAM(this.masterWarning);
        this.mapDisplay = new MapDisplay(lat, lon);
        this.hud = new HUD();
        this.navDiagnostics = new NavDiagnostics();

        this.overlayTimer = 0;
        this.cameraMode = 0;
        
        this.uiType = 'FIGHTER'; 
        this.lastSpeed = 0;
        this.acceleration = 0;
        
        this.compassVisible = true;
    }

    setAircraftType(config) {
        this.uiType = config.uiType || 'FIGHTER';
        
        // Delegated to Dashboard Manager
        const mode = this.dashboardMgr.setMode(config, this.uiType);
        
        if (mode === 'PLANE') {
            // Re-bind Subsystems to new DOM
            this.pfd = new PFD();
            this.ecam = new ECAM(this.masterWarning);
            
            const radarScreen = document.getElementById('radar-screen');
            if(this.mapDisplay && radarScreen) {
                this.mapDisplay.radarScreen = radarScreen;
                this.mapDisplay.initMap();
            }
            this.navDiagnostics = new NavDiagnostics();
        } else {
            // Vehicle mode (Car/Boat) - No PFD/Map needed
        }
    }

    setOrigin(lat, lon) {
        this.mapDisplay.setOrigin(lat, lon);
    }

    setRoute(departure, destination) {
        this.navDiagnostics.setRoute(departure, destination);
        if (this.mapDisplay) {
             this.mapDisplay.setRoute(departure, destination);
        }
    }

    setDestination(airport) {
        if (this.mapDisplay) {
            const currentDep = this.navDiagnostics.departure;
            this.mapDisplay.setRoute(currentDep, airport);
        }
        if (this.navDiagnostics) {
             this.navDiagnostics.destination = airport;
             if (this.navDiagnostics.departure) {
                 this.navDiagnostics.setRoute(this.navDiagnostics.departure, airport);
             }
        }
    }
    
    setCameraMode(mode) {
        this.cameraMode = mode;
        // Update Dashboard classes based on mode
        if (this.dashboard) {
            if (mode === 2) { // Cinematic
                this.dashboard.classList.add('dashboard-cinematic');
            } else {
                this.dashboard.classList.remove('dashboard-cinematic');
            }
        }
    }
    
    toggleCompass() {
        this.compassVisible = !this.compassVisible;
        const pfd = document.getElementById('pfd-screen');
        if (pfd) {
            if (this.compassVisible) pfd.classList.remove('hidden-compass');
            else pfd.classList.add('hidden-compass');
        }
        
        // Toggle HUD Compass Layer
        if (this.hud) {
            this.hud.setCompassVisible(this.compassVisible);
        }
        
        // Update Button state
        const btn = document.getElementById('compass-toggle-btn');
        if (btn) {
            if (this.compassVisible) btn.classList.add('active');
            else btn.classList.remove('active');
        }
    }
    
    showFlashMessage(msg) {
        // Remove existing message to prevent overlap
        const existing = document.querySelector('.flash-message');
        if (existing) existing.remove();

        const div = document.createElement('div');
        div.className = 'flash-message';
        div.textContent = msg;
        div.setAttribute('role', 'status'); // Accessibility for screen readers
        div.setAttribute('aria-live', 'polite');
        
        document.body.appendChild(div);
        
        // Auto-cleanup handled by animation end in CSS, but safe removal here
        setTimeout(() => {
            if(div.parentNode) div.parentNode.removeChild(div);
        }, 2600);
    }

    sync(plane, world, inputState, terrainHeight) {
        if (!plane || !plane.mesh || !world) return;

        const euler = new THREE.Euler().setFromQuaternion(plane.mesh.quaternion, 'YXZ');
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(plane.mesh.quaternion);
        const heading = Math.atan2(forward.x, -forward.z);
        
        let track = heading;
        if (plane.velocity.lengthSq() > 10) {
            const vel = plane.velocity.clone().normalize();
            track = Math.atan2(vel.x, -vel.z);
        }
        
        const alpha = plane.aeroData ? plane.aeroData.alpha : 0;
        const beta = plane.aeroData ? plane.aeroData.beta : 0;
        
        let navData = { hasDestination: false, bearing: 0, distance: 0, destName: '' };
        if (this.mapDisplay && this.mapDisplay.destination) {
            navData.hasDestination = true;
            navData.destName = this.mapDisplay.destination.name;
            const destLat = this.mapDisplay.destination.lat;
            const destLon = this.mapDisplay.destination.lon;
            const currentLatLon = world.worldPositionToLatLon(plane.mesh.position.x, plane.mesh.position.z);
            const R = 6371e3;
            const φ1 = currentLatLon.lat * Math.PI/180, φ2 = destLat * Math.PI/180;
            const Δφ = (destLat-currentLatLon.lat) * Math.PI/180, Δλ = (destLon - currentLatLon.lon) * Math.PI/180;
            const a = Math.sin(Δφ/2)**2 + Math.cos(φ1)*Math.cos(φ2)*Math.sin(Δλ/2)**2;
            navData.distance = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        }

        this.update({
            speed: plane.velocity.length(), 
            altitude: plane.mesh.position.y,
            agl: plane.mesh.position.y - terrainHeight,
            heading: heading, 
            track: track, 
            pitch: euler.x,
            roll: euler.z,
            throttle: plane.throttle,
            brakes: inputState.brake,
            gear: plane.gearDown,
            flaps: plane.flapsAmount, 
            alpha: alpha,
            beta: beta,
            location: world.worldPositionToLatLon(plane.mesh.position.x, plane.mesh.position.z),
            nav: navData,
            autopilot: plane.autopilot ? plane.autopilot.engaged : false
        });
    }

    update(data) {
        const dt = 0.016; 
        const currentSpeed = data.speed;
        const instantAccel = (currentSpeed - this.lastSpeed) / dt; 
        this.acceleration = (this.acceleration * 0.9) + (instantAccel * 0.1);
        this.lastSpeed = currentSpeed;
        
        data.acceleration = this.acceleration; 

        // Delegated Vehicle Updates
        if (this.dashboardMgr.updateVehicle(data)) {
            return; 
        }

        this.pfd.update(data);
        this.ecam.update(data);
        this.mapDisplay.update(data);
        this.navDiagnostics.update(data);
        
        const showHud = (this.cameraMode === 1 && (this.uiType === 'FIGHTER' || this.uiType === 'ROTARY')) || 
                        (this.cameraMode !== 1); 

        if (showHud && this.cameraMode !== 2) { 
             this.hud.update(data, this.uiType);
             this.hud.hudCanvas.style.display = 'block';
        } else {
             this.hud.hudCanvas.style.display = 'none';
        }
        
        const isMapExpanded = this.mapDisplay && this.mapDisplay.isExpanded;
        
        if (this.dashboard) {
            // SHOW DASHBOARD IN ALL VIEWS, but apply specific class for Cinematic filtering handled in CSS
            this.dashboard.style.display = 'flex';
            
            if (this.cameraMode !== 1 && !isMapExpanded) {
                this.dashboard.classList.add('dashboard-external');
            } else {
                this.dashboard.classList.remove('dashboard-external');
            }
        } else {
            this.dashboard.style.display = 'none';
        }
    }
}