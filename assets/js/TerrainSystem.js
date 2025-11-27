import * as THREE from 'three';
import { SemanticLoader } from './SemanticLoader.js';

export class TerrainSystem {
    constructor(scene, coords, heightProvider) {
        this.scene = scene;
        this.coords = coords;
        this.heightProvider = heightProvider; // Function

        this.chunks = new Map(); // "zoom,x,y" -> Mesh
        this.buildings = new Map();
        this.vegetation = new Map();
        this.roads = new Map(); // New map for road layers

        this.tileProvider = 'sat'; 
        this.textureLoader = new THREE.TextureLoader();
        this.textureLoader.crossOrigin = 'anonymous';

        this.detailTexture = this.textureLoader.load('/ground_texture.png');
        this.detailTexture.wrapS = THREE.RepeatWrapping;
        this.detailTexture.wrapT = THREE.RepeatWrapping;

        this.textureLoader.wrapS = THREE.RepeatWrapping;
        this.textureLoader.wrapT = THREE.RepeatWrapping;

        this.semanticLoader = new SemanticLoader(scene, coords);
        this.lastUpdate = 0;
        this.updateInterval = 2000; // Throttle to 2s to prevent API flooding
    }

    disposeObject(obj, disposeResources = true) {
        if (!obj) return;
        if (obj.parent) obj.parent.remove(obj);
        
        if (!disposeResources) return;

        const _dispose = (o) => {
            if (o.geometry) o.geometry.dispose();
            if (o.material) {
                if (Array.isArray(o.material)) {
                    o.material.forEach(m => m.dispose());
                } else {
                    if (o.material.map) o.material.map.dispose();
                    o.material.dispose();
                }
            }
        };

        if (obj.isGroup) {
            obj.traverse(_dispose);
        } else {
            _dispose(obj);
        }
    }

    setLayerMode(mode) {
        if (this.tileProvider === mode) return;
        this.tileProvider = mode;
        this.cleanupAll();
    }

    update(playerPos) {
        // Optimization: Throttle chunk updates
        const now = Date.now();
        if (now - this.lastUpdate < this.updateInterval) return;
        this.lastUpdate = now;

        const centerTile = this.coords.worldToTile(playerPos.x, playerPos.z);
        const radius = 2; // Reduced from 3 to 2 to save memory/CPU
        const activeKeys = new Set();

        for (let x = -radius; x <= radius; x++) {
            for (let y = -radius; y <= radius; y++) {
                const tx = centerTile.x + x;
                const ty = centerTile.y + y;
                const key = `${this.coords.ZOOM},${tx},${ty}`;
                activeKeys.add(key);

                if (!this.chunks.has(key)) {
                    this.createChunk(tx, ty, key);
                }
            }
        }

        this.garbageCollect(this.chunks, activeKeys, true);
        this.garbageCollect(this.buildings, activeKeys, false);
        this.garbageCollect(this.vegetation, activeKeys, false);
        this.garbageCollect(this.roads, activeKeys, false);
        // We will store water in a new map or just merge it into buildings/props group for now?
        // Let's make a map for it to handle it cleanly.
        if (!this.water) this.water = new Map();
        this.garbageCollect(this.water, activeKeys, false);
    }

    getTileUrl(x, y, z) {
        if (this.tileProvider === 'map') {
            return `https://a.basemaps.cartocdn.com/dark_all/${z}/${x}/${y}.png`;
        }
        return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
    }

    createChunk(tx, ty, key) {
        const tilePixelX = tx * 256;
        const tilePixelY = ty * 256;
        const relPxX = (tilePixelX + 128) - this.coords.worldOffsetX;
        const relPxY = (tilePixelY + 128) - this.coords.worldOffsetZ;

        const worldX = relPxX * this.coords.resolution;
        const worldZ = relPxY * this.coords.resolution;
        const size = this.coords.resolution * 256;

        // Ground Mesh
        const geo = new THREE.PlaneGeometry(size, size, 96, 96); 
        const pos = geo.attributes.position;
        
        // We'll defer height setting until texture load to support water flattening
        
        const url = this.getTileUrl(tx, ty, this.coords.ZOOM);
        const tex = this.textureLoader.load(url, (texture) => {
            this.processChunkWithTexture(key, texture, tx, ty, worldX, worldZ, size, mesh, geo);
        });
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;

        const mat = new THREE.MeshStandardMaterial({ 
            map: tex, 
            roughness: 0.9, 
            metalness: 0.1 
        });
        this.applyMaterialHacks(mat);

        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(worldX, 0, worldZ);
        mesh.receiveShadow = true;
        mesh.userData.key = key;

        this.scene.add(mesh);
        this.chunks.set(key, mesh);
    }
    
