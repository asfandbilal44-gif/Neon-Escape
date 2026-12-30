"use strict";

// ==========================================
// 1. ELEMENTS AND CANVAS
// ==========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

const scoreDisplay = document.getElementById("score");
const bestDisplay = document.getElementById("bestScore");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");

const WIDTH = 900;
const HEIGHT = 506;
const GROUND = 490;

canvas.width = WIDTH;
canvas.height = HEIGHT;

// ==========================================
// 2. GAME CONFIGURATION
// ==========================================

const CONFIG = {
    gravity: 0.42,
    jump: -7.2,
    baseSpeed: 3.1,
    maxSpeed: 6.5,
    baseGap: 170,
    minGap: 125,
    obstacleWidth: 75,
    spawnDistance: 330
};

let gameState = "menu";
let score = 0;
let bestScore = 0;
let animationId = null;
let lastTime = 0;
let spawnTimer = 0;
let worldOffset = 0;

let obstacles = [];
let particles = [];

// ==========================================
// 3. HIGH SCORE STORAGE
// ==========================================

try {
    bestScore = Number(localStorage.getItem("neonEscapeBest")) || 0;
} catch (error) {
    console.warn("High score storage unavailable.");
}

bestDisplay.textContent = bestScore;

// ==========================================
// 4. PLAYER
// ==========================================

const player = {
    x: 190,
    y: 250,
    radius: 19,
    velocity: 0,
    rotation: 0
};

function resetPlayer() {
    player.y = 250;
    player.velocity = 0;
    player.rotation = 0;
}

// ==========================================
// 5. BACKGROUND
// ==========================================

const stars = Array.from({ length: 75 }, () => ({
    x: Math.random() * WIDTH,
    y: Math.random() * 440,
    size: Math.random() * 2 + 0.5,
    alpha: Math.random() * 0.6 + 0.3
}));

