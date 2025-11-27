import { RADIO_STATIONS } from './data/RadioStations.js';

export class RadioManager {
    constructor(audioCtx, outputNode) {
        this.ctx = audioCtx;
        this.output = outputNode;
        
        this.stations = RADIO_STATIONS;
        this.currentIndex = 0; // 0 is OFF
        this.isPlaying = false;
        this.volume = 0.4;
        this.playMode = 'REPEAT_ALL'; 

        this.container = document.getElementById('radio-container');

        this.audioElement = new Audio();
        this.audioElement.crossOrigin = "anonymous";
        this.audioElement.loop = false; 
        
        // Connect to WebAudio graph
        this.sourceNode = this.ctx.createMediaElementSource(this.audioElement);
        this.gainNode = this.ctx.createGain();
        this.gainNode.gain.value = this.volume;
        
        this.sourceNode.connect(this.gainNode);
        this.gainNode.connect(this.output);

        // Events
        this.audioElement.addEventListener('ended', () => this.onTrackEnd());
        this.audioElement.addEventListener('error', (e) => this.onError(e));
        
        // Static Effect
        this.staticBuffer = null;
        this.loadStatic();
        
        // Load SoundCloud API
        this.loadSCAPI();
        this.scWidget = null;
    }

    loadSCAPI() {
        if (!window.SC && !document.getElementById('sc-widget-api')) {
            const s = document.createElement('script');
            s.id = 'sc-widget-api';
            s.src = 'https://w.soundcloud.com/player/api.js';
            document.head.appendChild(s);
        }
    }

    async loadStatic() {
        try {
            const res = await fetch('radio_static.mp3');
            const buf = await res.arrayBuffer();
            this.staticBuffer = await this.ctx.decodeAudioData(buf);
        } catch(e) {}
    }

    playStatic() {
        if (!this.staticBuffer) return;
        const src = this.ctx.createBufferSource();
        src.buffer = this.staticBuffer;
        const g = this.ctx.createGain();
        g.gain.value = 0.2 * this.volume; // Scale static by volume
        src.connect(g);
        g.connect(this.output);
        src.start();
    }

    setVolume(val) {
        this.volume = val;
        
        // 1. Update Internal Gain (MP3s)
        if (this.gainNode) {
            this.gainNode.gain.value = val;
        }
        
        if (this.scWidget) {
            // SC Widget Volume is 0-100
            this.scWidget.setVolume(val * 100);
        }
    }

    setStation(index) {
        if (index < 0 || index >= this.stations.length) return;
        
        this.stop(); // Clear previous state (MP3 or Iframe)

        // If switching to OFF
        if (index === 0) {
            this.currentIndex = 0;
            this.updateDisplay();
            return;
        }

        // Switching stations
        this.currentIndex = index;
        const station = this.stations[index];

        // Prefer Iframe if available (Online Mode)
        if (station.iframe) {
            if (this.container) {
                this.container.innerHTML = station.iframe;
                this.container.style.display = 'block';
                
                // Bind SC Widget for Volume Control
                const iframe = this.container.querySelector('iframe');
                if (iframe && window.SC) {
                    try {
                        this.scWidget = window.SC.Widget(iframe);
                        this.scWidget.bind(window.SC.Widget.Events.READY, () => {
                            this.scWidget.setVolume(this.volume * 100);
                        });
                    } catch(e) { console.warn("SC Widget Bind Failed", e); }
                }
            }
            this.isPlaying = true; // Logic handled by iframe, but we mark system as active
        } 
        // Fallback to MP3 (Offline / Custom)
        else if (station.url) {
            this.playStatic();
            this.loadAndPlay(station.url);
        }

        this.updateDisplay();
    }

    nextStation() {
        let next = this.currentIndex + 1;
        if (next >= this.stations.length) next = 0; // Cycle to OFF
        this.setStation(next);
    }

    prevStation() {
        let prev = this.currentIndex - 1;
        if (prev < 0) prev = this.stations.length - 1;
        this.setStation(prev);
    }

    loadAndPlay(url) {
        if (!url) return;
        this.audioElement.src = url;
        this.audioElement.play().then(() => {
            this.isPlaying = true;
        }).catch(e => {
            console.warn("Radio play failed:", e);
            // Auto-skip if file missing
            setTimeout(() => this.nextStation(), 1000); 
        });
    }

    stop() {
        // Stop MP3
        this.audioElement.pause();
        this.audioElement.currentTime = 0;
        
        // Stop/Remove Iframe
        if (this.container) {
            this.container.innerHTML = '';
            this.container.style.display = 'none';
        }
        
        this.isPlaying = false;
    }

    toggle() {
        if (this.currentIndex === 0) {
            this.setStation(1);
        } else {
            this.setStation(0);
        }
    }

    onTrackEnd() {
        if (this.playMode === 'REPEAT_ONE') {
            this.audioElement.currentTime = 0;
            this.audioElement.play();
        } else {
            // REPEAT_ALL (Cycle)
            // Skip OFF (0) when cycling tracks automatically
            let next = this.currentIndex + 1;
            if (next >= this.stations.length) next = 1; // Loop back to first actual station
            this.setStation(next);
        }
    }

    onError(e) {
        console.warn(`Radio Error on ${this.stations[this.currentIndex].name}:`, e);
        // Skip to next station automatically on error
        if (this.isPlaying) {
            setTimeout(() => this.nextStation(), 2000);
        }
    }

    updateDisplay() {
        const name = this.stations[this.currentIndex].name;
        // Update UI elements if they exist
        const elName = document.getElementById('radio-station-name');
        
        // Select ALL radio toggle buttons (Desktop + Mobile)
        const toggleBtns = document.querySelectorAll('[data-role="radio-toggle"]');
        
        if (elName) {
            elName.textContent = name;
            elName.style.color = (this.currentIndex === 0) ? '#555' : '#ffcc00';
        }
        
        toggleBtns.forEach(btn => {
            // Update Active State
            if (this.currentIndex !== 0) btn.classList.add('active');
            else btn.classList.remove('active');
            
            // Update Label Text if it exists (Desktop)
            const lbl = btn.querySelector('.btn-lbl');
            if (lbl) lbl.textContent = `RADIO: ${name.substring(0, 8)}`;
        });
    }
    
    setMode(mode) {
        this.playMode = mode;
    }
}


