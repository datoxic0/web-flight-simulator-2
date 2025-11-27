import * as THREE from 'three';
import { createGear } from './Gear.js';

export function buildRecon(mesh, mats) {
    // SR-71 Blackbird
    const mat = mats.stealth; // Black
    
    // Central Fuselage (Needle)
    const bodyGeo = new THREE.CylinderGeometry(0.8, 1.2, 30, 16);
    const fuselage = new THREE.Mesh(bodyGeo, mat);
    fuselage.rotation.x = -Math.PI/2;
    
    // Chines (Side Extensions)
    const chineGeo = new THREE.BoxGeometry(4, 0.1, 24);
    const chine = new THREE.Mesh(chineGeo, mat);
    chine.position.z = -2;
    
    // Massive Engines (Nacelles) on wings
    const nacelleGeo = new THREE.CylinderGeometry(1.5, 1.5, 12, 16);
    const nacL = new THREE.Mesh(nacelleGeo, mat);
    nacL.rotation.x = -Math.PI/2;
    nacL.position.set(5, 0, 4);
    
    const nacR = nacL.clone();
    nacR.position.set(-5, 0, 4);
    
    // Spikes (Inlet Cones)
    const spikeGeo = new THREE.ConeGeometry(1.2, 4, 16);
    const spikeL = new THREE.Mesh(spikeGeo, mats.dark);
    spikeL.rotation.x = Math.PI/2;
    spikeL.position.set(0, 7, 0); // Relative to nacelle
    nacL.add(spikeL);
    const spikeR = spikeL.clone();
    nacR.add(spikeR);
    
    // Vertical Stabs (Inward canted on Nacelles)
    const tailGeo = new THREE.BoxGeometry(0.2, 3, 2);
    const tailL = new THREE.Mesh(tailGeo, mat);
    tailL.position.set(0, 1.5, 4);
    tailL.rotation.z = -0.2;
    nacL.add(tailL);
    
    const tailR = tailL.clone();
    tailR.rotation.z = 0.2;
    nacR.add(tailR);
    
    // Cockpit
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3, 8), mats.glass);
    canopy.rotation.x = Math.PI/2;
    canopy.position.set(0, 0.8, -10);
    
    // Afterburners (Shock Diamonds)
    const abGeo = new THREE.CylinderGeometry(1.2, 0.5, 4, 8, 1, true);
    const abMat = new THREE.MeshBasicMaterial({ color: 0xff00ff, transparent: true, opacity: 0, side: THREE.DoubleSide });
    const abL = new THREE.Mesh(abGeo, abMat);
    abL.rotation.x = -Math.PI/2;
    abL.position.set(5, 0, 12);
    
    const abR = abL.clone();
    abR.position.set(-5, 0, 12);
    
    const gear = createGear(mats.dark, 2.5, -2.5, -8, 2);
    
    mesh.add(fuselage, chine, nacL, nacR, canopy, abL, abR, gear);
    
    return {
        gearGroup: gear,
        afterburners: [abL, abR],
        cockpitViewPosition: new THREE.Vector3(0, 0.8, -10.0)
    };
}