function drawBackground(delta) {
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, "#100b2c");
    gradient.addColorStop(1, "#24104d");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Stars
    stars.forEach(star => {
        ctx.globalAlpha = star.alpha;
        ctx.fillStyle = "#c9d5ff";
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.globalAlpha = 1;

    // Neon city buildings
    worldOffset = (worldOffset + delta * 0.015) % 65;

    for (let i = -1; i < 16; i++) {
        const x = i * 65 - worldOffset;
        const height = 90 + ((i * 37 + 220) % 110);

        ctx.fillStyle = "#191438";
        ctx.fillRect(x, GROUND - height, 48, height);

        ctx.fillStyle = "#6136a0";

        for (let y = GROUND - height + 15; y < GROUND - 10; y += 22) {
            ctx.fillRect(x + 10, y, 5, 5);
            ctx.fillRect(x + 27, y, 5, 5);
        }
    }

    // Ground
    ctx.fillStyle = "#100a27";
    ctx.fillRect(0, GROUND, WIDTH, HEIGHT - GROUND);

    ctx.shadowBlur = 12;
    ctx.shadowColor = "#00eaff";
    ctx.strokeStyle = "#00eaff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND);
    ctx.lineTo(WIDTH, GROUND);
    ctx.stroke();
    ctx.shadowBlur = 0;
}

// ==========================================
// 6. CARTOON CHARACTER
// ==========================================

let wingAnimation = 0;
let visualTime = 0;

function drawPlayer() {
    ctx.save();

    ctx.translate(player.x, player.y);
    ctx.rotate(player.rotation);

    const bob = Math.sin(visualTime * 0.009) * 1.5;
    const wingY = Math.sin(wingAnimation) * 6;

    // Outer neon aura
    ctx.shadowBlur = 28;
    ctx.shadowColor = "#00eaff";
    ctx.fillStyle = "rgba(0, 234, 255, 0.12)";
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();

    // Tail feathers
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#8b45ff";

    for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(
            -22,
            -5 + i * 9,
            12,
            4,
            -0.25,
            0,
            Math.PI * 2
        );
        ctx.fill();
    }

    // Character body
    ctx.shadowBlur = 20;
    ctx.shadowColor = "#00eaff";

    const bodyGradient = ctx.createLinearGradient(-20, -20, 25, 20);
    bodyGradient.addColorStop(0, "#8cffff");
    bodyGradient.addColorStop(0.45, "#00dff5");
    bodyGradient.addColorStop(1, "#008bbf");

    ctx.fillStyle = bodyGradient;
    ctx.beginPath();
    ctx.ellipse(0, bob, 25, 21, 0, 0, Math.PI * 2);
    ctx.fill();

    // Belly
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#c4ffff";
    ctx.beginPath();
    ctx.ellipse(5, 7 + bob, 13, 10, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Animated wing
    ctx.fillStyle = "#a4faff";
    ctx.shadowBlur = 9;
    ctx.shadowColor = "#00eaff";

    ctx.beginPath();
    ctx.ellipse(-9, 7 + wingY, 12, 8, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Wing detail
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-16, 8 + wingY);
    ctx.lineTo(-7, 5 + wingY);
    ctx.stroke();

    // Eye
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(12, -7 + bob, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#11102a";
    ctx.beginPath();
    ctx.arc(14, -7 + bob, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Eye highlight
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(15, -9 + bob, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Cheek
    ctx.fillStyle = "rgba(255, 110, 180, 0.8)";
    ctx.beginPath();
    ctx.arc(15, 5 + bob, 4, 0, Math.PI * 2);
    ctx.fill();

    // Beak
    ctx.fillStyle = "#ffb43d";
    ctx.beginPath();
    ctx.moveTo(21, -1 + bob);
    ctx.lineTo(36, 5 + bob);
    ctx.lineTo(21, 10 + bob);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}
// ==========================================
// 7. OBSTACLES
// ==========================================

function createObstacle() {
    const currentGap = Math.max(
        CONFIG.minGap,
        CONFIG.baseGap - score * 1.2
    );

    const margin = 65;
    const center = margin + currentGap / 2 +
        Math.random() * (HEIGHT - currentGap - 2 * margin);

    obstacles.push({
        x: WIDTH + 30,
        gapY: center,
        gap: currentGap,
        scored: false
    });
}

function drawObstacle(obstacle) {
    const topHeight = obstacle.gapY - obstacle.gap / 2;
    const bottomY = obstacle.gapY + obstacle.gap / 2;

    const pulse = 0.75 + Math.sin(visualTime * 0.004) * 0.25;

    function drawBarrier(x, y, width, height) {
        if (height <= 0) return;

        const gradient = ctx.createLinearGradient(x, 0, x + width, 0);

        gradient.addColorStop(0, "#38147c");
        gradient.addColorStop(0.5, "#a64dff");
        gradient.addColorStop(1, "#38147c");

        ctx.save();

        ctx.globalAlpha = pulse;
        ctx.shadowBlur = 24;
        ctx.shadowColor = "#a64dff";

        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, width, height);

        ctx.shadowBlur = 0;

        ctx.strokeStyle = "#e4b4ff";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, width, height);

        // Neon animated scanning lights
        ctx.fillStyle = "#00eaff";
        ctx.shadowBlur = 10;
        ctx.shadowColor = "#00eaff";

        const scanY = y + ((visualTime * 0.08) % Math.max(height, 1));

        if (scanY < y + height - 4) {
            ctx.fillRect(x + 5, scanY, width - 10, 3);
        }

        // Decorative details
        ctx.shadowBlur = 0;

        for (let py = y + 15; py < y + height - 5; py += 27) {
            ctx.fillRect(x + 12, py, 8, 3);
        }

        ctx.restore();
    }

    drawBarrier(
        obstacle.x,
        0,
        CONFIG.obstacleWidth,
        topHeight
    );

    drawBarrier(
        obstacle.x,
        bottomY,
        CONFIG.obstacleWidth,
        GROUND - bottomY
    );
}
// ==========================================
// 8. PARTICLES
// ==========================================

function addParticles() {
    for (let i = 0; i < 5; i++) {
        particles.push({
            x: player.x - 15,
            y: player.y + Math.random() * 12 - 6,
            vx: -Math.random() * 2 - 1,
            vy: Math.random() * 2 - 1,
            life: 1
        });
    }
}

function updateParticles(delta) {
    particles.forEach(p => {
        p.x += p.vx * delta / 16.67;
        p.y += p.vy * delta / 16.67;
        p.life -= delta * 0.002;
    });

    particles = particles.filter(p => p.life > 0);


}

// ==========================================
// 9. COLLISION DETECTION
// ==========================================

function circleRectangleCollision(cx, cy, radius, rx, ry, rw, rh) {
    const nearestX = Math.max(rx, Math.min(cx, rx + rw));
    const nearestY = Math.max(ry, Math.min(cy, ry + rh));

    const dx = cx - nearestX;
    const dy = cy - nearestY;

    return dx * dx + dy * dy < radius * radius;
}

function checkCollision() {
    if (player.y - player.radius < 0 ||
        player.y + player.radius >= GROUND) {
        return true;
    }

    return obstacles.some(obstacle => {
        const topHeight = obstacle.gapY - obstacle.gap / 2;
        const bottomY = obstacle.gapY + obstacle.gap / 2;

        return (
            circleRectangleCollision(
                player.x, player.y, player.radius,
                obstacle.x, 0,
                CONFIG.obstacleWidth, topHeight
            ) ||
            circleRectangleCollision(
                player.x, player.y, player.radius,
                obstacle.x, bottomY,
                CONFIG.obstacleWidth, GROUND - bottomY
            )
        );
    });
}

// ==========================================
// 10. SCORE AND DIFFICULTY
// ==========================================

function updateScore() {
    obstacles.forEach(obstacle => {
        if (!obstacle.scored &&
            obstacle.x + CONFIG.obstacleWidth < player.x) {

            obstacle.scored = true;
            score++;

            scoreDisplay.textContent = score;
        }
    });
}

function getSpeed() {
    return Math.min(
        CONFIG.maxSpeed,
        CONFIG.baseSpeed + score * 0.07
    );
}

// ==========================================
// 11. GAME STATES
// ==========================================

function showOverlay(title, message, buttonText) {
    overlayTitle.textContent = title;
    overlayText.textContent = message;
    startBtn.textContent = buttonText;
    overlay.style.display = "grid";
}

function hideOverlay() {
    overlay.style.display = "none";
}

function startGame() {
    score = 0;
    obstacles = [];
    particles = [];
    spawnTimer = 0;

    resetPlayer();

    scoreDisplay.textContent = "0";

    gameState = "playing";
    hideOverlay();

    lastTime = performance.now();
}

function gameOver() {
    gameState = "gameover";

    if (score > bestScore) {
        bestScore = score;

        try {
            localStorage.setItem("neonEscapeBest", String(bestScore));
        } catch (error) {
            console.warn("Unable to save high score.");
        }

        bestDisplay.textContent = bestScore;
    }

    showOverlay(
        "GAME OVER",
        "Your score: " + score + " | Best score: " + bestScore,
        "PLAY AGAIN"
    );
}

function pauseGame() {
    if (gameState !== "playing") return;

    gameState = "paused";

    showOverlay(
        "GAME PAUSED",
        "Take a break. Your progress is waiting.",
        "RESUME GAME"
    );
}

// ==========================================
// 12. PLAYER MOVEMENT
// ==========================================

function flap() {
    if (gameState !== "playing") return;

    player.velocity = CONFIG.jump;
    wingAnimation += 1;

    addParticles();
}

function handleInput() {
    flap();
}

// ==========================================
// 13. GAME UPDATE
// ==========================================

function update(delta) {
    const frameScale = Math.min(delta / 16.67, 2);

    // Physics
    player.velocity += CONFIG.gravity * frameScale;
    player.y += player.velocity * frameScale;

    player.rotation = Math.min(
        0.65,
        Math.max(-0.4, player.velocity * 0.06)
    );

    wingAnimation += 0.15 * frameScale;
    visualTime += delta;

    // Obstacles
    const speed = getSpeed();

    obstacles.forEach(obstacle => {
        obstacle.x -= speed * frameScale;
    });

    obstacles = obstacles.filter(
        obstacle => obstacle.x + CONFIG.obstacleWidth > -10
    );

    spawnTimer += delta;

    if (spawnTimer >= 1450) {
        createObstacle();
        spawnTimer = 0;
    }

    updateScore();

    // Particles
    updateParticles(delta);

    if (checkCollision()) {
        gameOver();
    }
}

// ==========================================
// 14. RENDER LOOP
// ==========================================

function render(delta) {
    drawBackground(delta);
    drawParticlesPreview();
    obstacles.forEach(drawObstacle);
    drawPlayer();
}

function drawParticlesPreview() {
    particles.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = "#00eaff";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

function gameLoop(timestamp) {
    if (gameState !== "playing") {
        animationId = null;
        return;
    }

    const delta = Math.min(timestamp - lastTime, 40);
    lastTime = timestamp;

    update(delta);
    render(delta);

    if (gameState === "playing") {
        animationId = requestAnimationFrame(gameLoop);
    }
}

// ==========================================
// 15. START AND RESTART
// ==========================================

function launchGame() {
    if (gameState === "playing") return;

    startGame();

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
    }

    animationId = requestAnimationFrame(gameLoop);
}

startBtn.addEventListener("click", () => {
    if (gameState === "paused") {
        gameState = "playing";
        hideOverlay();
        lastTime = performance.now();
        animationId = requestAnimationFrame(gameLoop);
    } else {
        launchGame();
    }
});

restartBtn.addEventListener("click", launchGame);

// ==========================================
// 16. KEYBOARD CONTROLS
// ==========================================

document.addEventListener("keydown", event => {
    if (event.code === "Space" ||
        event.code === "ArrowUp" ||
        event.code === "KeyW") {

        event.preventDefault();

        if (!event.repeat) {
            if (gameState === "menu" || gameState === "gameover") {
                launchGame();
            } else if (gameState === "playing") {
                handleInput();
            }
        }
    }

    if (event.code === "Escape" || event.code === "KeyP") {
        if (gameState === "playing") {
            pauseGame();
        } else if (gameState === "paused") {
            gameState = "playing";
            hideOverlay();
            lastTime = performance.now();
            animationId = requestAnimationFrame(gameLoop);
        }
    }
});

// ==========================================
// 17. MOUSE AND TOUCH CONTROLS
// ==========================================

canvas.addEventListener("pointerdown", event => {
    event.preventDefault();

    if (gameState === "playing") {
        handleInput();
    }
});

canvas.addEventListener("contextmenu", event => {
    event.preventDefault();
});

// ==========================================
// 18. INITIAL PREVIEW
// ==========================================

function drawMenuPreview() {
    drawBackground(0);
    drawPlayer();
}

resetPlayer();
drawMenuPreview();

console.log("Neon Escape game engine initialized.");
console.log("Controls: Space, Arrow Up, W, Mouse and Touch.");

// ==========================================
// STEP 4 - AUDIO ENGINE
// ==========================================

const soundBtn = document.getElementById("soundBtn");

let soundEnabled = true;
let audioContext = null;

function initializeAudio() {
    if (!soundEnabled) return;

    const AudioClass = window.AudioContext || window.webkitAudioContext;

    if (!AudioClass) return;

    if (!audioContext) {
        audioContext = new AudioClass();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }
}

function playTone(frequency, duration, type = "sine", volume = 0.06) {
    if (!soundEnabled || !audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(
        frequency,
        audioContext.currentTime
    );

    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
}

function playSound(name) {
    if (!soundEnabled) return;

    initializeAudio();

    if (!audioContext) return;

    switch (name) {
        case "start":
            playTone(440, 0.12);
            setTimeout(() => playTone(660, 0.15), 100);
            break;

        case "fly":
            playTone(520, 0.09, "sine", 0.035);
            break;

        case "score":
            playTone(700, 0.12);
            setTimeout(() => playTone(950, 0.16), 100);
            break;

        case "gameover":
            playTone(350, 0.3, "triangle");
            setTimeout(() => playTone(220, 0.35, "triangle"), 180);
            break;

        case "click":
            playTone(600, 0.06, "sine", 0.025);
            break;
    }
}

// Toggle sound
soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;

    soundBtn.textContent = soundEnabled ? "♫ SOUND ON" : "♫ SOUND OFF";

    soundBtn.classList.toggle("muted", !soundEnabled);

    soundBtn.setAttribute("aria-pressed", String(soundEnabled));

    if (soundEnabled) {
        initializeAudio();
        playSound("click");
    }
});

// Connect sound with existing gameplay functions

const previousStartGame = startGame;

startGame = function () {
    initializeAudio();
    previousStartGame();
    playSound("start");
};

const previousFlap = flap;

flap = function () {
    previousFlap();
    playSound("fly");
};

const previousGameOver = gameOver;

gameOver = function () {
    previousGameOver();
    playSound("gameover");
};

const previousUpdateScore = updateScore;

updateScore = function () {
    const previousScore = score;

    previousUpdateScore();

    if (score > previousScore) {
        playSound("score");
    }
};

console.log("Neon Escape audio engine initialized.");

