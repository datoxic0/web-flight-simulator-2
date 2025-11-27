import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';

// 1. SPACEPORT DATABASE
const SPACEPORTS = [
    { name: "Kennedy Space Center", lat: 28.5721, lon: -80.6480, type: "USA" },
    { name: "Baikonur Cosmodrome", lat: 45.9646, lon: 63.3052, type: "RUS" },
    { name: "Guiana Space Centre", lat: 5.2360, lon: -52.7754, type: "ESA" },
    { name: "Tanegashima", lat: 30.4000, lon: 130.9700, type: "JPN" },
    { name: "Vandenberg SFB", lat: 34.7420, lon: -120.5724, type: "USA" },
    { name: "Starbase", lat: 25.9971, lon: -97.1571, type: "USA" },
    { name: "Jiuquan", lat: 40.9605, lon: 100.2983, type: "CHN" }
];

export class SpaceEnvironment {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        // Simulation scale: 1 unit = 1 meter. Earth R = 6,371,000 meters.
        // To avoid depth precision issues, we might need to scale things or rely on LogDepthBuffer (not enabled by default).
        // We will use a slightly scaled down visual representation for the "Orbital" background to fit camera frustum.
        // Or we just increase frustum massive.
        this.scaleFactor = 1.0;
        this.earthRadius = 6371000 * this.scaleFactor;

        this.container = new THREE.Group();
        this.scene.add(this.container);
        this.container.visible = false;

