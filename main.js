const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- CONSTANTES ---
const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const PIXEL_SIZE = 4; // Escala do pixel art (sprite de 8x8 vira 32x32)
const SPRITE_SIZE = 8 * PIXEL_SIZE;

// --- ESTADO DO JOGO ---
const STATE = {
  MENU: 0,
  PLAYING: 1,
  GAMEOVER: 2
};

let gameState = {
  current: STATE.MENU,
  score: 0,
  energy: 100,
  lives: 3,
  level: 1,
  player: null,
  bullets: [],
  enemies: [],
  particles: [],
  waveDelay: 0,
  lastTime: 0
};

// --- ÁUDIO (Web Audio API) ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playShootSound() {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = 'square';
  osc.frequency.setValueAtTime(880, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(110, audioCtx.currentTime + 0.1);
  
  gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.start();
  osc.stop(audioCtx.currentTime + 0.1);
}

function playExplosionSound() {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  
  const bufferSize = audioCtx.sampleRate * 0.5; // 0.5 segundos de ruído
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1; // Ruído branco
  }
  
  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;
  
  // Filtro lowpass para dar um som de explosão mais abafado e "retro"
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1000, audioCtx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.3);
  
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
  
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  
  noise.start();
}

function playEnergyFillSound() {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(400, audioCtx.currentTime);
  osc.frequency.linearRampToValueAtTime(800, audioCtx.currentTime + 0.3);
  
  gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
  gain.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.start();
  osc.stop(audioCtx.currentTime + 0.3);
}

// --- SPRITES 8-BIT ---
const sprites = {
  player: {
    matrix: [
      [0,0,0,1,1,0,0,0],
      [0,0,1,2,2,1,0,0],
      [0,1,1,2,2,1,1,0],
      [0,1,1,1,1,1,1,0],
      [1,1,1,1,1,1,1,1],
      [1,0,1,1,1,1,0,1],
      [1,0,0,1,1,0,0,1],
      [1,0,0,0,0,0,0,1]
    ],
    colors: { 1: '#0FF', 2: '#FFF' }
  },
  burger: {
    matrix: [
      [0,0,1,1,1,1,0,0],
      [0,1,1,1,1,1,1,0],
      [1,1,1,1,1,1,1,1], 
      [2,2,2,2,2,2,2,2], 
      [3,3,3,3,3,3,3,3], 
      [1,1,1,1,1,1,1,1], 
      [0,1,1,1,1,1,1,0],
      [0,0,1,1,1,1,0,0]
    ],
    colors: { 1: '#FFA500', 2: '#0F0', 3: '#8B4513' } // Laranja (pão), Verde (alface), Marrom (carne)
  },
  cookie: {
    matrix: [
      [0,0,1,1,1,1,0,0],
      [0,1,1,2,1,1,1,0],
      [1,1,1,1,1,2,1,1],
      [1,2,1,1,1,1,1,1],
      [1,1,1,1,2,1,1,1],
      [1,1,2,1,1,1,2,1],
      [0,1,1,1,1,1,1,0],
      [0,0,1,1,1,1,0,0]
    ],
    colors: { 1: '#D2B48C', 2: '#8B4513' } // Massa, Gotas de chocolate
  },
  iron: {
    matrix: [
      [0,0,0,0,0,1,1,1],
      [0,0,0,0,0,1,0,1],
      [0,0,0,0,1,1,1,1],
      [0,0,1,1,1,1,1,1],
      [0,1,1,1,2,2,2,1],
      [1,1,1,1,2,2,2,1],
      [1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,1]
    ],
    colors: { 1: '#CCC', 2: '#555' } // Corpo prata, detalhe cinza
  },
  bowtie: {
    matrix: [
      [1,1,0,0,0,0,1,1],
      [1,1,1,0,0,1,1,1],
      [1,1,1,1,1,1,1,1],
      [1,1,1,2,2,1,1,1],
      [1,1,1,2,2,1,1,1],
      [1,1,1,1,1,1,1,1],
      [1,1,1,0,0,1,1,1],
      [1,1,0,0,0,0,1,1]
    ],
    colors: { 1: '#F00', 2: '#FFF' } // Vermelho, detalhe branco
  },
  diamond: {
    matrix: [
      [0,0,0,1,1,0,0,0],
      [0,0,1,2,2,1,0,0],
      [0,1,2,3,3,2,1,0],
      [1,2,3,3,3,3,2,1],
      [1,2,3,3,3,3,2,1],
      [0,1,2,3,3,2,1,0],
      [0,0,1,2,2,1,0,0],
      [0,0,0,1,1,0,0,0]
    ],
    colors: { 1: '#00F', 2: '#0FF', 3: '#FFF' } // Tons de azul
  }
};

