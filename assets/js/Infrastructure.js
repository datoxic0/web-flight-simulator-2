import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class Infrastructure {
    constructor(group, world) {
        this.group = group;
        this.world = world;
        this.loader = new GLTFLoader();
        this.init();
    }

    init() {
        const y = this.world.getTerrainHeight(0, 0);
        this.createProcedural(y);
        this.loadModel();
    }

    createProcedural(yOffset) {
        const y = yOffset + 0.1;
        const width = 60;
        const length = 3500;
        
        // Apron
        const apronGeo = new THREE.PlaneGeometry(300, 2000);
        apronGeo.rotateX(-Math.PI/2);
        const apronMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.9 });
        const apron = new THREE.Mesh(apronGeo, apronMat);
        apron.position.set(180, y - 0.05, 0); 
        apron.receiveShadow = true;
        this.group.add(apron);

        // Connectors
        const connGeo = new THREE.PlaneGeometry(100, 30);
        connGeo.rotateX(-Math.PI/2);
        for(let z=-1500; z<=1500; z+=500) {
            const conn = new THREE.Mesh(connGeo, apronMat);
            conn.position.set(60, y - 0.04, z);
            this.group.add(conn);
        }

        // Runway
        const geo = new THREE.PlaneGeometry(width, length);
        geo.rotateX(-Math.PI/2);
        const mat = new THREE.MeshStandardMaterial({ 
            color: 0x151515, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1 
        });
        const runway = new THREE.Mesh(geo, mat);
        runway.position.set(0, y, 0);
        runway.receiveShadow = true;

        this.addLights(runway, width, length);
        this.group.add(runway);
        
        this.createBuildings(y);
    }

    createBuildings(y) {
        const matBuilding = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.4, metalness: 0.3 });
        const matGlass = new THREE.MeshStandardMaterial({ color: 0x224466, roughness: 0.1, metalness: 0.9 });
        
        const termGeo = new THREE.BoxGeometry(80, 25, 600);
        const term = new THREE.Mesh(termGeo, matBuilding);
        term.position.set(250, y + 12.5, 0);
        term.castShadow = true;
        term.receiveShadow = true;
        this.group.add(term);
        
        const winGeo = new THREE.BoxGeometry(82, 15, 580);
        const win = new THREE.Mesh(winGeo, matGlass);
        win.position.set(250, y + 15, 0);
        this.group.add(win);
        
        const towerStem = new THREE.Mesh(new THREE.CylinderGeometry(6, 10, 70, 8), matBuilding);
        towerStem.position.set(250, y + 35, -400);
        towerStem.castShadow = true;
        this.group.add(towerStem);
        
        const towerCab = new THREE.Mesh(new THREE.CylinderGeometry(15, 12, 10, 16), matGlass);
        towerCab.position.set(250, y + 75, -400);
        this.group.add(towerCab);
        
        const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(16, 5, 16), matBuilding);
        towerRoof.position.set(250, y + 82.5, -400);
        this.group.add(towerRoof);
        
        const hangGeo = new THREE.CylinderGeometry(30, 30, 80, 16, 1, false, 0, Math.PI);
        hangGeo.rotateZ(Math.PI/2);
        for(let z = 400; z < 800; z+= 100) {
            const hang = new THREE.Mesh(hangGeo, matBuilding);
            hang.position.set(250, y, z);
            hang.castShadow = true;
            this.group.add(hang);
        }
    }

    loadModel() {
        const urlBig = '/iap-scene.gltf';
        const urlFolder = '/airport_final_big_scene/scene.gltf'; 
        
        const load = (url, scale = 1.0) => {
            this.loader.load(url, (gltf) => {
                const model = gltf.scene;
                model.scale.setScalar(scale); 
                
                const y = this.world.getTerrainHeight(0, 0);
                model.position.set(0, y - 0.5, 0);
                model.rotation.y = Math.PI; 

                model.traverse(child => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                        if (child.material) {
                            child.material.envMapIntensity = 1.0;
                            if (!child.material.map) {
                                child.material.roughness = 0.7;
                                child.material.metalness = 0.3;
                            }
                            if (child.name.toLowerCase().includes("glass")) {
                                child.material.transparent = true;
                                child.material.opacity = 0.3;
                                child.material.roughness = 0;
                            }
                        }
                    }
                });
                this.group.add(model);
            }, undefined, (error) => {
                if (url === urlBig) load(urlFolder, 20.0); 
            });
        };
        load(urlBig, 1.0); 
    }

    addLights(parent, width, length) {
        const lightGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
        const lightMat = new THREE.MeshBasicMaterial({color: 0xffff00}); 
        const approachLen = 800;
        for(let z = -length/2 - approachLen; z < -length/2; z += 50) {
             const l = new THREE.Mesh(lightGeo, lightMat);
             l.position.set(0, 0.5, z);
             parent.add(l);
        }

        const edgeGeo = new THREE.BoxGeometry(0.5, 0.5, length);
        const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffffff }); 
        const leftEdge = new THREE.Mesh(edgeGeo, edgeMat);
        leftEdge.position.set(-width/2 - 1, 0.2, 0);
        parent.add(leftEdge);
        const rightEdge = new THREE.Mesh(edgeGeo, edgeMat);
        rightEdge.position.set(width/2 + 1, 0.2, 0);
        parent.add(rightEdge);

        const dashGeo = new THREE.PlaneGeometry(2, 50);
        dashGeo.rotateX(-Math.PI/2);
        const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        for(let z = -length/2 + 50; z < length/2 - 50; z+=100) {
            const dash = new THREE.Mesh(dashGeo, dashMat);
            dash.position.set(0, 0.05, z);
            parent.add(dash);
        }
    }
}

