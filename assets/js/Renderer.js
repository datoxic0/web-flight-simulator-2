import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';

export class Renderer {
    constructor(container) {
        this.container = container;
        this.scene = null; 
        this.camera = null; 
        
        // 1. WEBGL RENDERER
        this.renderer = new THREE.WebGLRenderer({ 
            antialias: false, 
            powerPreference: "high-performance",
            stencil: false,
            depth: true
        });
        
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); 
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        
        // 2. CSS3D RENDERER (For Iframes in World)
        this.cssRenderer = new CSS3DRenderer();
        this.cssRenderer.setSize(window.innerWidth, window.innerHeight);
        this.cssRenderer.domElement.style.position = 'absolute';
        this.cssRenderer.domElement.style.top = '0';
        this.cssRenderer.domElement.style.pointerEvents = 'none'; // Allow clicks through to WebGL
        this.cssRenderer.domElement.style.zIndex = '1'; // Above canvas (0), Below UI (10)

        // Order matters: WebGL bottom, CSS3D middle
        this.renderer.domElement.style.position = 'absolute';
        this.renderer.domElement.style.top = '0';
        this.renderer.domElement.style.zIndex = '0';

        this.container.appendChild(this.renderer.domElement);
        this.container.appendChild(this.cssRenderer.domElement);
        
        this.composer = null;
    }

    initPostProcessing(scene, camera) {
        this.scene = scene;
        this.camera = camera;

        try {
            this.composer = new EffectComposer(this.renderer);
            
            const renderPass = new RenderPass(scene, camera);
            this.composer.addPass(renderPass);

            // Bloom Removed per user request for realism
            
            // Output Pass (Tone Mapping applied here)
            const outputPass = new OutputPass();
            this.composer.addPass(outputPass);

            // Environment handled by Environment.js now, but we keep the loader for fallback reflection maps
            // this.loadEnvironment(scene); 

        } catch (e) {
            console.warn("Post-processing init failed, falling back", e);
            this.composer = null;
        }
    }

    // Deprecated loadEnvironment method kept if needed, but main lighting logic moved to Environment.js
    loadEnvironment(scene) {
        // ... kept for legacy or specific PBR needs if Sky doesn't cover it
        // We will rely on Scene.background = Sky logic in Environment.js mostly
    }

    update(playerPos) {
       // Sun update logic moved to Environment.js to sync with SunCalc
    }

    resize(width, height) {
        this.renderer.setSize(width, height);
        this.cssRenderer.setSize(width, height);
        if (this.composer) {
            this.composer.setSize(width, height);
        }
    }

    renderScene(scene, camera) {
        // Render CSS3D First
        this.cssRenderer.render(scene, camera);

        // Render WebGL
        if (this.composer) {
            this.composer.render();
        } else {
            this.renderer.render(scene, camera);
        }
    }
    
    get domElement() {
        return this.renderer.domElement;
    }
}