const drawSprite = (ctx, spriteData, startX, startY) => {
  const { matrix, colors } = spriteData;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      const val = matrix[r][c];
      if (val > 0) {
        ctx.fillStyle = colors[val];
        ctx.fillRect(startX + c * PIXEL_SIZE, startY + r * PIXEL_SIZE, PIXEL_SIZE, PIXEL_SIZE);
      }
    }
  }
}

// --- CLASSES ---
class Player {
  constructor() {
    this.w = SPRITE_SIZE;
    this.h = SPRITE_SIZE;
    this.x = WIDTH / 2 - this.w / 2;
    this.y = HEIGHT - this.h - 40; // Acima da barra de energia
    this.speed = 300; // pixels por segundo
    this.cooldown = 0;
  }

  update(dt) {
    if (keys.ArrowLeft) this.x -= this.speed * dt;
    if (keys.ArrowRight) this.x += this.speed * dt;
    
    // Limites
    if (this.x < 0) this.x = 0;
    if (this.x > WIDTH - this.w) this.x = WIDTH - this.w;

    // Disparo
    if (this.cooldown > 0) this.cooldown -= dt;
    if (keys.Space && this.cooldown <= 0) {
      gameState.bullets.push(new Bullet(this.x + this.w / 2 - 2, this.y));
      playShootSound();
      this.cooldown = 0.2; // 5 tiros por segundo máximo
    }
  }

  draw(ctx) {
    drawSprite(ctx, sprites.player, this.x, this.y);
  }
}

class Bullet {
  constructor(x, y) {
    this.w = 4;
    this.h = 12;
    this.x = x;
    this.y = y;
    this.speed = 500;
  }

  update(dt) {
    this.y -= this.speed * dt;
  }

  draw(ctx) {
    ctx.fillStyle = '#FFF';
    ctx.fillRect(this.x, this.y, this.w, this.h);
  }
}

class Enemy {
  constructor(x, y, type, speedMultiplier) {
    this.w = SPRITE_SIZE;
    this.h = SPRITE_SIZE;
    this.x = x;
    this.y = y;
    this.type = type; // 'burger', 'cookie', etc
    this.speedX = 100 * speedMultiplier;
    this.speedY = 15 * speedMultiplier;
    this.pattern = Math.random() > 0.5 ? 'zigzag' : 'drop';
    this.dirX = Math.random() > 0.5 ? 1 : -1;
  }

  update(dt) {
    if (this.pattern === 'zigzag') {
      this.x += this.speedX * this.dirX * dt;
      if (this.x <= 0 || this.x >= WIDTH - this.w) {
        this.dirX *= -1;
        this.y += this.h; // Desce ao bater na borda
      }
    } else if (this.pattern === 'drop') {
      this.y += this.speedY * dt * 3; // Desce mais rápido
    }
    
    // Se sair por baixo, reaparece em cima
    if (this.y > HEIGHT) {
       this.y = -this.h;
       this.x = Math.random() * (WIDTH - this.w);
    }
  }

  draw(ctx) {
    drawSprite(ctx, sprites[this.type], this.x, this.y);
  }
}

class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 200;
    this.vy = (Math.random() - 0.5) * 200;
    this.life = 1.0; // 1 segundo
    this.color = color;
    this.size = PIXEL_SIZE;
  }
  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt * 2;
  }
  draw(ctx) {
    if (this.life > 0) {
      ctx.fillStyle = this.color;
      ctx.globalAlpha = this.life;
      ctx.fillRect(this.x, this.y, this.size, this.size);
      ctx.globalAlpha = 1.0;
    }
  }
}

// --- FUNÇÕES AUXILIARES ---
function createExplosion(x, y, colorsObj) {
  playExplosionSound();
  const colors = Object.values(colorsObj);
  for (let i = 0; i < 20; i++) {
    const color = colors[Math.floor(Math.random() * colors.length)];
    gameState.particles.push(new Particle(x + SPRITE_SIZE/2, y + SPRITE_SIZE/2, color));
  }
}

function checkAABB(rect1, rect2) {
  return (
    rect1.x < rect2.x + rect2.w &&
    rect1.x + rect1.w > rect2.x &&
    rect1.y < rect2.y + rect2.h &&
    rect1.y + rect1.h > rect2.y
  );
}

