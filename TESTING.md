# Testing Guide - EM Field Detector

## 🚀 Quick Start (Desktop Chrome)

### Step 1: Open the App
1. **Double-click `index.html`** to open in Chrome
2. The app will automatically use **Demo Mode** (no sensors needed)

### Step 2: Verify It's Working
- ✅ Look for **"DEMO" badge** in top status bar (yellow badge)
- ✅ Gauge should show values updating automatically
- ✅ No red errors in browser console (press F12 to check)

---

## ✅ Quick Test Checklist (5 Minutes)

### Basic Features
- [ ] App loads - Dark themed interface visible
- [ ] Status shows "Demo Mode" with DEMO badge
- [ ] **Scanner Mode** (default) - Gauge displays values
- [ ] **3D View Mode** - Click button, drag mouse to rotate
- [ ] **Settings Panel** - Click ⚙️ icon, panel opens
- [ ] **Demo Controls** - See slider in Settings, adjust it
- [ ] **Audio** - Enable in Settings, click page, hear tones
- [ ] **Data Export** - Click "Export Data", CSV downloads

### All 6 Modes
Test each mode button:
1. **📡 Scanner** - Gauge, compass, waveform, stats
2. **🌐 3D View** - Interactive 3D scene (drag to rotate)
3. **👻 Ghost Hunt** - K2 bars, activity meter, anomaly log
4. **🔍 Metal** - Proximity meter, target indicator
5. **⚡ Wiring** - AC detection display
6. **📱 Devices** - Device identification

---

## 🎯 What to Test

### 1. Scanner Mode (Default)
**What to check:**
- Circular gauge in center
- Value displays in center (should be ~45-65 μT)
- 3-axis breakdown (X, Y, Z values)
- Statistics (Min, Max, Avg)
- Compass with direction arrow
- Waveform chart at bottom

**Expected:** All updating smoothly

---

### 2. Settings Panel
**How to open:** Click ⚙️ (gear icon) in top right

**What to test:**
- **Demo Mode Controls** (top section):
  - Field Strength Slider - Adjust and watch values change
  - Trigger Anomaly button - Click, watch for spikes
- **Sensitivity Slider** - Adjust, verify effect
- **Audio Toggle** - Turn on/off
- **Volume Slider** - Adjust volume
- **All other controls** - Verify they respond

---

### 3. 3D Visualization
**How to test:**
1. Click "🌐 3D View" mode button
2. **Drag mouse** to rotate camera
3. **Scroll wheel** to zoom in/out
4. Click "Reset View" button
5. Try different visualization styles (dropdown)

**Expected:** Smooth 3D scene with particles/field lines

---

### 4. Audio Feedback
**How to test:**
1. Open Settings (⚙️)
2. Enable audio (toggle on)
3. **Click anywhere on the page** (required by browser)
4. Listen for tone changes
5. Adjust volume slider

**Expected:** Audio tone changes with field strength

---

### 5. Data Recording & Export
**How to test:**
1. Open Settings
2. Click "Start Recording"
3. Status bar shows "Recording: On"
4. Wait 10 seconds
5. Click "Stop Recording"
6. Click "Export Data"
7. CSV file should download

**Expected:** CSV file downloads with data columns

---

### 6. All Modes
**Test each mode:**
- Click mode button
- Verify correct content displays
- Values should update
- No errors in console

**Expected:** All 6 modes work correctly

---

## 🐛 Troubleshooting

### Issue: Blank screen or no values
**Solution:**
- Press F12 → Check Console tab for errors
- Refresh page (F5)
- Ensure you see "DEMO" badge

### Issue: No sound
**Solution:**
1. Click anywhere on the page first
2. Enable audio in Settings
3. Check device volume
4. Try adjusting volume slider

### Issue: Charts not visible
**Solution:**
- Wait a few seconds for initialization
- Refresh page
- Check browser console for errors

### Issue: Values stuck at 0
**Solution:**
- In Settings → Demo Mode Controls
- Adjust "Field Strength" slider
- Values should update

---

## ✅ Complete Testing Checklist

### Core Functionality
- [ ] App loads without errors
- [ ] Demo mode active (DEMO badge visible)
- [ ] All 6 modes switch correctly
- [ ] Values update in real-time
- [ ] No console errors (F12 → Console)

### Scanner Mode
- [ ] Gauge displays and updates
- [ ] 3-axis values update
- [ ] Statistics update (Min/Max/Avg)
- [ ] Compass displays direction
- [ ] Waveform chart updates

### 3D Mode
- [ ] 3D scene renders
- [ ] Mouse drag rotates view
- [ ] Scroll zooms
- [ ] Reset button works
- [ ] Visualization styles switch

### Settings
- [ ] Panel opens/closes
- [ ] Demo controls work (slider, anomaly button)
- [ ] All sliders respond
- [ ] Audio toggle works
- [ ] Settings persist after reload

### Audio
- [ ] Audio plays (after clicking page)
- [ ] Volume control works
- [ ] Tone changes with field strength

### Data
- [ ] Recording starts/stops
- [ ] Export creates CSV file
- [ ] CSV contains valid data

### Performance
- [ ] Smooth animations (60 FPS)
- [ ] No lag when switching modes
- [ ] Charts update smoothly

---

## 📊 Expected Behavior

### Demo Mode Values
- Field strength: ~45-65 μT (varies)
- Values update automatically
- 60Hz AC patterns in charts
- Random anomalies (~1% chance)

### Performance
- FPS: ~60 (shown in status bar)
- Smooth animations
- No console errors

---

## 🎯 Success Criteria

The app is working correctly if:
- ✅ All 6 modes display correctly
- ✅ Values update in real-time
- ✅ 3D visualization renders
- ✅ Settings panel works
- ✅ Audio plays (when enabled)
- ✅ Data export works
- ✅ No console errors
- ✅ Smooth 60 FPS performance

---

**That's it! Test all features and verify everything works. 🚀**

