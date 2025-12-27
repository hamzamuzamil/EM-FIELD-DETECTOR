// ===== SENSOR INTEGRATION MODULE =====

class SensorManager {
    constructor() {
        this.magnetometer = null;
        this.accelerometer = null;
        this.gyroscope = null;
        this.orientationData = null;
        this.isRunning = false;
        this.sampleRate = 60;
        this.callbacks = {
            data: null,
            error: null
        };

        // Current readings
        this.currentReading = {
            x: 0,
            y: 0,
            z: 0,
            magnitude: 0,
            timestamp: Date.now()
        };

        // Filter
        this.filterX = Utils.createEMA(0.2);
        this.filterY = Utils.createEMA(0.2);
        this.filterZ = Utils.createEMA(0.2);

        // Calibration
        this.calibration = {
            offsetX: 0,
            offsetY: 0,
            offsetZ: 0,
            baseline: 0
        };

        // Data history for analysis
        this.dataHistory = [];
        this.maxHistoryLength = 1000;

        // Simulation mode (for desktop browsers without sensors)
        this.simulationMode = false;
        this.simulationInterval = null;
        this.simulationBaseValue = 45; // Earth's field baseline (~45 μT)
        this.simulationTarget = this.simulationBaseValue;
        this.simulationNoise = 2; // Random noise level
        this.simulationAnomaly = null; // For testing anomaly detection
    }

    /**
     * Request sensor permissions and initialize sensors
     */
    async initialize() {
        try {
            // Try Generic Sensor API first (Chrome/Edge)
            if ('Magnetometer' in window) {
                try {
                    await this.initGenericSensorAPI();
                    return true;
                } catch (error) {
                    console.warn('Generic Sensor API failed, trying fallback:', error);
                }
            } 
            
            // Fallback to DeviceMotion API
            if ('DeviceMotionEvent' in window || 'ondevicemotion' in window) {
                try {
                    await this.initDeviceMotionAPI();
                    return true;
                } catch (error) {
                    console.warn('DeviceMotion API failed:', error);
                }
            }

            // If all sensors fail, use simulation mode
            console.info('No sensors available, starting in DEMO/SIMULATION mode');
            this.simulationMode = true;
            this.initSimulationMode();
            return true;
        } catch (error) {
            console.error('Sensor initialization error:', error);
            // Fall back to simulation mode instead of failing
            console.info('Falling back to DEMO/SIMULATION mode');
            this.simulationMode = true;
            this.initSimulationMode();
            return true;
        }
    }

    /**
     * Initialize simulation mode (for desktop browsers without sensors)
     */
    initSimulationMode() {
        // Set calibration baseline
        this.calibration.baseline = this.simulationBaseValue;
        
        console.log('Demo/Simulation mode active - Generating realistic EM field data for testing');
    }

    /**
     * Generate simulated magnetometer reading
     */
    generateSimulatedReading() {
        // Simulate realistic EM field variations
        // Earth's field with random variations and periodic patterns
        
        // Base field strength (Earth's magnetic field ~45 μT)
        let magnitude = this.simulationBaseValue;
        
        // Smooth transition to target value
        this.simulationBaseValue += (this.simulationTarget - this.simulationBaseValue) * 0.1;
        
        // Add periodic variations (simulate AC fields, device interference)
        const time = Date.now() / 1000;
        const acField = Math.sin(time * 2 * Math.PI * 60) * 10; // 60Hz AC field
        magnitude += acField;
        
        // Add random noise
        magnitude += (Math.random() - 0.5) * this.simulationNoise;
        
        // Simulate anomalies occasionally
        if (this.simulationAnomaly) {
            magnitude += this.simulationAnomaly;
            this.simulationAnomaly *= 0.9; // Decay
            if (Math.abs(this.simulationAnomaly) < 1) {
                this.simulationAnomaly = null;
            }
        } else if (Math.random() < 0.01) {
            // Random anomaly spike (1% chance per frame)
            this.simulationAnomaly = (Math.random() - 0.5) * 100;
        }
        
        // Convert magnitude to 3-axis components (simplified model)
        const angle = time * 0.5; // Slow rotation
        const x = magnitude * Math.cos(angle) * 0.7 + (Math.random() - 0.5) * 5;
        const y = magnitude * Math.sin(angle) * 0.7 + (Math.random() - 0.5) * 5;
        const z = magnitude * 0.5 + (Math.random() - 0.5) * 5;
        
        // Calculate actual magnitude from components
        const actualMagnitude = Utils.magnitude(x, y, z);
        
        this.handleMagnetometerReading(x, y, z);
    }

    /**
     * Set simulation target value (for testing different field strengths)
     */
    setSimulationTarget(value) {
        this.simulationTarget = value;
    }

    /**
     * Trigger simulation anomaly (for testing)
     */
    triggerSimulationAnomaly(strength = 50) {
        this.simulationAnomaly = strength;
    }

