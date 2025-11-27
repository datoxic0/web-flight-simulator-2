import * as THREE from 'three';

export class WorldAssets {
    constructor() {
        this.materials = {};
        this.geometries = {};
        this.helpers = {
            dummy: new THREE.Object3D(),
            color: new THREE.Color()
        };
        this.initMaterials();
        this.initGeometries();
    }

    initMaterials() {
        // PBR MATERIALS setup for HDRI environment
        
        // Trees: Dark green, rough but with subtle specular for leaves
        this.materials.tree = new THREE.MeshStandardMaterial({ 
            color: 0x0d1f05, 
            roughness: 0.8, 
            metalness: 0.1,
            envMapIntensity: 0.5
        });
        
        // Buildings: Concrete/Glass mix simulation via properties
        this.materials.building = new THREE.MeshStandardMaterial({ 
            color: 0xaaaaaa, 
            roughness: 0.3, // Smoother for reflections
            metalness: 0.4, // Slight metallic tint for windows feel
            envMapIntensity: 1.0
        });

        // OSM Buildings: White/Grey generic
        this.materials.osmBuilding = new THREE.MeshStandardMaterial({
            color: 0xeeeeee, // Brighter
            roughness: 0.2, // Shiny modern look
            metalness: 0.3,
            envMapIntensity: 1.0
        });
        
        // Roads: Asphalt - Made lighter to be visible against satellite imagery
        this.materials.osmRoad = new THREE.MeshStandardMaterial({
            color: 0x444444, // Dark Grey instead of black
            roughness: 0.7, 
            metalness: 0.1,
            side: THREE.DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: -4,
            polygonOffsetUnits: -4
        });

        // Water: High quality PBR
        this.materials.water = new THREE.MeshPhysicalMaterial({
            color: 0x005577, // Slightly lighter/richer blue
            transmission: 0.0,
            opacity: 0.85,
            roughness: 0.02, // Extremely smooth (Glassy)
            metalness: 0.1,
            reflectivity: 1.0,
            ior: 1.33,
            side: THREE.DoubleSide
        });

        this.materials.roadMarking = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            side: THREE.DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: -6,
            polygonOffsetUnits: -6
        });

        this.materials.lightPole = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.5, metalness: 0.8 });
        this.materials.lightBulb = new THREE.MeshBasicMaterial({ color: 0xffaa55 });
    }

    initGeometries() {
        // Trees - Detailed Poly Style
        const treeGeo = new THREE.ConeGeometry(3.5, 16, 8);
        treeGeo.translate(0, 8, 0);
        this.geometries.tree = treeGeo;

        // Procedural Buildings
        const buildingGeo = new THREE.BoxGeometry(1, 1, 1);
        buildingGeo.translate(0, 0.5, 0);
        this.geometries.building = buildingGeo;

        const towerGeo = new THREE.CylinderGeometry(0.6, 0.6, 1, 6);
        towerGeo.translate(0, 0.5, 0);
        this.geometries.tower = towerGeo;
        
        // Procedural Road Segment (Plane)
        const roadGeo = new THREE.PlaneGeometry(1, 1);
        roadGeo.rotateX(-Math.PI/2);
        this.geometries.road = roadGeo;

        // Props
        const lightPoleGeo = new THREE.CylinderGeometry(0.1, 0.15, 8, 8);
        lightPoleGeo.translate(0, 4, 0);
        this.geometries.lightPole = lightPoleGeo;
        
        const lightBulbGeo = new THREE.SphereGeometry(0.4, 8, 8);
        lightBulbGeo.translate(0, 8, 0);
        this.geometries.lightBulb = lightBulbGeo;
    }

    createInstancedMesh(geo, mat, matrices, colors, chunkX, chunkZ) {
        if (!matrices || matrices.length === 0) return null;
        
        const mesh = new THREE.InstancedMesh(geo, mat, matrices.length);
        for (let i = 0; i < matrices.length; i++) {
            mesh.setMatrixAt(i, matrices[i]);
            if (colors) {
                this.helpers.color.setRGB(colors[i*3], colors[i*3+1], colors[i*3+2]);
                mesh.setColorAt(i, this.helpers.color);
            }
        }
        
        mesh.instanceMatrix.needsUpdate = true;
        if (colors) mesh.instanceColor.needsUpdate = true;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        
        // Position group at chunk center
        mesh.position.set(chunkX, 0, chunkZ);
        
        return mesh;
    }
}