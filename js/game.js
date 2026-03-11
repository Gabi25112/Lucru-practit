/* Core game script for Cyber Arena Survival */

console.log('game.js loaded');
// report uncaught errors to console (and alert for visibility)
window.addEventListener('error', e => {
    console.error('Global error', e.message, 'at', e.filename + ':' + e.lineno);
    alert('Eroare JS: ' + e.message + '\nVezi consola pentru detalii.');
});

// wrap initialization in DOMContentLoaded to ensure elements exist
window.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded - initializing game');

    // canvas/ctx globals
    window.canvas = document.getElementById('gameCanvas');
    window.ctx = canvas.getContext('2d');

    // UI elements
    window.scoreEl = document.getElementById('score');
    window.timeEl = document.getElementById('time');
    window.fpsEl = document.getElementById('fps-value');
    window.hpFill = document.getElementById('hp-fill');
    window.messageEl = document.getElementById('message');
    window.btnStart = document.getElementById('btn-start');
    window.btnRestart = document.getElementById('btn-restart');
    window.btnInstructions = document.getElementById('btn-instructions');
    window.btnToggle = document.getElementById('btn-toggle-mode');

    initGame();
});

let lastTime = 0;
let fps = 0;
let elapsed = 0;
let timer = 0;
let gamePaused = false;
let darkMode = false;


function resizeCanvas() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

// Input state
const keys = {};
window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (e.code === 'KeyP') togglePause();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

// Base class for drawable/updatable objects
class Entity {
    constructor(x, y, w, h, color = '#fff') {
        this.x = x;
        this.y = y;
        this.width = w;
        this.height = h;
        this.color = color;
    }
    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }
    update(delta) {}
    collidesWith(other) {
        return !(
            this.x + this.width < other.x ||
            this.x > other.x + other.width ||
            this.y + this.height < other.y ||
            this.y > other.y + other.height
        );
    }
}

class Player extends Entity {
    constructor() {
        super(canvas.width/2 - 25, canvas.height - 60, 50, 50, '#0f0');
        this.speed = 300;
        this.hp = 100;
        // generate a simple 4-frame sprite sheet on the fly (no file needed)
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = 200;
        tempCanvas.height = 50;
        const sctx = tempCanvas.getContext('2d');
        const cols = ['#0f0','#f00','#00f','#ff0'];
        for (let i = 0; i < 4; i++) {
            sctx.fillStyle = cols[i];
            sctx.fillRect(i * 50, 0, 50, 50);
        }
        this.sprite = new Image();
        this.sprite.src = tempCanvas.toDataURL();
        this.frame = 0;
    }
    update(delta) {
        if (keys['ArrowLeft'] || keys['KeyA']) this.x -= this.speed * delta;
        if (keys['ArrowRight'] || keys['KeyD']) this.x += this.speed * delta;
        if (keys['ArrowUp'] || keys['KeyW']) this.y -= this.speed * delta;
        if (keys['ArrowDown'] || keys['KeyS']) this.y += this.speed * delta;
        // clamp
        this.x = Math.max(0, Math.min(canvas.width - this.width, this.x));
        this.y = Math.max(0, Math.min(canvas.height - this.height, this.y));
        // animate sprite
        this.frame += delta * 10; // 10 frames per second
        if (this.frame >= 4) this.frame = 0; // assuming 4-frame sheet
    }
    draw(ctx) {
        if (this.sprite.complete) {
            ctx.drawImage(this.sprite,
                Math.floor(this.frame) * this.width, 0,
                this.width, this.height,
                this.x, this.y,
                this.width, this.height);
        } else {
            super.draw(ctx);
        }
    }
}

class Enemy extends Entity {
    constructor(x, y, w = 40, h = 40, color = '#f00') {
        super(x, y, w, h, color);
        this.speed = 100 + Math.random() * 100;
    }
    update(delta) {
        this.y += this.speed * delta;
    }
}

class EnemyBoss extends Enemy {
    constructor(x, y) {
        super(x, y, 80, 80, '#800');
        this.speed = 50;
    }
    // maybe override update for patterns
}

class Projectile extends Entity {
    constructor(x, y, vx, vy, color = '#ff0') {
        super(x, y, 10, 10, color);
        this.vx = vx;
        this.vy = vy;
        this.rotation = 0;
    }
    update(delta) {
        this.x += this.vx * delta;
        this.y += this.vy * delta;
        this.rotation += 5 * delta;
    }
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        ctx.rotate(this.rotation);
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height);
        ctx.restore();
    }
}

class GameManager {
    constructor() {
        this.player = new Player();
        this.enemies = [];
        this.projectiles = [];
        this.score = 0;
        this.spawnTimer = 0;
        this.spawnInterval = 1.0; // seconds
        this.level = 1;
        this.powerUpTimer = 0;
        // audio (gracefully ignore loading errors)
        this.bgMusic = this.createAudio('assets/sounds/ambient.mp3', true);
        this.hitSound = this.createAudio('assets/sounds/hit.wav');
        this.shootSound = this.createAudio('assets/sounds/shoot.wav');
    }

    createAudio(src, loop = false) {
        try {
            const a = new Audio(src);
            a.loop = loop;
            a.addEventListener('error', () => {
                console.warn('Could not load audio', src);
            });
            return a;
        } catch (e) {
            console.warn('Audio not available', src, e);
            return null;
        }
    }