function spawnWave() {
  gameState.enemies = [];
  const types = ['burger', 'cookie', 'iron', 'bowtie', 'diamond'];
  const typeIndex = (gameState.level - 1) % types.length;
  const currentType = types[typeIndex];
  const speedMultiplier = 1 + (gameState.level * 0.1);
  
  const rows = 3;
  const cols = 6;
  const padding = 20;
  const startX = (WIDTH - (cols * (SPRITE_SIZE + padding))) / 2;
  
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * (SPRITE_SIZE + padding);
      const y = 50 + r * (SPRITE_SIZE + padding);
      gameState.enemies.push(new Enemy(x, y, currentType, speedMultiplier));
    }
  }
}

function resetLevel() {
  gameState.player = new Player();
  gameState.bullets = [];
  gameState.energy = 100;
  gameState.waveDelay = 0;
  spawnWave();
}

function startGame() {
  gameState.current = STATE.PLAYING;
  gameState.score = 0;
  gameState.lives = 3;
  gameState.level = 1;
  resetLevel();
}

// --- INPUT ---
const keys = { ArrowLeft: false, ArrowRight: false, Space: false };

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft') keys.ArrowLeft = true;
  if (e.code === 'ArrowRight') keys.ArrowRight = true;
  if (e.code === 'Space') {
    keys.Space = true;
    if (gameState.current === STATE.MENU || gameState.current === STATE.GAMEOVER) {
      startGame();
    }
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft') keys.ArrowLeft = false;
  if (e.code === 'ArrowRight') keys.ArrowRight = false;
  if (e.code === 'Space') keys.Space = false;
});

// --- CONTROLES MOBILE ---
const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const btnShoot = document.getElementById('btn-shoot');

const handleMobilePress = (btn, code) => {
  if (!btn) return;
  
  const pressDown = (e) => {
    if (e.cancelable) e.preventDefault(); // Evita zoom/scroll no celular
    keys[code] = true;
    if (code === 'Space' && (gameState.current === STATE.MENU || gameState.current === STATE.GAMEOVER)) {
      startGame();
    }
  };
  
  const pressUp = (e) => {
    if (e.cancelable) e.preventDefault();
    keys[code] = false;
  };

  btn.addEventListener('touchstart', pressDown, { passive: false });
  btn.addEventListener('touchend', pressUp, { passive: false });
  
  // Para funcionar com o clique do mouse também (teste no PC)
  btn.addEventListener('mousedown', pressDown);
  btn.addEventListener('mouseup', pressUp);
  btn.addEventListener('mouseleave', pressUp);
};

handleMobilePress(btnLeft, 'ArrowLeft');
handleMobilePress(btnRight, 'ArrowRight');
handleMobilePress(btnShoot, 'Space');

// --- UPDATE & DRAW ---
function update(dt) {
  if (gameState.current !== STATE.PLAYING) return;

  // Atualiza player
  if (gameState.player) gameState.player.update(dt);
  
  // Dreno de energia
  if (gameState.waveDelay <= 0) {
    gameState.energy -= 2 * dt; // Perde 2% por segundo
  }

  // Verifica fim de energia
  if (gameState.energy <= 0) {
    createExplosion(gameState.player.x, gameState.player.y, sprites.player.colors);
    gameState.lives--;
    if (gameState.lives > 0) {
      resetLevel();
    } else {
      gameState.current = STATE.GAMEOVER;
    }
    return;
  }

  // Atualiza balas
  for (let i = gameState.bullets.length - 1; i >= 0; i--) {
    let b = gameState.bullets[i];
    b.update(dt);
    if (b.y < 0) {
      gameState.bullets.splice(i, 1);
    }
  }

  // Atualiza inimigos
  for (let i = gameState.enemies.length - 1; i >= 0; i--) {
    let e = gameState.enemies[i];
    e.update(dt);
    
    // Colisão Inimigo <-> Jogador
    if (gameState.player && checkAABB(e, gameState.player)) {
      createExplosion(gameState.player.x, gameState.player.y, sprites.player.colors);
      gameState.lives--;
      if (gameState.lives > 0) {
        resetLevel();
      } else {
        gameState.current = STATE.GAMEOVER;
      }
      return; // Sai do update
    }
  }

  // Colisão Bala <-> Inimigo
  for (let i = gameState.bullets.length - 1; i >= 0; i--) {
    let b = gameState.bullets[i];
    let hit = false;
    for (let j = gameState.enemies.length - 1; j >= 0; j--) {
      let e = gameState.enemies[j];
      if (checkAABB(b, e)) {
        // Acerto
        createExplosion(e.x, e.y, sprites[e.type].colors);
        gameState.score += 10 * gameState.level;
        gameState.enemies.splice(j, 1);
        hit = true;
        break;
      }
    }
    if (hit) {
      gameState.bullets.splice(i, 1);
    }
  }
  
  // Atualiza Partículas
  for (let i = gameState.particles.length - 1; i >= 0; i--) {
    gameState.particles[i].update(dt);
    if (gameState.particles[i].life <= 0) {
      gameState.particles.splice(i, 1);
    }
  }

  // Verifica fim de onda
  if (gameState.enemies.length === 0 && gameState.waveDelay <= 0) {
    gameState.waveDelay = 2.0; // Pausa 2 segundos
    playEnergyFillSound();
  }
  
  if (gameState.waveDelay > 0) {
    gameState.waveDelay -= dt;
    gameState.energy += 50 * dt; // Recupera energia rápido
    if (gameState.energy > 100) gameState.energy = 100;
    
    if (gameState.waveDelay <= 0) {
      gameState.level++;
      spawnWave();
    }
  }
}

