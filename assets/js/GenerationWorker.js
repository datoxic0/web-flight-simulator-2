import { createNoise2D } from 'https://esm.sh/simplex-noise@4.0.1';
import * as THREE from 'https://esm.sh/three@0.160.0';

// Simple PRNG to sync with main thread
function Alea(seed) {
    let s0 = 0;
    let s1 = 0;
    let s2 = 0;
    let c = 1;

    const mash = (data) => {
        let n = 0xefc8249d;
        data = data.toString();
        for (let i = 0; i < data.length; i++) {
            n += data.charCodeAt(i);
            let h = 0.02519603282416938 * n;
            n = h >>> 0;
            h -= n;
            h *= n;
            n = h >>> 0;
            h -= n;
            n += h * 0x100000000; // 2^32
        }
        return (n >>> 0) * 2.3283064365386963e-10; // 2^-32
    };

    s0 = mash(' ');
    s1 = mash(' ');
    s2 = mash(' ');

    s0 -= mash(seed);
    if (s0 < 0) s0 += 1;
    s1 -= mash(seed);
    if (s1 < 0) s1 += 1;
    s2 -= mash(seed);
    if (s2 < 0) s2 += 1;

    return function() {
        const t = 2091639 * s0 + c * 2.3283064365386963e-10; // 2^-32
        s0 = s1;
        s1 = s2;
        return s2 = t - (c = t | 0);
    };
}

let noise2D = null;
let terrainNoise2D = null;

self.onmessage = (e) => {
    const { id, task, seed, worldX, worldZ, resolution } = e.data;

    if (task === 'init') {
        const rng = new Alea(seed);
        noise2D = createNoise2D(rng);
        terrainNoise2D = createNoise2D(rng); // Separate instance for terrain if needed, or same
        self.postMessage({ id, status: 'ready' });
        return;
    }

    if (task === 'generate') {
        const buffers = {
            buildings: [], buildingColors: [],
            towers: [], towerColors: [],
            trees: [],
            lights: [],
            roads: [] // Not used yet in scatter
        };

        const areaSize = resolution * 256;
        const baseCount = 25; // Density

        // We need to replicate getTerrainHeight locally or pass it?
        // Passing a function is impossible. We must replicate the logic.
        // From World.js: 
        // const noise = (this.noise2D(x * 0.0001, z * 0.0001) * 250) + ...
        // We need to use the same noise instance.
        
        const getHeight = (x, z) => {
            const dist = Math.sqrt(x*x + z*z);
            let y = 0; // Base elevation (passed? defaulting 0)
            
            if (dist < 2000) return y;
            
            // Use the noise instance initialized with same seed
            const n = (noise2D(x * 0.0001, z * 0.0001) * 250) + 
                      (noise2D(x * 0.0005, z * 0.0005) * 50) +
                      (noise2D(x * 0.002, z * 0.002) * 10);
            
            const blend = Math.min(1, (dist - 2000) / 2000);
            return y + (Math.abs(n) * blend);
        };

        for (let i = 0; i < baseCount; i++) {
            const jx = (Math.random() - 0.5) * areaSize;
            const jz = (Math.random() - 0.5) * areaSize;
            const wx = worldX + jx;
            const wz = worldZ + jz;

            // Replicate Biome logic roughly
            const n = noise2D(wx * 0.0002, wz * 0.0002);
            let biome = 0;
            if (n > 0.3) biome = 2; // Urban
            else if (n < -0.2) biome = 3; // Forest

            // Runway exclusion
            if (Math.abs(wx) < 1500 && Math.abs(wz) < 5000) continue;

            const elev = getHeight(wx, wz);
            if (elev < 2) continue; // Water check approx

            const detailNoise = noise2D(wx * 0.005, wz * 0.005);

            const matrix = new THREE.Matrix4();
            const position = new THREE.Vector3(jx, elev, jz); // Local to chunk
            const rotation = new THREE.Euler();
            const scale = new THREE.Vector3();
            const quaternion = new THREE.Quaternion();

            if (biome === 2) { // Urban
                if (detailNoise > 0.1) {
                    const w = 20 + Math.random() * 15;
                    let h = 15 + (detailNoise + 0.5) * 40;
                    const isDowntown = (detailNoise > 0.6);

                    if (isDowntown && Math.random() > 0.7) {
                        h *= 3.0;
                        scale.set(w * 0.8, h, w * 0.8);
                        rotation.set(0, Math.random() * Math.PI, 0);
                        quaternion.setFromEuler(rotation);
                        matrix.compose(position, quaternion, scale);
                        
                        const arr = matrix.toArray();
                        buffers.towers.push(...arr);
                        
                        const c = 0.2 + Math.random() * 0.2;
                        buffers.towerColors.push(c, c + 0.1, c + 0.2);
                    } else {
                        scale.set(w, h, w);
                        rotation.set(0, Math.random() * Math.PI * 0.5, 0);
                        quaternion.setFromEuler(rotation);
                        matrix.compose(position, quaternion, scale);
                        
                        const arr = matrix.toArray();
                        buffers.buildings.push(...arr);
                        
                        const shade = 0.4 + Math.random() * 0.4;
                        buffers.buildingColors.push(shade, shade, shade);
                    }
                }
            } else if (biome === 3) { // Forest
                if (detailNoise > 0.0) {
                    const s = 6.0 + Math.random() * 8;
                    scale.set(s, s + Math.random()*4, s);
                    rotation.set(0, Math.random() * Math.PI * 2, 0);
                    quaternion.setFromEuler(rotation);
                    matrix.compose(position, quaternion, scale);
                    
                    buffers.trees.push(...matrix.toArray());
                }
            }
        }

        self.postMessage({ id, buffers }, [
            // Transferables if typed arrays
        ]);
    }
};


