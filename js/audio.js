// ===== AUDIO FEEDBACK MODULE =====

class AudioManager {
    constructor() {
        this.audioContext = null;
        this.oscillator = null;
        this.gainNode = null;
        this.enabled = true;
        this.volume = 0.5;
        this.currentMode = 'scanner';
        this.initAudioContext();
    }

    initAudioContext() {
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
                this.audioContext = new AudioContextClass();
            }
        } catch (e) {
            console.error('Audio context initialization failed:', e);
        }
    }

    start() {
        if (!this.audioContext || !this.enabled) return;

        // Resume audio context if suspended (browser autoplay policy)
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        this.stop();
        this.createOscillator();
    }

    stop() {
        if (this.oscillator) {
            this.oscillator.stop();
            this.oscillator.disconnect();
            this.oscillator = null;
        }
    }

    createOscillator() {
        if (!this.audioContext) return;

        this.oscillator = this.audioContext.createOscillator();
        this.gainNode = this.audioContext.createGain();

        this.oscillator.connect(this.gainNode);
        this.gainNode.connect(this.audioContext.destination);

        this.gainNode.gain.value = 0;
        this.oscillator.start();
    }

    /**
     * Update audio based on EM field strength
     */
    update(fieldStrength, mode = 'scanner') {
        if (!this.audioContext || !this.enabled) return;

        // Resume if suspended
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        if (!this.oscillator) {
            this.createOscillator();
        }

        this.currentMode = mode;

        switch (mode) {
            case 'scanner':
                this.updateScannerAudio(fieldStrength);
                break;
            case 'ghost':
                this.updateGhostAudio(fieldStrength);
                break;
            case 'metal':
                this.updateMetalAudio(fieldStrength);
                break;
            default:
                this.updateScannerAudio(fieldStrength);
        }
    }

    updateScannerAudio(strength) {
        if (!this.oscillator || !this.gainNode) return;

        // Map strength to frequency (50-800 Hz)
        const minFreq = 50;
        const maxFreq = 800;
        const frequency = Utils.map(
            Math.min(strength, 1000),
            0,
            1000,
            minFreq,
            maxFreq
        );

        // Use theremin-style sine wave
        this.oscillator.type = 'sine';
        this.oscillator.frequency.setTargetAtTime(
            frequency,
            this.audioContext.currentTime,
            0.1
        );

        // Volume based on strength (with smoothing)
        const targetVolume = Math.min(strength / 1000, 1) * this.volume;
        this.gainNode.gain.setTargetAtTime(
            targetVolume,
            this.audioContext.currentTime,
            0.1
        );
    }

    updateGhostAudio(strength) {
        if (!this.oscillator || !this.gainNode) return;

        // Geiger counter style clicks
        const clickRate = Math.min(strength / 100, 10); // Max 10 clicks per second
        
        // Use low frequency square wave for clicks
        this.oscillator.type = 'square';
        const frequency = 200 + (strength / 10);
        
        this.oscillator.frequency.setTargetAtTime(
            frequency,
            this.audioContext.currentTime,
            0.05
        );

        // Pulse volume to create click effect
        const baseVolume = 0.1 * this.volume;
        const pulseVolume = baseVolume * (1 + Math.sin(Date.now() * clickRate * 0.01));
        
        this.gainNode.gain.setTargetAtTime(
            pulseVolume,
            this.audioContext.currentTime,
            0.05
        );
    }

    updateMetalAudio(strength) {
        if (!this.oscillator || !this.gainNode) return;

        // Higher pitch as you get closer (like metal detector)
        const minFreq = 200;
        const maxFreq = 1200;
        const frequency = Utils.map(
            Math.min(strength, 500),
            0,
            500,
            minFreq,
            maxFreq
        );

        this.oscillator.type = 'sine';
        this.oscillator.frequency.setTargetAtTime(
            frequency,
            this.audioContext.currentTime,
            0.1
        );

        // Beep pattern: continuous tone
        const targetVolume = Math.min(strength / 500, 1) * this.volume;
        this.gainNode.gain.setTargetAtTime(
            targetVolume,
            this.audioContext.currentTime,
            0.1
        );
    }

    setEnabled(enabled) {
        this.enabled = enabled;
        if (!enabled) {
            this.stop();
        }
    }

    setVolume(volume) {
        this.volume = Utils.clamp(volume, 0, 1);
    }

    /**
     * Play a short beep sound
     */
    beep(frequency = 440, duration = 100) {
        if (!this.audioContext || !this.enabled) return;

        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(this.volume * 0.3, this.audioContext.currentTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration / 1000);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration / 1000);
    }

    /**
     * Play anomaly alert sound
     */
    playAnomalyAlert() {
        if (!this.enabled) return;
        
        // Play two quick beeps
        this.beep(800, 100);
        setTimeout(() => this.beep(800, 100), 150);
    }
}

// Create singleton instance
const audioManager = new AudioManager();

