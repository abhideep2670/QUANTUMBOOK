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

    // Cursor elements
    const customCursor = document.createElement('div');
    const cursorTrail = document.createElement('div');
    let lastTrailTime = 0;
    customCursor.className = 'custom-cursor';
    cursorTrail.className = 'cursor-trail';
    document.body.appendChild(cursorTrail);
    document.body.appendChild(customCursor);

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

    // Progressive story text output
    const storyLines = [
        "One day you'll look back at the moment everything changed.",
        'The project you launched. The company you built. The life you created.',
        'This is where that story begins.',
        'This is QUANTUM BOOK.'
    ];
    let storyLineIndex = 0;
    let storyCharIndex = 0;
    const storyTextElement = document.getElementById('story-text');
    const futuristicCopyElement = document.getElementById('futuristic-copy');
    const futuristicCopySource = "The X1 chip doesn't just process data; it anticipates it. By integrating a dedicated QUANTUM BOOK mesh, it achieves up to 4x faster rendering in complex 3D environments.";
    let futuristicCopyStarted = false;

    function typeStoryLine(line, done) {
        if (!storyTextElement) return;
        storyTextElement.textContent = line.slice(0, storyCharIndex);
        storyCharIndex += 1;

        if (storyCharIndex <= line.length) {
            setTimeout(() => typeStoryLine(line, done), 36);
        } else {
            done();
        }
    }

    function startStorySequence() {
        if (!storyTextElement) return;
        if (storyLineIndex >= storyLines.length) return;

        const line = storyLines[storyLineIndex];
        storyCharIndex = 0;

        typeStoryLine(line, () => {
            storyLineIndex += 1;
            if (storyLineIndex < storyLines.length) {
                setTimeout(() => {
                    storyTextElement.textContent += '\n\n';
                    startStorySequence();
                }, 850);
            }
        });
    }

    function animateFuturisticCopy() {
        if (!futuristicCopyElement || futuristicCopyStarted) return;
        futuristicCopyStarted = true;
        futuristicCopyElement.textContent = '';

        let currentIndex = 0;
        const revealNext = () => {
            futuristicCopyElement.textContent += futuristicCopySource[currentIndex];
            currentIndex += 1;
            if (currentIndex < futuristicCopySource.length) {
                setTimeout(revealNext, 26);
            }
        };

        revealNext();
    }

    function initFuturisticCopyObserver() {
        if (!futuristicCopyElement) return;

        const observer = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting && !futuristicCopyStarted) {
                    animateFuturisticCopy();
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.35
        });

        observer.observe(futuristicCopyElement);
    }

    function initScrollReveal() {
        const revealBlocks = document.querySelectorAll('.scroll-reveal-block');
        if (!revealBlocks.length) return;

        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;

                const lines = entry.target.querySelectorAll('.reveal-line');
                lines.forEach((line, index) => {
                    setTimeout(() => {
                        line.classList.add('visible');
                    }, index * 180);
                });

                obs.unobserve(entry.target);
            });
        }, {
            threshold: 0.2
        });

        revealBlocks.forEach((block) => observer.observe(block));
    }

    function animatePerformanceBars() {
        const bars = document.querySelectorAll('.performance-fill');
        bars.forEach((bar, index) => {
            const fillValue = Number(bar.dataset.fill) || 0;
            bar.classList.add('animate');
            setTimeout(() => {
                bar.style.width = `${fillValue}%`;
            }, index * 120);
        });
    }

    function initPerformanceGraphObserver() {
        const graph = document.getElementById('performance-graph');
        if (!graph) return;

        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    animatePerformanceBars();
                    obs.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.4
        });

        observer.observe(graph);
    }

    function animateEmiValue() {
        const emiElement = document.getElementById('emi-value');
        if (!emiElement) return;

        const targetValue = 33167.0;
        const duration = 1400;
        let startTime = null;

        const formatRupees = (value) => {
            return `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        };

        const step = (timestamp) => {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const currentValue = targetValue * eased;
            emiElement.textContent = formatRupees(currentValue);
            if (progress < 1) {
                requestAnimationFrame(step);
            }
        };

        requestAnimationFrame(step);
    }

    function initPricingObserver() {
        const pricingCard = document.getElementById('pricing-card');
        if (!pricingCard) return;

        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    animateEmiValue();
                    obs.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.35
        });

        observer.observe(pricingCard);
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

    // Responsive card tilt based on mouse movement direction
    function applyCardTilt(card, event) {
        const rect = card.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const dx = (x / rect.width) - 0.5;
        const dy = (y / rect.height) - 0.5;

        const rotateY = -dx * 12;
        const rotateX = dy * 8;
        const translateX = dx * -10;
        const translateY = dy * -6;

        card.style.transform = `perspective(1100px) translate3d(${translateX}px, ${translateY}px, 0px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        card.classList.add('active');
    }

    function resetCardTilt(card) {
        card.style.transform = '';
        card.classList.remove('active');
    }

    function createTrailParticle(x, y) {
        const particle = document.createElement('div');
        particle.className = 'cursor-particle';
        if (Math.random() < 0.35) particle.classList.add('spark');

        particle.style.left = `${x}px`;
        particle.style.top = `${y}px`;
        particle.style.transition = 'transform 0.42s ease-out, opacity 0.42s ease-out';

        cursorTrail.appendChild(particle);

        requestAnimationFrame(() => {
            const angle = Math.random() * Math.PI * 2;
            const distance = 18 + Math.random() * 20;
            const targetX = x + Math.cos(angle) * distance;
            const targetY = y + Math.sin(angle) * distance;
            const scale = particle.classList.contains('spark') ? 0.2 : 0.6;

            particle.style.transform = `translate(${targetX - x}px, ${targetY - y}px) scale(${scale})`;
            particle.style.opacity = '0';
        });

        setTimeout(() => {
            particle.remove();
        }, 440);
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

        // Add responsive tilt interaction to feature cards
        const interactiveCards = document.querySelectorAll('.feature-card, .interactive-tilt');
        interactiveCards.forEach((card) => {
            card.addEventListener('pointermove', (event) => applyCardTilt(card, event));
            card.addEventListener('pointerleave', () => resetCardTilt(card));
            card.addEventListener('pointercancel', () => resetCardTilt(card));
        });

        // Global custom cursor movement and trail
        document.addEventListener('pointermove', (event) => {
            customCursor.style.left = `${event.clientX}px`;
            customCursor.style.top = `${event.clientY}px`;
            customCursor.classList.add('active');

            const now = performance.now();
            if (now - lastTrailTime > 24) {
                createTrailParticle(event.clientX, event.clientY);
                lastTrailTime = now;
            }
        });

        document.addEventListener('pointerleave', () => customCursor.classList.remove('active'));
        document.addEventListener('pointerup', () => customCursor.classList.remove('active'));

        // Render starting frame (Frame index 0)
        renderFrame(0);
        startStorySequence();
        initScrollReveal();
        initFuturisticCopyObserver();
        initPerformanceGraphObserver();
        initPricingObserver();

        // Start animation frame loop
        requestAnimationFrame(updateFrameAnimation);
    }

    init();
});
