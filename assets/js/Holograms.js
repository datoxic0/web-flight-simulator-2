import * as THREE from 'three';
import { CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';

export class Holograms {
    constructor(group, world) {
        this.group = group;
        this.world = world;
        this.init();
    }

    init() {
        const groundY = this.world.getTerrainHeight(0,0);

        // 1. SFO Hologram
        const sfoHolo = this.makeHolo(
            "https://sketchfab.com/models/34a84e6639274e19af7a49957cb4dad1/embed?transparent=1&dnt=1&ui_controls=1&ui_infos=0&ui_watermark=0", 
            1600, 900, 
            250, groundY + 450, -600, 
            Math.PI, "INTL TERMINAL MAP"
        );
        this.group.add(sfoHolo);

        // 2. Regional Hologram
        const regHolo = this.makeHolo(
            "https://sketchfab.com/models/da3826186fec440faeff8f01bcc0af43/embed?transparent=1&dnt=1&ui_controls=1&ui_infos=0&ui_watermark=0",
            1200, 800,
            -400, groundY + 400, 200,
            Math.PI / 2, "REGIONAL DIAGRAM"
        );
        this.group.add(regHolo);
    }

    makeHolo(url, w, h, x, y, z, heading, label) {
        const div = document.createElement('div');
        div.className = 'holo-interface';
        div.style.width = w + 'px';
        div.style.height = h + 'px';
        div.style.pointerEvents = 'auto'; 
        
        // Control Bar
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
        
        const iframe = document.createElement('iframe');
        iframe.style.width = '100%';
        iframe.style.height = '100%';
        iframe.style.border = '0';
        iframe.src = url;
        iframe.setAttribute('allowfullscreen', '');
        iframe.setAttribute('loading', 'eager');
        iframe.style.pointerEvents = 'none'; 
        
        frameContainer.appendChild(iframe);
        div.appendChild(frameContainer);

        const obj = new CSS3DObject(div);
        obj.position.set(x, y, z);
        obj.rotation.x = 0; 
        obj.rotation.y = heading; 
        obj.scale.setScalar(1.0); 
        
        const lockBtn = div.querySelector('.lock-btn');
        let locked = false;
        
        lockBtn.addEventListener('mousedown', (e) => e.stopPropagation());
        lockBtn.addEventListener('touchstart', (e) => e.stopPropagation());
        
        lockBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            locked = !locked;
            iframe.style.pointerEvents = locked ? 'auto' : 'none';
            
            lockBtn.textContent = locked ? '🔒 LOCKED' : '🔓 INTERACT';
            lockBtn.classList.toggle('active', locked);
            div.classList.toggle('interactive', locked);
        });
        
        return obj;
    }
}


