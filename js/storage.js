// ===== DATA STORAGE MODULE =====

class Storage {
    constructor() {
        this.dbName = 'EMDetectorDB';
        this.dbVersion = 1;
        this.db = null;
        this.initDB();
    }

    async initDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = () => {
                console.error('IndexedDB error:', request.error);
                reject(request.error);
            };

            request.onsuccess = () => {
                this.db = request.result;
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Create object stores
                if (!db.objectStoreNames.contains('recordings')) {
                    const recordingsStore = db.createObjectStore('recordings', { keyPath: 'id', autoIncrement: true });
                    recordingsStore.createIndex('timestamp', 'timestamp', { unique: false });
                }

                if (!db.objectStoreNames.contains('settings')) {
                    db.createObjectStore('settings', { keyPath: 'key' });
                }

                if (!db.objectStoreNames.contains('calibration')) {
                    db.createObjectStore('calibration', { keyPath: 'id', autoIncrement: true });
                }
            };
        });
    }

    // ===== RECORDINGS =====

    async saveRecording(data) {
        if (!this.db) await this.initDB();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['recordings'], 'readwrite');
            const store = transaction.objectStore('recordings');
            const request = store.add({
                timestamp: Date.now(),
                data: data,
                duration: data.length > 0 ? data[data.length - 1].timestamp - data[0].timestamp : 0
            });

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getRecordings() {
        if (!this.db) await this.initDB();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['recordings'], 'readonly');
            const store = transaction.objectStore('recordings');
            const index = store.index('timestamp');
            const request = index.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async deleteRecording(id) {
        if (!this.db) await this.initDB();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['recordings'], 'readwrite');
            const store = transaction.objectStore('recordings');
            const request = store.delete(id);

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async clearRecordings() {
        if (!this.db) await this.initDB();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['recordings'], 'readwrite');
            const store = transaction.objectStore('recordings');
            const request = store.clear();

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    // ===== SETTINGS =====

    async saveSetting(key, value) {
        if (!this.db) await this.initDB();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['settings'], 'readwrite');
            const store = transaction.objectStore('settings');
            const request = store.put({ key, value });

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async getSetting(key, defaultValue = null) {
        if (!this.db) await this.initDB();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['settings'], 'readonly');
            const store = transaction.objectStore('settings');
            const request = store.get(key);

            request.onsuccess = () => {
                resolve(request.result ? request.result.value : defaultValue);
            };
            request.onerror = () => reject(request.error);
        });
    }

    // ===== CALIBRATION =====

    async saveCalibration(data) {
        if (!this.db) await this.initDB();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['calibration'], 'readwrite');
            const store = transaction.objectStore('calibration');
            const request = store.add({
                timestamp: Date.now(),
                ...data
            });

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getLatestCalibration() {
        if (!this.db) await this.initDB();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['calibration'], 'readonly');
            const store = transaction.objectStore('calibration');
            const request = store.openCursor(null, 'prev'); // Get latest

            request.onsuccess = (event) => {
                const cursor = event.target.result;
                resolve(cursor ? cursor.value : null);
            };
            request.onerror = () => reject(request.error);
        });
    }

    // ===== LOCALSTORAGE FALLBACK =====

    saveSettingLocal(key, value) {
        try {
            localStorage.setItem(`emdetector_${key}`, JSON.stringify(value));
        } catch (e) {
            console.error('localStorage error:', e);
        }
    }

    getSettingLocal(key, defaultValue = null) {
        try {
            const value = localStorage.getItem(`emdetector_${key}`);
            return value ? JSON.parse(value) : defaultValue;
        } catch (e) {
            console.error('localStorage error:', e);
            return defaultValue;
        }
    }

    clearAll() {
        // Clear IndexedDB
        if (this.db) {
            this.clearRecordings();
            const transaction = this.db.transaction(['settings', 'calibration'], 'readwrite');
            transaction.objectStore('settings').clear();
            transaction.objectStore('calibration').clear();
        }

        // Clear localStorage
        const keys = Object.keys(localStorage);
        keys.forEach(key => {
            if (key.startsWith('emdetector_')) {
                localStorage.removeItem(key);
            }
        });
    }
}

// Create singleton instance
const storage = new Storage();

