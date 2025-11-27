import * as THREE from 'three';

export class ProceduralGenerator {
    constructor(coords, assets) {
        this.coords = coords;
        this.assets = assets;
        
        // Create Worker
        this.worker = new Worker('./src/workers/GenerationWorker.js', { type: 'module' });
        this.callbacks = new Map();
        this.reqId = 0;

        // Init Worker with seed
        this.worker.postMessage({ 
            task: 'init', 
            seed: 'flight-sim-2025' 
        });

        this.worker.onmessage = (e) => {
            const { id, buffers } = e.data;
            if (this.callbacks.has(id)) {
                this.callbacks.get(id)(buffers);
                this.callbacks.delete(id);
            }
        };
    }

    generate(tx, ty, worldX, worldZ, heightProvider, biomeProvider, skipBuildings) {
        // Return promise-like structure or handle async?
        // SemanticLoader expects async now? 
        // Actually SemanticLoader was async but generate() was sync. 
        // We need to change the architecture slightly.
        // For now, we'll return an empty result immediately and populate later via callback/promise if possible, 
        // but SemanticLoader.loadFeatures is async. So we can return a Promise.
        
        return new Promise((resolve) => {
            const id = this.reqId++;
            
            // If too far, skip worker
            const distFromOrigin = Math.sqrt(worldX*worldX + worldZ*worldZ);
            if (distFromOrigin > 30000) {
                resolve({ buildings: null, vegetation: null, props: null });
                return;
            }

            this.callbacks.set(id, (buffers) => {
                const filtered = this._filterBuffers(buffers, worldX, worldZ, biomeProvider);
                const result = this._createMeshesFromBuffers(filtered, worldX, worldZ);
                resolve(result);
            });

            this.worker.postMessage({
                id,
                task: 'generate',
                worldX,
                worldZ,
                resolution: this.coords.resolution
            });
        });
    }

    _filterBuffers(buffers, cx, cz, biomeProvider) {
        if (!biomeProvider) return buffers;

        // Helper to filter matrix array
        // Format: [m00, m01... m15, m00, m01...] (16 floats per instance)
        // Position is at indices 12 (x), 13 (y), 14 (z)
        
        const filterMatrices = (arr, colorArr) => {
            const newArr = [];
            const newColors = [];
            const hasColors = (colorArr && colorArr.length > 0);
            
            for (let i = 0; i < arr.length; i += 16) {
                // Extract local position from matrix
                const lx = arr[i + 12];
                const lz = arr[i + 14];
                
                // Convert to local chunk coords relative to center?
                // In worker: matrix.compose(position, ...) where position is local to chunk center.
                // So lx, lz are relative to cx, cz.
                
                // Biome provider expects local chunk coords?
                // In TerrainSystem: getBiome(x, z) where x,z are local to chunk Mesh (which is at cx,0,cz).
                // Yes, biome provider handles local coords logic (0 to size).
                // Wait, TerrainSystem.analyzeBiome returns a closure:
                // getBiome: (x, z) => { u = (x + size/2)/size ... }
                // This expects x,z relative to chunk center.
                // Perfect.
                
                const biome = biomeProvider(lx, lz);
                
                // Biome 1 is Water.
                if (biome !== 1) {
                    // Keep it
                    for(let k=0; k<16; k++) newArr.push(arr[i+k]);
                    if (hasColors) {
                        const cIdx = (i/16) * 3;
                        newColors.push(colorArr[cIdx], colorArr[cIdx+1], colorArr[cIdx+2]);
                    }
                }
            }
            return { matrices: newArr, colors: newColors };
        };

        const trees = filterMatrices(buffers.trees, null).matrices;
        const bResults = filterMatrices(buffers.buildings, buffers.buildingColors);
        const tResults = filterMatrices(buffers.towers, buffers.towerColors);

        return {
            ...buffers,
            trees: trees,
            buildings: bResults.matrices,
            buildingColors: bResults.colors,
            towers: tResults.matrices,
            towerColors: tResults.colors
        };
    }

    _createMeshesFromBuffers(buf, cx, cz) {
        const result = { buildings: null, vegetation: null, props: null };
        const { geometries: geos, materials: mats } = this.assets;

        // Helper to reconstitute matrices from flat arrays
        const toMatrices = (flatArr) => {
            const mats = [];
            for(let i=0; i<flatArr.length; i+=16) {
                const m = new THREE.Matrix4();
                m.fromArray(flatArr, i);
                mats.push(m);
            }
            return mats;
        };

        const bMats = toMatrices(buf.buildings);
        if (bMats.length > 0) {
            result.buildings = this.assets.createInstancedMesh(geos.building, mats.building, bMats, buf.buildingColors, cx, cz);
        }

        const tMats = toMatrices(buf.trees);
        if (tMats.length > 0) {
            result.vegetation = this.assets.createInstancedMesh(geos.tree, mats.tree, tMats, null, cx, cz);
        }

        const towMats = toMatrices(buf.towers);
        if (towMats.length > 0) {
            const towers = this.assets.createInstancedMesh(geos.tower, mats.building, towMats, buf.towerColors, cx, cz);
            if (result.buildings) {
                const g = new THREE.Group();
                g.add(result.buildings);
                g.add(towers);
                // Reset group position as createInstancedMesh sets it for children already?
                // Actually createInstancedMesh sets position on the Mesh.
                // If we group them, the group is at 0,0,0 and children are at cx,0,cz.
                // Wait, createInstancedMesh sets mesh.position to cx,0,cz.
                // If we add to group, group is at 0,0,0.
                // We want group at cx,0,cz? No, then children double offset.
                // Let's set group to 0,0,0.
                g.position.set(0,0,0); 
                result.buildings = g;
            } else {
                result.buildings = towers;
            }
        }

        return result;
    }
}