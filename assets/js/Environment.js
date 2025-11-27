import * as THREE from 'three';
import SunCalc from 'suncalc';
import { Sky } from 'three/addons/objects/Sky.js';

export class Environment {
    constructor(scene, renderer) {
        this.scene = scene;
        this.renderer = renderer; // Need access to set exposure
        
        // Init Sky
        this.sky = new Sky();
        this.sky.scale.setScalar(450000);
        this.scene.add(this.sky);

        // Sun Light - High intensity for PBR
        this.sunLight = new THREE.DirectionalLight(0xffffff, 3.0);
        this.sunLight.castShadow = true;
        this.sunLight.shadow.mapSize.width = 4096; // Higher res shadows
        this.sunLight.shadow.mapSize.height = 4096;
        this.sunLight.shadow.camera.near = 0.5;
        this.sunLight.shadow.camera.far = 10000;
        this.sunLight.shadow.bias = -0.00005;
        this.sunLight.shadow.normalBias = 0.02; // Reduce acne
        
        const d = 3000; // Wide shadow area
        this.sunLight.shadow.camera.left = -d;
        this.sunLight.shadow.camera.right = d;
        this.sunLight.shadow.camera.top = d;
        this.sunLight.shadow.camera.bottom = -d;
        
        this.scene.add(this.sunLight);
        this.scene.add(this.sunLight.target);

        // Ambient Light (Night/Shadow fill)
        this.ambientLight = new THREE.AmbientLight(0x404040, 0.2);
        this.scene.add(this.ambientLight);

        // Fog
        this.scene.fog = new THREE.FogExp2(0xcce0ff, 0.00002);

        this.configureSky();
        
        // Starfield for Space
        this.createStarfield();
        
        // Rain System
        this.rainSystem = null;
        this.isRaining = false;
        this.weatherData = null;
    }

    configureSky() {
        const uniforms = this.sky.material.uniforms;
        uniforms['turbidity'].value = 8; // Thicker atmosphere
        uniforms['rayleigh'].value = 2; // Stronger blue scattering
        uniforms['mieCoefficient'].value = 0.005;
        uniforms['mieDirectionalG'].value = 0.7;
    }

    setWeather(w) {
        this.weatherData = w;
    }

    update(playerPos, lat, lon) {
        // 1. Time & Astronomy (REAL WORLD SHIT)
        const date = new Date();
        
        // Ensure we have valid coordinates, otherwise SunCalc gives us Null Island time (GMT)
        const safeLat = lat !== undefined ? lat : 0;
        const safeLon = lon !== undefined ? lon : 0;

        const sunPos = SunCalc.getPosition(date, safeLat, safeLon);
        
        // Convert SunCalc (Azimuth South=0, Alt Horizon=0) to Three.js Sky Shader Coords
        const phi = Math.PI / 2 - sunPos.altitude;
        const theta = sunPos.azimuth + Math.PI; 

        const sunVec = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);

        this.sky.material.uniforms['sunPosition'].value.copy(sunVec);
        
        // Position Directional Light "Infinitely" far but tracking player
        this.sunLight.position.copy(playerPos).add(sunVec.multiplyScalar(5000));
        this.sunLight.target.position.copy(playerPos);
        this.sunLight.target.updateMatrixWorld();

        // 2. Day/Night Cycle Lighting Logic
        const sunHeight = sunPos.altitude; // radians above horizon
        
        if (sunHeight < -0.05) {
            // Night
            this.sunLight.intensity = 0;
            this.ambientLight.intensity = 0.05; // Dark night
            if(this.renderer) this.renderer.toneMappingExposure = 0.15; // simulate eye adaptation to dark
        } else {
            // Day / Twilight
            // Sun intensity ramps up quickly after sunrise
            const transition = Math.max(0, Math.min(1, (sunHeight + 0.05) * 4.0));
            
            this.sunLight.intensity = 2.5 * transition;
            this.ambientLight.intensity = 0.5 + (0.5 * transition);
            
            if(this.renderer) {
                // Adapt exposure: Brighter at noon, slightly dimmer at twilight to preserve colors
                this.renderer.toneMappingExposure = 0.8 + (0.4 * transition);
            }
        }