        this.initGlobe();
        this.initAtmosphere();
        this.initLaunchSites();
        this.initUAP();
    }

    createProceduralTexture(type) {
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        if (type === 'earth') {
            ctx.fillStyle = '#000022'; // Deep ocean
            ctx.fillRect(0, 0, 1024, 512);

            // Continents (Noise approximation)
            for(let i=0; i<200; i++) {
                const x = Math.random() * 1024;
                const y = Math.random() * 512;
                const r = Math.random() * 100;
                ctx.beginPath();
                ctx.arc(x, y, r, 0, Math.PI*2);
                ctx.fillStyle = `rgba(30, 100, 50, ${0.4 + Math.random()*0.4})`;
                ctx.fill();
            }
        } else if (type === 'clouds') {
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, 1024, 512);

            for(let i=0; i<400; i++) {
                const x = Math.random() * 1024;
                const y = Math.random() * 512;
                const r = Math.random() * 60;
                ctx.beginPath();
                ctx.arc(x, y, r, 0, Math.PI*2);
                ctx.fillStyle = `rgba(255, 255, 255, ${0.1 + Math.random()*0.3})`;
                ctx.fill();
            }
        }

        const tex = new THREE.CanvasTexture(canvas);
        return tex;
    }

    // 2. THE PLANET
    initGlobe() {
        const geometry = new THREE.SphereGeometry(this.earthRadius, 128, 128);

        // Fallback textures since external assets might fail
        const earthMap = this.createProceduralTexture('earth');
        const cloudMap = this.createProceduralTexture('clouds');

        const material = new THREE.MeshStandardMaterial({
            map: earthMap,
            roughness: 0.8,
            metalness: 0.1,
            color: 0xffffff
        });
        this.earth = new THREE.Mesh(geometry, material);
        this.container.add(this.earth);

        // Cloud Layer
        const cloudGeo = new THREE.SphereGeometry(this.earthRadius + (10000 * this.scaleFactor), 128, 128);
        const cloudMat = new THREE.MeshStandardMaterial({
            map: cloudMap,
            transparent: true,
            opacity: 0.4,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide
        });
        this.clouds = new THREE.Mesh(cloudGeo, cloudMat);
        this.container.add(this.clouds);
    }

    // 3. ATMOSPHERIC SCATTERING
    initAtmosphere() {
        const vertexShader = `
            varying vec3 vNormal;
            void main() {
                vNormal = normalize(normalMatrix * normal);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `;
        const fragmentShader = `
            varying vec3 vNormal;
            void main() {
                float intensity = pow(0.5 - dot(vNormal, vec3(0, 0, 1.0)), 3.0);
                gl_FragColor = vec4(0.3, 0.6, 1.0, 1.0) * intensity * 1.5;
            }
        `;

        const material = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide,
            transparent: true
        });

        // Halo is slightly larger than atmosphere
        const halo = new THREE.Mesh(new THREE.SphereGeometry(this.earthRadius + (40000 * this.scaleFactor), 64, 64), material);
        this.container.add(halo);
    }

    // 4. LAUNCH SITES VISUALIZATION
    initLaunchSites() {
        // Markers are huge cylinders visible from space
        const geometry = new THREE.CylinderGeometry(1000, 1000, 50000, 8); // 50km tall marker
        geometry.translate(0, 25000, 0);
        geometry.rotateX(Math.PI/2);

        const material = new THREE.MeshBasicMaterial({ color: 0xff0000 });

        SPACEPORTS.forEach(port => {
            const marker = new THREE.Mesh(geometry, material);

            // Convert LatLon to Vector on Sphere
            const phi = (90 - port.lat) * (Math.PI / 180);
            const theta = (port.lon + 180) * (Math.PI / 180);

            const r = this.earthRadius;
            const x = -(r * Math.sin(phi) * Math.cos(theta));
            const z = (r * Math.sin(phi) * Math.sin(theta));
            const y = (r * Math.cos(phi));

            marker.position.set(x, y, z);
            marker.lookAt(0, 0, 0); // Point outward (since geometry is rotated)

            this.container.add(marker);
        });
    }

    // 5. UAP / UFO PHYSICS
    initUAP() {
        const geometry = new THREE.CapsuleGeometry(20, 60, 4, 8); // Scaled up to be visible
        const material = new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            roughness: 0.1,
            metalness: 1.0,
            emissive: 0xccffff,
            emissiveIntensity: 0.5
        });

        this.uap = new THREE.Mesh(geometry, material);
        // Start in LEO
        this.uap.position.set(0, this.earthRadius + 200000, 0);
        this.container.add(this.uap);

        this.uapState = {
            target: new THREE.Vector3(),
            nextMoveTime: 0,
            velocity: new THREE.Vector3()
        };
    }

    update(playerPos, dt, time) {
        if (!this.container.visible) return;

        // Rotate Clouds
        this.clouds.rotation.y += 0.00005;

        // UAP Logic
        this.updateUAP(time);

        // Center Earth below player to create illusion of orbit
        // Earth center is at (playerX, -Radius + Altitude?, playerZ)
        // BUT we are in a Flat Earth coordinate system (TerrainSystem).
        // To transition, we just place the sphere center directly below the player at Y = -EarthRadius
        // This simulates "Down" being towards the sphere center.
        // Note: playerPos.y is altitude above flat ground (MSL).
        this.container.position.set(playerPos.x, -this.earthRadius, playerPos.z);

        // Rotate Earth based on player position (Simulating travelling over the globe)
        // In flat world, x/z are meters.
        // Lat/Lon derived from Coordinates.js matches flat world.
        // We need to rotate the Earth sphere so the correct Lat/Lon is under the player.
        // This is complex inverse rotation.
        // For simple visual, we just rotate the sphere slowly or based on position delta.
        // To match the "Launch Sites" correctly, we really should rotate it.
        // Let's try: 
        // Player X moves East/West -> Earth rotates Y.
        // Player Z moves North/South -> Earth rotates X.
        // Circumference = 2 * PI * R.
        // Angle = Arc / Radius.

        // Rotation delta
        const rotX = playerPos.z / this.earthRadius; // Pitch (Latitude)
        const rotY = -playerPos.x / this.earthRadius; // Yaw (Longitude)

        // We apply this rotation to the container? No, that moves the position.
        // We rotate the Earth mesh inside the container.
        // Actually, simpler: Rotate the Earth such that the current Lat/Lon is at the top (0, R, 0).
        // But Coordinates.js handles lat/lon. 
        // Let's just let it be a static backdrop for now to avoid coordinate desync, 
        // or just rotate it slowly to look alive.

        this.earth.rotation.y += 0.0001;
    }

    updateUAP(time) {
        const now = time * 1000;

        if (now > this.uapState.nextMoveTime) {
            // Pick random point in local LEO space relative to earth center
            const r = this.earthRadius + 150000 + Math.random() * 50000;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);

            // Calculate target position relative to Earth Center
            const tx = r * Math.sin(phi) * Math.cos(theta);
            const ty = r * Math.sin(phi) * Math.sin(theta);
            const tz = r * Math.cos(phi);

            this.uapState.target.set(tx, ty, tz);
            this.uapState.nextMoveTime = now + 2000 + Math.random() * 3000; // 2-5s pause
        }

        // 5 Observables: Instant Acceleration
        // Lerp is usually smooth. We want sharp movement.
        // We'll use a very fast lerp factor.
        this.uap.position.lerp(this.uapState.target, 0.1);

        // Tic Tac Tumble
        this.uap.rotation.z += 0.1;
        this.uap.rotation.x = Math.sin(now * 0.005) * Math.PI / 2;
    }
}