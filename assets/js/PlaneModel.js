import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { getMaterials } from './aircraft/Materials.js';

// Import Builders
import { buildF22, buildF16 } from './aircraft/Fighters.js';
import { buildWarbird } from './aircraft/Warbird.js';
import { buildB747, buildConcorde } from './aircraft/Heavy.js';
import { buildAirliner } from './aircraft/Airliner.js';
import { buildRooivalk, buildApache } from './aircraft/Rotary.js';
import { buildA10, buildU2 } from './aircraft/Special.js';
import { buildRecon } from './aircraft/Recon.js';
import { buildTrainer } from './aircraft/Trainer.js';
import { buildBizJet } from './aircraft/BizJet.js';
import { buildBomber } from './aircraft/Bomber.js';
import { buildCar, buildBoat, buildSub } from './aircraft/Vehicles.js';
import { buildX15, buildSaucer } from './aircraft/SpaceVehicles.js';
import { createGear } from './aircraft/Gear.js';

// Global cache for loaded model assets to prevent re-fetching/re-parsing
const _modelCache = new Map();

// Helper for external models (OBJ & GLB)
function buildImported(group, mats, url, scaleOverride = null, rotationFix = {x:0, y:0, z:0}) {
    const extension = url.split('.').pop().toLowerCase();
    
    const setupObject = (original) => {
        const obj = original.clone(); 
        
        const box = new THREE.Box3().setFromObject(obj);
        const size = new THREE.Vector3();
        box.getSize(size);
        
        const targetSize = scaleOverride || 18.0;
        const maxDim = Math.max(size.x, size.y, size.z);
        
        if (maxDim > 0) {
            const scale = targetSize / maxDim;
            obj.scale.setScalar(scale);
            
            const center = new THREE.Vector3();
            box.getCenter(center);
            const bottomY = box.min.y;
            
            obj.position.x -= center.x * scale;
            obj.position.y -= bottomY * scale; 
            obj.position.z -= center.z * scale;
        }

        obj.traverse(c => {
            if (c.isMesh) {
                c.castShadow = true;
                c.receiveShadow = true;
                if (!c.material.map && c.material.name !== 'glass') {
                     c.material = mats.body;
                }
            }
        });
        
        if (rotationFix) {
            obj.rotation.set(rotationFix.x || 0, rotationFix.y || 0, rotationFix.z || 0);
        }
        
        group.add(obj);
    };

    const onLoad = (data) => {
        const object = (extension === 'glb' || extension === 'gltf') ? data.scene : data;
        _modelCache.set(url, object);
        setupObject(object);
    };

    const onError = (err) => {
        console.error("Model Load Failed:", url, err);
        const geo = new THREE.ConeGeometry(1, 4, 8);
        geo.rotateX(Math.PI/2);
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color:0xff0000}));
        group.add(m);
    };

    if (_modelCache.has(url)) {
        setupObject(_modelCache.get(url));
    } else {
        if (extension === 'glb' || extension === 'gltf') {
            const loader = new GLTFLoader();
            loader.load(url, onLoad, undefined, onError);
        } else {
            const loader = new OBJLoader();
            loader.load(url, onLoad, undefined, onError);
        }
    }
}

/**
 * Generates different aircraft models based on typeId.
 */