    /**
     * Initialize using Generic Sensor API (preferred)
     */
    async initGenericSensorAPI() {
        try {
            // Request permissions if needed
            if (navigator.permissions) {
                try {
                    const status = await navigator.permissions.query({ name: 'magnetometer' });
                    if (status.state === 'denied') {
                        throw new Error('Magnetometer permission denied');
                    }
                } catch (e) {
                    // Permission query may not be supported, continue anyway
                }
            }

            // Initialize magnetometer
            this.magnetometer = new Magnetometer({ frequency: this.sampleRate });
            
            this.magnetometer.addEventListener('reading', () => {
                this.handleMagnetometerReading(
                    this.magnetometer.x,
                    this.magnetometer.y,
                    this.magnetometer.z
                );
            });

            this.magnetometer.addEventListener('error', (event) => {
                this.handleError(event.error);
            });

            // Initialize accelerometer if available
            try {
                this.accelerometer = new Accelerometer({ frequency: this.sampleRate });
                this.accelerometer.addEventListener('reading', () => {
                    this.handleAccelerometerReading(
                        this.accelerometer.x,
                        this.accelerometer.y,
                        this.accelerometer.z
                    );
                });
            } catch (e) {
                console.warn('Accelerometer not available:', e);
            }

            // Initialize gyroscope if available
            try {
                this.gyroscope = new Gyroscope({ frequency: this.sampleRate });
                this.gyroscope.addEventListener('reading', () => {
                    // Store for orientation calculations
                    this.orientationData = {
                        gyro: {
                            x: this.gyroscope.x,
                            y: this.gyroscope.y,
                            z: this.gyroscope.z
                        }
                    };
                });
            } catch (e) {
                console.warn('Gyroscope not available:', e);
            }

        } catch (error) {
            throw new Error(`Generic Sensor API initialization failed: ${error.message}`);
        }
    }

    /**
     * Initialize using DeviceMotion API (fallback)
     */
    async initDeviceMotionAPI() {
        return new Promise((resolve, reject) => {
            if (!window.DeviceMotionEvent) {
                reject(new Error('DeviceMotionEvent not supported'));
                return;
            }

            // Request permission on iOS 13+
            if (typeof DeviceMotionEvent.requestPermission === 'function') {
                DeviceMotionEvent.requestPermission()
                    .then(permission => {
                        if (permission === 'granted') {
                            this.setupDeviceMotionListeners();
                            resolve();
                        } else {
                            reject(new Error('Device motion permission denied'));
                        }
                    })
                    .catch(reject);
            } else {
                this.setupDeviceMotionListeners();
                resolve();
            }
        });
    }

    setupDeviceMotionListeners() {
        window.addEventListener('devicemotion', (event) => {
            // Extract magnetometer data (if available)
            if (event.rotationRate) {
                // Use rotation rate as proxy for orientation changes
                // This is a fallback, not ideal but better than nothing
                const x = event.rotationRate.alpha || 0;
                const y = event.rotationRate.beta || 0;
                const z = event.rotationRate.gamma || 0;
                
                // Convert rotation rate to approximate magnetic field
                // This is a rough approximation
                this.handleMagnetometerReading(x * 10, y * 10, z * 10);
            }

            if (event.accelerationIncludingGravity) {
                const accel = event.accelerationIncludingGravity;
                this.handleAccelerometerReading(accel.x, accel.y, accel.z);
            }
        });

        // Also listen for device orientation
        window.addEventListener('deviceorientation', (event) => {
            if (event.alpha !== null) {
                // Use compass heading as proxy
                const heading = event.alpha;
                // Approximate magnetic field based on orientation
                const x = Math.sin((heading * Math.PI) / 180) * 50;
                const y = Math.cos((heading * Math.PI) / 180) * 50;
                const z = (event.beta || 0) * 0.5;
                
                this.handleMagnetometerReading(x, y, z);
            }
        });
    }

    /**
     * Handle magnetometer reading
     */
    handleMagnetometerReading(x, y, z) {
        // Apply calibration offsets
        const calibratedX = x - this.calibration.offsetX;
        const calibratedY = y - this.calibration.offsetY;
        const calibratedZ = z - this.calibration.offsetZ;

        // Apply filter
        const filteredX = this.filterX(calibratedX);
        const filteredY = this.filterY(calibratedY);
        const filteredZ = this.filterZ(calibratedZ);

        // Calculate magnitude
        const magnitude = Utils.magnitude(filteredX, filteredY, filteredZ);

        // Update current reading
        this.currentReading = {
            x: filteredX,
            y: filteredY,
            z: filteredZ,
            magnitude: magnitude,
            timestamp: Date.now()
        };

        // Add to history
        this.dataHistory.push({
            ...this.currentReading,
            timestamp: Date.now()
        });

        // Maintain history length
        if (this.dataHistory.length > this.maxHistoryLength) {
            this.dataHistory.shift();
        }

        // Call callback
        if (this.callbacks.data) {
            this.callbacks.data(this.currentReading);
        }
    }

