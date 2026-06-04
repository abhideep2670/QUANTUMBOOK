document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const preloader = document.getElementById('preloader');
    const loaderPercentage = document.getElementById('loader-percentage');
    const loadingCircle = document.getElementById('loading-circle');
    const canvas = document.getElementById('animation-canvas');
    const context = canvas.getContext('2d');
    const hudFrame = document.getElementById('hud-frame');
    const hudProgressFill = document.getElementById('hud-progress-fill');
    const showcaseSection = document.getElementById('interactive-showcase');
    const scrollHeroTitle = document.getElementById('scroll-hero-title');

    // Configuration
    const frameCount = 240;
    const images = [];
    let loadedImagesCount = 0;

    // Scroll Easing Variables
    let currentFrame = 0;
    let targetFrame = 0;
    const ease = 0.08; // Buttery-smooth inertial momentum (lower value = more floaty)
    let isLoaded = false;

    // Hero title eased opacity (separate from frame easing for independence)
    let heroCurrentOpacity = 1;
    let heroTargetOpacity = 1;
    let heroCurrentY = 0;
    let heroTargetY = 0;
    const heroEase = 0.07; // Slightly slower = more cinematic feel

    // Generate frame file path
    const getFramePath = (index) => {
        // Frames are named ezgif-frame-001.jpg through ezgif-frame-240.jpg
        const paddedIndex = index.toString().padStart(3, '0');
        return `frames/ezgif-frame-${paddedIndex}.jpg`;
    };

    // Preload Images
    function preloadImages() {
        return new Promise((resolve) => {
            for (let i = 1; i <= frameCount; i++) {
                const img = new Image();
                img.onload = () => {
                    loadedImagesCount++;
                    updateLoaderProgress();
                    if (loadedImagesCount === frameCount) {
                        resolve();
                    }
                };
                img.onerror = () => {
                    console.error(`Failed to load image: ${img.src}`);
                    // Still increment to avoid getting stuck if an image fails
                    loadedImagesCount++;
                    updateLoaderProgress();
                    if (loadedImagesCount === frameCount) {
                        resolve();
                    }
                };
                img.src = getFramePath(i);
                images.push(img);
            }
        });
    }

    // Update Preloader visual state
    function updateLoaderProgress() {
        const percentage = Math.round((loadedImagesCount / frameCount) * 100);
        loaderPercentage.textContent = `${percentage}%`;

        // SVG circle stroke animation
        // Circumference = 2 * PI * r = 2 * Math.PI * 42 = 263.89 (using 264 for safety)
        const circumference = 264;
        const offset = circumference - (percentage / 100) * circumference;
        loadingCircle.style.strokeDashoffset = offset;
    }

    // Dismiss preloader with smooth fade out
    function hideLoader() {
        preloader.style.opacity = '0';
        preloader.style.visibility = 'hidden';
        setTimeout(() => {
            preloader.style.display = 'none';
        }, 800); // match CSS transitions duration
    }

    // Resize Canvas to fit screen DPI and aspect ratios
    function resizeCanvas() {
        // Set size matching layout size
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        // Force a redraw of the current frame on resize
        if (isLoaded) {
            renderFrame(Math.round(currentFrame));
        }
    }

    // Draw the image onto the Canvas using 'cover' mode
    function drawImageCover(img) {
        if (!img || !img.complete) return;

        context.clearRect(0, 0, canvas.width, canvas.height);

        const imgWidth = img.naturalWidth;
        const imgHeight = img.naturalHeight;

        // Calculate aspect ratios
        const imgRatio = imgWidth / imgHeight;
        const canvasRatio = canvas.width / canvas.height;

        let drawWidth, drawHeight, drawX, drawY;

        // Cover behavior
        if (canvasRatio > imgRatio) {
            drawWidth = canvas.width;
            drawHeight = canvas.width / imgRatio;
            drawX = 0;
            drawY = (canvas.height - drawHeight) / 2;
        } else {
            drawWidth = canvas.height * imgRatio;
            drawHeight = canvas.height;
            drawX = (canvas.width - drawWidth) / 2;
            drawY = 0;
        }

        context.drawImage(img, drawX, drawY, drawWidth, drawHeight);
    }

    // Render a specific frame number
    function renderFrame(frameIndex) {
        // Bound checks
        const idx = Math.max(0, Math.min(frameCount - 1, frameIndex));
        drawImageCover(images[idx]);
    }

    // Scroll Handler
    function handleScroll() {
        if (!isLoaded) return;

        // Calculate scroll bounds of the showcase section
        const showcaseRect = showcaseSection.getBoundingClientRect();
        const startOffset = showcaseRect.top + window.pageYOffset;
        const scrollDistance = showcaseSection.clientHeight - window.innerHeight;
        const currentScroll = window.pageYOffset - startOffset;

        // Scroll percentage within the interactive zone (0 to 1)
        let scrollFraction = currentScroll / scrollDistance;
        scrollFraction = Math.max(0, Math.min(1, scrollFraction));

        // Update target frame
        targetFrame = scrollFraction * (frameCount - 1);

        // Update hero title fade target based on raw scroll fraction
        updateHeroTitle(scrollFraction);
    }

    // Update Narrative sections based on progress (0 to 1)
    function updateNarrativeSteps(progressFraction) {
        const steps = document.querySelectorAll('.narrative-step');
        steps.forEach((step) => {
            const start = parseFloat(step.dataset.start);
            const end = parseFloat(step.dataset.end);

            if (progressFraction >= start && progressFraction <= end) {
                step.classList.add('active');
                step.classList.remove('exit');
            } else if (progressFraction > end) {
                step.classList.remove('active');
                step.classList.add('exit');
            } else {
                step.classList.remove('active');
                step.classList.remove('exit');
            }
        });
    }

    // Update Hero Title overlay: fade + lift over first 30% of scroll
    function updateHeroTitle(scrollFraction) {
        // Map 0→0.30 scroll to 1→0 opacity (fully gone by 30%)
        const fadeEnd = 0.30;
        const rawOpacity = 1 - (scrollFraction / fadeEnd);
        heroTargetOpacity = Math.max(0, Math.min(1, rawOpacity));

        // Simultaneously lift up by up to 60px as it fades
        heroTargetY = -(scrollFraction / fadeEnd) * 60;
        heroTargetY = Math.min(0, Math.max(-60, heroTargetY));
    }

    // Smooth Frame Easing Render Loop
    function updateFrameAnimation() {
        // ---- Frame lerp ----
        const diff = targetFrame - currentFrame;
        if (Math.abs(diff) > 0.001) {
            currentFrame += diff * ease;
        }

        const activeFrameIndex = Math.round(currentFrame);
        renderFrame(activeFrameIndex);

        // Update HUD elements
        const displayFrameNum = (activeFrameIndex + 1).toString().padStart(3, '0');
        hudFrame.textContent = displayFrameNum;
        const progressPercent = (currentFrame / (frameCount - 1)) * 100;
        hudProgressFill.style.width = `${progressPercent}%`;

        // Process text overlays using the dynamic eased fraction
        const easeFraction = currentFrame / (frameCount - 1);
        updateNarrativeSteps(easeFraction);

        // ---- Hero title lerp (independent, always runs) ----
        const opacityDiff = heroTargetOpacity - heroCurrentOpacity;
        const yDiff = heroTargetY - heroCurrentY;

        if (Math.abs(opacityDiff) > 0.001 || Math.abs(yDiff) > 0.1) {
            heroCurrentOpacity += opacityDiff * heroEase;
            heroCurrentY += yDiff * heroEase;
        } else {
            heroCurrentOpacity = heroTargetOpacity;
            heroCurrentY = heroTargetY;
        }

        // Apply to DOM — clamp opacity to avoid sub-zero flicker
        const clampedOpacity = Math.max(0, Math.min(1, heroCurrentOpacity));
        scrollHeroTitle.style.opacity = clampedOpacity;
        scrollHeroTitle.style.transform = `translateY(${heroCurrentY.toFixed(2)}px)`;
        // Hide from pointer events once fully invisible
        scrollHeroTitle.style.pointerEvents = clampedOpacity < 0.01 ? 'none' : 'none'; // always none

        requestAnimationFrame(updateFrameAnimation);
    }



    // Initialize Page
    async function init() {
        // Setup initial canvas dimensions
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas, { passive: true });

        // Preload image files
        await preloadImages();
        
        isLoaded = true;
        hideLoader();

        // Bind scroll event listener
        window.addEventListener('scroll', handleScroll, { passive: true });
        
        // Render starting frame (Frame index 0)
        renderFrame(0);

        // Start animation frame loop
        requestAnimationFrame(updateFrameAnimation);
    }

    init();
});
