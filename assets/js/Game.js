import * as THREE from 'three';
import { SceneSetup } from './core/SceneSetup.js';
import { EventManager } from './core/EventManager.js';
import { FloatingOrigin } from './core/FloatingOrigin.js';
import { World } from './World.js';
import { Environment } from './world/Environment.js';
import { Runway } from './world/Runway.js';
import { Plane } from './Plane.js';
import { InputManager } from './Input.js';
import { WeatherService } from './systems/WeatherService.js';
import { Multiplayer } from './Multiplayer.js';
import { UI } from './UI.js';
import { AudioManager } from './AudioManager.js';
import { Navigation } from './Navigation.js';
import { RouteSystem } from './systems/RouteSystem.js';
import { MenuSystem } from './systems/MenuSystem.js';
import { InterfaceManager } from './systems/InterfaceManager.js';
import { AIRCRAFT_CONFIGS } from './data/AircraftData.js';
import { Instructor } from './systems/Instructor.js';
import { MissionManager } from './systems/MissionManager.js';

export class Game {
    constructor() {
        this.container = document.getElementById('game-container');
        this.clock = new THREE.Clock();
        this.selectedAircraftId = 'imported'; // Default to new model
        
        window.addEventListener('mode-change', (e) => {
            if (this.missionManager) {
                this.missionManager.gameMode = e.detail;
                this.missionManager.updateAircraftSelectionForMode(e.detail);
            }
        });

        window.addEventListener('resize', () => this.onWindowResize());

        // Delay init to ensure DOM is ready
        setTimeout(() => this.safeInit(), 100);
    }

    get state() {
        return this.missionManager ? this.missionManager.state : 'MENU';
    }

    onWindowResize() {
        const width = window.innerWidth;
        const height = window.innerHeight;

        if (this.sceneSetup) {
            this.sceneSetup.resize(width, height);
        }
        if (this.ui) {
            if (this.ui.hud) this.ui.hud.resizeHUD();
            if (this.ui.mapDisplay && this.ui.mapDisplay.map) {
                try { this.ui.mapDisplay.map.invalidateSize(); } catch(e) {}
            }
        }
    }

    async safeInit() {
        try {
            await this.initGame();
        } catch(err) {
            console.error("FATAL ERROR:", err);
            const loadEl = document.getElementById('loading');
            if(loadEl) {
                loadEl.innerText = "CRITICAL FAILURE:\n" + err.message;
                loadEl.style.color = 'red';
            }
        }
    }

    async initGame() {
        console.log("Init Graphics Pipeline...");
        this.sceneSetup = new SceneSetup(this.container);
        this.scene = this.sceneSetup.scene;
        this.camera = this.sceneSetup.camera;
        this.renderer = this.sceneSetup.renderer;
        this.cameraSystem = this.sceneSetup.cameraSystem;

        console.log("Init Systems...");
        this.missionManager = new MissionManager(this); 
        
        this.eventManager = new EventManager(this);
        this.eventManager.init();
        
        this.input = new InputManager();
        this.audio = new AudioManager();
        this.weatherService = new WeatherService();
        
        this.interface = new InterfaceManager(this);
        this.menuSystem = new MenuSystem(this); 
        this.navigation = new Navigation();
        this.floatingOrigin = new FloatingOrigin(this);
        
        this.departureAirport = this.navigation.getDeparture();
        this.destinationAirport = this.navigation.getDestination();

        // Init Interface (Menu)
        this.interface.init();
        
        const mainMenu = document.getElementById('main-menu');
        if(mainMenu) mainMenu.style.display = 'flex';
        
        this.menuSystem.activate('main-menu');

        console.log("Init World...");
        // FIX: Convert Feet to Meters for World Origin (Physics & Visual consistency)
        // 1 Foot = 0.3048 Meters
        const depEleMeters = this.departureAirport.elevation * 0.3048;
        
        this.world = new World(this.scene, this.departureAirport.lat, this.departureAirport.lon, depEleMeters);
        // Attach Environment to World
        this.world.environment = new Environment(this.scene, this.renderer);

        this.runway = new Runway(this.scene, this.world); 
        
        console.log("Init Plane...");
        this.plane = new Plane(this.scene);
        // Attach game reference to plane for advanced logic (systems access)
        this.plane.game = this; 
        
        try {
            this.plane.loadAircraft(this.selectedAircraftId);
        } catch(e) {
            console.warn("Default aircraft load fallback");
            this.plane.loadAircraft('fighter');
        }
        
        // Fix: Pass meters to plane reset
        this.plane.reset(depEleMeters, this.departureAirport.heading);
        
        this.ui = new UI(this.departureAirport.lat, this.departureAirport.lon);
        this.ui.setRoute(this.departureAirport, this.destinationAirport);
        
        const currentConfig = AIRCRAFT_CONFIGS[this.selectedAircraftId.toUpperCase()] || AIRCRAFT_CONFIGS.F22;
        this.ui.setAircraftType(currentConfig);

        this.routeSystem = new RouteSystem(this.scene);
        this.instructor = new Instructor(this); 
        
        // Initialize Radio state in menu
        if (this.audio && this.audio.radio) {
            this.audio.radio.updateDisplay();
        }
        
        console.log("Init Multiplayer...");
        this.multiplayer = new Multiplayer(this.scene, this.world);
        // Non-blocking init
        this.multiplayer.init().catch(e => console.warn("Multiplayer init partial failure:", e));
        
        this.interface.removeLoader();
        this.animate();
    }

