export class MenuSystem {
    constructor() {
        this.active = false;
        this.elements = [];
        this.currentIndex = 0;
        this.containerId = null;
        
        this.boundHandleInput = this.handleInput.bind(this);
        this.boundHandleMouse = this.handleMouse.bind(this);

        window.addEventListener('keydown', this.boundHandleInput);
        window.addEventListener('mousemove', this.boundHandleMouse);
    }

    activate(containerId) {
        this.active = true;
        this.containerId = containerId;
        // Allow a momentary delay for DOM to reveal/reflow
        setTimeout(() => {
            if (!this.active) return; // Guard against race condition if closed quickly
            this.scan();
            this.currentIndex = 0;
            this.highlight();
        }, 50);
    }

    deactivate() {
        this.active = false;
        this.clearHighlight();
        this.elements = [];
        this.containerId = null;
    }

    scan() {
        if (!this.containerId) return;
        const container = document.getElementById(this.containerId);
        if (!container) return;

        // Select interactive elements
        const nodes = container.querySelectorAll('button, select, input, .paint-chip');
        this.elements = Array.from(nodes).filter(el => {
            // Only visible elements
            return el.offsetParent !== null && !el.disabled;
        });
    }
    
    setupMenu() {
        // Re-scan logic if needed when content changes dynamically
        this.scan();
        this.currentIndex = 0;
    }

    handleInput(e) {
        // Robust safety checks to prevent "Cannot read properties of undefined"
        if (!this.active || !this.elements || this.elements.length === 0) return;
        if (!e || !e.key) return;

        const key = e.key;
        const k = key.toLowerCase(); // Normalize for shift/caps usage

        // "T" Control Buttons (Arrows/WASD)
        const isNext = key === 'ArrowDown' || key === 'ArrowRight' || k === 's' || k === 'd';
        const isPrev = key === 'ArrowUp' || key === 'ArrowLeft' || k === 'w' || k === 'a';
        const isEnter = key === 'Enter' || key === ' ';

        if (isNext) {
            this.currentIndex = (this.currentIndex + 1) % this.elements.length;
            this.highlight();
            e.preventDefault();
        } else if (isPrev) {
            this.currentIndex = (this.currentIndex - 1 + this.elements.length) % this.elements.length;
            this.highlight();
            e.preventDefault();
        } else if (isEnter) {
            const el = this.elements[this.currentIndex];
            if (el) {
                el.click();
                // Ensure focus follows if the element still exists and is attached
                if (this.elements[this.currentIndex] === el && document.body.contains(el)) {
                    try { el.focus(); } catch(err) { console.warn("Focus failed", err); }
                }
            }
            e.preventDefault();
        }
    }

    handleMouse(e) {
        if (!this.active || !this.elements) return;
        
        const target = e.target.closest('button, select, input, .paint-chip');
        if (target && this.elements.includes(target)) {
            const idx = this.elements.indexOf(target);
            if (idx !== -1 && idx !== this.currentIndex) {
                this.currentIndex = idx;
                this.highlight();
            }
        }
    }

    highlight() {
        this.clearHighlight();
        const el = this.elements[this.currentIndex];
        if (el) {
            el.classList.add('kb-focus');
            try { el.focus(); } catch(err) {}
        }
    }

    clearHighlight() {
        if (this.elements) {
            this.elements.forEach(el => el.classList.remove('kb-focus'));
        }
    }
}