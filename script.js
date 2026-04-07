gsap.registerPlugin(ScrollTrigger);

// ===== TEXT SPLITTING UTILITY =====
function splitTextIntoChars(element) {
    const text = element.textContent;
    element.innerHTML = '';
    text.split('').forEach(char => {
        const wrapper = document.createElement('span');
        wrapper.className = 'char';
        const inner = document.createElement('span');
        inner.textContent = char === ' ' ? '\u00A0' : char;
        wrapper.appendChild(inner);
        element.appendChild(wrapper);
    });
}

function splitTextIntoLines(element) {
    const text = element.textContent;
    element.innerHTML = '';
    const line = document.createElement('span');
    line.className = 'line';
    const inner = document.createElement('span');
    inner.textContent = text;
    line.appendChild(inner);
    element.appendChild(line);
}

// Split the header-1 text into chars
const header1Text = document.querySelector('.header-1 h1');
if (header1Text) splitTextIntoChars(header1Text);

// Split tooltip titles and descriptions into lines
document.querySelectorAll('.tooltip .title h2').forEach(el => splitTextIntoLines(el));
document.querySelectorAll('.tooltip .description p').forEach(el => splitTextIntoLines(el));

// ===== INTRO ANIMATION =====
gsap.to('.intro h1', {
    opacity: 1,
    y: 0,
    duration: 1.2,
    ease: 'power3.out',
    delay: 0.3,
});

// ===== THREE.JS SETUP =====
let model = null;
let currentRotation = 0;
let modelSize = null;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.toneMappingExposure = 1.0;

document.querySelector('.model-container').appendChild(renderer.domElement);

// Lighting
scene.add(new THREE.AmbientLight(0xffffff, 0.7));

const mainLight = new THREE.DirectionalLight(0xffffff, 1.0);
mainLight.position.set(1, 2, 3);
mainLight.castShadow = true;
mainLight.shadow.bias = -0.001;
mainLight.shadow.mapSize.width = 1024;
mainLight.shadow.mapSize.height = 1024;
scene.add(mainLight);

const fillLight = new THREE.DirectionalLight(0xffffff, 0.5);
fillLight.position.set(-2, 0, -2);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffffff, 0.3);
rimLight.position.set(0, -1, -3);
scene.add(rimLight);

// Position model based on screen size
function setupModel() {
    if (!model || !modelSize) return;

    const isMobile = window.innerWidth < 1000;
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());

    model.position.set(
        isMobile ? -center.x : -center.x - modelSize.x * 0.4,
        -center.y + modelSize.y * 0.085,
        -center.z
    );

    model.rotation.set(0, 0, isMobile ? 0 : THREE.MathUtils.degToRad(-25));
    currentRotation = 0;

    const cameraDistance = isMobile ? 2 : 1.25;
    camera.position.set(0, 0, Math.max(modelSize.x, modelSize.y, modelSize.z) * cameraDistance);
    camera.lookAt(0, 0, 0);
}

// Load the 3D model
const loader = new THREE.GLTFLoader();
loader.load('model.glb', (gltf) => {
    model = gltf.scene;

    model.traverse((node) => {
        if (node.isMesh && node.material) {
            node.material.metalness = 0.05;
            node.material.roughness = 0.9;
            node.castShadow = true;
            node.receiveShadow = true;
        }
    });

    const box = new THREE.Box3().setFromObject(model);
    modelSize = box.getSize(new THREE.Vector3());

    scene.add(model);
    setupModel();
}, undefined, (err) => {
    console.error('Model load error:', err);
});

// Render loop
function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
}
animate();

// Resize handler
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    setupModel();
});

// ===== HEADER-1 CHAR REVEAL ON SCROLL =====
ScrollTrigger.create({
    trigger: '.product-overview',
    start: '75% bottom',
    onEnter: () => {
        gsap.to('.header-1 .char > span', {
            y: '0%',
            duration: 1,
            ease: 'power3.out',
            stagger: 0.025,
        });
    },
    onLeaveBack: () => {
        gsap.to('.header-1 .char > span', {
            y: '100%',
            duration: 0.6,
            ease: 'power3.in',
            stagger: 0.015,
        });
    },
});

