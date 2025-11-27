import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';
import { Coordinates } from './world/Coordinates.js';
import { Environment } from './world/Environment.js';
import { TerrainSystem } from './world/TerrainSystem.js';
import { SpaceEnvironment } from './world/SpaceEnvironment.js';

export class World {
    constructor(scene, lat = -26.1497, lon = 28.2363, baseElevation = 0) {
        this.scene = scene;
        this.chunks = new Map(); // key: "zoom,x,y" -> Mesh
        this.buildings = new Map(); // key: "zoom,x,y" -> Group of building meshes
        this.vegetation = new Map(); // key: "zoom,x,y" -> InstancedMesh
        
        // Config for "Real World" tiles
        this.ZOOM = 13; 
        this.tileSize = 256; 
        
        this.tileProvider = 'sat'; // 'sat' or 'map'

        // Detail Texture for "Ground Level" realism
        this.textureLoader = new THREE.TextureLoader();
        this.textureLoader.crossOrigin = 'anonymous';
        this.detailTexture = this.textureLoader.load('/ground_texture.png');
        this.detailTexture.wrapS = THREE.RepeatWrapping;
        this.detailTexture.wrapT = THREE.RepeatWrapping;

        this.baseElevation = baseElevation;

        // Tree Assets (Instanced)
        const treeGeo = new THREE.ConeGeometry(4, 12, 8);
        treeGeo.translate(0, 6, 0); // Pivot at base
        this.treeGeometry = treeGeo;
        this.treeMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x1a3300, 
            roughness: 0.9, 
            metalness: 0.1 
        });

        this.coords = new Coordinates();
        this.environment = new Environment(scene);
        
        // Noise for terrain height (Kept here as it's shared logic)
        this.noise2D = createNoise2D();
        
        // Pass bound function for height
        this.terrainSystem = new TerrainSystem(scene, this.coords, (x, z) => this.getTerrainHeight(x, z));

        // SPACE SYSTEM
        this.spaceEnvironment = new SpaceEnvironment(scene, null); // Camera passed in update or unneeded if group added to scene
        
        this.setOrigin(lat, lon, baseElevation);
    }

    setLayerMode(mode) {
        this.terrainSystem.setLayerMode(mode);
    }

    getTileUrl(x, y, z) {
        if (this.tileProvider === 'map') {
            // CartoDB Dark Matter (Tactical View)
            return `https://a.basemaps.cartocdn.com/dark_all/${z}/${x}/${y}.png`;
        }
        // ArcGIS Satellite
        return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
    }

    setOrigin(lat, lon, baseElevation = 0) {
        this.baseElevation = baseElevation;
        this.coords.setOrigin(lat, lon);
        this.terrainSystem.cleanupAll();
    }

    // Proxy methods for Game/UI to access coordinate logic
    latLonToWorld(lat, lon) {
        return this.coords.latLonToWorldPixel(lat, lon);
    }
    
    worldPositionToLatLon(x, z) {
        return this.coords.worldPositionToLatLon(x, z);
    }
    
    // Accessors for backwards compatibility
    get originLat() { return this.coords.originLat; }
    get originLon() { return this.coords.originLon; }
    get resolution() { return this.coords.resolution; }

    shiftOrigin(dx, dz) {
        this.coords.shiftOrigin(dx, dz);
        this.terrainSystem.shiftOrigin(dx, dz);
        this.environment.shiftOrigin(dx, dz);
    }

    update(playerPos) {
        // Pass real-world coordinates to Environment so it can calculate Sun Position correctly!
        const loc = this.coords.worldPositionToLatLon(playerPos.x, playerPos.z);
        this.environment.update(playerPos, loc.lat, loc.lon);
        
        // Kármán Line Transition Logic
        // Visual switch at 30km (approx 100k ft) for effect, though real boundary is higher
        const SPACE_THRESHOLD = 30000; 
        
        // MODE OVERRIDE
        // If explicitly in Space Mode, force space environment
        const isSpaceMode = (window.selectedGameMode === 'SPACE');

        if (playerPos.y > SPACE_THRESHOLD || isSpaceMode) {
            // --- ORBITAL MODE ---
            this.spaceEnvironment.container.visible = true;
            this.terrainSystem.cleanupAll(); 
            this.environment.setMode('SPACE');
            
            this.spaceEnvironment.update(playerPos, 0.016, Date.now()/1000);
            
        } else {
            // --- ATMOSPHERIC MODE ---
            this.spaceEnvironment.container.visible = false;
            this.environment.setMode('ATMOSPHERE');
            this.terrainSystem.update(playerPos);
        }
    }

    getTerrainHeight(x, z) {
        // Flat area around 0,0 (Airport)
        const dist = Math.sqrt(x*x + z*z);
        let y = this.baseElevation;
        
        if (dist < 2000) return y;
        
        // Dramatic Terrain Scale for "Real World" feel
        // Increased scale significantly for mountains
        const noise = (this.noise2D(x * 0.0001, z * 0.0001) * 250) + 
                      (this.noise2D(x * 0.0005, z * 0.0005) * 50) +
                      (this.noise2D(x * 0.002, z * 0.002) * 10);
        
        // Blend
        const blend = Math.min(1, (dist - 2000) / 2000);
        
        // Ensure we don't go below sea level accidentally unless we want to
        // But let TerrainSystem flatten water later
        
        return y + (Math.abs(noise) * blend); // Make mountains mainly go UP
    }
}