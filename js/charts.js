// ===== CHART VISUALIZATION MODULE =====

class ChartManager {
    constructor() {
        this.charts = {};
        this.maxDataPoints = 200;
    }

    /**
     * Initialize waveform chart
     */
    initWaveform(canvasId) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;

        const ctx = canvas.getContext('2d');
        
        // Ensure canvas has valid dimensions
        const width = canvas.offsetWidth || 800;
        const height = canvas.offsetHeight || 200;
        canvas.width = width;
        canvas.height = height;

        this.charts.waveform = {
            canvas: canvas,
            ctx: ctx,
            data: [],
            maxPoints: this.maxDataPoints
        };

        return this.charts.waveform;
    }

    /**
     * Update waveform chart
     */
    updateWaveform(value) {
        const chart = this.charts.waveform;
        if (!chart) return;

        chart.data.push(value);
        if (chart.data.length > chart.maxPoints) {
            chart.data.shift();
        }

        this.drawWaveform(chart);
    }

    /**
     * Draw waveform
     */
    drawWaveform(chart) {
        const { ctx, canvas, data } = chart;
        
        // Ensure canvas has valid dimensions
        if (canvas.width === 0 || canvas.height === 0) {
            const width = canvas.offsetWidth || 800;
            const height = canvas.offsetHeight || 200;
            canvas.width = width;
            canvas.height = height;
        }
        
        const width = canvas.width;
        const height = canvas.height;

        // Clear canvas
        ctx.fillStyle = 'rgba(10, 14, 39, 1)';
        ctx.fillRect(0, 0, width, height);

        if (data.length < 2 || width <= 0 || height <= 0) return;

        // Draw grid
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.1)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 10; i++) {
            const y = (height / 10) * i;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }

        // Draw waveform
        ctx.strokeStyle = '#00d4ff';
        ctx.lineWidth = 2;
        ctx.beginPath();

        const stepX = width / (data.length - 1);
        const maxValue = Math.max(...data, 1000); // Use 1000 as default max
        const minValue = 0;

        data.forEach((value, index) => {
            const x = index * stepX;
            const normalizedValue = (value - minValue) / (maxValue - minValue);
            const y = height - (normalizedValue * height);

            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });

        ctx.stroke();

        // Add glow effect
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00d4ff';
        ctx.stroke();
        ctx.shadowBlur = 0;
    }

    /**
     * Initialize Chart.js chart for time-series
     */
    initTimeSeriesChart(canvasId, options = {}) {
        const canvas = document.getElementById(canvasId);
        if (!canvas || typeof Chart === 'undefined') return null;

        const defaultOptions = {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'EM Field (μT)',
                    data: [],
                    borderColor: '#00d4ff',
                    backgroundColor: 'rgba(0, 212, 255, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    duration: 0 // Disable animation for real-time
                },
                scales: {
                    x: {
                        ticks: {
                            color: '#b0b8d4',
                            maxTicksLimit: 10
                        },
                        grid: {
                            color: 'rgba(0, 212, 255, 0.1)'
                        }
                    },
                    y: {
                        ticks: {
                            color: '#b0b8d4'
                        },
                        grid: {
                            color: 'rgba(0, 212, 255, 0.1)'
                        }
                    }
                },
                plugins: {
                    legend: {
                        labels: {
                            color: '#ffffff'
                        }
                    }
                }
            }
        };

        const config = { ...defaultOptions, ...options };
        this.charts[canvasId] = new Chart(canvas, config);
        return this.charts[canvasId];
    }

    /**
     * Update time-series chart
     */
    updateTimeSeriesChart(canvasId, data, labels = null) {
        const chart = this.charts[canvasId];
        if (!chart) return;

        if (labels) {
            chart.data.labels = labels.slice(-this.maxDataPoints);
        } else {
            // Generate labels if not provided
            const length = Math.max(chart.data.labels.length, data.length);
            chart.data.labels = Array.from({ length }, (_, i) => i);
        }

        chart.data.datasets[0].data = data.slice(-this.maxDataPoints);
        chart.update('none'); // 'none' mode for performance
    }

    /**
     * Initialize ghost hunting chart
     */
    initGhostChart() {
        return this.initTimeSeriesChart('ghost-chart-canvas', {
            data: {
                labels: [],
                datasets: [{
                    label: 'EM Field (μT)',
                    data: [],
                    borderColor: '#39ff14',
                    backgroundColor: 'rgba(57, 255, 20, 0.1)',
                    borderWidth: 2,
                    fill: true
                }]
            },
            options: {
                plugins: {
                    legend: {
                        labels: {
                            color: '#39ff14'
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: { color: '#39ff14' },
                        grid: { color: 'rgba(57, 255, 20, 0.1)' }
                    },
                    y: {
                        ticks: { color: '#39ff14' },
                        grid: { color: 'rgba(57, 255, 20, 0.1)' }
                    }
                }
            }
        });
    }

    /**
     * Initialize wiring chart (for AC detection)
     */
    initWiringChart() {
        return this.initTimeSeriesChart('wiring-chart-canvas', {
            data: {
                labels: [],
                datasets: [{
                    label: 'AC Field (μT)',
                    data: [],
                    borderColor: '#ffd700',
                    backgroundColor: 'rgba(255, 215, 0, 0.1)',
                    borderWidth: 2,
                    fill: true
                }]
            }
        });
    }

    /**
     * Initialize device chart
     */
    initDeviceChart() {
        return this.initTimeSeriesChart('device-chart-canvas', {
            data: {
                labels: [],
                datasets: [{
                    label: 'Device Signature',
                    data: [],
                    borderColor: '#00d4ff',
                    backgroundColor: 'rgba(0, 212, 255, 0.1)',
                    borderWidth: 2,
                    fill: true
                }]
            }
        });
    }

    /**
     * Draw gauge chart
     */
    initGauge(canvasId) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;

        const ctx = canvas.getContext('2d');
        
        // Ensure canvas has valid dimensions
        const width = canvas.offsetWidth || 300;
        const height = canvas.offsetHeight || 300;
        canvas.width = width;
        canvas.height = height;

        this.charts.gauge = {
            canvas: canvas,
            ctx: ctx,
            value: 0,
            maxValue: 1000
        };

        // Draw initial empty gauge
        this.drawGauge(this.charts.gauge);

        return this.charts.gauge;
    }

    /**
     * Update gauge
     */
    updateGauge(value) {
        const chart = this.charts.gauge;
        if (!chart) return;

        chart.value = value;
        this.drawGauge(chart);
    }

    /**
     * Draw gauge
     */
    drawGauge(chart) {
        const { ctx, canvas, value, maxValue } = chart;
        
        // Ensure canvas has valid dimensions
        if (canvas.width === 0 || canvas.height === 0) {
            const width = canvas.offsetWidth || 300;
            const height = canvas.offsetHeight || 300;
            canvas.width = width;
            canvas.height = height;
        }
        
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = Math.max(10, Math.min(centerX, centerY) - 20);

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Skip drawing if radius is invalid
        if (radius <= 0 || !isFinite(radius)) return;

        // Draw background arc
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.2)';
        ctx.lineWidth = 20;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, Math.PI, 0);
        ctx.stroke();

        // Calculate angle (0 to 180 degrees)
        const percentage = Math.min(value / maxValue, 1);
        const angle = Math.PI - (percentage * Math.PI);

        // Draw value arc with gradient
        const gradient = ctx.createLinearGradient(
            centerX - radius, centerY,
            centerX + radius, centerY
        );
        gradient.addColorStop(0, '#00d4ff');
        gradient.addColorStop(0.5, '#39ff14');
        gradient.addColorStop(1, '#ff0040');

        ctx.strokeStyle = gradient;
        ctx.lineWidth = 20;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, Math.PI, angle);
        ctx.stroke();

        // Draw ticks
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        for (let i = 0; i <= 10; i++) {
            const tickAngle = Math.PI - (i / 10 * Math.PI);
            const x1 = centerX + Math.cos(tickAngle) * radius;
            const y1 = centerY + Math.sin(tickAngle) * radius;
            const x2 = centerX + Math.cos(tickAngle) * (radius - 15);
            const y2 = centerY + Math.sin(tickAngle) * (radius - 15);

            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }
    }

    /**
     * Draw compass
     */
    initCompass(canvasId) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;

        const ctx = canvas.getContext('2d');
        
        // Ensure canvas has valid dimensions
        const width = canvas.offsetWidth || 200;
        const height = canvas.offsetHeight || 200;
        canvas.width = width;
        canvas.height = height;

        this.charts.compass = {
            canvas: canvas,
            ctx: ctx
        };

        // Draw initial empty compass
        this.drawCompass(this.charts.compass, 0, 0);

        return this.charts.compass;
    }

    /**
     * Update compass
     */
    updateCompass(x, y, z) {
        const chart = this.charts.compass;
        if (!chart) return;

        // Calculate direction angle
        const angle = Math.atan2(y, x);
        const magnitude = Math.sqrt(x * x + y * y);

        this.drawCompass(chart, angle, magnitude);
    }

    /**
     * Draw compass
     */
    drawCompass(chart, angle, magnitude) {
        const { ctx, canvas } = chart;
        
        // Ensure canvas has valid dimensions
        if (canvas.width === 0 || canvas.height === 0) {
            const width = canvas.offsetWidth || 200;
            const height = canvas.offsetHeight || 200;
            canvas.width = width;
            canvas.height = height;
        }
        
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = Math.max(10, Math.min(centerX, centerY) - 10);

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Skip drawing if radius is invalid
        if (radius <= 0 || !isFinite(radius)) return;

        // Draw compass circle
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Draw cardinal directions
        ctx.fillStyle = '#ffffff';
        ctx.font = '14px Orbitron';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const directions = ['N', 'E', 'S', 'W'];
        const angles = [Math.PI / 2, 0, -Math.PI / 2, Math.PI];
        directions.forEach((dir, i) => {
            const x = centerX + Math.cos(angles[i]) * (radius - 20);
            const y = centerY - Math.sin(angles[i]) * (radius - 20);
            ctx.fillText(dir, x, y);
        });

        // Draw field direction arrow
        const arrowLength = radius * 0.6 * Math.min(magnitude / 100, 1);
        const arrowX = centerX + Math.cos(angle) * arrowLength;
        const arrowY = centerY - Math.sin(angle) * arrowLength;

        ctx.strokeStyle = Utils.getFieldColor(magnitude);
        ctx.fillStyle = Utils.getFieldColor(magnitude);
        ctx.lineWidth = 3;

        // Draw arrow line
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(arrowX, arrowY);
        ctx.stroke();

        // Draw arrowhead
        const headAngle = Math.PI / 6;
        const headLength = 15;
        ctx.beginPath();
        ctx.moveTo(arrowX, arrowY);
        ctx.lineTo(
            arrowX - headLength * Math.cos(angle - headAngle),
            arrowY + headLength * Math.sin(angle - headAngle)
        );
        ctx.lineTo(
            arrowX - headLength * Math.cos(angle + headAngle),
            arrowY + headLength * Math.sin(angle + headAngle)
        );
        ctx.closePath();
        ctx.fill();
    }

    /**
     * Draw proximity meter
     */
    initProximityMeter(canvasId) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;

        const ctx = canvas.getContext('2d');
        
        // Ensure canvas has valid dimensions
        const width = canvas.offsetWidth || 400;
        const height = canvas.offsetHeight || 400;
        canvas.width = width;
        canvas.height = height;

        this.charts.proximity = {
            canvas: canvas,
            ctx: ctx,
            value: 0
        };

        // Draw initial empty proximity meter
        this.drawProximityMeter(this.charts.proximity, 500);

        return this.charts.proximity;
    }

    /**
     * Update proximity meter
     */
    updateProximityMeter(value, maxValue = 500) {
        const chart = this.charts.proximity;
        if (!chart) return;

        chart.value = Math.min(value, maxValue);
        this.drawProximityMeter(chart, maxValue);
    }

    /**
     * Draw proximity meter
     */
    drawProximityMeter(chart, maxValue) {
        const { ctx, canvas, value } = chart;
        
        // Ensure canvas has valid dimensions
        if (canvas.width === 0 || canvas.height === 0) {
            const width = canvas.offsetWidth || 400;
            const height = canvas.offsetHeight || 400;
            canvas.width = width;
            canvas.height = height;
        }
        
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = Math.max(10, Math.min(centerX, centerY) - 20);

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Skip drawing if radius is invalid
        if (radius <= 0 || !isFinite(radius)) return;

        // Draw outer ring
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.3)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Draw filled arc based on value
        const percentage = value / maxValue;
        const angle = percentage * Math.PI * 2;

        const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
        gradient.addColorStop(0, '#00d4ff');
        gradient.addColorStop(1, '#ff0040');

        ctx.strokeStyle = gradient;
        ctx.lineWidth = 15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, -Math.PI / 2, -Math.PI / 2 + angle);
        ctx.stroke();

        // Draw center circle (ensure radius is positive)
        const centerRadius = Math.max(10, radius - 30);
        ctx.fillStyle = 'rgba(10, 14, 39, 0.9)';
        ctx.beginPath();
        ctx.arc(centerX, centerY, centerRadius, 0, Math.PI * 2);
        ctx.fill();

        // Draw value text
        ctx.fillStyle = Utils.getFieldColor(value);
        ctx.font = 'bold 32px Orbitron';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(Math.round(value), centerX, centerY);
    }

    /**
     * Destroy all charts
     */
    destroy() {
        Object.values(this.charts).forEach(chart => {
            if (chart.destroy) {
                chart.destroy();
            }
        });
        this.charts = {};
    }
}

// Create singleton instance
const chartManager = new ChartManager();

