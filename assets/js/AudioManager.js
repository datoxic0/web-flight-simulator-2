import { RadioManager } from './RadioManager.js';

export class AudioManager {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.engineBuffer = null;
        this.engineSource = null;
        
        // Master Gain
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.5; // Default volume
        this.masterGain.connect(this.ctx.destination);
        
        // Engine Channel
        this.engineGain = this.ctx.createGain();
        this.engineGain.connect(this.masterGain);
        
        // Radio Channel - BYPASS MASTER to allow independent control
        this.radioGain = this.ctx.createGain();
        this.radioGain.connect(this.ctx.destination);
        
        this.isInitialized = false;
        this.radio = new RadioManager(this.ctx, this.radioGain);
        
        this.ttsQueue = [];
        this.isSpeaking = false;
        this.staticBuffer = null;

        this.loadSounds();
    }

    async loadSounds() {
        try {
            // Use absolute path for safety
            const response = await fetch('/engine_loop.mp3');
            if (!response.ok) {
                throw new Error(`Audio load failed: ${response.status}`);
            }
            const arrayBuffer = await response.arrayBuffer();
            this.engineBuffer = await this.ctx.decodeAudioData(arrayBuffer);

            // Load Static for Squelch
            const resStatic = await fetch('/radio_static.mp3');
            if (resStatic.ok) {
                const bufStatic = await resStatic.arrayBuffer();
                this.staticBuffer = await this.ctx.decodeAudioData(bufStatic);
            }
        } catch (e) {
            console.error('Failed to load sounds', e);
        }
    }

    setMasterVolume(val) {
        if (this.masterGain) {
            // Clamp between 0 and 1
            const v = Math.max(0, Math.min(1, val));
            this.masterGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
            // Removed radio sync to decouple
        }
    }

    setRadioVolume(val) {
        if (this.radio) {
            const v = Math.max(0, Math.min(1, val));
            this.radio.setVolume(v);
        }
    }

    // Radio/Comms Simulation
    speak(text, voice = 'en-male') {
        // Clean text for TTS (remove technical jargon symbols if needed, but usually fine)
        // Enqueue
        this.ttsQueue.push({ text, voice });
        this.processQueue();
    }

    async processQueue() {
        if (this.isSpeaking || this.ttsQueue.length === 0) return;
        this.isSpeaking = true;

        const item = this.ttsQueue.shift();
        
        try {
            // 1. Squelch In
            this.playSquelch();

            // 2. Generate Speech
            // Short delay to let squelch start
            await new Promise(r => setTimeout(r, 150));

            const result = await window.websim.textToSpeech({
                text: item.text,
                voice: item.voice
            });

            // 3. Play Speech
            await this.playAudioBlob(result.url);

            // 4. Squelch Out
            this.playSquelch();

        } catch(e) {
            console.warn("TTS Playback Failed", e);
        } finally {
            this.isSpeaking = false;
            // Short break between transmissions
            setTimeout(() => this.processQueue(), 300);
        }
    }

    playSquelch() {
        if (!this.staticBuffer) return;
        
        const src = this.ctx.createBufferSource();
        src.buffer = this.staticBuffer;
        
        const gain = this.ctx.createGain();
        gain.gain.value = 0.15; // Not too loud
        
        // Bandpass filter for "Radio" effect
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2000;
        filter.Q.value = 1.0;

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        
        src.start();
        // Play very short burst (0.1s)
        src.stop(this.ctx.currentTime + 0.15);
    }

    playAudioBlob(url) {
        return new Promise((resolve) => {
            const audio = new Audio(url);
            audio.volume = 0.8;
            
            // Route through context for effects? 
            // For simplicity, using direct Audio element, but ideally MediaElementSource
            // Since we want to process the queue, we wait for end.
            
            audio.onended = () => resolve();
            audio.onerror = () => resolve(); // Resolve anyway to unblock queue
            
            audio.play().catch(e => resolve());
        });
    }

    startEngine() {
        if (!this.engineBuffer) return;
        if (this.engineSource) return;

        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        this.engineSource = this.ctx.createBufferSource();
        this.engineSource.buffer = this.engineBuffer;
        this.engineSource.loop = true;
        this.engineSource.playbackRate.value = 0.8; 
        this.engineSource.connect(this.engineGain);
        this.engineSource.start(0);
        this.isInitialized = true;
        
        // Ensure radio starts if it was set in menu
        if (this.radio.currentIndex !== 0 && !this.radio.isPlaying) {
            this.radio.setStation(this.radio.currentIndex);
        }
    }

    suspend() {
        if (this.ctx && this.ctx.state === 'running') {
            this.ctx.suspend().catch(()=>{});
        }
    }

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(()=>{});
        }
    }

    updateEngine(throttle, speed, type) {
        if (!this.isInitialized || !this.engineSource) return;
        if (this.ctx.state !== 'running') return;

        const currentTime = this.ctx.currentTime;
        
        if (type === 'ROTARY') {
            // HELICOPTER AUDIO PROFILE
            // "Wop-Wop" Blade Vortex Interaction simulation
            // Low frequency pulsing (AM Synthesis)
            
            // Blade pass frequency ~5-8Hz depending on load
            const bladeFreq = 6.0 + (throttle * 2.0); 
            const phase = currentTime * bladeFreq * Math.PI * 2;
            
            // Thump depth: Higher throttle = deeper thump
            const depth = 0.3 + (throttle * 0.2); 
            const thump = 1.0 - (depth * (0.5 + 0.5 * Math.sin(phase))); 
            
            // Master volume (Engine) - Lower it slightly to let music through
            const vol = 0.3 + (throttle * 0.5);
            
            try {
                this.engineGain.gain.setTargetAtTime(vol * thump, currentTime, 0.02);
                // Constant RPM drone
                this.engineSource.playbackRate.setTargetAtTime(0.8 + (throttle * 0.05), currentTime, 0.1);
            } catch(e) {}

        } else {
            // FIXED WING / JET AUDIO PROFILE
            let safeThrottle = Number.isFinite(throttle) ? throttle : 0;
            let safeSpeed = Number.isFinite(speed) ? speed : 0;

            // Adjusted for higher speeds (0-400 m/s range)
            const rpm = 0.5 + (safeThrottle * 0.5) + (safeSpeed * 0.001);
            
            // Pitch shift 
            let targetPitch = 0.8 + (rpm * 1.0);
            targetPitch = Math.max(0.5, Math.min(3.0, targetPitch));

            try {
                this.engineSource.playbackRate.setTargetAtTime(targetPitch, currentTime, 0.1);
            } catch (e) {}

            // Volume modulation
            let targetVol = 0.1 + (safeThrottle * 0.5) + (safeSpeed * 0.0001);
            targetVol = Math.max(0, Math.min(0.8, targetVol));

            try {
                this.engineGain.gain.setTargetAtTime(targetVol, currentTime, 0.1);
            } catch (e) {}
        }
    }
}

