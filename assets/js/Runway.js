import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';

export class Runway {
    constructor(scene, world) {
        this.scene = scene;
        this.world = world;
        this.group = new THREE.Group();
        this.scene.add(this.group);
        
        this.loader = new GLTFLoader();
        
        // Create base procedural runway as fallback/underlay
        this.createProcedural();
        
        // Load the Big Airport Model
        this.loadModel();
        
        // Create Holographic Displays (CSS3D)
        this.createHolograms();
    }

    createHolograms() {
        // Helper to make iframe object - BILLBOARD MODE
        const makeHolo = (url, w, h, x, y, z, heading, label) => {
            const div = document.createElement('div');
            div.className = 'holo-interface';
            div.style.width = w + 'px';
            div.style.height = h + 'px';
            // Ensure interactivity
            div.style.pointerEvents = 'auto'; 
            
            // Control Bar (UI for Interaction)
            const bar = document.createElement('div');
            bar.className = 'holo-bar';
            bar.innerHTML = `
                <div class="holo-label">${label}</div>
                <div class="holo-actions">
                    <button class="holo-btn lock-btn" title="Enable Controls">🔓 INTERACT</button>
                </div>
            `;
            div.appendChild(bar);

            // Iframe Container
            const frameContainer = document.createElement('div');
            frameContainer.className = 'holo-frame-container';
            
            // Iframe
            const iframe = document.createElement('iframe');
            iframe.style.width = '100%';
            iframe.style.height = '100%';
            iframe.style.border = '0';
            iframe.src = url;
            iframe.setAttribute('allowfullscreen', '');
            iframe.setAttribute('loading', 'eager');
            iframe.style.pointerEvents = 'none'; // Block initially to allow orbiting
            
            frameContainer.appendChild(iframe);
            div.appendChild(frameContainer);

            const obj = new CSS3DObject(div);
            obj.position.set(x, y, z);
            
            // TRANSFORM: Vertical Billboard
            obj.rotation.x = 0; // Vertical
            obj.rotation.y = heading; // Face direction
            
            // Scale: Large
            obj.scale.setScalar(1.0); 
            
            // Event Handlers
            const lockBtn = div.querySelector('.lock-btn');
            let locked = false;
            
            // Stop clicks from reaching controls underneath
            lockBtn.addEventListener('mousedown', (e) => e.stopPropagation());
            lockBtn.addEventListener('touchstart', (e) => e.stopPropagation());
            
            lockBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                locked = !locked;
                // Toggle iframe interaction
                iframe.style.pointerEvents = locked ? 'auto' : 'none';
                
                lockBtn.textContent = locked ? '🔒 LOCKED' : '🔓 INTERACT';
                lockBtn.classList.toggle('active', locked);
                div.classList.toggle('interactive', locked);
            });
            
