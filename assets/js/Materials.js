import * as THREE from 'three';

export function getMaterials() {
    return {
        body: new THREE.MeshStandardMaterial({ color: 0x778899, roughness: 0.3, metalness: 0.6 }),
        stealth: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.7, metalness: 0.2 }), // RAM Coating
        glass: new THREE.MeshPhysicalMaterial({ 
            color: 0xffaa00, roughness: 0.0, metalness: 0.9, transmission: 0.4, transparent: true, opacity: 0.8, emissive: 0xffaa00, emissiveIntensity: 0.1 
        }), // Gold tinted canopy for stealth
        prop: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2, metalness: 0.8 }),
        dark: new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.9 }),
        glow: new THREE.MeshBasicMaterial({ color: 0x00ffff })
    };
}