// ====================
// GAME VARIABLES
// ====================

alert("Before playing the game please select your image for better experience 🙏❤️");

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 800;
canvas.height = 500;

// UI Elements
const scoreElement = document.getElementById('score');
const livesElement = document.getElementById('lives');
const highScoreElement = document.getElementById('highScore');
const finalScoreElement = document.getElementById('finalScore');
const highScoreDisplay = document.getElementById('highScoreDisplay');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const birdDisplay = document.getElementById('birdDisplay');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const pauseBtn = document.getElementById('pauseBtn');
const soundToggle = document.getElementById('soundToggle');

// Sound Test Buttons
const testFlap = document.getElementById('testFlap');
const testHit = document.getElementById('testHit');
const testGameOver = document.getElementById('testGameOver');

// Upload Elements
const birdImageUpload = document.getElementById('birdImageUpload');
const uploadImageBtn = document.getElementById('uploadImageBtn');
const imagePreview = document.getElementById('imagePreview');
const soundUploadInputs = document.querySelectorAll('.sound-upload-input');
const uploadBtn = document.getElementById('uploadBtn');
const uploadModal = document.getElementById('uploadModal');
const closeModal = document.getElementById('closeModal');
const applyFiles = document.getElementById('applyFiles');

// Settings
const birdSizeSlider = document.getElementById('birdSize');
const gameSpeedSlider = document.getElementById('gameSpeed');
const soundVolumeSlider = document.getElementById('soundVolume');

// Game State
let gameRunning = false;
let gamePaused = false;
let soundEnabled = true;
let easyMode = true; // EASY MODE ENABLED BY DEFAULT
let score = 0;
let lives = 5; // MORE LIVES FOR EASY MODE
let highScore = localStorage.getItem('myFlappyHighScore') || 0;
let frames = 0;
let obstacleSpeed = 2; // SLOWER START
let baseSpeed = 2;
let gapHeight = 220; // BIGGER GAP
let gameOverPlayed = false; // Track if game over sound played

// ====================
// SOUND SYSTEM - FIXED
// ====================
// Create audio elements
const flapSound = new Audio();
const hitSound = new Audio();
const gameOverSound = new Audio();

// Set default online sounds initially
flapSound.src = 'https://assets.mixkit.co/sfx/preview/mixkit-bird-flapping-1130.mp3';
hitSound.src = 'https://assets.mixkit.co/sfx/preview/mixkit-glass-break-with-huge-reverb-389.mp3';
gameOverSound.src = 'https://assets.mixkit.co/sfx/preview/mixkit-retro-game-over-1947.mp3';

// Set volume
flapSound.volume = 0.7;
hitSound.volume = 0.8;
gameOverSound.volume = 0.9;

// Function to play sound with safety checks
function playSound(type) {
    if (!soundEnabled) return;
    
    let soundToPlay;
    
    switch(type) {
        case 'flap':
            soundToPlay = flapSound;
            break;
        case 'hit':
            soundToPlay = hitSound;
            break;
        case 'gameover':
            soundToPlay = gameOverSound;
            break;
        default:
            return;
    }
    
    try {
        // STOP all other sounds when game over plays
        if (type === 'gameover') {
            stopAllGameSounds(); // Stop flap and hit sounds
            gameOverPlayed = true;
        }
        
        soundToPlay.currentTime = 0; // Reset to start
        soundToPlay.volume = soundVolumeSlider.value / 100;
        soundToPlay.play().catch(e => {
            console.log(`${type} sound play failed:`, e);
        });
    } catch (e) {
        console.log("Sound error:", e);
    }
}

// Function to STOP all game sounds (flap, hit)
function stopAllGameSounds() {
    flapSound.pause();
    flapSound.currentTime = 0;
    hitSound.pause();
    hitSound.currentTime = 0;
}

// Function to reset game over flag
function resetSoundFlags() {
    gameOverPlayed = false;
}

// ====================
// CUSTOM BIRD SYSTEM
// ====================
let customBirdImage = null;
let birdImg = new Image();
birdImg.onload = () => console.log("Bird image loaded");
birdImg.onerror = () => {
    console.log("Bird image failed, using default");
    drawDefaultBird();
};

function loadCustomBird(imageFile) {
    if (imageFile) {
        const reader = new FileReader();
        reader.onload = function(e) {
            birdImg.src = e.target.result;
            customBirdImage = birdImg;
            
            birdDisplay.innerHTML = `<img src="${e.target.result}" alt="Your Bird">`;
            imagePreview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
        };
        reader.readAsDataURL(imageFile);
    }
}