            return obj;
        };

        const groundY = this.world.getTerrainHeight(0,0);

        // 1. SFO (International) - Large Billboard near main terminal area
        const sfoHolo = makeHolo(
            "https://sketchfab.com/models/34a84e6639274e19af7a49957cb4dad1/embed?transparent=1&dnt=1&ui_controls=1&ui_infos=0&ui_watermark=0", 
            1600, 900, 
            250, groundY + 450, -600, // Elevated position
            Math.PI, "INTL TERMINAL MAP"
        );
        // Add to GROUP so it moves with Floating Origin
        this.group.add(sfoHolo);

        // 2. Regional Terminal - Billboard near hangars
        const regHolo = makeHolo(
            "https://sketchfab.com/models/da3826186fec440faeff8f01bcc0af43/embed?transparent=1&dnt=1&ui_controls=1&ui_infos=0&ui_watermark=0",
            1200, 800,
            -400, groundY + 400, 200,
            Math.PI / 2, "REGIONAL DIAGRAM"
        );
        this.group.add(regHolo);
    }

    createProcedural() {
        const width = 60;
        const length = 3500;
        
        // --- GROUND APRON & TAXIWAYS ---
        const apronGeo = new THREE.PlaneGeometry(300, 2000);
        apronGeo.rotateX(-Math.PI/2);
        const apronMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.9 });
        const apron = new THREE.Mesh(apronGeo, apronMat);
        apron.position.set(180, 0.05, 0); // Offset to side
        apron.receiveShadow = true;
        this.group.add(apron);

        // Taxiway connectors
        const connGeo = new THREE.PlaneGeometry(100, 30);
        connGeo.rotateX(-Math.PI/2);
        for(let z=-1500; z<=1500; z+=500) {
            const conn = new THREE.Mesh(connGeo, apronMat);
            conn.position.set(60, 0.06, z);
            this.group.add(conn);
        }

        // --- RUNWAY STRIP ---
        const geo = new THREE.PlaneGeometry(width, length);
        geo.rotateX(-Math.PI/2);

        const mat = new THREE.MeshStandardMaterial({ 
            color: 0x151515, 
            roughness: 0.8,
            polygonOffset: true,
            polygonOffsetFactor: -1 
        });

        const runway = new THREE.Mesh(geo, mat);
        // Get ground height at origin
        const y = this.world.getTerrainHeight(0, 0) + 0.1;
        runway.position.set(0, y, 0);
        runway.receiveShadow = true;

        this.addLights(runway, width, length);
        this.group.add(runway);
        
        // --- PROCEDURAL BUILDINGS (Fallback if model fails) ---
        // Only create if we don't have the holograms? 
        // User wants frames as airports. We'll keep procedural as physical collision/shadow casters
        // but move them slightly so they don't clip the hologram too badly or serve as "interior" volume.
        this.createBuildings(y);
    }

    createBuildings(y) {
        const matBuilding = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.4, metalness: 0.3 });
        const matGlass = new THREE.MeshStandardMaterial({ color: 0x224466, roughness: 0.1, metalness: 0.9 });
        
        // Main Terminal
        const termGeo = new THREE.BoxGeometry(80, 25, 600);
        const term = new THREE.Mesh(termGeo, matBuilding);
        term.position.set(250, y + 12.5, 0);
        term.castShadow = true;
        term.receiveShadow = true;
        this.group.add(term);
        
        // Glass Front
        const winGeo = new THREE.BoxGeometry(82, 15, 580);
        const win = new THREE.Mesh(winGeo, matGlass);
        win.position.set(250, y + 15, 0);
        this.group.add(win);
        
        // Control Tower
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
        
        // Hangars
        const hangGeo = new THREE.CylinderGeometry(30, 30, 80, 16, 1, false, 0, Math.PI);
        hangGeo.rotateZ(Math.PI/2);
        
        for(let z = 400; z < 800; z+= 100) {
            const hang = new THREE.Mesh(hangGeo, matBuilding);
            hang.position.set(250, y, z);
            hang.castShadow = true;
            this.group.add(hang);
        }
        
        // Radar Dome
        const radBase = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 20), matBuilding);
        radBase.position.set(-200, y+10, -500);
        const radDome = new THREE.Mesh(new THREE.SphereGeometry(15, 16, 16), new THREE.MeshStandardMaterial({color:0xffffff, roughness:0.5}));
        radDome.position.set(-200, y+20, -500);
        this.group.add(radBase, radDome);
    }

    loadModel() {
        // Primary: IAP Scene (International Airport) provided by user
        const urlBig = '/iap-scene.gltf';
        const urlFolder = '/airport_final_big_scene/scene.gltf'; // Fallback
        
        // Create a loading manager to handle texture errors gracefully without crashing
        const manager = new THREE.LoadingManager();
        // manager.onError = (url) => console.warn('Texture error (ignored):', url);
        
        const loader = new GLTFLoader(manager);

        const load = (url, scale = 1.0) => {
            loader.load(url, (gltf) => {
                const model = gltf.scene;
                
                // Massive scale for the IAP scene if it's the one I think it is
                model.scale.setScalar(scale); 
                
                const y = this.world.getTerrainHeight(0, 0);
                model.position.set(0, y - 0.5, 0);
                model.rotation.y = Math.PI; // North alignment

                model.traverse(child => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                        
                        // Enhance materials
                        if (child.material) {
                            child.material.envMapIntensity = 1.0;
                            // Suppress missing texture errors visually by providing a backup color if map is null (though loader handles error logging)
                            if (!child.material.map) {
                                // If texture failed, this might be null or just missing.
                                // We can't detect load failure easily inside here as it's async inside loader.
                            } else {
                                child.material.roughness = 0.7;
                                child.material.metalness = 0.3;
                            }
                            
                            // Glass optimization
                            if (child.name.toLowerCase().includes("glass")) {
                                child.material.transparent = true;
                                child.material.opacity = 0.3;
                                child.material.roughness = 0;
                            }
                        }
                    }
                });

                this.group.add(model);
                console.log(`Airport Model Loaded: ${url}`);
                
            }, undefined, (error) => {
                // Silent warning to avoid console spam for users
                // console.warn(`Failed to load ${url}`, error);
                if (url === urlBig) load(urlFolder, 20.0); 
            });
        };

        load(urlBig, 1.0); 
    }

    addLights(parent, width, length) {
         // Approach Lights
        const lightGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
        const lightMat = new THREE.MeshBasicMaterial({color: 0xffff00}); 
        const approachLen = 800;
        for(let z = -length/2 - approachLen; z < -length/2; z += 50) {
             const l = new THREE.Mesh(lightGeo, lightMat);
             l.position.set(0, 0.5, z);
             parent.add(l);
        }

        // Edge Lights
        const edgeGeo = new THREE.BoxGeometry(0.5, 0.5, length);
        const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffffff }); 

        const leftEdge = new THREE.Mesh(edgeGeo, edgeMat);
        leftEdge.position.set(-width/2 - 1, 0.2, 0);
        parent.add(leftEdge);

        const rightEdge = new THREE.Mesh(edgeGeo, edgeMat);
        rightEdge.position.set(width/2 + 1, 0.2, 0);
        parent.add(rightEdge);

        // Centerline
        const dashGeo = new THREE.PlaneGeometry(2, 50);
        dashGeo.rotateX(-Math.PI/2);
        const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

        for(let z = -length/2 + 50; z < length/2 - 50; z+=100) {
            const dash = new THREE.Mesh(dashGeo, dashMat);
            dash.position.set(0, 0.05, z);
            parent.add(dash);
        }
    }

    shiftOrigin(offset) {
        if(this.group) {
            this.group.position.sub(offset);
        }
    }
}
