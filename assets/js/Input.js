import nipplejs from 'nipplejs';

export class InputManager {
    constructor() {
        this.keys = {
            w: false, s: false, a: false, d: false,
            q: false, e: false,
            f: false, g: false,
            shift: false, space: false,
            b: false, c: false, z: false, t: false
        };

        this.joystickData = { x: 0, y: 0 };
        this.throttleInput = 0; 
        this.mobileThrottleTarget = null;
        
        // Elevation Slider Data
        this.elevationInput = 0; // -1 (Down) to 1 (Up)
        this.isDraggingElevation = false; // New Flag to coordinate with Systems

        this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

        this._initListeners();
        this._initElevationControl(); // Initialize vertical slider
        
        if (this.isMobile) {
            this._initMobileControls();
            const dh = document.getElementById('desktop-hints');
            if(dh) dh.style.display = 'none';
        }
        
        window.addEventListener('keydown', (e) => {
            if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(e.code) > -1) {
                e.preventDefault();
            }
        }, false);
    }

    _initElevationControl() {
        const container = document.getElementById('elevation-control-container');
        const thumb = document.getElementById('el-thumb');
        const track = document.querySelector('.el-track');
        
        if (!container || !thumb || !track) return;

        const updateSlider = (clientY) => {
            const rect = track.getBoundingClientRect();
            const relativeY = clientY - rect.top;
            const percent = Math.max(0, Math.min(1, relativeY / rect.height));
            
            // UI Update
            const thumbY = percent * 100;
            thumb.style.top = `${thumbY}%`;
            
            // Logic Update (Inverted: Top of slider is Pitch Down usually? Or Pitch Up?
            // Let's make UP (0%) = Pitch Down (-1), DOWN (100%) = Pitch Up (+1).
            // Standard flight sim: Pull Back (Down) = Up.
            // So 100% (Bottom) = +1 Pitch. 0% (Top) = -1 Pitch.
            // Center (50%) = 0.
            
            this.elevationInput = (percent - 0.5) * 2.0; // Range -1 to 1
        };

        const startDrag = (e) => {
            e.preventDefault();
            this.isDraggingElevation = true;
            const moveHandler = (ev) => {
                const cy = ev.touches ? ev.touches[0].clientY : ev.clientY;
                updateSlider(cy);
            };
            const endHandler = () => {
                document.removeEventListener('mousemove', moveHandler);
                document.removeEventListener('touchmove', moveHandler);
                document.removeEventListener('mouseup', endHandler);
                document.removeEventListener('touchend', endHandler);
                
                this.isDraggingElevation = false;
                // Removed spring-back to center. Slider now holds position like a throttle.
                // thumb.style.top = '50%';
                // this.elevationInput = 0; 
            };

            document.addEventListener('mousemove', moveHandler);
            document.addEventListener('touchmove', moveHandler, {passive: false});
            document.addEventListener('mouseup', endHandler);
            document.addEventListener('touchend', endHandler);
            
            // Immediate update on click
            const cy = e.touches ? e.touches[0].clientY : e.clientY;
            updateSlider(cy);
        };

        thumb.addEventListener('mousedown', startDrag);
        thumb.addEventListener('touchstart', startDrag, {passive: false});
        // Allow clicking on track too
        track.addEventListener('mousedown', startDrag);
        track.addEventListener('touchstart', startDrag, {passive: false});
    }

    _initListeners() {
        const keyMap = {
            'KeyW': 'w', 'ArrowUp': 'w',
            'KeyS': 's', 'ArrowDown': 's',
            'KeyA': 'a', 'ArrowLeft': 'a',
            'KeyD': 'd', 'ArrowRight': 'd',
            'KeyQ': 'q', 'KeyE': 'e',
            'KeyF': 'f', 'KeyG': 'g',
            'Space': 'space',
            'ShiftLeft': 'shift', 'ShiftRight': 'shift',
            'KeyB': 'b', 'KeyC': 'c', 'KeyZ': 'z', 'KeyT': 't',
            'Numpad8': 'num8', 'Numpad2': 'num2'
        };

        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space') e.preventDefault();
            if (keyMap[e.code]) this.keys[keyMap[e.code]] = true;
        }, { passive: false });

        window.addEventListener('keyup', (e) => {
            if (keyMap[e.code]) this.keys[keyMap[e.code]] = false;
        });
        
        // Safety: Clear keys on blur to prevent stuck throttle/turns
        window.addEventListener('blur', () => {
            Object.keys(this.keys).forEach(k => this.keys[k] = false);
        });
    }

    _initMobileControls() {
        const zone = document.getElementById('mobile-controls');
        if (!zone) return;
        zone.style.display = 'block';

        try {
            const nipple = nipplejs || window.nipplejs;
            if (nipple && typeof nipple.create === 'function') {
                this.manager = nipple.create({
                    zone: zone,
                    mode: 'static',
                    position: { left: '15%', bottom: '15%' },
                    color: 'white',
                    size: 120
                });

                this.manager.on('move', (evt, data) => {
                    if (data.vector) {
                        this.joystickData.x = data.vector.x;
                        this.joystickData.y = data.vector.y;
                    }
                });

                this.manager.on('end', () => {
                    this.joystickData.x = 0;
                    this.joystickData.y = 0;
                });
            }
        } catch (e) {}
        
        const throttleContainer = document.getElementById('throttle-slider-container');
        if (throttleContainer) {
            const handleTouch = (e) => this._handleThrottleTouch(e);
            throttleContainer.addEventListener('touchstart', handleTouch, {passive: false});
            throttleContainer.addEventListener('touchmove', handleTouch, {passive: false});
        }

        const camBtn = document.getElementById('camera-btn');
        if (camBtn) {
            camBtn.addEventListener('click', () => {
                this.keys.c = true;
                setTimeout(() => this.keys.c = false, 100);
            });
        }
    }

    _handleThrottleTouch(e) {
        e.preventDefault();
        const touch = e.touches[0];
        const rect = e.currentTarget.getBoundingClientRect();
        if (rect.height > 0) {
            const val = Math.max(0, Math.min(1, (rect.bottom - touch.clientY) / rect.height));
            this.mobileThrottleTarget = val;
        }
    }

    getControlState() {
        const state = {
            pitch: 0, roll: 0, yaw: 0,
            throttle: 0, brake: false,
            cameraToggle: false, flaps: false, gear: false,
            autopilot: false, speedLock: false,
            elevationUp: false, elevationDown: false
        };

        if (this.isMobile) {
            const dz = 0.1;
            let jx = this.joystickData.x;
            let jy = this.joystickData.y;
            if (Math.abs(jx) < dz) jx = 0;
            if (Math.abs(jy) < dz) jy = 0;
            
            state.roll = Math.sign(jx) * Math.pow(Math.abs(jx), 1.2);
            state.pitch = -Math.sign(jy) * Math.pow(Math.abs(jy), 1.2); 
        } else {
            if (this.keys.w) state.pitch = -1.0;
            if (this.keys.s) state.pitch = 1.0;
            if (this.keys.a) state.roll = 1.0; 
            if (this.keys.d) state.roll = -1.0; 
            if (this.keys.q) state.yaw = 1.0; 
            if (this.keys.e) state.yaw = -1.0; 

            if (this.keys.space) state.throttle = 1.0;
            if (this.keys.shift) state.throttle = -1.0;
            
            if (this.keys.b) state.brake = true;
            if (this.keys.c) state.cameraToggle = true;
            if (this.keys.f) state.flaps = true;
            if (this.keys.g) state.gear = true;
            if (this.keys.z) state.autopilot = true;
            if (this.keys.t) state.speedLock = true;
            
            if (this.keys.num8) state.elevationUp = true;
            if (this.keys.num2) state.elevationDown = true;
        }

        return state;
    }
}