function drawDefaultBird() {
    ctx.fillStyle = '#FF5722';
    ctx.beginPath();
    ctx.ellipse(bird.x + bird.width/2, bird.y + bird.height/2, bird.width/2, bird.height/2, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(bird.x + bird.width - 15, bird.y + 10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(bird.x + bird.width - 15, bird.y + 10, 2, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#FFC107';
    ctx.beginPath();
    ctx.moveTo(bird.x + bird.width, bird.y + bird.height/2);
    ctx.lineTo(bird.x + bird.width + 15, bird.y + bird.height/2);
    ctx.lineTo(bird.x + bird.width, bird.y + bird.height/2 + 8);
    ctx.fill();
}

// ====================
// BIRD OBJECT (EASIER CONTROLS)
// ====================
const bird = {
    x: 150,
    y: canvas.height / 2,
    width: 60,
    height: 45,
    gravity: 0.4, // REDUCED GRAVITY
    lift: -10,    // SMOOTHER LIFT
    velocity: 0,
    rotation: 0,
    isFlapping: false,
    
    init() {
        this.width = parseInt(birdSizeSlider.value);
        this.height = this.width * 0.75;
        this.y = canvas.height / 2;
        this.velocity = 0;
        this.rotation = 0;
        this.isFlapping = false;
    },
    
    draw() {
        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        
        this.rotation = this.velocity * 0.02; // SMOOTHER ROTATION
        this.rotation = Math.max(-0.3, Math.min(0.3, this.rotation));
        ctx.rotate(this.rotation);
        
        if (customBirdImage && customBirdImage.complete) {
            ctx.drawImage(customBirdImage, -this.width/2, -this.height/2, this.width, this.height);
        } else if (birdImg.complete && birdImg.naturalWidth > 0) {
            ctx.drawImage(birdImg, -this.width/2, -this.height/2, this.width, this.height);
        } else {
            ctx.translate(-this.width/2, -this.height/2);
            drawDefaultBird();
        }
        
        ctx.restore();
    },
    
    flap() {
        this.velocity = this.lift;
        this.isFlapping = true;
        setTimeout(() => this.isFlapping = false, 200);
        playSound('flap');
    },
    
    update() {
        // SMOOTHER PHYSICS
        this.velocity += this.gravity;
        this.velocity *= 0.96; // AIR RESISTANCE
        
        this.y += this.velocity;
        
        // GENTLE BOUNDARIES
        if (this.y <= 0) {
            this.y = 0;
            this.velocity = Math.abs(this.velocity) * 0.3;
        }
        
        if (this.y + this.height >= canvas.height - 20) {
            this.y = canvas.height - this.height - 20;
            if (gameRunning && this.velocity > 3) {
                hitObstacle();
                this.velocity = -Math.abs(this.velocity) * 0.5;
            }
        }
    }
};

// ====================
// OBSTACLES (EASIER)
// ====================
const obstacles = [];
const obstacleWidth = 70;

function createObstacle() {
    const minHeight = easyMode ? 100 : 80;
    const maxHeight = canvas.height - gapHeight - minHeight - 50;
    const topHeight = minHeight + Math.random() * maxHeight;
    
    obstacles.push({
        x: canvas.width,
        topHeight: topHeight,
        bottomY: topHeight + gapHeight,
        passed: false,
        color: `hsl(${Math.random() * 60 + (easyMode ? 120 : 100)}, 70%, 40%)`
    });
}

function drawObstacles() {
    obstacles.forEach(obstacle => {
        ctx.fillStyle = obstacle.color;
        ctx.fillRect(obstacle.x, 0, obstacleWidth, obstacle.topHeight);
        ctx.fillRect(obstacle.x, obstacle.bottomY, obstacleWidth, canvas.height - obstacle.bottomY);
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(obstacle.x, obstacle.topHeight - 20, obstacleWidth, 20);
        ctx.fillRect(obstacle.x, obstacle.bottomY, obstacleWidth, 20);
    });
}

function updateObstacles() {
    for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].x -= obstacleSpeed;
        
        if (!obstacles[i].passed && obstacles[i].x + obstacleWidth < bird.x) {
            obstacles[i].passed = true;
            score++;
            scoreElement.textContent = score;
            
            // VERY SLOW DIFFICULTY INCREASE
            if (score % (easyMode ? 15 : 10) === 0 && obstacleSpeed < (easyMode ? 3.5 : 5)) {
                obstacleSpeed += 0.1;
            }
        }
        
        if (checkCollision(bird, obstacles[i])) {
            hitObstacle();
        }
        
        if (obstacles[i].x + obstacleWidth < -50) {
            obstacles.splice(i, 1);
        }
    }
}

function checkCollision(birdObj, obstacle) {
    // SMALLER HITBOX IN EASY MODE
    const hitboxReduction = easyMode ? 15 : 10;
    
    const birdBox = {
        x: birdObj.x + hitboxReduction,
        y: birdObj.y + hitboxReduction,
        width: birdObj.width - (hitboxReduction * 2),
        height: birdObj.height - (hitboxReduction * 2)
    };
    
    return (
        birdBox.x < obstacle.x + obstacleWidth &&
        birdBox.x + birdBox.width > obstacle.x &&
        (birdBox.y < obstacle.topHeight || birdBox.y + birdBox.height > obstacle.bottomY)
    );
}

// ====================
// GAME FUNCTIONS
// ====================
function hitObstacle() {
    lives--;
    livesElement.textContent = lives;
    playSound('hit');
    
    // GENTLE RESET
    bird.y = canvas.height / 3;
    bird.velocity = easyMode ? -3 : -5;
    
    if (lives <= 0) {
        gameOver();
    }
}

function gameOver() {
    gameRunning = false;
    
    // Play game over sound ONLY ONCE
    if (!gameOverPlayed) {
        playSound('gameover');
    }
    
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('myFlappyHighScore', highScore);
        highScoreElement.textContent = highScore;
        highScoreDisplay.textContent = highScore;
    }
    
    finalScoreElement.textContent = score;
    setTimeout(() => {
        gameOverScreen.style.display = 'flex';
    }, 800);
}

