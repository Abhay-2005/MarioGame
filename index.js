// =======================
// CANVAS
// =======================
const canvas = document.querySelector("#gameCanvas");
const c = canvas.getContext("2d");

canvas.width = innerWidth;
canvas.height = innerHeight;

const gravity = 0.5;
const speed = 6;

let offset = 0;
let gameState = "playing"; // "playing" | "win" | "dead"
let score = 0;
let frameCount = 0;


// IMAGES
const background = new Image();
background.src = "./images/background.png";

const hills = new Image();
hills.src = "./images/hills.png";

const platformImg = new Image();
platformImg.src = "./images/platform.png";

const platformSmallImg = new Image();
platformSmallImg.src = "./images/platformSmallTall.png";

const spriteStandRight = new Image();
spriteStandRight.src = "./images/spriteStandRight.png";

const spriteStandLeft = new Image();
spriteStandLeft.src = "./images/spriteStandLeft.png";

const spriteRunRight = new Image();
spriteRunRight.src = "./images/spriteRunRight.png";

const spriteRunLeft = new Image();
spriteRunLeft.src = "./images/spriteRunLeft.png";

// =======================
// PLAYER
// =======================
class Player {
    constructor() {
        this.position = { x: 100, y: 100 };
        this.velocity = { x: 0, y: 1 };

        this.width = 66;
        this.height = 150;

        this.frames = 0;
        this.frameTimer = 0;
        this.frameDelay = 8; // advance sprite frame every 8 game ticks → smooth
        this.maxFrames = 2;

        this.lastDirection = "right";

        this.sprites = {
            stand: {
                right: spriteStandRight,
                left: spriteStandLeft,
                cropWidth: 177,
                width: 66,
                maxFrames: 2
            },
            run: {
                right: spriteRunRight,
                left: spriteRunLeft,
                cropWidth: 340,
                width: 127,
                maxFrames: 6
            }
        };

        this.currentSprite = this.sprites.stand.right;
        this.cropWidth = this.sprites.stand.cropWidth;
        this.maxFrames = this.sprites.stand.maxFrames;

        this.onGround = false;
    }

    draw() {
        c.drawImage(
            this.currentSprite,
            this.cropWidth * this.frames,
            0,
            this.cropWidth,
            400,
            this.position.x,
            this.position.y,
            this.width,
            this.height
        );
    }

    updateAnimation() {
        this.frameTimer++;
        if (this.frameTimer >= this.frameDelay) {
            this.frameTimer = 0;
            this.frames = (this.frames + 1) % this.maxFrames;
        }
    }

    update() {
        this.updateAnimation();

        this.position.x += this.velocity.x;

        // Apply gravity before position update so we can snap correctly
        if (this.position.y + this.height + this.velocity.y < canvas.height) {
            this.velocity.y += gravity;
        } else {
            // Fell below canvas — game over
            gameState = "dead";
            return;
        }

        this.position.y += this.velocity.y;
        this.onGround = false;

        this.draw();
    }
}

// =======================
// PLATFORM
// =======================
class Platform {
    constructor(x, y, image) {
        this.position = { x, y };
        this.image = image;
        this.width = image.width;
        this.height = image.height;
    }

    draw() {
        c.drawImage(
            this.image,
            this.position.x,
            this.position.y,
            this.width,
            this.height
        );
    }
}

// =======================
// GAME OBJECTS
// =======================
let player;
let platforms;
let keys = { right: false, left: false };

function init() {
    player = new Player();
    offset = 0;
    score = 0;
    frameCount = 0;
    gameState = "playing";

    platforms = [
        new Platform(0,                           canvas.height - platformImg.height, platformImg),
        new Platform(platformImg.width - 3,       canvas.height - platformImg.height, platformImg),
        new Platform(platformImg.width * 2 + 200, canvas.height - platformImg.height, platformImg),

        new Platform(600,  canvas.height - 300, platformSmallImg),
        new Platform(1200, canvas.height - 250, platformSmallImg),
        new Platform(1800, canvas.height - 320, platformSmallImg),
        new Platform(2500, canvas.height - 220, platformSmallImg),

        // End / goal platforms
        new Platform(3000,                      canvas.height - platformImg.height, platformImg),
        new Platform(3000 + platformImg.width - 3, canvas.height - platformImg.height, platformImg),
    ];
}