// ===== MAIN PARALLAX SCROLL =====
const animDefaults = {
    duration: 1,
    ease: 'power3.out',
    stagger: 0.025,
};

const tooltipGroups = [
    {
        trigger: 0.65,
        elements: [
            '.tooltip-left .icon ion-icon',
            '.tooltip-left .title .line > span',
            '.tooltip-left .description .line > span',
        ],
    },
    {
        trigger: 0.85,
        elements: [
            '.tooltip-right .icon ion-icon',
            '.tooltip-right .title .line > span',
            '.tooltip-right .description .line > span',
        ],
    },
];

ScrollTrigger.create({
    trigger: '.product-overview',
    start: 'top top',
    end: `+=${window.innerHeight * 10}px`,
    pin: true,
    pinSpacing: true,
    scrub: 1,
    onUpdate: ({ progress }) => {
        // ---- Header 1 slide out ----
        const headerProgress = Math.max(0, Math.min(1, (progress - 0.05) / 0.3));
        gsap.set('.header-1', {
            xPercent: progress < 0.05 ? 0 : -headerProgress * 100,
        });

        // ---- Circular mask expand ----
        const maskSize = progress < 0.2 ? 0 : progress > 0.3 ? 100 : 100 * ((progress - 0.2) / 0.1);
        gsap.set('.circular-mask', {
            clipPath: `circle(${maskSize}% at 50% 50%)`,
        });

        // ---- Header 2 slide through ----
        const header2Progress = (progress - 0.15) / 0.35;
        let header2X;
        if (progress < 0.15) {
            header2X = 100;
        } else if (progress > 0.5) {
            header2X = -200;
        } else {
            header2X = 100 - 300 * header2Progress;
        }
        gsap.set('.header-2', { xPercent: header2X });

        // ---- Tooltip dividers scale ----
        const scaleX = progress < 0.45 ? 0 : progress > 0.65 ? 1 : (progress - 0.45) / 0.2;
        gsap.to('.tooltip .divider', {
            scaleX: scaleX,
            duration: 0.5,
            ease: 'power2.out',
        });

        // ---- Tooltip text reveals ----
        tooltipGroups.forEach(({ trigger, elements }) => {
            gsap.to(elements, {
                y: progress >= trigger ? '0%' : '125%',
                ...animDefaults,
            });
        });

        // ---- Model rotation ----
        if (model && progress >= 0.05) {
            const rotationProgress = (progress - 0.05) / 0.95;
            const targetRotation = Math.PI * 2 * rotationProgress;
            const rotationDiff = targetRotation - currentRotation;

            if (Math.abs(rotationDiff) > 0.001) {
                model.rotation.y = targetRotation;
                currentRotation = targetRotation;
            }
        }
    },
});

// ===== FEATURE ROWS PARALLAX =====
document.querySelectorAll('.feature-row').forEach((row, i) => {
    gsap.to(row, {
        opacity: 1,
        y: 0,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: {
            trigger: row,
            start: 'top 80%',
            toggleActions: 'play none none reverse',
        },
    });
});

// ===== OUTRO ANIMATION =====
gsap.to('.outro h1', {
    opacity: 1,
    y: 0,
    duration: 1,
    ease: 'power3.out',
    scrollTrigger: {
        trigger: '.outro',
        start: 'top 70%',
        toggleActions: 'play none none reverse',
    },
});

gsap.to('.cta-btn', {
    opacity: 1,
    y: 0,
    duration: 1,
    ease: 'power3.out',
    delay: 0.2,
    scrollTrigger: {
        trigger: '.outro',
        start: 'top 70%',
        toggleActions: 'play none none reverse',
    },
});