function resetGame() {
    score = 0;
    lives = easyMode ? 5 : 3;
    obstacles.length = 0;
    frames = 0;
    obstacleSpeed = easyMode ? 2 : 3;
    gapHeight = easyMode ? 220 : 180;
    
    bird.init();
    resetSoundFlags(); // Reset sound flags
    
    scoreElement.textContent = score;
    livesElement.textContent = lives;
    gameOverScreen.style.display = 'none';
    
    if (!gameRunning) {
        startGame();
    }
}

function startGame() {
    gameRunning = true;
    startScreen.style.display = 'none';
    obstacleSpeed = parseInt(gameSpeedSlider.value) || (easyMode ? 2 : 3);
    resetSoundFlags(); // Reset sound flags when starting new game
}

function pauseGame() {
    gamePaused = !gamePaused;
    pauseBtn.innerHTML = gamePaused ? 
        '<i class="fas fa-play"></i> RESUME' : 
        '<i class="fas fa-pause"></i> PAUSE';
}

// ====================
// DRAWING FUNCTIONS
// ====================
function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(1, '#E0F7FF');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < 3; i++) {
        const x = (frames * 0.3 + i * 200) % (canvas.width + 300) - 150;
        ctx.beginPath();
        ctx.arc(x, 80, 30, 0, Math.PI * 2);
        ctx.arc(x + 40, 70, 40, 0, Math.PI * 2);
        ctx.arc(x + 90, 80, 30, 0, Math.PI * 2);
        ctx.fill();
    }
    
    ctx.fillStyle = '#8BC34A';
    ctx.fillRect(0, canvas.height - 20, canvas.width, 20);
    
    ctx.fillStyle = '#7CB342';
    for (let i = 0; i < canvas.width; i += 10) {
        const height = Math.sin(i * 0.1 + frames * 0.1) * 5 + 10;
        ctx.fillRect(i, canvas.height - 20, 5, -height);
    }
}

function drawGameUI() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(10, 10, 200, 90);
    
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 20px Arial';
    ctx.fillText(`SCORE: ${score}`, 20, 40);
    ctx.fillText(`LIVES: ${lives}`, 20, 70);
    ctx.fillText(`MODE: ${easyMode ? 'EASY' : 'NORMAL'}`, 20, 100);
    
    if (gamePaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.font = 'bold 48px Arial';
        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', canvas.width/2, canvas.height/2);
    }
}

// ====================
// GAME LOOP
// ====================
function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    drawBackground();
    
    if (gameRunning && !gamePaused) {
        bird.update();
        updateObstacles();
        
        // FEWER OBSTACLES
        if (frames % (easyMode ? 130 : 100) === 0) {
            createObstacle();
        }
        
        frames++;
    }
    
    drawObstacles();
    bird.draw();
    drawGameUI();
    
    requestAnimationFrame(gameLoop);
}

