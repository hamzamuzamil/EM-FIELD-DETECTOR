// ===== 3D VISUALIZATION MODULE =====

class Visualization3D {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error('3D container not found');
            return;
        }

        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.deviceSphere = null;
        this.particles = null;
        this.fieldLines = [];
        this.currentData = { x: 0, y: 0, z: 0, magnitude: 0 };
        this.visualizationStyle = 'particles';
        this.isInitialized = false;

        this.init();
    }

    init() {
        // Create scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0a0e27);

        // Create camera
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        this.camera.position.set(0, 0, 5);

        // Create renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.container.appendChild(this.renderer.domElement);

        // Add lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0x00d4ff, 0.8);
        directionalLight.position.set(5, 5, 5);
        this.scene.add(directionalLight);

        // Create device sphere (center)
        const sphereGeometry = new THREE.SphereGeometry(0.3, 32, 32);
        const sphereMaterial = new THREE.MeshPhongMaterial({
            color: 0x00d4ff,
            emissive: 0x002244,
            transparent: true,
            opacity: 0.9
        });
        this.deviceSphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
        this.scene.add(this.deviceSphere);

        // Add glow effect to sphere
        const glowGeometry = new THREE.SphereGeometry(0.35, 32, 32);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0x00d4ff,
            transparent: true,
            opacity: 0.3
        });
        const glowSphere = new THREE.Mesh(glowGeometry, glowMaterial);
        this.scene.add(glowSphere);

        // Create coordinate axes
        const axesHelper = new THREE.AxesHelper(2);
        this.scene.add(axesHelper);

        // Create grid floor
        const gridHelper = new THREE.GridHelper(4, 20, 0x00d4ff, 0x006688);
        gridHelper.position.y = -2;
        this.scene.add(gridHelper);

        // Initialize particles
        this.initParticles();

        // Initialize camera controls (simple mouse/touch controls)
        this.setupControls();

        // Handle window resize
        window.addEventListener('resize', () => this.onWindowResize());

        // Start animation loop
        this.animate();

        this.isInitialized = true;
    }

    initParticles() {
        const particleCount = 500;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);

        for (let i = 0; i < particleCount * 3; i += 3) {
            // Random positions in a sphere
            const radius = 2 + Math.random() * 2;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);

            positions[i] = radius * Math.sin(phi) * Math.cos(theta);
            positions[i + 1] = radius * Math.sin(phi) * Math.sin(theta);
            positions[i + 2] = radius * Math.cos(phi);

            // Initial colors (blue)
            colors[i] = 0;
            colors[i + 1] = 0.8;
            colors[i + 2] = 1;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
            size: 0.05,
            vertexColors: true,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending
        });

        this.particles = new THREE.Points(geometry, material);
        this.scene.add(this.particles);
    }

    setupControls() {
        let isDragging = false;
        let previousMousePosition = { x: 0, y: 0 };
        let cameraRotation = { x: 0, y: 0 };

        // Mouse controls
        this.renderer.domElement.addEventListener('mousedown', (e) => {
            isDragging = true;
            previousMousePosition = { x: e.clientX, y: e.clientY };
        });

        this.renderer.domElement.addEventListener('mousemove', (e) => {
            if (!isDragging) return;

            const deltaX = e.clientX - previousMousePosition.x;
            const deltaY = e.clientY - previousMousePosition.y;

            cameraRotation.y += deltaX * 0.01;
            cameraRotation.x += deltaY * 0.01;

            previousMousePosition = { x: e.clientX, y: e.clientY };
        });

        this.renderer.domElement.addEventListener('mouseup', () => {
            isDragging = false;
        });

        this.renderer.domElement.addEventListener('wheel', (e) => {
            e.preventDefault();
            this.camera.position.multiplyScalar(1 + e.deltaY * 0.001);
        });

        // Touch controls
        let touchStart = null;
        this.renderer.domElement.addEventListener('touchstart', (e) => {
            if (e.touches.length === 1) {
                touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            }
        });

        this.renderer.domElement.addEventListener('touchmove', (e) => {
            if (e.touches.length === 1 && touchStart) {
                const deltaX = e.touches[0].clientX - touchStart.x;
                const deltaY = e.touches[0].clientY - touchStart.y;

                cameraRotation.y += deltaX * 0.01;
                cameraRotation.x += deltaY * 0.01;

                touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            } else if (e.touches.length === 2) {
                // Pinch zoom
                const touch1 = e.touches[0];
                const touch2 = e.touches[1];
                const distance = Math.hypot(
                    touch1.clientX - touch2.clientX,
                    touch1.clientY - touch2.clientY
                );

                if (touchStart && touchStart.distance) {
                    const scale = distance / touchStart.distance;
                    this.camera.position.multiplyScalar(1 / scale);
                }

                touchStart = { distance };
            }
        });

        this.renderer.domElement.addEventListener('touchend', () => {
            touchStart = null;
        });

        // Store rotation for use in animate
        this.cameraRotation = cameraRotation;
    }

    update(data) {
        if (!this.isInitialized) return;

        this.currentData = data;

        // Update device sphere intensity based on magnitude
        const intensity = Math.min(data.magnitude / 500, 1);
        if (this.deviceSphere && this.deviceSphere.material) {
            this.deviceSphere.material.emissive.setHex(
                new THREE.Color(
                    Utils.getFieldColor(data.magnitude)
                ).getHex()
            );
            this.deviceSphere.material.emissiveIntensity = intensity * 0.5;
        }

        // Update visualization based on style
        switch (this.visualizationStyle) {
            case 'particles':
                this.updateParticles(data);
                break;
            case 'vectors':
                this.updateVectors(data);
                break;
            case 'heatmap':
                this.updateHeatMap(data);
                break;
            case 'wireframe':
                this.updateWireframe(data);
                break;
        }
    }

    updateParticles(data) {
        if (!this.particles) return;

        const positions = this.particles.geometry.attributes.position.array;
        const colors = this.particles.geometry.attributes.color.array;
        const fieldStrength = data.magnitude;

        // Create field flow around device
        for (let i = 0; i < positions.length; i += 3) {
            const x = positions[i];
            const y = positions[i + 1];
            const z = positions[i + 2];

            // Calculate field direction (simplified magnetic field pattern)
            const distance = Math.sqrt(x * x + y * y + z * z);
            const fieldX = (data.x / 100) * (1 / (distance * distance + 0.1));
            const fieldY = (data.y / 100) * (1 / (distance * distance + 0.1));
            const fieldZ = (data.z / 100) * (1 / (distance * distance + 0.1));

            // Update particle positions (flow pattern)
            positions[i] += fieldX * 0.01;
            positions[i + 1] += fieldY * 0.01;
            positions[i + 2] += fieldZ * 0.01;

            // Reset if too far
            if (Math.abs(positions[i]) > 4 || 
                Math.abs(positions[i + 1]) > 4 || 
                Math.abs(positions[i + 2]) > 4) {
                const radius = 2 + Math.random() * 2;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                positions[i] = radius * Math.sin(phi) * Math.cos(theta);
                positions[i + 1] = radius * Math.sin(phi) * Math.sin(theta);
                positions[i + 2] = radius * Math.cos(phi);
            }

            // Update colors based on field strength
            const color = new THREE.Color(Utils.getFieldColor(fieldStrength));
            colors[i] = color.r;
            colors[i + 1] = color.g;
            colors[i + 2] = color.b;
        }

        this.particles.geometry.attributes.position.needsUpdate = true;
        this.particles.geometry.attributes.color.needsUpdate = true;
    }

    updateVectors(data) {
        // Clear existing vectors
        this.fieldLines.forEach(line => this.scene.remove(line));
        this.fieldLines = [];

        // Create field direction vectors
        const length = Math.min(data.magnitude / 100, 2);
        const direction = new THREE.Vector3(data.x, data.y, data.z).normalize();

        const arrowHelper = new THREE.ArrowHelper(
            direction,
            new THREE.Vector3(0, 0, 0),
            length,
            Utils.getFieldColor(data.magnitude),
            length * 0.2,
            length * 0.1
        );

        this.scene.add(arrowHelper);
        this.fieldLines.push(arrowHelper);
    }

    updateHeatMap(data) {
        // Create heat map sphere
        if (this.heatMapSphere) {
            this.scene.remove(this.heatMapSphere);
        }

        const intensity = Math.min(data.magnitude / 500, 1);
        const radius = 0.5 + intensity * 1.5;

        const geometry = new THREE.SphereGeometry(radius, 32, 32);
        const material = new THREE.MeshBasicMaterial({
            color: Utils.getFieldColor(data.magnitude),
            transparent: true,
            opacity: 0.3,
            blending: THREE.AdditiveBlending
        });

        this.heatMapSphere = new THREE.Mesh(geometry, material);
        this.scene.add(this.heatMapSphere);
    }

    updateWireframe(data) {
        // Create wireframe representation
        if (this.wireframeMesh) {
            this.scene.remove(this.wireframeMesh);
        }

        const intensity = Math.min(data.magnitude / 500, 1);
        const radius = 1 + intensity;

        const geometry = new THREE.IcosahedronGeometry(radius, 2);
        const material = new THREE.MeshBasicMaterial({
            color: Utils.getFieldColor(data.magnitude),
            wireframe: true,
            transparent: true,
            opacity: 0.6
        });

        this.wireframeMesh = new THREE.Mesh(geometry, material);
        this.scene.add(this.wireframeMesh);
    }

    setVisualizationStyle(style) {
        this.visualizationStyle = style;

        // Clear previous visualizations
        if (this.heatMapSphere) {
            this.scene.remove(this.heatMapSphere);
            this.heatMapSphere = null;
        }
        if (this.wireframeMesh) {
            this.scene.remove(this.wireframeMesh);
            this.wireframeMesh = null;
        }
    }

    resetCamera() {
        this.camera.position.set(0, 0, 5);
        if (this.cameraRotation) {
            this.cameraRotation.x = 0;
            this.cameraRotation.y = 0;
        }
    }

    onWindowResize() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        if (!this.isInitialized) return;

        // Update camera rotation
        if (this.cameraRotation) {
            // Smooth rotation
            this.camera.position.x = Math.cos(this.cameraRotation.y) * Math.cos(this.cameraRotation.x) * 5;
            this.camera.position.y = Math.sin(this.cameraRotation.x) * 5;
            this.camera.position.z = Math.sin(this.cameraRotation.y) * Math.cos(this.cameraRotation.x) * 5;
            this.camera.lookAt(0, 0, 0);
        }

        // Rotate device sphere slowly
        if (this.deviceSphere) {
            this.deviceSphere.rotation.y += 0.01;
        }

        this.renderer.render(this.scene, this.camera);
    }

    destroy() {
        if (this.renderer) {
            this.container.removeChild(this.renderer.domElement);
            this.renderer.dispose();
        }
        this.isInitialized = false;
    }
}