    start() {
        lastTime = performance.now();
        elapsed = 0;
        timer = 0;
        this.score = 0;
        this.player.hp = 100;
        this.enemies.length = 0;
        this.projectiles.length = 0;
        this.spawnTimer = 0;
        this.level = 1;
        this.powerUpTimer = 0;
        if (this.bgMusic) {
            try { this.bgMusic.play(); } catch (e) { /* ignore */ }
        }
        loop(performance.now());
    }

    update(delta) {
        // enemy spawn
        this.spawnTimer += delta;
        if (this.spawnTimer > this.spawnInterval) {
            this.spawnTimer -= this.spawnInterval;
            this.spawnEnemy();
        }
        // power up
        this.powerUpTimer += delta;
        if (this.powerUpTimer > 10) {
            this.powerUpTimer = 0;
            this.showMessage('Power-Up!');
        }

        // update entities
        this.player.update(delta);
        for (let p of this.projectiles) p.update(delta);
        for (let e of this.enemies) e.update(delta);

        // collisions
        this.handleCollisions();

        // remove offscreen objects
        this.enemies = this.enemies.filter(e => e.y < canvas.height + 50);
        this.projectiles = this.projectiles.filter(p => p.y > -50 && p.y < canvas.height+50);
    }

    draw(ctx) {
        this.player.draw(ctx);
        for (let p of this.projectiles) p.draw(ctx);
        for (let e of this.enemies) e.draw(ctx);
    }

    spawnEnemy() {
        const x = Math.random() * (canvas.width - 40);
        this.enemies.push(new Enemy(x, -50));
        if (Math.random() < 0.05) {
            // boss occasionally
            this.enemies.push(new EnemyBoss(Math.random() * (canvas.width-80), -80));
        }
    }

    handleCollisions() {
        // player with enemies
        for (let e of this.enemies) {
            if (this.player.collidesWith(e)) {
                this.player.hp -= 10;
                this.showScreenFlash();
                if (this.hitSound) {
                    try { this.hitSound.play(); } catch (err) {}
                }
                e.y = canvas.height + 100; // remove
            }
        }
        // projectiles with enemies
        for (let p of this.projectiles) {
            for (let e of this.enemies) {
                if (p.collidesWith(e)) {
                    this.score += 10;
                    console.log('score reached', this.score);
                    if (this.hitSound) {
                        try { this.hitSound.play(); } catch (err) {}
                    }
                    e.y = canvas.height + 100;
                    p.y = -100;
                }
            }
        }
    }

    fireProjectile() {
        const px = this.player.x + this.player.width/2 - 5;
        const py = this.player.y;
        this.projectiles.push(new Projectile(px, py, 0, -400));
        if (this.shootSound) {
        try { this.shootSound.play(); } catch (e) { /* ignore */ }
    }
    }

    showMessage(text) {
        messageEl.textContent = text;
        messageEl.classList.remove('hidden');
        setTimeout(() => messageEl.classList.add('hidden'), 1500);
    }

    showScreenFlash() {
        canvas.style.filter += ' brightness(2)';
        setTimeout(() => {
            canvas.style.filter = canvas.style.filter.replace(' brightness(2)', '');
        }, 100);
    }
}

let game; // will be created in init

function initGame() {
    console.log('initializing game objects and event handlers');
    // ensure canvas sizes correctly
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    game = new GameManager();

    // button events
    btnStart.addEventListener('click', () => {
        btnStart.classList.add('hidden');
        btnRestart.classList.add('hidden');
        game.start();
    });

    btnRestart.addEventListener('click', () => {
        game.start();
        btnRestart.classList.add('hidden');
    });

    btnInstructions.addEventListener('click', () => {
        alert('Controle: WASD / săgeţi. Apasă P pentru pauză.');
    });

    btnToggle.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
    });

    // global input
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space') game.fireProjectile();
    });

    // mouse click to shoot
    canvas.addEventListener('click', () => game.fireProjectile());
}

function loop(timestamp) {
    if (gamePaused) {
        lastTime = timestamp;
        requestAnimationFrame(loop);
        return;
    }
    const delta = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    elapsed += delta;
    timer += delta;
    if (timer >= 1) {
        fps = Math.round(1 / delta);
        fpsEl.textContent = fps;
        timer = 0;
    }
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    game.update(delta);
    game.draw(ctx);
    
    if (scoreEl) {
        scoreEl.textContent = game.score;
    } else {
        console.warn('scoreEl is null');
    }
    timeEl.textContent = Math.floor(elapsed);
    hpFill.style.width = `${game.player.hp}%`;

    if (game.player.hp <= 0) {
        gameOver();
        return;
    }

    requestAnimationFrame(loop);
}

function gameOver() {
    game.showMessage('Game Over!');
    btnRestart.classList.remove('hidden');
    saveHighScore(game.score);
    if (game.bgMusic) game.bgMusic.pause();
}

function saveHighScore(score) {
    const high = localStorage.getItem('highScore') || 0;
    if (score > high) {
        localStorage.setItem('highScore', score);
    }
}

function togglePause() {
    gamePaused = !gamePaused;
    if (gamePaused) messageEl.textContent = 'PAUZĂ';
    messageEl.classList.remove('hidden');
    if (!gamePaused) setTimeout(() => messageEl.classList.add('hidden'), 500);
}