// ====================
// EVENT LISTENERS
// ====================
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', resetGame);
pauseBtn.addEventListener('click', pauseGame);

// Sound toggle - COMPLETE SOUND ON/OFF
soundToggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundToggle.innerHTML = soundEnabled ? 
        '<i class="fas fa-volume-up"></i> SOUND ON' : 
        '<i class="fas fa-volume-mute"></i> SOUND OFF';
    
    if (!soundEnabled) {
        // Stop ALL sounds when sound is turned off
        flapSound.pause();
        hitSound.pause();
        gameOverSound.pause();
    }
});

// Sound Test Buttons - WITH UPLOADED SOUNDS SUPPORT
testFlap.addEventListener('click', () => playSound('flap'));
testHit.addEventListener('click', () => playSound('hit'));
testGameOver.addEventListener('click', () => {
    playSound('gameover');
    // After game over sound, stop other sounds
    setTimeout(() => {
        flapSound.pause();
        hitSound.pause();
    }, 100);
});

// EASIER CONTROLS
let spacePressed = false;
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !spacePressed) {
        spacePressed = true;
        bird.flap();
        e.preventDefault();
        
        if (!gameRunning && startScreen.style.display !== 'none') {
            startGame();
        }
    }
    
    if (e.code === 'KeyP') pauseGame();
    if (e.code === 'KeyR') resetGame();
    if (e.code === 'KeyE') toggleEasyMode(); // E to toggle easy mode
});

document.addEventListener('keyup', (e) => {
    if (e.code === 'Space') spacePressed = false;
});

// EASY MODE TOGGLE
function toggleEasyMode() {
    easyMode = !easyMode;
    
    if (easyMode) {
        lives = 5;
        obstacleSpeed = 2;
        gapHeight = 220;
        alert("✅ Easy Mode ON\n• 5 Lives\n• Bigger gaps\n• Slower speed");
    } else {
        lives = 3;
        obstacleSpeed = 3;
        gapHeight = 180;
        alert("⚠️ Normal Mode ON\n• 3 Lives\n• Normal gaps\n• Normal speed");
    }
    
    livesElement.textContent = lives;
}

// Settings
birdSizeSlider.addEventListener('input', () => bird.init());
gameSpeedSlider.addEventListener('input', () => {
    obstacleSpeed = parseInt(gameSpeedSlider.value);
});

// File Uploads - SOUND UPLOAD FIXED
uploadImageBtn?.addEventListener('click', () => birdImageUpload?.click());

birdImageUpload?.addEventListener('change', (e) => {
    if (e.target.files[0]) loadCustomBird(e.target.files[0]);
});

// SOUND UPLOAD - WORKING NOW
soundUploadInputs.forEach(input => {
    input.addEventListener('change', (e) => {
        if (e.target.files[0]) {
            const type = e.target.dataset.type;
            const file = e.target.files[0];
            
            const reader = new FileReader();
            reader.onload = function(e) {
                // Update the corresponding sound
                if (type === 'flap') {
                    flapSound.src = e.target.result;
                    console.log("✅ Flap sound uploaded");
                } else if (type === 'hit') {
                    hitSound.src = e.target.result;
                    console.log("✅ Hit sound uploaded");
                } else if (type === 'gameover') {
                    gameOverSound.src = e.target.result;
                    console.log("✅ Game over sound uploaded");
                }
                
                // Update status display
                const statusElement = document.getElementById(`${type}SoundInfo`)?.querySelector('.status');
                if (statusElement) {
                    statusElement.textContent = 'Uploaded ✓';
                    statusElement.style.color = '#4CAF50';
                }
            };
            reader.readAsDataURL(file);
        }
    });
});

// ====================
// INITIALIZATION
// ====================
function init() {
    highScoreElement.textContent = highScore;
    highScoreDisplay.textContent = highScore;
    
    bird.init();
    gameLoop();
    
    console.log('🎮 Game Initialized!');
    console.log('🕹️ Controls: SPACE to fly, P pause, R restart, E toggle Easy Mode');
    console.log('💖 Easy Mode: ON (5 lives, bigger gaps, slower speed)');
    console.log('🎵 Sound System Ready! Upload your own MP3 files');
}

window.addEventListener('load', init);

// Show controls on start
setTimeout(() => {
    alert("🎮 CONTROLS:\n• SPACE = Fly\n• P = Pause/Resume\n• R = Restart\n• E = Toggle Easy Mode\n\n💖 Easy Mode is ON! You have 5 lives!\n\n🔊 Upload your sounds in the right panel!");
}, 500);