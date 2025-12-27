// ===== UTILITY FUNCTIONS =====

class Utils {
    /**
     * Convert microteslas to milligauss
     * 1 μT = 10 mG
     */
    static utToMg(ut) {
        return ut * 10;
    }

    /**
     * Convert milligauss to microteslas
     */
    static mgToUt(mg) {
        return mg / 10;
    }

    /**
     * Calculate magnitude from 3-axis vector
     */
    static magnitude(x, y, z) {
        return Math.sqrt(x * x + y * y + z * z);
    }

    /**
     * Exponential Moving Average filter
     */
    static createEMA(alpha = 0.2) {
        let lastValue = null;
        return (newValue) => {
            if (lastValue === null) {
                lastValue = newValue;
            } else {
                lastValue = alpha * newValue + (1 - alpha) * lastValue;
            }
            return lastValue;
        };
    }

    /**
     * Simple Kalman filter implementation
     */
    static createKalmanFilter(processNoise = 0.01, measurementNoise = 0.25) {
        let errorCovariance = 1;
        let estimatedValue = 0;

        return (measurement) => {
            // Prediction
            const predictedErrorCovariance = errorCovariance + processNoise;

            // Update
            const kalmanGain = predictedErrorCovariance / (predictedErrorCovariance + measurementNoise);
            estimatedValue = estimatedValue + kalmanGain * (measurement - estimatedValue);
            errorCovariance = (1 - kalmanGain) * predictedErrorCovariance;

            return estimatedValue;
        };
    }

    /**
     * Calculate distance using inverse square law
     * distance = sqrt(calibration_strength / current_strength) * calibration_distance
     */
    static estimateDistance(currentStrength, calibrationStrength, calibrationDistance) {
        if (currentStrength <= 0 || calibrationStrength <= 0) return null;
        return Math.sqrt(calibrationStrength / currentStrength) * calibrationDistance;
    }

    /**
     * Detect AC frequency (50Hz or 60Hz) from time-series data
     */
    static detectACFrequency(data, sampleRate) {
        // Simple peak detection in frequency domain
        // For production, use proper FFT
        if (data.length < sampleRate) return null;

        // Calculate derivative to find oscillations
        const derivatives = [];
        for (let i = 1; i < data.length; i++) {
            derivatives.push(Math.abs(data[i] - data[i - 1]));
        }

        // Count zero crossings (rough frequency estimate)
        let crossings = 0;
        const threshold = (Math.max(...derivatives) + Math.min(...derivatives)) / 2;
        for (let i = 1; i < derivatives.length; i++) {
            if ((derivatives[i - 1] < threshold && derivatives[i] >= threshold) ||
                (derivatives[i - 1] >= threshold && derivatives[i] < threshold)) {
                crossings++;
            }
        }

        const estimatedFreq = (crossings / 2) * (sampleRate / data.length);
        
        // Check if it's close to 50Hz or 60Hz
        if (Math.abs(estimatedFreq - 50) < 10) return 50;
        if (Math.abs(estimatedFreq - 60) < 10) return 60;
        return null;
    }

    /**
     * Format number with appropriate precision
     */
    static formatNumber(value, decimals = 2) {
        return value.toFixed(decimals);
    }

    /**
     * Clamp value between min and max
     */
    static clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    /**
     * Linear interpolation
     */
    static lerp(a, b, t) {
        return a + (b - a) * t;
    }

    /**
     * Map value from one range to another
     */
    static map(value, inMin, inMax, outMin, outMax) {
        return (value - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
    }

    /**
     * Get color based on EM field strength
     */
    static getFieldColor(strength) {
        // Earth's field: ~25-65 μT (blue)
        // Normal devices: ~50-200 μT (green)
        // Strong sources: ~200-500 μT (yellow)
        // Very strong: >500 μT (red)
        
        if (strength < 50) return '#00d4ff'; // Blue
        if (strength < 200) return '#39ff14'; // Green
        if (strength < 500) return '#ffd700'; // Yellow
        return '#ff0040'; // Red
    }

    /**
     * Generate device signature from EM pattern
     */
    static generateDeviceSignature(readings) {
        if (readings.length < 10) return null;

        const mean = readings.reduce((a, b) => a + b, 0) / readings.length;
        const variance = readings.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / readings.length;
        const stdDev = Math.sqrt(variance);
        
        // Calculate pattern characteristics
        const peaks = readings.filter((val, i) => 
            i > 0 && i < readings.length - 1 && 
            val > readings[i - 1] && val > readings[i + 1] && val > mean + stdDev
        ).length;

        return {
            mean,
            stdDev,
            peaks,
            range: Math.max(...readings) - Math.min(...readings),
            stability: 1 - (stdDev / mean) // Higher = more stable
        };
    }

    /**
     * Identify device type from signature
     */
    static identifyDevice(signature) {
        if (!signature) return null;

        // Simple pattern matching (can be improved with ML)
        if (signature.mean < 30 && signature.stability > 0.8) {
            return { type: 'None/Ambient', confidence: 0.6 };
        }
        if (signature.mean > 50 && signature.mean < 150 && signature.peaks < 5) {
            return { type: 'Phone', confidence: 0.7 };
        }
        if (signature.mean > 100 && signature.mean < 300 && signature.peaks > 10) {
            return { type: 'Laptop', confidence: 0.75 };
        }
        if (signature.mean > 500 && signature.peaks > 20) {
            return { type: 'Microwave', confidence: 0.8 };
        }
        if (signature.range > 200 && signature.stability < 0.5) {
            return { type: 'Electrical Wiring', confidence: 0.65 };
        }

        return { type: 'Unknown Device', confidence: 0.5 };
    }

    /**
     * Download data as JSON
     */
    static downloadJSON(data, filename) {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    /**
     * Download data as CSV
     */
    static downloadCSV(data, filename) {
        if (!data || data.length === 0) return;

        const headers = Object.keys(data[0]);
        const csv = [
            headers.join(','),
            ...data.map(row => headers.map(header => row[header] || '').join(','))
        ].join('\n');

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    /**
     * Throttle function calls
     */
    static throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    /**
     * Debounce function calls
     */
    static debounce(func, wait) {
        let timeout;
        return function() {
            const context = this;
            const args = arguments;
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(context, args), wait);
        };
    }

    /**
     * Check if browser supports required APIs
     */
    static checkBrowserSupport() {
        const support = {
            magnetometer: 'Magnetometer' in window || 'ondevicemotion' in window,
            accelerometer: 'Accelerometer' in window || 'ondevicemotion' in window,
            gyroscope: 'Gyroscope' in window || 'ondeviceorientation' in window,
            webGL: !!document.createElement('canvas').getContext('webgl') || !!document.createElement('canvas').getContext('experimental-webgl'),
            audio: 'AudioContext' in window || 'webkitAudioContext' in window,
            indexedDB: 'indexedDB' in window,
            localStorage: 'localStorage' in window
        };

        support.all = Object.values(support).every(v => v === true);
        return support;
    }

    /**
     * Check if running on desktop (no sensors)
     */
    static isDesktopBrowser() {
        return !('Magnetometer' in window) && !('DeviceMotionEvent' in window);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Utils;
}

