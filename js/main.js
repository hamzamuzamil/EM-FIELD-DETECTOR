// ===== MAIN APPLICATION =====

class EMFieldDetectorApp {
    constructor() {
        this.currentMode = 'scanner';
        this.isRecording = false;
        this.recordedData = [];
        this.settings = {
            sensitivity: 1.0,
            audioEnabled: true,
            volume: 0.5,
            units: 'ut',
            sampleRate: 60,
            filterStrength: 0.2,
            colorScheme: 'default'
        };
        this.stats = {
            min: Infinity,
            max: -Infinity,
            sum: 0,
            count: 0
        };
        this.frameCount = 0;
        this.lastFPSTime = Date.now();
        this.fps = 60;
        this.visualization3D = null;
        this.init();
    }

    async init() {
        // Show loading screen
        this.hideLoadingScreen();

        // Initialize components
        this.initCharts();
        this.initEventListeners();
        this.loadSettings();

        // Initialize sensors (will fall back to simulation mode if needed)
        const sensorInit = await sensorManager.initialize();
        if (!sensorInit) {
            this.showError('Failed to initialize sensors. Using demo mode.');
        }

        // Show demo mode indicator if in simulation
        if (sensorManager.isSimulationMode()) {
            this.showDemoModeIndicator();
        }

        // Load calibration
        await sensorManager.loadCalibration();

        // Set up sensor callbacks
        sensorManager.onData((reading) => this.handleSensorData(reading));
        sensorManager.onError((error) => this.handleSensorError(error));

        // Start sensors
        await sensorManager.start();

        // Initialize 3D visualization
        this.visualization3D = new Visualization3D('threejs-container');

        // Start main loop
        this.startMainLoop();

        // Show app
        document.getElementById('app').classList.remove('hidden');
        if (!sensorManager.isSimulationMode()) {
            this.updateStatus('active', 'Active');
        }

        // Check if first launch (show tutorial)
        const hasSeenTutorial = storage.getSettingLocal('hasSeenTutorial', false);
        if (!hasSeenTutorial) {
            this.showTutorial();
        }
    }

    initCharts() {
        // Wait for DOM to be ready and elements to be visible
        setTimeout(() => {
            // Initialize all charts
            chartManager.initWaveform('waveform-canvas');
            chartManager.initGauge('gauge-canvas');
            chartManager.initCompass('compass-canvas');
            chartManager.initGhostChart();
            chartManager.initWiringChart();
            chartManager.initDeviceChart();
            chartManager.initProximityMeter('proximity-canvas');
            
            // Handle window resize
            window.addEventListener('resize', () => {
                this.resizeCharts();
            });
        }, 100);
    }
    
    resizeCharts() {
        // Reinitialize charts on resize to update canvas dimensions
        const charts = ['waveform', 'gauge', 'compass', 'proximity'];
        charts.forEach(chartName => {
            const chart = chartManager.charts[chartName];
            if (chart && chart.canvas) {
                const width = chart.canvas.offsetWidth;
                const height = chart.canvas.offsetHeight;
                if (width > 0 && height > 0) {
                    chart.canvas.width = width;
                    chart.canvas.height = height;
                }
            }
        });
    }

