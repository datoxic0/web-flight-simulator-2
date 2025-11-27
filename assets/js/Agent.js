export class Agent {
    constructor(name, role, cssClass, voice = 'en-male') {
        this.name = name;
        this.role = role;
        this.cssClass = cssClass;
        this.voice = voice;
        this.lastAiTime = 0;
    }
    
    say(board, text) { 
        board.addDialogue(this, text); 
        // Trigger Audio (if game audio is initialized)
        if (window.game && window.game.audio) {
            window.game.audio.speak(text, this.voice);
        }
    }

    async speakAI(board, contextPrompt, systemPrompt, force = false) {
        // Rate limit AI calls per agent to prevent spamming/cost (every 8s)
        const now = Date.now();
        if (!force && now - this.lastAiTime < 8000) return;
        this.lastAiTime = now;

        try {
            // Default persona if none provided
            const sys = systemPrompt || `You are ${this.name}, a flight system AI. Role: ${this.role}. Speak in short, tactical aviation bursts. Under 15 words.`;
            
            const completion = await window.websim.chat.completions.create({
                messages: [
                    { role: "system", content: sys },
                    { role: "user", content: contextPrompt }
                ]
            });
            
            // Clean up response (remove quotes etc)
            let text = completion.content.replace(/^["']|["']$/g, '').trim();
            this.say(board, text);
        } catch(e) {
            // Fallback silent fail or generic
            // console.warn("AI Speech Failed", e);
        }
    }
}