        // 3. Weather Visuals
        const weather = this.weatherData;
        if (weather) {
            // Visibility / Fog
            const safeVis = Math.max(100, weather.visibility);
            // Standard visibility usually 10km+ (10000). 
            const targetDensity = Math.min(0.02, 1 / safeVis); 
            this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, targetDensity, 0.05);
            
            // Rain Logic
            if (weather.rain && !this.isRaining) {
                this.createRain(playerPos);
            } else if (!weather.rain && this.isRaining) {
                this.removeRain();
            }
            
            if (this.isRaining && this.rainSystem) {
                this.rainSystem.position.set(playerPos.x, playerPos.y + 20, playerPos.z);
            }
            
            // Fog Color matching sky/sun
            const dayColor = new THREE.Color(0x88bbff); // Blueish fog
            const sunsetColor = new THREE.Color(0xffaa77); // Orange fog
            const nightColor = new THREE.Color(0x020205); // Dark fog
            const greyColor = new THREE.Color(0x888888); // Overcast fog

            let targetColor = dayColor;
            if (sunHeight < -0.05) targetColor = nightColor;
            else if (sunHeight < 0.15) targetColor = sunsetColor;
            
            // If overcast (high clouds), desaturate towards grey
            if (weather.clouds > 50) {
                targetColor.lerp(greyColor, (weather.clouds - 50) / 100);
            }
            
            this.scene.fog.color.lerp(targetColor, 0.1);
            this.scene.background = this.scene.fog.color; // Blend background if fog is thick?
            // Actually Sky shader handles background, but if fog is dense we might want to match
        }
    }

    createRain(pos) {
        this.isRaining = true;
        const count = 8000;
        const geo = new THREE.BufferGeometry();
        const positions = [];
        for(let i=0; i<count; i++) {
            positions.push((Math.random()-0.5)*400, (Math.random()-0.5)*400, (Math.random()-0.5)*400);
        }
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        
        const mat = new THREE.PointsMaterial({
            color: 0xaaaaaa,
            size: 0.4,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending
        });
        
        this.rainSystem = new THREE.Points(geo, mat);
        this.scene.add(this.rainSystem);
    }

    createStarfield() {
        const geo = new THREE.BufferGeometry();
        const count = 5000;
        const pos = [];
        for(let i=0; i<count; i++) {
            const x = (Math.random()-0.5) * 200000;
            const y = (Math.random()-0.5) * 200000;
            const z = (Math.random()-0.5) * 200000;
            if (Math.sqrt(x*x+y*y+z*z) > 50000) { // Don't put stars inside atmosphere
                pos.push(x,y,z);
            }
        }
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        const mat = new THREE.PointsMaterial({color: 0xffffff, size: 200, sizeAttenuation: true});
        this.starfield = new THREE.Points(geo, mat);
        this.starfield.visible = false;
        this.scene.add(this.starfield);
    }

    setMode(mode) {
        if (mode === 'SPACE') {
            this.sky.visible = false;
            this.scene.fog.density = 0; // No fog in space
            this.starfield.visible = true;
            this.renderer.toneMappingExposure = 1.5; // Brighter stars
            this.sunLight.intensity = 2.0; // Harsh sunlight
            this.ambientLight.intensity = 0.0; // Harsh shadows
        } else {
            this.sky.visible = true;
            this.starfield.visible = false;
            // Fog and lights will reset in update()
        }
    }

    removeRain() {
        this.isRaining = false;
        if (this.rainSystem) {
            this.scene.remove(this.rainSystem);
            this.rainSystem.geometry.dispose();
            this.rainSystem.material.dispose();
            this.rainSystem = null;
        }
    }

    shiftOrigin(dx, dz) {
        // Lights follow player in update(), no shift needed
    }
}