export function createPlaneModel(typeId) {
    const mesh = new THREE.Group();
    const mats = getMaterials();
    
    let parts = {};
    
    try {
        switch (typeId) {
            // --- NEW IMPORTS ---
            case 'xwing':
            case 'custom_1':
                // Flipped 180 to align nose with -Z (Forward)
                buildImported(mesh, mats, '/star wars x-wing.obj', 12.0, {y: Math.PI}); 
                parts = { cockpitViewPosition: new THREE.Vector3(0, 1.0, -2.0) };
                break;
                
            case 'essex':
            case 'custom_2':
                buildImported(mesh, mats, '/essex_scb-125_generic.obj', 250.0); 
                parts = { cockpitViewPosition: new THREE.Vector3(0, 30, 0) };
                break;
                
            case 'mothership':
            case 'custom_3':
                buildImported(mesh, mats, '/Intergalactic_Spaceships_Version_2.glb', 200.0, {y: Math.PI});
                parts = { cockpitViewPosition: new THREE.Vector3(0, 20, -50) };
                break;

            case 'imported': 
                // "Jet with open door" 
                buildImported(mesh, mats, '/11805_airplane_v2_L2.obj', 20.0, {x:-Math.PI/2, y:-Math.PI/2, z:0}); 
                parts = {
                    gearGroup: createGear(mats.dark, 2.0, -2.5, -5, 3), 
                    cockpitViewPosition: new THREE.Vector3(0, 1.5, -3.0)
                };
                break;
            
            case 'rocket': 
            case 'custom_5':
                // "Standing with head... flip". Rotate -90 X to point -Z (Forward flight).
                buildImported(mesh, mats, '/12217_rocket_v1_l1 (2).obj', 40.0, {x: -Math.PI/2, y: 0, z: 0}); 
                parts = { cockpitViewPosition: new THREE.Vector3(0, 2, -5) };
                break;
                
            case 'a380_real': 
            case 'custom_6': 
                buildImported(mesh, mats, '/a380 (6).obj', 70.0, {x: 0, y: 0, z: 0}); 
                parts = { cockpitViewPosition: new THREE.Vector3(0, 4, -25) };
                break;

            case 'balloon':
            case 'custom_8':
                // "Lying down with belly... lift 180". 
                // Standard OBJ is Y-up. Previous X:-PI/2 put Y to Z (horizontal). 
                // Resetting to X:0 keeps it upright.
                buildImported(mesh, mats, '/Air_Balloon (6).obj', 25.0, {x: 0, y: 0, z: 0}); 
                parts = { cockpitViewPosition: new THREE.Vector3(0, -2, 0) };
                break;
            
            case 'intergalactic':
            case 'custom_7':
                // "Facing upwards... lean forward".
                buildImported(mesh, mats, '/Intergalactic_Spaceship-(Wavefront) (1).obj', 100.0, {x: -Math.PI/2, y: Math.PI, z: 0});
                parts = { cockpitViewPosition: new THREE.Vector3(0, 10, -20) };
                break;
                
            case 'scout':
            case 'custom_4':
            case 'custom_9':
                // "Turn 90 degrees to the right".
                // Previous: x: -90, y: -90.
                // Right turn = Clockwise (-90). Total Y = -180 (Math.PI).
                buildImported(mesh, mats, '/part1 (7).obj', 15.0, {x: -Math.PI/2, y: Math.PI, z: 0}); 
                parts = { cockpitViewPosition: new THREE.Vector3(0, 2, -4) };
                break;

            // Standard Models
            case 'f16': parts = buildF16(mesh, mats); break;
            case 'f22': parts = buildF22(mesh, mats); break;
            case 'f14': case 'su27': parts = buildF22(mesh, mats); break;
            case 'a10': parts = buildA10(mesh, mats); break;
            case 'b2': parts = buildBomber(mesh, mats); break;
            case 'sr71': parts = buildRecon(mesh, mats); break;
            case 'u2': parts = buildU2(mesh, mats); break;
            case 'b747': parts = buildB747(mesh, mats); break;
            case 'a380': parts = buildB747(mesh, mats); mesh.scale.setScalar(1.1); break;
            case 'concorde': parts = buildConcorde(mesh, mats); break;
            case 'b737': case 'a320': parts = buildAirliner(mesh, mats); break;
            case 'b777': parts = buildAirliner(mesh, mats); mesh.scale.setScalar(1.4); break;
            case 'rooivalk': parts = buildRooivalk(mesh, mats); break;
            case 'apache': parts = buildApache(mesh, mats); break;
            case 'trainer': parts = buildTrainer(mesh, mats); break;
            case 'mustang': parts = buildWarbird(mesh, mats); break;
            case 'gulfstream': parts = buildBizJet(mesh, mats); break;
            case 'superc': parts = buildCar(mesh, mats, false); break;
            case 'f1car': parts = buildCar(mesh, mats, true); break;
            case 'speedboat': parts = buildBoat(mesh, mats); break;
            case 'submarine': parts = buildSub(mesh, mats); break;

            // NEW MODELS
            case 'bmw_gt3':
                buildImported(mesh, mats, '/2010_bmw_z4_gt3.glb', 4.5, {x:0, y:Math.PI, z:0}); 
                parts = { cockpitViewPosition: new THREE.Vector3(0, 1.1, -0.5) };
                break;
            
            case 'osprey':
                buildImported(mesh, mats, '/bell_boeing_v-22_osprey.glb', 17.5, {x:0, y:Math.PI, z:0}); 
                parts = { cockpitViewPosition: new THREE.Vector3(0, 1.5, -6.0) };
                break;

            case 'x15': 
                parts = buildX15(mesh, mats); 
                // User: "Standing with head... flip"
                mesh.rotation.x = Math.PI; 
                break;
                
            case 'saucer': 
                parts = buildSaucer(mesh, mats); 
                // User: "Same as Alien Scout" (Upside down?)
                mesh.rotation.x = Math.PI;
                break;

            default: parts = buildF22(mesh, mats); break;
        }
    } catch (e) {
        console.error(`Error building aircraft ${typeId}:`, e);
        parts = buildF22(mesh, mats);
    }

    mesh.traverse(c => {
        if(c.isMesh) {
            c.castShadow = true;
            c.receiveShadow = true;
        }
    });

    return {
        mesh,
        gearGroup: parts.gearGroup,
        afterburners: parts.afterburners,
        propeller: parts.propeller,
        cockpitViewPosition: parts.cockpitViewPosition || new THREE.Vector3(0, 2, -5)
    };
}