function draw() {
  // Limpar fundo
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (gameState.current === STATE.MENU) {
    ctx.fillStyle = '#0FF';
    ctx.font = '30px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.fillText('MEGAMANIA', WIDTH/2, HEIGHT/2 - 40);
    ctx.fillStyle = '#FFF';
    ctx.font = '12px "Press Start 2P"';
    ctx.fillText('PRESSIONE ESPAÇO PARA JOGAR', WIDTH/2, HEIGHT/2 + 20);
    return;
  }

  if (gameState.current === STATE.GAMEOVER) {
    ctx.fillStyle = '#F00';
    ctx.font = '30px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', WIDTH/2, HEIGHT/2 - 40);
    ctx.fillStyle = '#FFF';
    ctx.font = '12px "Press Start 2P"';
    ctx.fillText(`SCORE FINAL: ${gameState.score}`, WIDTH/2, HEIGHT/2 + 10);
    ctx.fillText('PRESSIONE ESPAÇO PARA REINICIAR', WIDTH/2, HEIGHT/2 + 50);
    return;
  }

  // Desenhar Entidades
  if (gameState.player) gameState.player.draw(ctx);
  gameState.bullets.forEach(b => b.draw(ctx));
  gameState.enemies.forEach(e => e.draw(ctx));
  gameState.particles.forEach(p => p.draw(ctx));

  // Interface Superior (HUD)
  ctx.fillStyle = '#FFF';
  ctx.font = '14px "Press Start 2P"';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE:${gameState.score}`, 10, 25);
  
  ctx.textAlign = 'right';
  ctx.fillText(`LIVES:${gameState.lives}`, WIDTH - 10, 25);
  
  ctx.textAlign = 'center';
  ctx.fillText(`LEVEL:${gameState.level}`, WIDTH/2, 25);

  // Barra de Energia (Combustível) inferior
  const energyBarWidth = WIDTH - 40;
  const energyBarHeight = 15;
  const energyX = 20;
  const energyY = HEIGHT - 25;
  
  ctx.fillStyle = '#333';
  ctx.fillRect(energyX, energyY, energyBarWidth, energyBarHeight);
  
  // Cor da energia muda se estiver acabando
  ctx.fillStyle = gameState.energy > 30 ? '#0F0' : '#F00';
  const currentEnergyWidth = (gameState.energy / 100) * energyBarWidth;
  ctx.fillRect(energyX, energyY, currentEnergyWidth, energyBarHeight);
  
  ctx.strokeStyle = '#FFF';
  ctx.strokeRect(energyX, energyY, energyBarWidth, energyBarHeight);
}

// --- LOOP PRINCIPAL ---
function gameLoop(timestamp) {
  if (!gameState.lastTime) gameState.lastTime = timestamp;
  let dt = (timestamp - gameState.lastTime) / 1000; // Delta time em segundos
  gameState.lastTime = timestamp;

  // Limite de dt para evitar pulos muito grandes se a aba perder o foco
  if (dt > 0.1) dt = 0.1;

  update(dt);
  draw();
  
  requestAnimationFrame(gameLoop);
}

// Iniciar Loop
requestAnimationFrame(gameLoop);
