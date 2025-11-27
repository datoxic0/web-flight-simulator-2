import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';

export class StaticDisplay {
    constructor(group, world) {
        this.group = group;
        this.world = world;
        this.gltfLoader = new GLTFLoader();
        this.objLoader = new OBJLoader();
        this.init();
    }

    async init() {
        const y = this.world.getTerrainHeight(0, 0);
        
        const models = [
            { file: '/2010_bmw_z4_gt3.glb', scale: 4.5, rot: {y: Math.PI}, name: "BMW" },
            { file: '/bell_boeing_v-22_osprey.glb', scale: 17.5, rot: {y: Math.PI}, name: "Osprey" },
            { file: '/11805_airplane_v2_L2.obj', scale: 20.0, rot: {x: -Math.PI/2, y: -Math.PI/2}, name: "Jet" },
            { file: '/a380 (6).obj', scale: 70.0, rot: {y: Math.PI}, name: "A380" },
            { file: '/star wars x-wing.obj', scale: 12.0, rot: {y: Math.PI}, name: "X-Wing" },
            { file: '/12217_rocket_v1_l1 (2).obj', scale: 40.0, rot: {x: -Math.PI/2}, name: "Atlas V" },
            { file: '/Air_Balloon (6).obj', scale: 25.0, rot: {}, name: "Balloon" },
            { file: '/part1 (7).obj', scale: 15.0, rot: {x: -Math.PI/2, y: Math.PI}, name: "Scout" },
            { file: '/Intergalactic_Spaceship-(Wavefront) (1).obj', scale: 100.0, rot: {x: -Math.PI/2, y: Math.PI}, name: "Intergalactic" },
            { file: '/Intergalactic_Spaceships_Version_2.glb', scale: 150.0, rot: {y: Math.PI}, name: "Mothership" },
            { file: '/airport_hangar.glb', scale: 5.0, rot: {y: Math.PI/2}, name: "Hangar" }
        ];

        let currentX = 150; 
        const spacing = 5.0;

        for (const item of models) {
            try {
                const object = await this.loadAsset(item.file);
                
                const box = new THREE.Box3().setFromObject(object);
                const size = new THREE.Vector3();
                box.getSize(size);
                
                const maxDim = Math.max(size.x, size.y, size.z);
                const scaleFactor = (item.scale || 10.0) / maxDim;
                
                object.scale.setScalar(scaleFactor);
                
                if (item.rot) {
                    if (item.rot.x) object.rotation.x = item.rot.x;
                    if (item.rot.y) object.rotation.y = item.rot.y;
                    if (item.rot.z) object.rotation.z = item.rot.z;
                }
                
                object.updateMatrixWorld(true);
                const finalBox = new THREE.Box3().setFromObject(object);
                const finalSize = new THREE.Vector3();
                finalBox.getSize(finalSize);
                
                const zeroBox = new THREE.Box3().setFromObject(object);
                const yOffset = -zeroBox.min.y;
                
                object.position.set(currentX + finalSize.x / 2, y + yOffset, 200); 
                
                object.traverse(c => {
                    if(c.isMesh) {
                        c.castShadow = true;
                        c.receiveShadow = true;
                        if(c.material) {
                            c.material.envMapIntensity = 1.0;
                            c.material.needsUpdate = true;
                        }
                    }
                });

                this.group.add(object);
                currentX += finalSize.x + spacing;
                
            } catch(e) {
                console.warn(`Failed to load ${item.name}`, e);
            }
        }
    }

    loadAsset(url) {
        return new Promise((resolve, reject) => {
            const ext = url.split('.').pop().toLowerCase();
            if (ext === 'glb' || ext === 'gltf') {
                this.gltfLoader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
            } else {
                this.objLoader.load(url, (obj) => resolve(obj), undefined, reject);
            }
        });
    }
}


