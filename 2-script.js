const canvas = document.getElementById("sky");
const context = canvas && canvas.getContext("2d");
const themeButton = document.getElementById("theme-btn");
const clock = document.getElementById("clock");
const motionPreference = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

const starLayer = document.createElement("canvas");
const starLayerContext = starLayer.getContext("2d");
let pixelRatio = 1;
let viewportWidth = 0;
let viewportHeight = 0;
let shootingStarTimer = 0;
let animationFrame = 0;
let shootingStar = null;

function drawStars() {
    if (!canvas || !context || !starLayerContext) return;

    viewportWidth = canvas.clientWidth || window.innerWidth;
    viewportHeight = canvas.clientHeight || window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    const bitmapWidth = Math.round(viewportWidth * pixelRatio);
    const bitmapHeight = Math.round(viewportHeight * pixelRatio);
    canvas.width = bitmapWidth;
    canvas.height = bitmapHeight;
    starLayer.width = bitmapWidth;
    starLayer.height = bitmapHeight;

    const lightTheme = document.documentElement.dataset.theme === "light";
    const starColor = lightTheme ? "91, 61, 143" : "239, 229, 255";
    starLayerContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    starLayerContext.clearRect(0, 0, viewportWidth, viewportHeight);

    const starCount = Math.min(900, Math.max(140, Math.round((viewportWidth * viewportHeight) / 1700)));
    for (let index = 0; index < starCount; index += 1) {
        const brightStar = index % 9 === 0;
        const radius = brightStar ? 1.25 + Math.random() * 0.75 : 0.7 + Math.random() * 0.65;
        const alpha = brightStar ? 1 : 0.74 + Math.random() * 0.26;

        starLayerContext.beginPath();
        starLayerContext.arc(
            Math.random() * viewportWidth,
            Math.random() * viewportHeight,
            radius,
            0,
            Math.PI * 2
        );
        starLayerContext.fillStyle = `rgba(${starColor}, ${alpha})`;
        if (brightStar) {
            starLayerContext.shadowColor = lightTheme
                ? "rgba(133, 91, 194, 0.72)"
                : "rgba(210, 178, 255, 0.82)";
            starLayerContext.shadowBlur = 7;
        }
        starLayerContext.fill();
        starLayerContext.shadowBlur = 0;
    }

    drawStaticLayer();
}

function drawStaticLayer() {
    if (!context || !canvas || !starLayer.width || !starLayer.height) return;

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(starLayer, 0, 0);
}

function updateClock() {
    if (!clock) return;

    const now = new Date();
    clock.textContent = new Intl.DateTimeFormat("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    }).format(now);
    clock.dateTime = now.toISOString();
}

function updateProjectCount() {
    const projectSection = document.querySelector('[aria-labelledby="projects-title"]');
    const counter = document.getElementById("counter");
    const label = document.getElementById("project-label");
    if (!projectSection || !counter || !label) return;

    const count = projectSection.querySelectorAll(".project-entry").length;
    counter.textContent = String(count);
    label.textContent = count === 1 ? "projet renseigné" : "projets renseignés";
}

function scheduleShootingStar() {
    if (motionPreference.matches || document.hidden || !canvas || !context) return;

    window.clearTimeout(shootingStarTimer);
    shootingStarTimer = window.setTimeout(() => {
        if (document.hidden || motionPreference.matches || !viewportWidth || !viewportHeight) {
            scheduleShootingStar();
            return;
        }

        shootingStar = {
            startedAt: performance.now(),
            duration: 1200,
            x: viewportWidth * (0.55 + Math.random() * 0.45),
            y: 8 + Math.random() * 14,
            travelX: -(160 + Math.random() * 120),
            travelY: 18 + Math.random() * 22
        };
        animateShootingStar();
        scheduleShootingStar();
    }, 6500 + Math.random() * 4000);
}

function animateShootingStar() {
    if (!shootingStar || motionPreference.matches || document.hidden || !context || !canvas) return;

    const frame = (timestamp) => {
        if (!shootingStar || motionPreference.matches || document.hidden) {
            animationFrame = 0;
            drawStaticLayer();
            return;
        }

        const progress = Math.min((timestamp - shootingStar.startedAt) / shootingStar.duration, 1);
        const easedProgress = 1 - (1 - progress) ** 2;
        const headX = shootingStar.x + shootingStar.travelX * easedProgress;
        const headY = shootingStar.y + shootingStar.travelY * easedProgress;
        const directionLength = Math.hypot(shootingStar.travelX, shootingStar.travelY) || 1;
        const tailLength = 82;
        const tailX = headX - (shootingStar.travelX / directionLength) * tailLength;
        const tailY = headY - (shootingStar.travelY / directionLength) * tailLength;

        drawStaticLayer();
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        context.globalAlpha = 1 - progress * 0.25;
        context.beginPath();
        context.moveTo(tailX, tailY);
        context.lineTo(headX, headY);

        const trail = context.createLinearGradient(tailX, tailY, headX, headY);
        const lightTheme = document.documentElement.dataset.theme === "light";
        const trailTint = lightTheme ? "91, 61, 143" : "220, 193, 255";
        trail.addColorStop(0, `rgba(${trailTint}, 0)`);
        trail.addColorStop(0.58, `rgba(${trailTint}, 0.72)`);
        trail.addColorStop(1, lightTheme ? "rgba(91, 61, 143, 1)" : "rgba(255, 255, 255, 1)");
        context.strokeStyle = trail;
        context.lineWidth = 2.4;
        context.lineCap = "round";
        context.shadowColor = lightTheme
            ? "rgba(116, 77, 165, 0.9)"
            : "rgba(214, 181, 255, 0.95)";
        context.shadowBlur = 12;
        context.stroke();
        context.shadowBlur = 0;
        context.globalAlpha = 1;

        if (progress < 1) {
            animationFrame = window.requestAnimationFrame(frame);
        } else {
            shootingStar = null;
            animationFrame = 0;
            drawStaticLayer();
        }
    };

    if (!animationFrame) animationFrame = window.requestAnimationFrame(frame);
}

function stopShootingStars() {
    window.clearTimeout(shootingStarTimer);
    shootingStarTimer = 0;
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    shootingStar = null;
    drawStaticLayer();
}

function handleMotionPreference() {
    if (motionPreference.matches || document.hidden) {
        stopShootingStars();
    } else {
        scheduleShootingStar();
    }
}

if (themeButton) {
    themeButton.addEventListener("click", () => {
        const isLight = document.documentElement.dataset.theme !== "light";
        document.documentElement.dataset.theme = isLight ? "light" : "dark";
        themeButton.setAttribute("aria-pressed", String(isLight));
        themeButton.querySelector("span").textContent = isLight ? "☾" : "☀";

        const themeColor = document.querySelector('meta[name="theme-color"]');
        if (themeColor) themeColor.content = isLight ? "#f4efff" : "#100b20";
        drawStars();
    });
}

drawStars();
updateClock();
updateProjectCount();
window.addEventListener("resize", drawStars);
window.setInterval(updateClock, 1000);
document.addEventListener("visibilitychange", handleMotionPreference);

if (motionPreference.addEventListener) {
    motionPreference.addEventListener("change", handleMotionPreference);
} else if (motionPreference.addListener) {
    motionPreference.addListener(handleMotionPreference);
}

if (!motionPreference.matches) scheduleShootingStar();