// =======================
// HUD
// =======================
function drawHUD() {
    const dist = Math.floor(offset / 10);
    c.save();
    c.fillStyle = "rgba(0,0,0,0.45)";
    c.beginPath();
    c.roundRect(12, 12, 210, 50, 10);
    c.fill();
    c.fillStyle = "#fff";
    c.font = "bold 18px Arial";
    c.textAlign = "left";
    c.fillText("\uD83C\uDFC1 Distance: " + dist + "m", 24, 44);
    c.restore();
}

// =======================
// SCREENS
// =======================
function drawOverlay(title, subtitle, color) {
    c.save();
    c.fillStyle = "rgba(0,0,0,0.6)";
    c.fillRect(0, 0, canvas.width, canvas.height);

    c.fillStyle = color;
    c.font = "bold 72px Arial";
    c.textAlign = "center";
    c.fillText(title, canvas.width / 2, canvas.height / 2 - 40);

    c.fillStyle = "#fff";
    c.font = "28px Arial";
    c.fillText(subtitle, canvas.width / 2, canvas.height / 2 + 20);

    c.font = "22px Arial";
    c.fillStyle = "#ffd700";
    c.fillText("Press  R  or  SPACE  to restart", canvas.width / 2, canvas.height / 2 + 70);
    c.restore();
}

// =======================
// ANIMATION LOOP
// =======================
function animate() {
    requestAnimationFrame(animate);
    frameCount++;

    c.clearRect(0, 0, canvas.width, canvas.height);

    // Parallax backgrounds
    c.drawImage(background, -offset * 0.3, 0);
    c.drawImage(hills, -offset * 0.6, 0);

    platforms.forEach(p => p.draw());

    // Show overlay screens when not playing
    if (gameState !== "playing") {
        if (gameState === "win") {
            drawOverlay("\uD83C\uDF89 YOU WIN!", "Distance: " + Math.floor(offset / 10) + "m  \u2014  Amazing run!", "#ffd700");
        } else if (gameState === "dead") {
            drawOverlay("\uD83D\uDCA5 GAME OVER", "You fell off the platform!", "#ff4444");
        }
        return;
    }

    player.update();
    if (gameState !== "playing") return; // player.update may have set dead

    // ===================
    // MOVEMENT
    // ===================
    if (keys.right && player.position.x < 500) {
        player.velocity.x = speed;
    } else if (keys.left && player.position.x > 100 && offset > 0) {
        player.velocity.x = -speed;
    } else {
        player.velocity.x = 0;

        if (keys.right) {
            offset += speed;
            platforms.forEach(p => p.position.x -= speed);
        } else if (keys.left && offset > 0) {
            offset -= speed;
            platforms.forEach(p => p.position.x += speed);
        }
    }

    // ===================
    // SPRITES
    // ===================
    if (keys.right) {
        player.lastDirection = "right";
        player.currentSprite = player.sprites.run.right;
        player.cropWidth     = player.sprites.run.cropWidth;
        player.width         = player.sprites.run.width;
        player.maxFrames     = player.sprites.run.maxFrames;
    } else if (keys.left) {
        player.lastDirection = "left";
        player.currentSprite = player.sprites.run.left;
        player.cropWidth     = player.sprites.run.cropWidth;
        player.width         = player.sprites.run.width;
        player.maxFrames     = player.sprites.run.maxFrames;
    } else {
        player.currentSprite = player.lastDirection === "right"
            ? player.sprites.stand.right
            : player.sprites.stand.left;
        player.cropWidth = player.sprites.stand.cropWidth;
        player.width     = player.sprites.stand.width;
        player.maxFrames = player.sprites.stand.maxFrames;
    }

    // ===================
    // COLLISION DETECTION (no more sinking!)
    // ===================
    platforms.forEach(platform => {
        const playerBottom = player.position.y + player.height;
        const playerRight  = player.position.x + player.width;

        const withinX = playerRight  > platform.position.x + 5 &&
                        player.position.x < platform.position.x + platform.width - 5;

        // Check if player was above the platform last frame and is now at/past it
        const landingOnTop =
            playerBottom <= platform.position.y + 2 &&
            playerBottom + player.velocity.y >= platform.position.y;

        if (withinX && landingOnTop && player.velocity.y >= 0) {
            player.velocity.y = 0;
            // Snap precisely to top of platform — prevents sinking
            player.position.y = platform.position.y - player.height;
            player.onGround = true;
        }
    });

    // ===================
    // SCORE + WIN
    // ===================
    score = Math.max(score, Math.floor(offset / 10));

    if (offset >= 3100) {
        gameState = "win";
    }

    drawHUD();
}