    /**
     * Handle accelerometer reading
     */
    handleAccelerometerReading(x, y, z) {
        if (!this.orientationData) {
            this.orientationData = {};
        }
        this.orientationData.accel = { x, y, z };
    }

    /**
     * Start sensor readings
     */
    async start() {
        if (this.isRunning) return;

        if (this.simulationMode) {
            // Start simulation loop
            const interval = 1000 / this.sampleRate; // ms per sample
            this.simulationInterval = setInterval(() => {
                this.generateSimulatedReading();
            }, interval);
            this.isRunning = true;
            return true;
        }

        try {
            if (this.magnetometer) {
                this.magnetometer.start();
            }
            if (this.accelerometer) {
                this.accelerometer.start();
            }
            if (this.gyroscope) {
                this.gyroscope.start();
            }

            this.isRunning = true;
            return true;
        } catch (error) {
            this.handleError(error);
            return false;
        }
    }

    /**
     * Stop sensor readings
     */
    stop() {
        if (this.simulationMode) {
            if (this.simulationInterval) {
                clearInterval(this.simulationInterval);
                this.simulationInterval = null;
            }
            this.isRunning = false;
            return;
        }

        if (this.magnetometer) {
            this.magnetometer.stop();
        }
        if (this.accelerometer) {
            this.accelerometer.stop();
        }
        if (this.gyroscope) {
            this.gyroscope.stop();
        }

        this.isRunning = false;
    }

    /**
     * Calibrate sensors (establish baseline)
     */
    async calibrate(duration = 5000) {
        return new Promise((resolve) => {
            const samples = [];
            const startTime = Date.now();

            const originalCallback = this.callbacks.data;
            this.callbacks.data = (reading) => {
                samples.push(reading.magnitude);

                if (Date.now() - startTime >= duration) {
                    // Calculate baseline
                    const sum = samples.reduce((a, b) => a + b, 0);
                    const avg = sum / samples.length;

                    // Calculate offsets (assuming device is stationary)
                    this.calibration.offsetX = samples.reduce((sum, _, i) => {
                        const data = this.dataHistory[this.dataHistory.length - samples.length + i];
                        return sum + (data ? data.x : 0);
                    }, 0) / samples.length;

                    this.calibration.offsetY = samples.reduce((sum, _, i) => {
                        const data = this.dataHistory[this.dataHistory.length - samples.length + i];
                        return sum + (data ? data.y : 0);
                    }, 0) / samples.length;

                    this.calibration.offsetZ = samples.reduce((sum, _, i) => {
                        const data = this.dataHistory[this.dataHistory.length - samples.length + i];
                        return sum + (data ? data.z : 0);
                    }, 0) / samples.length;

                    this.calibration.baseline = avg;

                    // Restore callback
                    this.callbacks.data = originalCallback;

                    // Save calibration
                    storage.saveCalibration(this.calibration);

                    resolve(this.calibration);
                }
            };

            // If calibration completes, ensure callback is restored
            setTimeout(() => {
                if (this.callbacks.data !== originalCallback) {
                    this.callbacks.data = originalCallback;
                }
            }, duration + 1000);
        });
    }

    /**
     * Load saved calibration
     */
    async loadCalibration() {
        try {
            const saved = await storage.getLatestCalibration();
            if (saved) {
                this.calibration = {
                    offsetX: saved.offsetX || 0,
                    offsetY: saved.offsetY || 0,
                    offsetZ: saved.offsetZ || 0,
                    baseline: saved.baseline || 0
                };
                return this.calibration;
            }
        } catch (e) {
            console.error('Failed to load calibration:', e);
        }
        return null;
    }

    /**
     * Set data callback
     */
    onData(callback) {
        this.callbacks.data = callback;
    }

    /**
     * Set error callback
     */
    onError(callback) {
        this.callbacks.error = callback;
    }

    /**
     * Handle errors
     */
    handleError(error) {
        console.error('Sensor error:', error);
        if (this.callbacks.error) {
            this.callbacks.error(error);
        }
    }

    /**
     * Get current reading
     */
    getCurrentReading() {
        return { ...this.currentReading };
    }

    /**
     * Get data history
     */
    getHistory(length = 100) {
        return this.dataHistory.slice(-length);
    }

    /**
     * Clear history
     */
    clearHistory() {
        this.dataHistory = [];
    }

    /**
     * Set sample rate
     */
    setSampleRate(rate) {
        this.sampleRate = rate;
        // Note: Changing sample rate requires reinitializing sensors
        // This is a limitation of the Generic Sensor API
    }

    /**
     * Set filter strength (alpha value for EMA)
     */
    setFilterStrength(alpha) {
        this.filterX = Utils.createEMA(alpha);
        this.filterY = Utils.createEMA(alpha);
        this.filterZ = Utils.createEMA(alpha);
    }

    /**
     * Check if in simulation mode
     */
    isSimulationMode() {
        return this.simulationMode;
    }
}

// Create singleton instance
const sensorManager = new SensorManager();

