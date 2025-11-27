export class AutopilotUI {
    constructor(blackboard) {
        this.blackboard = blackboard;
        this.debugUI = null;
        this.logFeed = null;
        this.statusGrid = null;
        this.isExpanded = false;
        
        this.createDebugUI();
        this.setupControls();
        this.initDrag(); // Enable dragging
    }

    createDebugUI() {
        const div = document.createElement('div');
        div.id = 'ap-log-overlay';
        div.innerHTML = `
            <div class="ap-header" id="ap-drag-handle">
                <span class="ap-title">FLIGHT CORE AI</span>
                <div class="ap-controls">
                    <button class="ap-btn" id="ap-copy-btn" title="Copy Logs">CPY</button>
                    <button class="ap-btn" id="ap-minimize-btn" title="Toggle Size">_</button>
                    <button class="ap-btn" id="ap-close-btn" title="Close">X</button>
                </div>
            </div>
            <div class="ap-body-container">
                <div class="ap-status-grid" id="ap-status"></div>
                <div class="ap-log-feed" id="ap-logs"></div>
            </div>
        `;
        document.body.appendChild(div);
        this.debugUI = div;
        this.logFeed = div.querySelector('#ap-logs');
        this.statusGrid = div.querySelector('#ap-status');
    }

    initDrag() {
        const handle = this.debugUI.querySelector('#ap-drag-handle');
        if (!handle) return;

        let isDragging = false;
        let startX, startY, initialLeft, initialTop;

        const onMouseDown = (e) => {
            // Don't drag if clicking buttons
            if (e.target.tagName === 'BUTTON') return;
            
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            
            const rect = this.debugUI.getBoundingClientRect();
            initialLeft = rect.left;
            initialTop = rect.top;
            
            handle.style.cursor = 'grabbing';
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        };

        const onMouseMove = (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            
            this.debugUI.style.left = `${initialLeft + dx}px`;
            this.debugUI.style.top = `${initialTop + dy}px`;
            this.debugUI.style.right = 'auto'; // Clear right anchor
        };

        const onMouseUp = () => {
            isDragging = false;
            handle.style.cursor = 'grab';
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        };

        handle.addEventListener('mousedown', onMouseDown);
    }

    setupControls() {
        if (!this.debugUI) return;
        
        const minBtn = this.debugUI.querySelector('#ap-minimize-btn');
        const closeBtn = this.debugUI.querySelector('#ap-close-btn');
        const copyBtn = this.debugUI.querySelector('#ap-copy-btn');

        if (minBtn) {
            minBtn.onclick = (e) => {
                e.stopPropagation();
                this.setExpanded(!this.isExpanded);
                minBtn.textContent = this.isExpanded ? '_' : '⤢';
            };
        }
        
        if (closeBtn) {
            closeBtn.onclick = (e) => {
                e.stopPropagation();
                this.toggle(false);
            };
        }

        if (copyBtn) {
            copyBtn.onclick = (e) => {
                e.stopPropagation();
                this.copyLogs();
            };
        }
    }

    copyLogs() {
        if (!this.blackboard || !this.blackboard.dialogue) return;
        const text = this.blackboard.dialogue.map(d => `[${d.time}] ${d.agentName}: ${d.message}`).join('\n');
        navigator.clipboard.writeText(text).then(() => {
            const originalText = document.getElementById('ap-copy-btn').textContent;
            document.getElementById('ap-copy-btn').textContent = 'OK';
            setTimeout(() => document.getElementById('ap-copy-btn').textContent = originalText, 1000);
        }).catch(err => console.error('Failed to copy logs', err));
    }

    setExpanded(expanded) {
        this.isExpanded = expanded;
        if (this.debugUI) {
            if (this.isExpanded) {
                this.debugUI.classList.add('ai-expanded');
            } else {
                this.debugUI.classList.remove('ai-expanded');
            }
            // Ensure visible when interacted with
            this.debugUI.style.display = 'flex';
        }
    }

    toggle(show) {
        if (this.debugUI) this.debugUI.style.display = show ? 'flex' : 'none';
    }

    update() {
        if (!this.debugUI || this.debugUI.style.display === 'none') return;

        const b = this.blackboard;
        const t = b.telemetry;
        
        this.statusGrid.innerHTML = `
            <div class="ap-stat-row"><span>PHASE</span> <span class="ap-val" style="color:#00ff00">${b.mode === 'ASSISTED' ? 'ASSISTED' : b.targets.phase}</span></div>
            <div class="ap-stat-row"><span>VS (FPM)</span> <span class="ap-val">${Math.round(t.verticalSpeed)}</span></div>
            <div class="ap-stat-row"><span>PITCH TGT</span> <span class="ap-val">${b.targets.targetPitch.toFixed(1)}°</span></div>
            <div class="ap-stat-row"><span>PITCH ACT</span> <span class="ap-val">${t.pitch.toFixed(1)}°</span></div>
            <div class="ap-stat-row"><span>SPEED TGT</span> <span class="ap-val">${Math.round(b.targets.targetSpeed)}</span></div>
            <div class="ap-stat-row"><span>SPEED ACT</span> <span class="ap-val">${Math.round(t.speed)}</span></div>
            <div class="ap-stat-row"><span>DIST DEST</span> <span class="ap-val">${Math.round(t.distToDest/1852)} NM</span></div>
            <div class="ap-stat-row"><span>NEURAL AGG</span> <span class="ap-val" style="color:#cc00ff">${b.learning.aggression.toFixed(2)}</span></div>
        `;

        const logs = b.dialogue;
        const lastLog = logs[logs.length - 1];
        const lastChild = this.logFeed.lastElementChild;
        
        if (lastLog) {
            const lastText = lastChild ? lastChild.dataset.msg : '';
            if (lastText !== lastLog.message) {
                const div = document.createElement('div');
                div.className = `log-entry ${lastLog.agentClass}`;
                div.dataset.msg = lastLog.message; 
                div.innerHTML = `
                    <div class="log-meta">
                        <span class="log-agent">${lastLog.agentName}</span>
                        <span class="log-time">${lastLog.time}</span>
                    </div>
                    <div class="log-msg">${lastLog.message}</div>
                `;
                this.logFeed.appendChild(div);
                this.logFeed.scrollTop = this.logFeed.scrollHeight;
            }
        }
    }
}