// =======================
// CONTROLS (keyboard)
// =======================
addEventListener("keydown", ({ key }) => {
    // Restart from any non-playing state
    if (gameState !== "playing") {
        if (key === " " || key === "r" || key === "R") init();
        return;
    }

    if (key === "ArrowRight" || key === "d" || key === "D") keys.right = true;
    if (key === "ArrowLeft"  || key === "a" || key === "A") keys.left  = true;

    // Jump — ArrowUp, Space, or W — only when on ground
    if ((key === "ArrowUp" || key === " " || key === "w" || key === "W") && player.onGround) {
        player.velocity.y = -15;
        player.onGround = false;
    }
});

addEventListener("keyup", ({ key }) => {
    if (key === "ArrowRight" || key === "d" || key === "D") keys.right = false;
    if (key === "ArrowLeft"  || key === "a" || key === "A") keys.left  = false;
});

// =======================
// MOBILE TOUCH CONTROLS
// =======================
function addTouchControls() {
    const base = `
        position:fixed; bottom:30px; width:70px; height:70px;
        background:rgba(255,255,255,0.2); border:2px solid rgba(255,255,255,0.5);
        border-radius:50%; display:flex; align-items:center; justify-content:center;
        font-size:30px; user-select:none; touch-action:none; z-index:100;
        backdrop-filter:blur(4px); -webkit-tap-highlight-color:transparent;
    `;

    function makeBtn(emoji, extraStyle, touchStart, touchEnd) {
        const btn = document.createElement("div");
        btn.style.cssText = base + extraStyle;
        btn.textContent = emoji;
        btn.addEventListener("touchstart", e => { e.preventDefault(); touchStart(); }, { passive: false });
        btn.addEventListener("touchend",   e => { e.preventDefault(); touchEnd();   }, { passive: false });
        document.body.appendChild(btn);
    }

    makeBtn("\u25C0", "left:30px;",
        () => { keys.left = true; },
        () => { keys.left = false; }
    );
    makeBtn("\u25B6", "left:115px;",
        () => { keys.right = true; },
        () => { keys.right = false; }
    );

    // Jump button (right side)
    const jumpBtn = document.createElement("div");
    jumpBtn.style.cssText = base + "right:30px;";
    jumpBtn.textContent = "\u25B2";
    jumpBtn.addEventListener("touchstart", e => {
        e.preventDefault();
        if (gameState !== "playing") { init(); return; }
        if (player && player.onGround) {
            player.velocity.y = -15;
            player.onGround = false;
        }
    }, { passive: false });
    jumpBtn.addEventListener("touchend", e => e.preventDefault(), { passive: false });
    document.body.appendChild(jumpBtn);
}

// =======================
// START
// =======================
window.onload = () => {
    init();
    addTouchControls();
    animate();
};
