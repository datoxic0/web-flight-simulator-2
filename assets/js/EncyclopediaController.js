import { ENCYCLOPEDIA_DATA } from '../../data/EncyclopediaData.js';

export class EncyclopediaController {
    constructor(game) {
        this.game = game;
    }

    init() {
        const bind = (id, fn) => {
            const el = document.getElementById(id);
            if(el) {
                el.onclick = (e) => { e.stopPropagation(); fn(e); };
            }
        };

        bind('encyclopedia-btn', () => this.openEncyclopedia());
        bind('close-enc-btn', () => this.closeEncyclopedia());
    }

    openEncyclopedia() {
        const menu = document.getElementById('encyclopedia-menu');
        const content = document.getElementById('encyclopedia-content');
        if (!menu || !content) return;
        
        content.innerHTML = '';
        content.scrollTop = 0; 
        
        const header = document.createElement('div');
        header.style.marginBottom = '30px';
        header.innerHTML = `
            <h2 style="color:white; margin:0;">${ENCYCLOPEDIA_DATA.title}</h2>
            <div style="color:#8899aa; font-style:italic;">${ENCYCLOPEDIA_DATA.subtitle}</div>
        `;
        content.appendChild(header);
        
        ENCYCLOPEDIA_DATA.sections.forEach(sec => {
            const secDiv = document.createElement('div');
            secDiv.className = 'enc-section';
            const title = document.createElement('div');
            title.className = 'enc-title';
            title.textContent = sec.title;
            const text = document.createElement('div');
            text.className = 'enc-text';
            text.textContent = sec.content;
            secDiv.appendChild(title);
            secDiv.appendChild(text);
            content.appendChild(secDiv);
        });
        
        menu.style.display = 'flex';
        if(this.game.menuSystem) this.game.menuSystem.activate('encyclopedia-menu');
    }

    closeEncyclopedia() {
        const menu = document.getElementById('encyclopedia-menu');
        if (menu) menu.style.display = 'none';
        if(this.game.menuSystem) this.game.menuSystem.activate('main-menu');
    }
}