    processChunkWithTexture(key, texture, tx, ty, worldX, worldZ, size, mesh, geo) {
        if (!this.chunks.has(key)) return;
        
        // 1. Analyze Texture
        const image = texture.image;
        const analysis = this.analyzeBiome(image, size);
        
        // 2. Apply Heights with Water Flattening
        // We need to iterate geometry vertices again now that we have analysis data
        const pos = geo.attributes.position;
        const uv = geo.attributes.uv;
        
        for (let i = 0; i < pos.count; i++) {
            const wx = worldX + pos.getX(i);
            const wz = worldZ - pos.getY(i); // Mesh is rotated -PI/2, local Y is world Z (negative)
            
            // Raw Height
            let h = this.heightProvider(wx, wz);
            
            // Check for water in texture (Blue pixels)
            // We map UV to texture analysis grid
            if (analysis) {
                const u = uv.getX(i);
                const v = uv.getY(i);
                const biome = analysis.getBiomeByUV(u, v);
                
                // If biome is water (1), flatten terrain to sea level
                if (biome === 1) {
                    // Smooth transition to 0? 
                    // For now, hard clamp to allow islands to emerge
                    if (h < 10) h = 0; 
                }
            }
            pos.setZ(i, h);
        }
        geo.computeVertexNormals();
        geo.attributes.position.needsUpdate = true;

        // 3. OSM Processing
        const halfSize = size / 2;
        const minX = worldX - halfSize;
        const maxX = worldX + halfSize;
        const minZ = worldZ - halfSize;
        const maxZ = worldZ + halfSize;

        const nw = this.coords.worldPositionToLatLon(minX, minZ);
        const se = this.coords.worldPositionToLatLon(maxX, maxZ);
        
        const bounds = {
            minLat: se.lat, 
            minLon: nw.lon,
            maxLat: nw.lat,
            maxLon: se.lon
        };

        if (analysis && analysis.roughnessMap) {
             const rMap = new THREE.CanvasTexture(analysis.roughnessMap);
             const mMap = new THREE.CanvasTexture(analysis.metalnessMap);
             if (mesh.material) {
                 mesh.material.roughnessMap = rMap;
                 mesh.material.metalnessMap = mMap;
                 mesh.material.needsUpdate = true;
             }
        }

        this.semanticLoader.loadFeatures(tx, ty, worldX, worldZ, this.heightProvider, analysis ? analysis.getBiome : null, bounds).then(res => {
            if(!res) return;
            // If chunk was unloaded while loading
            if(!this.chunks.has(key)) { 
                if(res.buildings) this.disposeObject(res.buildings, false);
                if(res.vegetation) this.disposeObject(res.vegetation, false);
                if(res.roads) this.disposeObject(res.roads, false);
                return; 
            }

            if(res.buildings) {
                this.scene.add(res.buildings);
                this.buildings.set(key, res.buildings);
                if (res.props) res.buildings.add(res.props); // Attach props to buildings
            } else if (res.props) {
                const g = new THREE.Group();
                g.add(res.props);
                this.scene.add(g);
                this.buildings.set(key, g);
            }

            if(res.vegetation) {
                this.scene.add(res.vegetation);
                this.vegetation.set(key, res.vegetation);
            }
            if(res.roads) {
                this.scene.add(res.roads);
                this.roads.set(key, res.roads);
            }
            if(res.water) {
                this.scene.add(res.water);
                this.water.set(key, res.water);
            }
        });
    }
    
    processChunkData(key, image, tx, ty, worldX, worldZ, size, mesh) {
         // Deprecated by processChunkWithTexture, kept for signature compatibility if needed
    }

