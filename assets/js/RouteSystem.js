import * as THREE from 'three';

export class RouteSystem {
    constructor(scene) {
        this.scene = scene;
        this.routeGroup = new THREE.Group();
        this.scene.add(this.routeGroup);
        this.navArrow = null;

        this.createVisuals();
    }

    createVisuals() {
        // Rings
        const count = 20;
        const geometry = new THREE.TorusGeometry(20, 1, 16, 64);
        const material = new THREE.MeshBasicMaterial({ 
            color: 0x00ffff, 
            transparent: true, 
            opacity: 0.3, 
            blending: THREE.AdditiveBlending 
        });

        for(let i=0; i<count; i++) {
            const mesh = new THREE.Mesh(geometry, material);
            this.routeGroup.add(mesh);
        }
        
        // 3D Navigation Arrow
        const arrowShape = new THREE.Shape();
        arrowShape.moveTo(0, 0);
        arrowShape.lineTo(-4, -6);
        arrowShape.lineTo(0, 8);
        arrowShape.lineTo(4, -6);
        arrowShape.lineTo(0, 0);
        
        const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, { depth: 2, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5 });
        const arrowMat = new THREE.MeshStandardMaterial({ 
            color: 0x00ff00, 
            emissive: 0x00ff00, 
            emissiveIntensity: 0.5,
            metalness: 0.8,
            roughness: 0.2
        });
        
        this.navArrow = new THREE.Mesh(arrowGeo, arrowMat);
        this.navArrow.rotation.x = Math.PI / 2; 
        this.scene.add(this.navArrow);
    }

    update(planeMesh, selectedAirport, world) {
        if (!selectedAirport || !this.routeGroup) return;

        // Calculate bearing to destination
        const currentLatLon = world.worldPositionToLatLon(planeMesh.position.x, planeMesh.position.z);
        const destLat = selectedAirport.lat;
        const destLon = selectedAirport.lon;
        
        const φ1 = currentLatLon.lat * Math.PI/180;
        const φ2 = destLat * Math.PI/180;
        const Δλ = (destLon - currentLatLon.lon) * Math.PI/180;
        const y = Math.sin(Δλ) * Math.cos(φ2);
        const x = Math.cos(φ1)*Math.sin(φ2) - Math.sin(φ1)*Math.cos(φ2)*Math.cos(Δλ);
        const bearing = Math.atan2(y, x); 

        const planePos = planeMesh.position;
        
        // Generate a "Highway in the Sky"
        const ringCount = this.routeGroup.children.length;
        const spacing = 1500; // 1.5km apart
        
        this.routeGroup.children.forEach((ring, idx) => {
            // Distance ahead for this ring
            const dist = 500 + (idx * spacing);
            
            // Ideal position is along the bearing line
            // Note: In a real spherical world this would curve, but for 30km visual range, linear bearing is fine
            const targetX = planePos.x + Math.sin(bearing) * dist;
            const targetZ = planePos.z - Math.cos(bearing) * dist;
            
            // Calculate altitude profile
            // We want to guide the player to cruise altitude (say 10000ft / 3000m) or descent if close
            // Dist to dest in meters approx
            // We don't have exact total distance here easily without recalc, assuming cruise for now
            
            let targetAlt = 1500; // Default cruise visual
            
            // Add some gentle wave motion to make it alive
            targetAlt += Math.sin((Date.now() * 0.001) + idx) * 50;
            
            // Lerp ring position for smoothness
            ring.position.lerp(new THREE.Vector3(targetX, targetAlt, targetZ), 0.1);
            
            // Make ring face the player
            ring.lookAt(planePos.x, targetAlt, planePos.z);
            
            // Scale rings based on distance?
            const scale = 1.0 + (idx * 0.1);
            ring.scale.set(scale, scale, scale);
        });
        
        // Update Navigation Arrow (Points to next waypoint/bearing)
        if (this.navArrow) {
            this.navArrow.position.copy(planePos);
            this.navArrow.position.y += 40; // Float above plane
            
            const lookX = planePos.x + Math.sin(bearing) * 1000;
            const lookZ = planePos.z - Math.cos(bearing) * 1000;
            
            this.navArrow.lookAt(lookX, this.navArrow.position.y, lookZ);
            this.navArrow.rotateX(Math.PI/2); // Flat arrow
            
            // Bobbing effect
            this.navArrow.position.y += Math.sin(Date.now() * 0.005) * 5;
        }
    }

    shiftOrigin(offset) {
        if (this.routeGroup) {
            this.routeGroup.children.forEach(c => c.position.sub(offset));
        }
        if (this.navArrow) {
            this.navArrow.position.sub(offset);
        }
    }
}