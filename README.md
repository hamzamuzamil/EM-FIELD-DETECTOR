# EM Field Detector 🌐

A sophisticated browser-based electromagnetic field detector that uses device sensors (magnetometer, accelerometer, gyroscope) to detect and visualize electromagnetic fields in real-time. Perfect for educational purposes, ghost hunting, metal detection, and exploring the invisible electromagnetic world around us.

![EM Field Detector](https://img.shields.io/badge/Status-Production%20Ready-success)
![Browser](https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge-blue)
![License](https://img.shields.io/badge/License-MIT-green)

## 🎯 Features

### Core Capabilities

- **Real-Time EM Field Detection**: Live monitoring of electromagnetic field strength in microteslas (μT) or milligauss (mG)
- **6 Detection Modes**: 
  - 📡 **Scanner Mode**: Comprehensive real-time scanning with gauges, compass, and waveform
  - 🌐 **3D Visualization**: Stunning Three.js-powered 3D field visualization with multiple styles
  - 👻 **Ghost Hunting Mode**: Anomaly detection with K2-style meter and activity tracking
  - 🔍 **Metal Detector**: Optimized for finding metal objects with proximity indicators
  - ⚡ **Electrical Wiring Detector**: AC field detection (50/60Hz) with safety warnings
  - 📱 **Device Identifier**: Pattern recognition to identify nearby electronic devices

### Advanced Features

- **3D Spatial Visualization**: Interactive 3D field visualization with particles, vectors, heat maps, and wireframes
- **Audio Feedback**: Real-time audio based on field strength (Geiger counter, theremin-style tones)
- **Data Recording**: Record and export sensor data as CSV or JSON
- **Calibration System**: Baseline calibration for accurate readings
- **Noise Filtering**: EMA and Kalman filter options for smooth data
- **Statistical Analysis**: Min, max, average, standard deviation calculations
- **Anomaly Detection**: Advanced algorithms to detect EM field spikes and drops
- **Frequency Analysis**: FFT-based pattern detection for AC signals
- **Mobile Optimized**: Responsive design with touch controls and haptic feedback

## 🚀 Quick Start

### Installation

1. **Clone or download** this repository
2. **Open `index.html`** in a compatible browser (Chrome/Edge recommended)
3. **Grant sensor permissions** when prompted
4. **Calibrate** your device (place on flat surface away from electronics)
5. **Start detecting!**

### Browser Compatibility

| Browser | Platform | Status | Notes |
|---------|----------|--------|-------|
| Chrome | Android | ✅ Full Support | Best experience |
| Edge | Android | ✅ Full Support | Best experience |
| Chrome | Desktop | ⚠️ Limited | Magnetometer usually unavailable |
| Firefox | All | ❌ Not Supported | No Generic Sensor API |
| Safari | iOS | ⚠️ Limited | DeviceMotion API only |

**Recommended**: Chrome or Edge on Android for the best sensor support.

## 📖 How It Works

### Physics Background

Electromagnetic fields are produced by moving electric charges. The magnetometer in your device detects the magnetic component of these fields:

- **Earth's Magnetic Field**: ~25-65 μT (baseline)
- **Phone**: 50-200 μT at close range
- **Laptop**: 100-500 μT near power adapter
- **Microwave (running)**: 500-2000 μT at 30cm

The app calculates the total field strength using:
```
magnitude = √(x² + y² + z²)
```

### Detection Modes Explained

#### 1. Scanner Mode
Real-time monitoring with:
- Circular gauge showing field strength
- 3-axis breakdown (X, Y, Z values)
- Statistics (min, max, average)
- Direction compass
- Live waveform display

#### 2. 3D Visualization
Interactive 3D representation:
- Device shown as glowing sphere
- Field lines as particles/vectors
- Heat map overlay
- Rotatable camera (mouse/touch)
- Multiple visualization styles

#### 3. Ghost Hunting Mode
Designed for paranormal investigations:
- K2-style LED bars (5 levels)
- Activity level meter (0-100%)
- Anomaly detection log
- Time-series graph
- Dark atmospheric theme

#### 4. Metal Detector
Optimized for finding metal:
- Proximity meter
- Visual target indicator
- Audio feedback (beep frequency increases near metal)
- Distance estimation

#### 5. Electrical Wiring Detector
AC field detection:
- 50/60 Hz frequency detection
- Safety warnings for high voltage
- Time-series AC pattern visualization
- Distance estimation

#### 6. Device Identifier
Pattern recognition for devices:
- Identifies device types (phone, laptop, microwave, etc.)
- Confidence scores
- Distance estimation
- Signature analysis

## 🎛️ Settings & Calibration

### Calibration Process

1. Click "Calibrate Now" in settings
2. Place device on flat, non-metallic surface
3. Keep away from electronics for 5 seconds
4. Calibration automatically records baseline

### Settings Options

- **Sensitivity**: Adjust detection sensitivity (0.1x - 2x)
- **Audio**: Toggle audio feedback on/off
- **Volume**: Control audio volume (0-100%)
- **Units**: Switch between μT (microteslas) and mG (milligauss)
- **Sample Rate**: 30/60/120 Hz
- **Filter Strength**: EMA filter alpha value (0-1)
- **Color Scheme**: Default, Night Vision, Heat Map

## 📊 Data Recording & Export

### Recording Sessions

1. Click "Start Recording" in settings
2. Move device around to record data
3. Click "Stop Recording" when done
4. Data is automatically saved to IndexedDB

### Export Options

- **Export as CSV**: Download recordings as CSV file
- **Export as JSON**: Download recordings as JSON file
- **Clear All Data**: Remove all stored recordings

## 🔧 Technical Details

### Architecture

```
em-detector/
├── index.html          # Main HTML structure
├── css/
│   ├── main.css        # Main styles
│   ├── themes.css      # Theme variations
│   └── responsive.css  # Responsive design
├── js/
│   ├── main.js         # Main application logic
│   ├── sensors.js      # Sensor integration
│   ├── visualization3d.js  # Three.js 3D visualization
│   ├── charts.js       # Chart/graph components
│   ├── audio.js        # Audio feedback system
│   ├── storage.js      # Data storage (IndexedDB)
│   ├── analysis.js     # Data analysis algorithms
│   └── utils.js        # Utility functions
└── README.md
```

### Technologies Used

- **Vanilla JavaScript (ES6+)**: No frameworks, lightweight
- **Three.js**: 3D visualization
- **Chart.js**: Time-series graphs
- **Web Audio API**: Real-time audio generation
- **Generic Sensor API**: Direct sensor access
- **IndexedDB**: Local data storage
- **CSS3**: Modern styling with animations

### Key Algorithms

#### Anomaly Detection
```javascript
// Z-score based anomaly detection
zScore = |value - mean| / stdDev
anomaly = zScore > threshold (default: 2)
```

#### Noise Filtering
```javascript
// Exponential Moving Average
filtered = alpha * newValue + (1 - alpha) * previousFiltered
```

#### Distance Estimation
```javascript
// Inverse square law
distance = √(calibration_strength / current_strength) * calibration_distance
```

## 🎨 UI/UX Features

- **Dark Sci-Fi Theme**: Cyberpunk aesthetic with neon accents
- **Glassmorphism**: Modern frosted glass effects
- **Smooth Animations**: 60 FPS rendering
- **Responsive Design**: Works on mobile and desktop
- **Touch Controls**: Gestures for 3D view rotation
- **Haptic Feedback**: Vibration on anomalies (mobile)
- **Loading Animations**: Smooth transitions

## 🐛 Troubleshooting

### Sensors Not Working

**Problem**: "Magnetometer not supported" error

**Solutions**:
- Use Chrome or Edge on Android
- Grant sensor permissions when prompted
- Check browser compatibility
- Try refreshing the page

### No Readings

**Problem**: All values show 0 or very low

**Solutions**:
- Calibrate the device
- Move device away from electronics during calibration
- Check if magnetometer is available in device settings
- Try moving device around (near phone, laptop, etc.)

### Audio Not Playing

**Problem**: No sound feedback

**Solutions**:
- Check if audio is enabled in settings
- Ensure device volume is up
- Browser may require user interaction before playing audio
- Try clicking anywhere on the page first

### Performance Issues

**Problem**: App is slow or laggy

**Solutions**:
- Reduce sample rate in settings
- Close other browser tabs
- Use a more powerful device
- Reduce visualization complexity

## 🔒 Privacy & Security

- **100% Local**: All processing happens in your browser
- **No Server**: No data is sent anywhere
- **No Tracking**: No analytics or tracking code
- **Permissions**: Only requests necessary sensor permissions
- **Data Storage**: All data stored locally (IndexedDB/localStorage)

## 📝 Known Limitations

1. **Desktop Browsers**: Magnetometers usually unavailable (limited functionality)
2. **iOS Safari**: Limited sensor support via DeviceMotion API
3. **Accuracy**: Sensor accuracy varies by device
4. **Calibration**: Manual calibration required for best results
5. **FFT Analysis**: Simplified frequency analysis (full FFT would require additional library)

## 🚀 Future Enhancements

- [ ] Full FFT library integration for better frequency analysis
- [ ] Machine learning for device identification
- [ ] Collaborative data sharing
- [ ] Augmented Reality (AR) overlay
- [ ] More visualization styles
- [ ] Advanced filtering options (Kalman filter UI)
- [ ] Export animations/GIFs
- [ ] Social sharing features
- [ ] Achievement system
- [ ] PWA offline support improvements

## 📄 License

MIT License - feel free to use this project for personal or commercial purposes.

## 🙏 Credits

- **Three.js**: 3D graphics library
- **Chart.js**: Charting library
- **Google Fonts**: Orbitron, Inter, JetBrains Mono fonts

## 📞 Support

For issues, questions, or contributions:
- Open an issue on GitHub
- Check browser compatibility first
- Include device/browser information

## ⚠️ Disclaimer

This tool is for educational and entertainment purposes only. It is not a professional-grade electromagnetic field measurement device. For serious applications (safety, research, etc.), use proper calibrated equipment. Always prioritize safety when dealing with electrical fields.

---

**Built with ❤️ for exploring the invisible electromagnetic world around us.**