    initEventListeners() {
        // Mode switching
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const mode = e.currentTarget.dataset.mode;
                this.switchMode(mode);
            });
        });

        // Settings panel
        document.getElementById('settings-btn').addEventListener('click', () => {
            document.getElementById('side-panel').classList.add('open');
        });

        document.getElementById('close-panel').addEventListener('click', () => {
            document.getElementById('side-panel').classList.remove('open');
        });

        document.getElementById('menu-btn').addEventListener('click', () => {
            const panel = document.getElementById('side-panel');
            panel.classList.toggle('open');
        });

        // Settings controls
        document.getElementById('calibrate-btn').addEventListener('click', () => {
            this.calibrate();
        });

        document.getElementById('sensitivity-slider').addEventListener('input', (e) => {
            this.settings.sensitivity = parseFloat(e.target.value);
            document.getElementById('sensitivity-value').textContent = this.settings.sensitivity.toFixed(1);
            this.saveSettings();
        });

        document.getElementById('audio-toggle').addEventListener('change', (e) => {
            this.settings.audioEnabled = e.target.checked;
            audioManager.setEnabled(this.settings.audioEnabled);
            this.saveSettings();
        });

        document.getElementById('volume-slider').addEventListener('input', (e) => {
            this.settings.volume = parseInt(e.target.value) / 100;
            document.getElementById('volume-value').textContent = e.target.value + '%';
            audioManager.setVolume(this.settings.volume);
            this.saveSettings();
        });

        document.getElementById('color-scheme').addEventListener('change', (e) => {
            this.settings.colorScheme = e.target.value;
            this.applyColorScheme();
            this.saveSettings();
        });

        document.querySelectorAll('input[name="units"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.settings.units = e.target.value;
                this.saveSettings();
            });
        });

        document.getElementById('sample-rate').addEventListener('change', (e) => {
            this.settings.sampleRate = parseInt(e.target.value);
            sensorManager.setSampleRate(this.settings.sampleRate);
            this.saveSettings();
        });

        document.getElementById('filter-slider').addEventListener('input', (e) => {
            this.settings.filterStrength = parseFloat(e.target.value);
            document.getElementById('filter-value').textContent = this.settings.filterStrength.toFixed(1);
            sensorManager.setFilterStrength(this.settings.filterStrength);
            this.saveSettings();
        });

        document.getElementById('record-btn').addEventListener('click', () => {
            this.toggleRecording();
        });

        document.getElementById('export-btn').addEventListener('click', () => {
            this.exportData();
        });

        document.getElementById('clear-data-btn').addEventListener('click', () => {
            if (confirm('Are you sure you want to clear all data?')) {
                storage.clearAll();
                this.recordedData = [];
                this.stats = { min: Infinity, max: -Infinity, sum: 0, count: 0 };
            }
        });

        // 3D controls
        const resetCameraBtn = document.getElementById('reset-camera');
        if (resetCameraBtn) {
            resetCameraBtn.addEventListener('click', () => {
                if (this.visualization3D) {
                    this.visualization3D.resetCamera();
                }
            });
        }

        const vizStyleSelect = document.getElementById('viz-style');
        if (vizStyleSelect) {
            vizStyleSelect.addEventListener('change', (e) => {
                if (this.visualization3D) {
                    this.visualization3D.setVisualizationStyle(e.target.value);
                }
            });
        }

        // Tutorial
        document.getElementById('tutorial-next')?.addEventListener('click', () => {
            this.nextTutorialSlide();
        });

        document.getElementById('tutorial-prev')?.addEventListener('click', () => {
            this.prevTutorialSlide();
        });

        document.getElementById('tutorial-skip')?.addEventListener('click', () => {
            this.hideTutorial();
        });
    }

    switchMode(mode) {
        // Update UI
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-mode="${mode}"]`)?.classList.add('active');

        document.querySelectorAll('.mode-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`mode-${mode}`)?.classList.add('active');

        this.currentMode = mode;

        // Apply theme if needed
        if (mode === 'ghost') {
            document.body.classList.add('ghost-theme');
        } else {
            document.body.classList.remove('ghost-theme');
        }

        // Start audio for new mode
        if (this.settings.audioEnabled) {
            audioManager.start();
        }
    }

    handleSensorData(reading) {
        // Apply sensitivity
        const adjustedReading = {
            x: reading.x * this.settings.sensitivity,
            y: reading.y * this.settings.sensitivity,
            z: reading.z * this.settings.sensitivity,
            magnitude: reading.magnitude * this.settings.sensitivity,
            timestamp: reading.timestamp
        };

        // Update stats
        this.updateStats(adjustedReading.magnitude);

        // Update current mode display
        this.updateCurrentMode(adjustedReading);

        // Update audio
        if (this.settings.audioEnabled) {
            audioManager.update(adjustedReading.magnitude, this.currentMode);
        }

        // Record data if recording
        if (this.isRecording) {
            this.recordedData.push({
                ...adjustedReading,
                mode: this.currentMode
            });
        }

        // Update 3D visualization
        if (this.visualization3D && this.currentMode === '3d') {
            this.visualization3D.update(adjustedReading);
        }
    }

    updateCurrentMode(reading) {
        const value = this.settings.units === 'ut' ? reading.magnitude : Utils.utToMg(reading.magnitude);
        const unit = this.settings.units === 'ut' ? 'μT' : 'mG';

        switch (this.currentMode) {
            case 'scanner':
                this.updateScannerMode(reading, value, unit);
                break;
            case 'ghost':
                this.updateGhostMode(reading, value, unit);
                break;
            case 'metal':
                this.updateMetalMode(reading, value, unit);
                break;
            case 'wiring':
                this.updateWiringMode(reading, value, unit);
                break;
            case 'device':
                this.updateDeviceMode(reading, value, unit);
                break;
        }

        // Update status bar
        document.getElementById('status-reading').textContent = 
            Utils.formatNumber(value, 2) + ' ' + unit;
    }

    updateScannerMode(reading, value, unit) {
        // Update gauge
        chartManager.updateGauge(reading.magnitude);

        // Update axis values
        const x = this.settings.units === 'ut' ? reading.x : Utils.utToMg(reading.x);
        const y = this.settings.units === 'ut' ? reading.y : Utils.utToMg(reading.y);
        const z = this.settings.units === 'ut' ? reading.z : Utils.utToMg(reading.z);

        document.getElementById('axis-x').textContent = Utils.formatNumber(x, 2);
        document.getElementById('axis-y').textContent = Utils.formatNumber(y, 2);
        document.getElementById('axis-z').textContent = Utils.formatNumber(z, 2);

        // Update stats
        const min = this.settings.units === 'ut' ? this.stats.min : Utils.utToMg(this.stats.min);
        const max = this.settings.units === 'ut' ? this.stats.max : Utils.utToMg(this.stats.max);
        const avg = this.settings.units === 'ut' 
            ? (this.stats.sum / this.stats.count) 
            : Utils.utToMg(this.stats.sum / this.stats.count);

        document.getElementById('stat-min').textContent = Utils.formatNumber(min, 2);
        document.getElementById('stat-max').textContent = Utils.formatNumber(max, 2);
        document.getElementById('stat-avg').textContent = Utils.formatNumber(avg, 2);

        // Update compass
        chartManager.updateCompass(reading.x, reading.y, reading.z);

        // Update waveform
        chartManager.updateWaveform(reading.magnitude);

        // Update main value display
        document.getElementById('em-value').textContent = Utils.formatNumber(value, 1);
    }

    updateGhostMode(reading, value, unit) {
        // Update K2 meter bars
        const bars = document.querySelectorAll('.k2-bar');
        const level = Math.min(Math.floor((reading.magnitude / 500) * 5), 4);
        bars.forEach((bar, index) => {
            if (index <= level) {
                bar.classList.add('active');
            } else {
                bar.classList.remove('active');
            }
        });

        // Update activity level
        const history = sensorManager.getHistory(100);
        const activityLevel = analysis.calculateActivityLevel(history);
        document.getElementById('activity-fill').style.width = activityLevel + '%';
        document.getElementById('activity-percent').textContent = Math.round(activityLevel) + '%';

        // Detect anomalies
        const anomalies = analysis.detectAnomalies(history);
        if (anomalies.length > 0) {
            const latest = anomalies[anomalies.length - 1];
            this.addAnomalyLog(latest);
            audioManager.playAnomalyAlert();

            // Vibrate on mobile
            if (navigator.vibrate) {
                navigator.vibrate(200);
            }
        }

        // Update chart
        const chartData = history.map(r => r.magnitude);
        const labels = history.map((r, i) => i);
        chartManager.updateTimeSeriesChart('ghost-chart-canvas', chartData, labels);
    }

    updateMetalMode(reading, value, unit) {
        // Update proximity meter
        chartManager.updateProximityMeter(reading.magnitude, 500);

        // Update text
        if (reading.magnitude > 200) {
            document.getElementById('proximity-text').textContent = 'Metal Detected!';
            document.getElementById('proximity-text').style.color = '#ff0040';
        } else if (reading.magnitude > 100) {
            document.getElementById('proximity-text').textContent = 'Metal Nearby';
            document.getElementById('proximity-text').style.color = '#ffd700';
        } else {
            document.getElementById('proximity-text').textContent = 'No Metal Detected';
            document.getElementById('proximity-text').style.color = '#00d4ff';
        }

        // Animate target indicator
        const targetRing = document.querySelector('.target-ring');
        if (targetRing && reading.magnitude > 50) {
            const intensity = Math.min(reading.magnitude / 500, 1);
            targetRing.style.transform = `scale(${1 + intensity * 0.2})`;
            targetRing.style.opacity = (0.5 + intensity * 0.5).toString();
        }
    }

    updateWiringMode(reading, value, unit) {
        const history = sensorManager.getHistory(100);
        const acPattern = analysis.detectACPattern(history, this.settings.sampleRate);

        // Update frequency display
        if (acPattern && acPattern.detected) {
            document.getElementById('ac-frequency').textContent = acPattern.frequency + ' Hz';
            
            // Update warning
            const warningEl = document.getElementById('ac-warning');
            if (reading.magnitude > 500) {
                warningEl.textContent = '⚠️ HIGH VOLTAGE DETECTED - STAY CLEAR';
                warningEl.className = 'ac-warning danger';
            } else if (reading.magnitude > 200) {
                warningEl.textContent = '⚡ Electrical field detected';
                warningEl.className = 'ac-warning warning';
            } else {
                warningEl.textContent = '✓ Safe';
                warningEl.className = 'ac-warning safe';
            }
        } else {
            document.getElementById('ac-frequency').textContent = 'No AC detected';
            document.getElementById('ac-warning').textContent = '✓ No electrical field';
            document.getElementById('ac-warning').className = 'ac-warning safe';
        }

        document.getElementById('ac-strength').textContent = Utils.formatNumber(value, 2) + ' ' + unit;

        // Update chart
        const chartData = history.map(r => r.magnitude);
        const labels = history.map((r, i) => i);
        chartManager.updateTimeSeriesChart('wiring-chart-canvas', chartData, labels);
    }

    updateDeviceMode(reading, value, unit) {
        const history = sensorManager.getHistory(50);
        if (history.length < 20) return;

        // Identify device
        const deviceInfo = analysis.identifyDevicePattern(history);
        
        if (deviceInfo) {
            // Update device list
            const deviceList = document.getElementById('device-list');
            if (deviceList.querySelector('.empty-state')) {
                deviceList.innerHTML = '';
            }

            // Check if device already in list
            let deviceItem = deviceList.querySelector(`[data-device-type="${deviceInfo.type}"]`);
            if (!deviceItem) {
                deviceItem = document.createElement('div');
                deviceItem.className = 'device-item';
                deviceItem.dataset.deviceType = deviceInfo.type;
                deviceList.appendChild(deviceItem);
            }

            const distance = Utils.estimateDistance(
                reading.magnitude,
                100, // Assume calibration at 100μT
                0.5  // At 0.5m distance
            );

            deviceItem.innerHTML = `
                <div>
                    <h4>${deviceInfo.type}</h4>
                    <p>Confidence: ${Math.round(deviceInfo.confidence * 100)}%</p>
                </div>
                <div class="device-distance">
                    ${distance ? Utils.formatNumber(distance, 2) + 'm' : 'N/A'}
                </div>
            `;
        }

        // Update chart
        const chartData = history.map(r => r.magnitude);
        const labels = history.map((r, i) => i);
        chartManager.updateTimeSeriesChart('device-chart-canvas', chartData, labels);
    }

    updateStats(value) {
        if (value < this.stats.min) this.stats.min = value;
        if (value > this.stats.max) this.stats.max = value;
        this.stats.sum += value;
        this.stats.count++;
    }

    addAnomalyLog(anomaly) {
        const log = document.getElementById('anomaly-list');
        const item = document.createElement('div');
        item.className = 'anomaly-item';
        item.innerHTML = `
            <strong>${new Date(anomaly.timestamp).toLocaleTimeString()}</strong> - 
            ${anomaly.type === 'spike' ? '🔺 Spike' : '🔻 Drop'} detected: 
            ${Utils.formatNumber(anomaly.value, 2)} μT (Z-score: ${Utils.formatNumber(anomaly.zScore, 2)})
        `;
        log.insertBefore(item, log.firstChild);

        // Keep only last 20 items
        while (log.children.length > 20) {
            log.removeChild(log.lastChild);
        }
    }

    async calibrate() {
        const btn = document.getElementById('calibrate-btn');
        btn.disabled = true;
        btn.textContent = 'Calibrating...';

        try {
            await sensorManager.calibrate(5000);
            alert('Calibration complete!');
        } catch (error) {
            alert('Calibration failed: ' + error.message);
        } finally {
            btn.disabled = false;
            btn.textContent = 'Calibrate Now';
        }
    }

    toggleRecording() {
        this.isRecording = !this.isRecording;
        const btn = document.getElementById('record-btn');
        
        if (this.isRecording) {
            this.recordedData = [];
            btn.textContent = 'Stop Recording';
            btn.classList.add('btn-danger');
            document.getElementById('status-recording').textContent = 'On';
        } else {
            btn.textContent = 'Start Recording';
            btn.classList.remove('btn-danger');
            document.getElementById('status-recording').textContent = 'Off';
            
            // Save recording
            if (this.recordedData.length > 0) {
                storage.saveRecording(this.recordedData);
            }
        }
    }

    exportData() {
        const history = sensorManager.getHistory(1000);
        if (history.length === 0) {
            alert('No data to export');
            return;
        }

        // Convert to export format
        const exportData = history.map(r => ({
            timestamp: new Date(r.timestamp).toISOString(),
            x: r.x,
            y: r.y,
            z: r.z,
            magnitude: r.magnitude
        }));

        // Export as CSV
        const filename = `em-detector-${new Date().toISOString().split('T')[0]}.csv`;
        Utils.downloadCSV(exportData, filename);
    }

    updateStatus(status, text) {
        const indicator = document.getElementById('status-indicator');
        const statusDot = indicator.querySelector('.status-dot');
        const statusText = document.getElementById('status-text');

        statusText.textContent = text;
        if (status === 'active') {
            statusDot.classList.add('active');
        } else {
            statusDot.classList.remove('active');
        }
    }

    startMainLoop() {
        const loop = () => {
            // Update FPS
            this.frameCount++;
            const now = Date.now();
            if (now - this.lastFPSTime >= 1000) {
                this.fps = this.frameCount;
                this.frameCount = 0;
                this.lastFPSTime = now;
                document.getElementById('status-fps').textContent = this.fps;
            }

            // Update sample count
            const sampleCount = sensorManager.dataHistory.length;
            document.getElementById('status-samples').textContent = sampleCount;

            requestAnimationFrame(loop);
        };

        loop();
    }

    handleSensorError(error) {
        console.error('Sensor error:', error);
        // Don't show error if we're in simulation mode (it's expected)
        if (!sensorManager.isSimulationMode()) {
            this.showError('Sensor error: ' + error.message);
            this.updateStatus('error', 'Error');
        }
    }

    showError(message) {
        document.getElementById('error-message').textContent = message;
        document.getElementById('error-modal').classList.remove('hidden');
    }

    showDemoModeIndicator() {
        const statusIndicator = document.getElementById('status-indicator');
        const statusText = document.getElementById('status-text');
        const statusDot = statusIndicator.querySelector('.status-dot');
        
        statusText.textContent = 'Demo Mode';
        statusText.style.color = '#ffd700';
        statusDot.style.background = '#ffd700';
        statusDot.classList.add('active');
        
        // Add demo badge
        let demoBadge = document.getElementById('demo-badge');
        if (!demoBadge) {
            demoBadge = document.createElement('span');
            demoBadge.id = 'demo-badge';
            demoBadge.className = 'demo-badge';
            demoBadge.textContent = 'DEMO';
            demoBadge.style.cssText = `
                background: #ffd700;
                color: #000;
                padding: 2px 8px;
                border-radius: 4px;
                font-size: 0.75rem;
                font-weight: bold;
                margin-left: 8px;
            `;
            statusIndicator.appendChild(demoBadge);
        }

        // Show demo status in footer
        const demoStatusItem = document.getElementById('demo-status-item');
        if (demoStatusItem) {
            demoStatusItem.style.display = 'flex';
        }

        // Add demo controls to settings panel
        this.addDemoControls();
    }

    addDemoControls() {
        const settingsContent = document.querySelector('.panel-content');
        
        // Check if demo section already exists
        if (document.getElementById('demo-controls-section')) return;

        const demoSection = document.createElement('section');
        demoSection.id = 'demo-controls-section';
        demoSection.className = 'settings-section';
        demoSection.innerHTML = `
            <h3>Demo Mode Controls</h3>
            <p class="setting-desc" style="color: #ffd700;">
                ⚠️ No sensors detected. Using simulated data for testing.
            </p>
            <div style="margin-top: 1rem;">
                <label style="display: block; margin-bottom: 0.5rem;">
                    Simulated Field Strength:
                    <span id="demo-field-value" class="slider-value">45</span> μT
                </label>
                <input type="range" id="demo-field-slider" min="20" max="500" value="45" step="5" 
                    style="width: 100%; margin-bottom: 1rem;">
            </div>
            <button id="demo-anomaly-btn" class="btn-secondary" style="width: 100%; margin-top: 0.5rem;">
                Trigger Anomaly (Test)
            </button>
        `;

        // Insert after calibration section
        const calibrationSection = settingsContent.querySelector('.settings-section');
        settingsContent.insertBefore(demoSection, calibrationSection.nextSibling);

        // Add event listeners
        const fieldSlider = document.getElementById('demo-field-slider');
        const fieldValue = document.getElementById('demo-field-value');
        const anomalyBtn = document.getElementById('demo-anomaly-btn');

        fieldSlider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            fieldValue.textContent = value;
            sensorManager.setSimulationTarget(value);
        });

        anomalyBtn.addEventListener('click', () => {
            sensorManager.triggerSimulationAnomaly(100);
            anomalyBtn.textContent = 'Anomaly Triggered!';
            setTimeout(() => {
                anomalyBtn.textContent = 'Trigger Anomaly (Test)';
            }, 1000);
        });
    }

    hideLoadingScreen() {
        setTimeout(() => {
            document.getElementById('loading-screen').classList.add('hidden');
        }, 1000);
    }

    showTutorial() {
        document.getElementById('tutorial-overlay').classList.remove('hidden');
    }

    hideTutorial() {
        document.getElementById('tutorial-overlay').classList.add('hidden');
        storage.saveSettingLocal('hasSeenTutorial', true);
    }

    nextTutorialSlide() {
        const slides = document.querySelectorAll('.tutorial-slide');
        const active = document.querySelector('.tutorial-slide.active');
        const currentIndex = parseInt(active.dataset.slide);
        
        if (currentIndex < slides.length - 1) {
            active.classList.remove('active');
            slides[currentIndex + 1].classList.add('active');
        } else {
            this.hideTutorial();
        }
    }

    prevTutorialSlide() {
        const slides = document.querySelectorAll('.tutorial-slide');
        const active = document.querySelector('.tutorial-slide.active');
        const currentIndex = parseInt(active.dataset.slide);
        
        if (currentIndex > 0) {
            active.classList.remove('active');
            slides[currentIndex - 1].classList.add('active');
        }
    }

    applyColorScheme() {
        // Apply color scheme changes
        // This can be extended to change CSS variables
    }

    async loadSettings() {
        // Load settings from storage
        this.settings.sensitivity = await storage.getSetting('sensitivity', 1.0);
        this.settings.audioEnabled = await storage.getSetting('audioEnabled', true);
        this.settings.volume = await storage.getSetting('volume', 0.5);
        this.settings.units = await storage.getSetting('units', 'ut');
        this.settings.sampleRate = await storage.getSetting('sampleRate', 60);
        this.settings.filterStrength = await storage.getSetting('filterStrength', 0.2);
        this.settings.colorScheme = await storage.getSetting('colorScheme', 'default');

        // Apply settings to UI
        document.getElementById('sensitivity-slider').value = this.settings.sensitivity;
        document.getElementById('sensitivity-value').textContent = this.settings.sensitivity.toFixed(1);
        document.getElementById('audio-toggle').checked = this.settings.audioEnabled;
        document.getElementById('volume-slider').value = this.settings.volume * 100;
        document.getElementById('volume-value').textContent = Math.round(this.settings.volume * 100) + '%';
        document.querySelector(`input[name="units"][value="${this.settings.units}"]`).checked = true;
        document.getElementById('sample-rate').value = this.settings.sampleRate;
        document.getElementById('filter-slider').value = this.settings.filterStrength;
        document.getElementById('filter-value').textContent = this.settings.filterStrength.toFixed(1);
        document.getElementById('color-scheme').value = this.settings.colorScheme;

        // Apply to managers
        audioManager.setEnabled(this.settings.audioEnabled);
        audioManager.setVolume(this.settings.volume);
        sensorManager.setSampleRate(this.settings.sampleRate);
        sensorManager.setFilterStrength(this.settings.filterStrength);
    }

    saveSettings() {
        Object.keys(this.settings).forEach(key => {
            storage.saveSetting(key, this.settings[key]);
        });
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new EMFieldDetectorApp();
});

