import * as THREE from 'three';
import { WorldAssets } from './WorldAssets.js';
import { OSMLoader } from './OSMLoader.js';
import { ProceduralGenerator } from './ProceduralGenerator.js';

/**
 * SemanticLoader
 * Hybrid approach: Uses OSM for real footprints/forests/water where available,
 * fills gaps with procedural generation.
 */
export class SemanticLoader {
    constructor(scene, coords) {
        this.scene = scene;
        this.coords = coords;
        
        this.assets = new WorldAssets();
        this.osm = new OSMLoader(coords, this.assets);
        this.procedural = new ProceduralGenerator(coords, this.assets);
    }

    async loadFeatures(tx, ty, worldX, worldZ, heightProvider, biomeProvider, bounds) {
        let osmResult = null;
        
        // 1. Fetch Real Data
        if (bounds) {
             try {
                 const data = await this.osm.fetch(bounds);
                 if (data) {
                     osmResult = this.osm.build(data, worldX, worldZ, heightProvider);
                 }
             } catch(e) {
                 // Fallback
             }
        }

        // 2. Procedural Fallback (ASYNC NOW via Worker)
        const hasOsmBuildings = osmResult && osmResult.buildings;
        // Make generate call awaitable, PASS biomeProvider
        const procedural = await this.procedural.generate(tx, ty, worldX, worldZ, heightProvider, biomeProvider, hasOsmBuildings);
        
        // 3. Merge
        const result = osmResult || { buildings: null, water: null, roads: null, vegetation: null };
        
        // Strategy: 
        // - If OSM provided Buildings, use them. Else use Procedural buildings.
        // - If OSM provided Water, use it.
        // - If OSM provided Vegetation, use it. But OSM forests can be sparse, so we might want to ADD procedural trees?
        //   For now, if OSM forests exist, we trust them. If not, we use procedural biome trees.
        //   Actually, let's mix them if OSM yielded nothing for trees.

        if (!result.buildings && procedural.buildings) {
            result.buildings = procedural.buildings;
            
            // Add props only to procedural city to avoid clipping real buildings
            if (procedural.props) {
                 if (!result.buildings) result.buildings = new THREE.Group();
                 if (result.buildings.isInstancedMesh) {
                     const g = new THREE.Group();
                     g.add(result.buildings);
                     result.buildings = g;
                 }
                 result.buildings.add(procedural.props);
            }
        }
        
        // Road Merge: If OSM roads are missing, use procedural roads
        // Check if result.roads exists and has children (it's a Group)
        const hasOsmRoads = result.roads && result.roads.children && result.roads.children.length > 0;
        
        if (!hasOsmRoads && procedural.roads) {
            result.roads = procedural.roads;
        } else if (hasOsmRoads && procedural.roads) {
            // Optional: Combine both? 
            // OSM is sparse in some areas, procedural fills the gaps.
            // But procedural grid might clip OSM buildings. 
            // Safe bet: If OSM is present, assume it covers the area.
            // If user says "No roads apparent", it implies OSM failed. 
            // Let's just use procedural if OSM is totally absent to be safe.
        }
        
        // Vegetation merge
        if (!result.vegetation && procedural.vegetation) {
            result.vegetation = procedural.vegetation;
        } else if (result.vegetation && procedural.vegetation) {
            // Ideally merge instanced meshes, but simple approach:
            // Just use OSM vegetation if available for accuracy, discard procedural
            // Or keep both? OSM is usually specific "Landuse=Forest". Procedural is based on Perlin noise.
            // Let's rely on OSM if available to avoid trees on roads.
        }

        return result;
    }
}