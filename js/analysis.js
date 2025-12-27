// ===== ANALYSIS MODULE =====

class Analysis {
    constructor() {
        this.windowSize = 30; // For rolling statistics
    }

    /**
     * Calculate statistics from data array
     */
    calculateStats(data) {
        if (!data || data.length === 0) {
            return {
                mean: 0,
                median: 0,
                stdDev: 0,
                min: 0,
                max: 0,
                range: 0
            };
        }

        const values = data.map(d => typeof d === 'number' ? d : d.magnitude || d.value || 0);
        const sorted = [...values].sort((a, b) => a - b);

        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const median = sorted.length % 2 === 0
            ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
            : sorted[Math.floor(sorted.length / 2)];

        const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
        const stdDev = Math.sqrt(variance);

        return {
            mean: mean,
            median: median,
            stdDev: stdDev,
            min: Math.min(...values),
            max: Math.max(...values),
            range: Math.max(...values) - Math.min(...values)
        };
    }

    /**
     * Detect anomalies using statistical methods
     */
    detectAnomalies(data, threshold = 2) {
        if (!data || data.length < this.windowSize) {
            return [];
        }

        const anomalies = [];
        const values = data.map(d => typeof d === 'number' ? d : d.magnitude || d.value || 0);

        // Use rolling window
        for (let i = this.windowSize; i < values.length; i++) {
            const window = values.slice(i - this.windowSize, i);
            const stats = this.calculateStats(window);

            const current = values[i];
            const zScore = Math.abs((current - stats.mean) / (stats.stdDev || 1));

            if (zScore > threshold) {
                anomalies.push({
                    index: i,
                    value: current,
                    zScore: zScore,
                    timestamp: data[i].timestamp || Date.now(),
                    type: current > stats.mean ? 'spike' : 'drop'
                });
            }
        }

        return anomalies;
    }

    /**
     * Detect spikes (rapid increases)
     */
    detectSpikes(data, threshold = 50) {
        if (!data || data.length < 2) {
            return [];
        }

        const spikes = [];
        const values = data.map(d => typeof d === 'number' ? d : d.magnitude || d.value || 0);

        for (let i = 1; i < values.length; i++) {
            const derivative = values[i] - values[i - 1];
            if (derivative > threshold) {
                spikes.push({
                    index: i,
                    value: values[i],
                    change: derivative,
                    timestamp: data[i].timestamp || Date.now()
                });
            }
        }

        return spikes;
    }

    /**
     * Calculate activity level based on fluctuations
     */
    calculateActivityLevel(data, windowSize = 50) {
        if (!data || data.length < windowSize) {
            return 0;
        }

        const recent = data.slice(-windowSize);
        const values = recent.map(d => typeof d === 'number' ? d : d.magnitude || d.value || 0);

        // Calculate coefficient of variation (stdDev / mean)
        const stats = this.calculateStats(values);
        const cv = stats.mean > 0 ? (stats.stdDev / stats.mean) : 0;

        // Count fluctuations (changes above threshold)
        let fluctuations = 0;
        const fluctuationThreshold = stats.mean * 0.1; // 10% of mean

        for (let i = 1; i < values.length; i++) {
            if (Math.abs(values[i] - values[i - 1]) > fluctuationThreshold) {
                fluctuations++;
            }
        }

        // Normalize to 0-100%
        const fluctuationRate = fluctuations / (values.length - 1);
        const activityLevel = Math.min(cv * 100 + fluctuationRate * 50, 100);

        return activityLevel;
    }

    /**
     * Simple FFT-like frequency analysis
     * Note: This is a simplified version. For production, use a proper FFT library
     */
    analyzeFrequency(data, sampleRate = 60) {
        if (!data || data.length < sampleRate) {
            return null;
        }

        const values = data.map(d => typeof d === 'number' ? d : d.magnitude || d.value || 0);
        const recent = values.slice(-sampleRate); // Last second of data

        // Simple autocorrelation to find periodic patterns
        const autocorr = [];
        const maxLag = Math.min(sampleRate / 2, 30);

        for (let lag = 0; lag < maxLag; lag++) {
            let sum = 0;
            for (let i = 0; i < recent.length - lag; i++) {
                sum += recent[i] * recent[i + lag];
            }
            autocorr.push(sum / (recent.length - lag));
        }

        // Find peaks in autocorrelation (indicates periodicity)
        let maxCorr = 0;
        let dominantPeriod = 0;

        for (let i = 1; i < autocorr.length - 1; i++) {
            if (autocorr[i] > autocorr[i - 1] && autocorr[i] > autocorr[i + 1] && autocorr[i] > maxCorr) {
                maxCorr = autocorr[i];
                dominantPeriod = i;
            }
        }

        if (dominantPeriod > 0) {
            const frequency = sampleRate / dominantPeriod;
            return {
                frequency: frequency,
                period: dominantPeriod,
                strength: maxCorr / autocorr[0] // Normalized
            };
        }

        return null;
    }

    /**
     * Detect AC electrical patterns (50Hz or 60Hz)
     */
    detectACPattern(data, sampleRate = 60) {
        const freqAnalysis = this.analyzeFrequency(data, sampleRate);
        
        if (!freqAnalysis) return null;

        const freq = freqAnalysis.frequency;
        
        // Check if frequency is close to 50Hz or 60Hz
        if (Math.abs(freq - 50) < 5) {
            return {
                frequency: 50,
                detected: true,
                strength: freqAnalysis.strength,
                confidence: 1 - (Math.abs(freq - 50) / 5)
            };
        }

        if (Math.abs(freq - 60) < 5) {
            return {
                frequency: 60,
                detected: true,
                strength: freqAnalysis.strength,
                confidence: 1 - (Math.abs(freq - 60) / 5)
            };
        }

        return {
            frequency: freq,
            detected: false,
            strength: freqAnalysis.strength,
            confidence: 0
        };
    }

    /**
     * Pattern matching for device identification
     */
    identifyDevicePattern(data) {
        if (!data || data.length < 20) {
            return null;
        }

        const signature = Utils.generateDeviceSignature(
            data.map(d => typeof d === 'number' ? d : d.magnitude || d.value || 0)
        );

        return Utils.identifyDevice(signature);
    }

    /**
     * Calculate rolling statistics
     */
    getRollingStats(data, windowSize = this.windowSize) {
        if (!data || data.length === 0) {
            return [];
        }

        const stats = [];
        const values = data.map(d => typeof d === 'number' ? d : d.magnitude || d.value || 0);

        for (let i = windowSize; i <= values.length; i++) {
            const window = values.slice(i - windowSize, i);
            stats.push({
                ...this.calculateStats(window),
                index: i - 1,
                timestamp: data[i - 1].timestamp || Date.now()
            });
        }

        return stats;
    }

    /**
     * Detect trends (increasing, decreasing, stable)
     */
    detectTrend(data, windowSize = 20) {
        if (!data || data.length < windowSize) {
            return 'insufficient_data';
        }

        const recent = data.slice(-windowSize);
        const values = recent.map(d => typeof d === 'number' ? d : d.magnitude || d.value || 0);

        // Linear regression
        let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
        const n = values.length;

        for (let i = 0; i < n; i++) {
            sumX += i;
            sumY += values[i];
            sumXY += i * values[i];
            sumX2 += i * i;
        }

        const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        const threshold = 0.1; // Minimum slope to be considered a trend

        if (slope > threshold) {
            return 'increasing';
        } else if (slope < -threshold) {
            return 'decreasing';
        } else {
            return 'stable';
        }
    }
}

// Create singleton instance
const analysis = new Analysis();