    // --- Delegation to MissionManager ---
    
    startMission() {
        this.missionManager.startMission();
    }

    startGame() {
        this.missionManager.startGame();
    }

    pauseGame() {
        this.missionManager.pauseGame();
    }

    resumeGame() {
        this.missionManager.resumeGame();
    }

    resetGame() {
        this.missionManager.resetGame();
    }
    
    resumeFromSave(data) {
        this.missionManager.resumeFromSave(data);
    }

    returnToMenu() {
        this.missionManager.returnToMenu();
    }

    handleCrash() {
        this.missionManager.handleCrash();
    }

    // --- Main Loop ---

    animate() {
        requestAnimationFrame(() => this.animate());
        
        const isPlaying = (this.missionManager.state === 'PLAYING');
        
        // Cap dt to prevent physics explosions on lag spikes
        let dt = Math.min(this.clock.getDelta(), 0.05);
        
        if (isPlaying) {
            try {
                if (this.plane.crashed) {
                    this.handleCrash();
                    return;
                }

                if (this.world) {
                    // Weather & Atmosphere Update
                    // Calculate player position in LatLon for weather/sun
                    const loc = this.world.worldPositionToLatLon(this.plane.mesh.position.x, this.plane.mesh.position.z);
                    
                    // Async Weather Fetch (throttled inside service)
                    this.weatherService.fetchLocalWeather(loc.lat, loc.lon).then(weather => {
                        if (this.world && this.world.environment) {
                            this.world.environment.setWeather(weather);
                        }
                    });

                    this.world.update(this.plane.mesh.position);
                    
                    const terrainHeight = this.world.getTerrainHeight(this.plane.mesh.position.x, this.plane.mesh.position.z);
                    const inputState = this.input.getControlState();
                    
                    if (inputState.cameraToggle && this.cameraSystem) this.cameraSystem.toggleMode(this.ui);

                    // Navigation Update
                    if(this.navigation) this.navigation.update(this.plane, this.world);

                    this.plane.update(dt, inputState, this.input, terrainHeight);
                    
                    // Floating Origin
                    if(this.floatingOrigin) this.floatingOrigin.update();
                    
                    if(this.multiplayer) this.multiplayer.update(this.plane.mesh, this.camera);
                    
                    // UI Sync
                    if(this.ui) this.ui.sync(this.plane, this.world, inputState, terrainHeight);
                    
                    // Menu Button Updates
                    if(this.interface) this.interface.updateAPButton(); 
                    
                    // Audio
                    const cat = this.plane.aero ? this.plane.aero.category : 'FIXED_WING';
                    if(this.audio) this.audio.updateEngine(this.plane.throttle, this.plane.velocity.length(), cat);
                    
                    if(this.routeSystem) this.routeSystem.update(this.plane.mesh, this.destinationAirport, this.world);
                    
                    if (this.instructor) this.instructor.update(dt);
                }
            } catch(e) {
                console.error("Game Loop Error:", e);
                // Optional: Pause on error to prevent log spam
                // this.pauseGame();
            }
        }
        
        if(this.cameraSystem) this.cameraSystem.update(dt, this.missionManager.state, this.plane, this.world);
        if(this.renderer) this.renderer.renderScene(this.scene, this.camera);
    }
}