    analyzeBiome(image, size) {
        if (!image) return null;
        try {
            const dim = 64; // Optimization
            const canvas = document.createElement('canvas');
            canvas.width = dim; canvas.height = dim;
            const ctx = canvas.getContext('2d', {willReadFrequently: true});
            ctx.drawImage(image, 0, 0, dim, dim);
            const data = ctx.getImageData(0, 0, dim, dim).data;
            
            const grid = new Uint8Array(dim * dim);
            
            const rCanvas = document.createElement('canvas'); rCanvas.width = dim; rCanvas.height = dim;
            const mCanvas = document.createElement('canvas'); mCanvas.width = dim; mCanvas.height = dim;
            const rCtx = rCanvas.getContext('2d');
            const mCtx = mCanvas.getContext('2d');
            const rImg = rCtx.createImageData(dim, dim);
            const mImg = mCtx.createImageData(dim, dim);

            for(let i=0; i<dim*dim; i++) {
                const r = data[i*4];
                const g = data[i*4+1];
                const b = data[i*4+2];
                
                const max = Math.max(r, g, b);
                const min = Math.min(r, g, b);
                const saturation = (max === 0) ? 0 : ((max - min) / max);
                const brightness = max;

                let type = 0; // Barren
                
                // Water Detection: Blue dominance or dark turquoise
                if ((b > r + 10 && b > g + 10) || (b > 100 && g > 100 && r < 80)) {
                    type = 1; 
                    rImg.data[i*4] = 10; mImg.data[i*4] = 200;
                }
                // Forest/Greenery
                else if (g > r + 10 && g > b + 10 && saturation > 0.1) {
                    type = 3; 
                    rImg.data[i*4] = 240; mImg.data[i*4] = 0;
                }
                // Urban/Roads (Grey/White)
                else if (saturation < 0.1 && brightness > 60) {
                    type = 2; 
                    rImg.data[i*4] = 100; mImg.data[i*4] = 30;
                }
                else {
                    rImg.data[i*4] = 255; mImg.data[i*4] = 0;
                }
                
                grid[i] = type;
                rImg.data[i*4+3] = 255; mImg.data[i*4+3] = 255;
            }
            
            rCtx.putImageData(rImg, 0, 0);
            mCtx.putImageData(mImg, 0, 0);

            const getBiomeInternal = (u, v) => {
                const px = Math.floor(Math.max(0, Math.min(dim-1, u * dim)));
                const py = Math.floor(Math.max(0, Math.min(dim-1, (1-v) * dim))); // V is inverted relative to image Y
                return grid[py * dim + px];
            };

            return {
                roughnessMap: rCanvas,
                metalnessMap: mCanvas,
                getBiomeByUV: getBiomeInternal,
                getBiome: (x, z) => {
                    const u = (x + size/2) / size;
                    const v = 1.0 - ((z + size/2) / size); 
                    return getBiomeInternal(u, v);
                }
            };
        } catch (e) {
            return null;
        }
    }

    applyMaterialHacks(mat) {
        mat.onBeforeCompile = (shader) => {
            shader.uniforms.detailMap = { value: this.detailTexture };
            shader.uniforms.detailRepeat = { value: 60.0 }; 
            
            shader.fragmentShader = 'uniform sampler2D detailMap;\nuniform float detailRepeat;\n' + shader.fragmentShader;
            
            shader.fragmentShader = shader.fragmentShader.replace(
                '#include <map_fragment>',
                `#include <map_fragment>
                vec4 detailColor = texture2D(detailMap, vMapUv * detailRepeat);
                // Blend detail map softly, but preserve water tint if needed
                // Only blend detail if alpha of detail is high or just multiply
                diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * detailColor.rgb * 1.2, 0.4);`
            );
        };
    }

    garbageCollect(map, activeKeys, disposeResources = true) {
        for (const [key, obj] of map) {
            if (!activeKeys.has(key)) {
                this.scene.remove(obj);
                this.disposeObject(obj, disposeResources);
                map.delete(key);
            }
        }
    }

    cleanupAll() {
        this.garbageCollect(this.chunks, new Set(), true);
        this.garbageCollect(this.buildings, new Set(), false);
        this.garbageCollect(this.vegetation, new Set(), false);
        this.garbageCollect(this.roads, new Set(), false);
        if(this.water) this.garbageCollect(this.water, new Set(), false);
    }

    shiftOrigin(dx, dz) {
        const shift = (map) => {
            for (const [key, obj] of map) {
                obj.position.x -= dx;
                obj.position.z -= dz;
            }
        };
        shift(this.chunks);
        shift(this.buildings);
        shift(this.vegetation);
        shift(this.roads);
        if(this.water) shift(this.water);
    }
}