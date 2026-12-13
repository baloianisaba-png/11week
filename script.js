const canvas = document.querySelector('#battlefield');
const ctx = canvas.getContext('2d');
const overlay = document.querySelector('#game-overlay');
const startButton = document.querySelector('#start-button');
const overlayTitle = document.querySelector('#overlay-title');
const overlayText = document.querySelector('#overlay-text');
const playerHealthBar = document.querySelector('#player-health');
const enemyHealthBar = document.querySelector('#enemy-health');
const playerTreasureText = document.querySelector('#player-treasure');
const enemyTreasureText = document.querySelector('#enemy-treasure');
const levelText = document.querySelector('#level-number');
const enemyNameText = document.querySelector('#enemy-name');
const battleStatus = document.querySelector('#battle-status');
const roundStatus = document.querySelector('#round-status');

const WIDTH = 960;
const HEIGHT = 520;
const MAX_HEALTH = 100;
const RELOAD_DURATION = 2.35;
const enemyFleets = [
  {
    name: 'მრისხანე წვერი',
    hull: '#49322a',
    trim: '#a64c38',
    plank: 'rgba(214, 173, 103, 0.55)',
    sail: '#eee5d3',
    flag: '#a64c38',
    size: 1,
    sea: {
      sky: ['#c6b89a', '#92a49a', '#527d7c', '#244650'],
      water: ['rgba(43, 91, 89, 0.16)', 'rgba(30, 79, 83, 0.3)', 'rgba(13, 39, 49, 0.58)'],
      glow: ['rgba(255, 225, 175, 0.75)', 'rgba(255, 214, 168, 0.24)'],
      light: '#f4ddb1',
    },
  },
  {
    name: 'წითელი ფალკონი',
    hull: '#263d46',
    trim: '#b94f3f',
    plank: 'rgba(180, 203, 193, 0.48)',
    sail: '#d8d8c8',
    flag: '#bd4638',
    size: 1.04,
    sea: {
      sky: ['#b8d4c8', '#79a7a5', '#3b7d83', '#183d50'],
      water: ['rgba(36, 104, 111, 0.18)', 'rgba(22, 76, 91, 0.34)', 'rgba(10, 34, 52, 0.62)'],
      glow: ['rgba(255, 232, 183, 0.72)', 'rgba(255, 220, 180, 0.2)'],
      light: '#f5e1b5',
    },
  },
  {
    name: 'მოჩვენება',
    hull: '#41434b',
    trim: '#87949a',
    plank: 'rgba(205, 217, 218, 0.5)',
    sail: '#cbd2d5',
    flag: '#373b4d',
    size: 0.96,
    sea: {
      sky: ['#78869a', '#5a7088', '#354e6a', '#172c43'],
      water: ['rgba(47, 77, 111, 0.24)', 'rgba(28, 54, 84, 0.39)', 'rgba(9, 24, 45, 0.7)'],
      glow: ['rgba(198, 219, 239, 0.54)', 'rgba(167, 199, 224, 0.18)'],
      light: '#d9e3eb',
    },
  },
  {
    name: 'ზღვის მგელი',
    hull: '#354337',
    trim: '#c18a48',
    plank: 'rgba(220, 190, 133, 0.52)',
    sail: '#e5d7b6',
    flag: '#967039',
    size: 1.08,
    sea: {
      sky: ['#e1a271', '#b77b70', '#596779', '#203e54'],
      water: ['rgba(64, 87, 105, 0.2)', 'rgba(33, 66, 88, 0.36)', 'rgba(12, 31, 49, 0.68)'],
      glow: ['rgba(255, 188, 124, 0.7)', 'rgba(255, 151, 110, 0.2)'],
      light: '#ffe0aa',
    },
  },
  {
    name: 'შავი დრაკონი',
    hull: '#29272b',
    trim: '#8e3b35',
    plank: 'rgba(193, 150, 126, 0.48)',
    sail: '#c7b9aa',
    flag: '#6f292d',
    size: 1.02,
    sea: {
      sky: ['#667583', '#4b5a6c', '#303f56', '#14283a'],
      water: ['rgba(50, 74, 94, 0.24)', 'rgba(26, 48, 69, 0.4)', 'rgba(7, 20, 36, 0.72)'],
      glow: ['rgba(222, 209, 196, 0.48)', 'rgba(190, 184, 183, 0.16)'],
      light: '#ddd6cc',
    },
  },
];
const keys = new Set();
const player = { x: 580, y: 395, health: MAX_HEALTH, treasure: 0, aim: 0 };
const enemy = { x: 760, y: 270, health: MAX_HEALTH, maxHealth: MAX_HEALTH, treasure: 85, cooldown: 1.4, aim: Math.PI };
const sideCannons = [
  { x: 715, y: 430, scale: 1 },
  { x: 789, y: 457, scale: 1 },
];
const sideCannonRecoil = [0, 0];
const cannonballs = [];
const particles = [];
let gameState = 'ready';
let level = 1;
let playerCooldown = 0;
let playerRecoil = 0;
let enemyRecoil = 0;
let screenShake = 0;
let elapsed = 0;
let lastFrame = 0;

function currentEnemyFleet() {
  return enemyFleets[(level - 1) % enemyFleets.length];
}

function resizeCanvas() {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = WIDTH * pixelRatio;
  canvas.height = HEIGHT * pixelRatio;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function updateHud() {
  playerHealthBar.style.width = `${Math.max(0, player.health)}%`;
  enemyHealthBar.style.width = `${Math.max(0, enemy.health / enemy.maxHealth * 100)}%`;
  playerTreasureText.textContent = player.treasure;
  enemyTreasureText.textContent = enemy.treasure;
  levelText.textContent = String(level).padStart(2, '0');
  enemyNameText.textContent = currentEnemyFleet().name;
}

function setOverlay(title, message, buttonText) {
  overlayTitle.textContent = title;
  overlayText.textContent = message;
  startButton.querySelector('span:first-child').textContent = buttonText;
  overlay.classList.remove('hidden');
}

function beginBattle() {
  player.health = MAX_HEALTH;
  enemy.maxHealth = MAX_HEALTH + (level - 1) * 15;
  enemy.health = enemy.maxHealth;
  enemy.treasure = 60 + level * 25;
  player.y = 395;
  enemy.x = 860;
  enemy.y = 330 + Math.random() * 20;
  enemy.cooldown = 1.1 + Math.random() * 1.1;
  const origin = playerCannonOrigin();
  player.aim = firingAngle(origin, { x: enemy.x, y: enemy.y }, 425);
  const enemyOrigin = enemyCannonOrigin();
  enemy.aim = Math.atan2(origin.y - enemyOrigin.y, origin.x - enemyOrigin.x);
  playerCooldown = 0;
  playerRecoil = 0;
  enemyRecoil = 0;
  sideCannonRecoil.fill(0);
  screenShake = 0;
  cannonballs.length = 0;
  particles.length = 0;
  gameState = 'running';
  battleStatus.textContent = 'ბრძოლა მიმდინარეობს';
  roundStatus.textContent = 'შეტევა';
  overlay.classList.add('hidden');
  updateHud();
}

function resetGame() {
  level = 1;
  player.treasure = 0;
  beginBattle();
}

function advanceLevel() {
  if (gameState === 'won') {
    level += 1;
    beginBattle();
  } else if (gameState === 'lost') {
    resetGame();
  } else {
    beginBattle();
  }
}

function playerCannonOrigin() {
  return { x: player.x + 61, y: player.y + 8 };
}

function enemyCannonOrigin() {
  return { x: enemy.x - 61, y: enemy.y + 8 };
}

function firingAngle(origin, target, speed) {
  const horizontalDistance = Math.abs(target.x - origin.x);
  const flightTime = horizontalDistance / speed;
  const compensatedY = target.y - origin.y - 0.5 * 150 * flightTime * flightTime;
  return Math.atan2(compensatedY, target.x - origin.x);
}

function shootPlayer() {
  if (gameState !== 'running' || playerCooldown > 0) return;
  const origin = playerCannonOrigin();
  const speed = 425;
  const shots = [{ origin, angle: player.aim, delay: 0, cannonIndex: -1 }];
  for (let i = 0; i < sideCannons.length; i += 1) {
    const cannon = sideCannons[i];
    const cannonOrigin = { x: cannon.x, y: cannon.y };
    shots.push({
      origin: cannonOrigin,
      angle: firingAngle(cannonOrigin, enemy, speed),
      delay: (i + 1) * 0.14,
      cannonIndex: i,
    });
  }
  for (const shot of shots) {
    cannonballs.push({
      x: shot.origin.x,
      y: shot.origin.y,
      vx: Math.cos(shot.angle) * speed,
      vy: Math.sin(shot.angle) * speed,
      gravity: 150,
      age: 0,
      delay: shot.delay,
      cannonIndex: shot.cannonIndex,
      damage: 10,
      side: 'player',
      life: 2.2,
    });
  }
  playerCooldown = RELOAD_DURATION;
  playerRecoil = 1;
  screenShake = 1;
  battleStatus.textContent = 'მეზღვაურები ზარბაზანს ტენიან';
  roundStatus.textContent = 'დატენვა';
  addBurst(origin.x, origin.y, '#f4c56f', 8);
  addSmoke(origin.x, origin.y, 13, player.aim);
}

function shootEnemy() {
  const origin = enemyCannonOrigin();
  const targetY = player.y + (Math.random() - 0.5) * (level > 4 ? 72 : 112);
  const speed = 310 + Math.min(level, 5) * 12;
  enemy.aim = firingAngle(origin, { x: playerCannonOrigin().x, y: targetY }, speed);
  cannonballs.push({
    x: origin.x,
    y: origin.y,
    vx: Math.cos(enemy.aim) * speed,
    vy: Math.sin(enemy.aim) * speed,
    gravity: 150,
    age: 0,
    side: 'enemy',
    life: 2.5,
  });
  enemyRecoil = 1;
  addBurst(origin.x, origin.y, '#f07d59', 6);
  addSmoke(origin.x, origin.y, 9, enemy.aim);
}

function addBurst(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 25 + Math.random() * 90;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.2 + Math.random() * 0.32,
      maxLife: 0.52,
      color,
      size: 1.5 + Math.random() * 3,
    });
  }
}

function addSmoke(x, y, count, direction) {
  for (let i = 0; i < count; i += 1) {
    const angle = direction + (Math.random() - 0.5) * 1.8;
    const speed = 18 + Math.random() * 58;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.55 + Math.random() * 0.55,
      maxLife: 1.1,
      color: 'rgba(190, 188, 174, 0.62)',
      size: 5 + Math.random() * 7,
      grow: 13 + Math.random() * 16,
    });
  }
}

function finishBattle(result) {
  gameState = result;
  cannonballs.length = 0;
  if (result === 'won') {
    player.treasure += enemy.treasure;
    battleStatus.textContent = 'გამარჯვება შენია!';
    roundStatus.textContent = 'გამარჯვება';
    setOverlay('გამარჯვება, კაპიტანო!', `მოწინააღმდეგე დამარცხდა! ნაძარცვი: ${enemy.treasure} მონეტა. შემდეგი გემი უკვე გელოდება.`, 'შემდეგი ეტაპი');
  } else {
    battleStatus.textContent = 'შენი გემი ჩაიძირა';
    roundStatus.textContent = 'დამარცხება';
    setOverlay('გემი ჩაიძირა...', `ამჯერად განძი მტერს დარჩა. დაგროვილი მონეტები: ${player.treasure}. მოემზადე ახალი ბრძოლისთვის.`, 'ხელახლა თამაში');
  }
  updateHud();
}

function update(delta) {
  elapsed += delta;
  if (gameState === 'running') {
    const wasReloading = playerCooldown > 0;
    playerCooldown = Math.max(0, playerCooldown - delta);
    if (wasReloading && playerCooldown === 0) {
      battleStatus.textContent = 'ბრძოლა მიმდინარეობს';
      roundStatus.textContent = 'შეტევა';
    }
    playerRecoil = Math.max(0, playerRecoil - delta * 3.2);
    enemyRecoil = Math.max(0, enemyRecoil - delta * 3.2);
    for (let i = 0; i < sideCannonRecoil.length; i += 1) {
      sideCannonRecoil[i] = Math.max(0, sideCannonRecoil[i] - delta * 3.2);
    }
    screenShake = Math.max(0, screenShake - delta * 4.5);
    if (keys.has('ArrowUp')) player.y -= 175 * delta;
    if (keys.has('ArrowDown')) player.y += 175 * delta;
    if (keys.has('ArrowLeft')) player.aim = Math.max(-0.74, player.aim - 1.25 * delta);
    if (keys.has('ArrowRight')) player.aim = Math.min(0.74, player.aim + 1.25 * delta);
    player.y = Math.max(365, Math.min(420, player.y));

    enemy.x = 860 + Math.sin(elapsed * 0.55 + level) * 25;
    enemy.y = 340 + Math.sin(elapsed * 1.1 + level) * 12;
    enemy.cooldown -= delta;
    if (enemy.cooldown <= 0) {
      shootEnemy();
      enemy.cooldown = Math.max(1.05, 2.8 - level * 0.13) + Math.random() * 0.85;
    }

    for (let i = cannonballs.length - 1; i >= 0; i -= 1) {
      const ball = cannonballs[i];
      if (ball.delay > 0) {
        ball.delay = Math.max(0, ball.delay - delta);
        if (ball.delay > 0) continue;
        if (ball.cannonIndex >= 0) {
          const cannon = sideCannons[ball.cannonIndex];
          sideCannonRecoil[ball.cannonIndex] = 1;
          addBurst(cannon.x, cannon.y, '#f4c56f', 6);
          addSmoke(cannon.x, cannon.y, 10, Math.atan2(ball.vy, ball.vx));
        }
      }
      ball.age += delta;
      ball.vy += ball.gravity * delta;
      ball.x += ball.vx * delta;
      ball.y += ball.vy * delta;
      ball.life -= delta;
      const target = ball.side === 'player' ? enemy : player;
      const hit = Math.abs(ball.x - target.x) < 70 && Math.abs(ball.y - (target.y + 6)) < 31;
      if (hit) {
        target.health = Math.max(0, target.health - (ball.damage || 20));
        addBurst(ball.x, ball.y, ball.side === 'player' ? '#ffd37d' : '#f27958', 17);
        addSmoke(ball.x, ball.y, 8, Math.PI / 2);
        screenShake = 0.75;
        cannonballs.splice(i, 1);
        updateHud();
        if (target.health <= 0) {
          finishBattle(ball.side === 'player' ? 'won' : 'lost');
          break;
        }
      } else if (ball.life <= 0 || ball.x < -25 || ball.x > WIDTH + 25 || ball.y < 0 || ball.y > HEIGHT + 20) {
        cannonballs.splice(i, 1);
      }
    }
  }

  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const particle = particles[i];
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    particle.vx *= 0.97;
    particle.vy *= 0.97;
    particle.life -= delta;
    particle.size += (particle.grow || 0) * delta;
    if (particle.life <= 0) particles.splice(i, 1);
  }
}

function drawJungleTree(x, baseY, scale, color) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#33291e';
  ctx.fillRect(-3, -34, 6, 34);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -39, 21, 17, 0, 0, Math.PI * 2);
  ctx.ellipse(-14, -30, 17, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(14, -30, 17, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(0, -53, 14, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(126, 137, 79, 0.34)';
  ctx.beginPath();
  ctx.ellipse(-5, -46, 10, 5, -0.5, 0, Math.PI * 2);
  ctx.ellipse(12, -34, 8, 4, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPalm(x, baseY, scale, color) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-7, -18, 8, -39, 1, -62);
  ctx.stroke();

  const crownX = 1;
  const crownY = -62;
  ctx.lineWidth = 3.5;
  for (let i = 0; i <= 6; i += 1) {
    const angle = -Math.PI + (Math.PI * i) / 6;
    const endX = crownX + Math.cos(angle) * 39;
    const endY = crownY + Math.sin(angle) * 34;
    ctx.beginPath();
    ctx.moveTo(crownX, crownY);
    ctx.quadraticCurveTo(crownX + Math.cos(angle) * 17, crownY + Math.sin(angle) * 8, endX, endY);
    ctx.stroke();

    ctx.lineWidth = 2;
    for (let leaf = 1; leaf <= 4; leaf += 1) {
      const t = leaf / 5;
      const leafX = crownX + (endX - crownX) * t;
      const leafY = crownY + (endY - crownY) * t;
      const spread = (1 - t) * 13;
      ctx.beginPath();
      ctx.moveTo(leafX, leafY);
      ctx.lineTo(leafX - Math.sin(angle) * spread, leafY + Math.cos(angle) * spread);
      ctx.moveTo(leafX, leafY);
      ctx.lineTo(leafX + Math.sin(angle) * spread, leafY - Math.cos(angle) * spread);
      ctx.stroke();
    }
    ctx.lineWidth = 3.5;
  }
  ctx.restore();
}

function drawDistantShip(x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(20, 34, 34, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 13, 61, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-53, 0);
  ctx.lineTo(53, 0);
  ctx.lineTo(40, 13);
  ctx.lineTo(-38, 13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d8c8a4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -50);
  ctx.lineTo(-8, 0);
  ctx.moveTo(20, -40);
  ctx.lineTo(20, 0);
  ctx.stroke();
  ctx.fillStyle = '#e2d4b8';
  ctx.beginPath();
  ctx.moveTo(-10, -47);
  ctx.lineTo(-10, -8);
  ctx.lineTo(-45, -8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-5, -38);
  ctx.lineTo(-5, -8);
  ctx.lineTo(17, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a64c38';
  ctx.beginPath();
  ctx.moveTo(22, -39);
  ctx.lineTo(43, -34);
  ctx.lineTo(22, -28);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSmallIsland(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(24, 45, 43, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 43, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b39b6c';
  ctx.beginPath();
  ctx.moveTo(-39, -2);
  ctx.quadraticCurveTo(-23, -8, -12, -16);
  ctx.quadraticCurveTo(0, -21, 12, -14);
  ctx.quadraticCurveTo(25, -7, 40, -2);
  ctx.quadraticCurveTo(16, 5, -12, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#354b35';
  ctx.beginPath();
  ctx.ellipse(-11, -15, 17, 9, -0.3, 0, Math.PI * 2);
  ctx.ellipse(3, -18, 19, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(19, -12, 15, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawPalm(x - scale * 5, y - scale * 16, scale * 0.3, '#263f31');
}

function drawSea() {
  const sea = currentEnemyFleet().sea;
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, sea.sky[0]);
  sky.addColorStop(0.3, sea.sky[1]);
  sky.addColorStop(0.55, sea.sky[2]);
  sky.addColorStop(1, sea.sky[3]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const sunGlow = ctx.createRadialGradient(695, 85, 8, 695, 85, 118);
  sunGlow.addColorStop(0, sea.glow[0]);
  sunGlow.addColorStop(0.3, sea.glow[1]);
  sunGlow.addColorStop(1, 'rgba(255, 214, 168, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(570, 0, 250, 205);
  ctx.fillStyle = sea.light;
  ctx.beginPath();
  ctx.arc(695, 85, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(63, 76, 62, 0.82)';
  ctx.beginPath();
  ctx.moveTo(0, 155);
  ctx.quadraticCurveTo(79, 132, 135, 151);
  ctx.quadraticCurveTo(194, 117, 254, 150);
  ctx.quadraticCurveTo(303, 134, 345, 157);
  ctx.lineTo(345, 181);
  ctx.lineTo(0, 181);
  ctx.fill();

  ctx.fillStyle = 'rgba(35, 57, 42, 0.72)';
  ctx.beginPath();
  ctx.moveTo(18, 159);
  ctx.quadraticCurveTo(43, 139, 62, 157);
  ctx.quadraticCurveTo(91, 126, 116, 153);
  ctx.quadraticCurveTo(146, 130, 170, 154);
  ctx.quadraticCurveTo(204, 123, 232, 153);
  ctx.quadraticCurveTo(262, 132, 294, 157);
  ctx.lineTo(294, 170);
  ctx.lineTo(18, 170);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(57, 73, 61, 0.78)';
  ctx.beginPath();
  ctx.moveTo(792, 153);
  ctx.quadraticCurveTo(838, 132, 885, 150);
  ctx.quadraticCurveTo(929, 123, 970, 149);
  ctx.lineTo(970, 180);
  ctx.lineTo(792, 180);
  ctx.fill();
  ctx.fillStyle = 'rgba(33, 54, 41, 0.75)';
  ctx.beginPath();
  ctx.moveTo(805, 159);
  ctx.quadraticCurveTo(829, 134, 852, 155);
  ctx.quadraticCurveTo(879, 127, 902, 153);
  ctx.quadraticCurveTo(928, 131, 950, 154);
  ctx.lineTo(950, 171);
  ctx.lineTo(805, 171);
  ctx.closePath();
  ctx.fill();

  drawJungleTree(34, 169, 0.58, '#263f31');
  drawJungleTree(151, 169, 0.66, '#2d4934');
  drawJungleTree(313, 169, 0.55, '#263f31');
  drawJungleTree(800, 170, 0.55, '#263f31');
  drawJungleTree(893, 168, 0.66, '#2d4934');
  drawJungleTree(968, 169, 0.52, '#263f31');
  drawPalm(76, 158, 0.72, '#243e31');
  drawPalm(269, 156, 0.58, '#2b4534');
  drawPalm(827, 157, 0.57, '#243e31');
  drawPalm(938, 157, 0.72, '#2b4534');

  const water = ctx.createLinearGradient(0, 166, 0, HEIGHT);
  water.addColorStop(0, sea.water[0]);
  water.addColorStop(0.42, sea.water[1]);
  water.addColorStop(1, sea.water[2]);
  ctx.fillStyle = water;
  ctx.fillRect(0, 166, WIDTH, HEIGHT - 166);

  for (let i = 0; i < 44; i += 1) {
    const depth = (i + 1) / 44;
    const y = 169 + depth * 255 + Math.sin(elapsed * 0.6 + i) * (1 + depth * 2);
    const length = 9 + depth * (28 + (i * 37) % 115);
    const drift = elapsed * (5 + depth * 24) * (i % 2 === 0 ? 1 : -1);
    const startX = ((i * 131 + drift) % (WIDTH + 150)) - 75;
    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.quadraticCurveTo(startX + length / 2, y - depth * 2, startX + length, y);
    ctx.strokeStyle = `rgba(220, 226, 205, ${0.07 + depth * 0.12})`;
    ctx.lineWidth = depth > 0.72 ? 1.5 : 1;
    ctx.stroke();
  }

  for (let i = 0; i < 17; i += 1) {
    const y = 112 + i * 14;
    const width = 8 + ((i * 19) % 31);
    const center = 695 + Math.sin(elapsed * 0.8 + i) * (4 + i * 1.4);
    ctx.fillStyle = `rgba(255, 222, 169, ${0.2 - i * 0.008})`;
    ctx.fillRect(center - width / 2, y, width, i % 4 === 0 ? 2 : 1);
  }

  drawSmallIsland(394, 190, 0.52);
  drawSmallIsland(665, 194, 0.62);
  drawSmallIsland(775, 184, 0.43);
}

function drawShip(ship, facing, isEnemy) {
  const fleet = isEnemy ? currentEnemyFleet() : null;
  const shipScale = isEnemy ? (0.72 + Math.max(0, ship.y - 250) * 0.0007) * fleet.size : 1;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.scale(facing * shipScale, shipScale);

  ctx.fillStyle = 'rgba(16, 29, 30, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 35, 92, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isEnemy) {
    ctx.strokeStyle = 'rgba(204, 220, 207, 0.3)';
    ctx.lineWidth = 1.5;
    for (let ripple = 0; ripple < 3; ripple += 1) {
      const offset = ripple * 8;
      const sway = Math.sin(elapsed * 1.6 + ripple) * 2;
      ctx.beginPath();
      ctx.moveTo(-94 - offset, 31 + offset * 0.25);
      ctx.quadraticCurveTo(-52, 39 + sway, 0, 37 + sway);
      ctx.quadraticCurveTo(55, 39 - sway, 96 + offset, 31 + offset * 0.25);
      ctx.stroke();
    }
  }

  ctx.fillStyle = isEnemy ? fleet.hull : '#59432e';
  ctx.strokeStyle = '#2c2922';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-78, 4);
  ctx.lineTo(77, 4);
  ctx.lineTo(62, 24);
  ctx.lineTo(38, 33);
  ctx.lineTo(-54, 29);
  ctx.lineTo(-75, 15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = isEnemy ? fleet.plank : 'rgba(214, 173, 103, 0.55)';
  ctx.lineWidth = 2;
  for (let plank = -49; plank <= 47; plank += 18) {
    ctx.beginPath();
    ctx.moveTo(plank, 20);
    ctx.lineTo(plank + 20, 20);
    ctx.stroke();
  }
  ctx.fillStyle = isEnemy ? fleet.trim : '#c08e45';
  ctx.fillRect(-53, 0, 106, 7);
  ctx.fillStyle = '#e6d6ad';
  ctx.fillRect(-14, -52, 4, 55);
  ctx.fillRect(30, -37, 3, 40);

  ctx.fillStyle = isEnemy ? fleet.sail : '#f1e7cf';
  ctx.beginPath();
  ctx.moveTo(-9, -49);
  ctx.lineTo(-9, -8);
  ctx.lineTo(-53, -8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-5, -46);
  ctx.lineTo(-5, -9);
  ctx.lineTo(26, -9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = isEnemy ? fleet.flag : '#b64a36';
  ctx.beginPath();
  ctx.moveTo(32, -34);
  ctx.lineTo(58, -28);
  ctx.lineTo(32, -20);
  ctx.closePath();
  ctx.fill();
  if (isEnemy) {
    ctx.fillStyle = fleet.sail;
    ctx.beginPath();
    ctx.arc(31, -34, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(29, -29, 4, 1.5);
  }
  ctx.fillStyle = '#27251f';
  ctx.beginPath();
  ctx.moveTo(-24, -45);
  ctx.lineTo(-4, -43);
  ctx.lineTo(-4, -31);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#24231e';
  for (let cannon = -39; cannon <= 38; cannon += 26) {
    ctx.beginPath();
    ctx.arc(cannon, 9, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  const origin = isEnemy ? enemyCannonOrigin() : playerCannonOrigin();
  const angle = isEnemy ? enemy.aim : player.aim;
  const recoil = isEnemy ? enemyRecoil : playerRecoil;
  ctx.save();
  ctx.translate(origin.x - Math.cos(angle) * recoil * 7, origin.y - Math.sin(angle) * recoil * 7);
  ctx.rotate(angle);
  ctx.strokeStyle = '#26221c';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-27, 0);
  ctx.lineTo(0, 0);
  ctx.stroke();
  ctx.strokeStyle = isEnemy ? fleet.trim : '#e1b45f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-22, -2);
  ctx.lineTo(-5, -2);
  ctx.stroke();
  ctx.strokeStyle = '#d1b680';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-5, -5);
  ctx.lineTo(-5, 5);
  ctx.stroke();
  if (recoil > 0.72) {
    ctx.fillStyle = 'rgba(255, 170, 72, 0.82)';
    ctx.beginPath();
    ctx.arc(1, 0, 8 + recoil * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDeck() {
  const deck = ctx.createLinearGradient(0, 342, 0, HEIGHT);
  deck.addColorStop(0, '#735336');
  deck.addColorStop(0.45, '#513a29');
  deck.addColorStop(1, '#30231d');
  ctx.fillStyle = '#30251e';
  ctx.beginPath();
  ctx.moveTo(480, 328);
  ctx.lineTo(610, 348);
  ctx.lineTo(990, HEIGHT);
  ctx.lineTo(-30, HEIGHT);
  ctx.lineTo(350, 348);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = deck;
  ctx.beginPath();
  ctx.moveTo(480, 334);
  ctx.lineTo(599, 353);
  ctx.lineTo(950, HEIGHT);
  ctx.lineTo(10, HEIGHT);
  ctx.lineTo(361, 353);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(480, 334);
  ctx.lineTo(599, 353);
  ctx.lineTo(950, HEIGHT);
  ctx.lineTo(10, HEIGHT);
  ctx.lineTo(361, 353);
  ctx.closePath();
  ctx.clip();

  for (let i = 1; i < 12; i += 1) {
    const depth = i / 12;
    const y = 353 + depth * 167;
    const halfWidth = 18 + depth * 452;
    ctx.beginPath();
    ctx.moveTo(480 - halfWidth, y);
    ctx.lineTo(480 + halfWidth, y);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(34, 24, 18, 0.58)' : 'rgba(218, 174, 115, 0.19)';
    ctx.lineWidth = i % 3 === 0 ? 3 : 1;
    ctx.stroke();
  }

  for (let i = 1; i < 11; i += 1) {
    const topX = 480 - 18 + (36 * i) / 11;
    const bottomX = 10 + (940 * i) / 11;
    ctx.beginPath();
    ctx.moveTo(topX, 334);
    ctx.lineTo(bottomX, HEIGHT);
    ctx.strokeStyle = 'rgba(29, 21, 17, 0.34)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  for (let i = 0; i < 22; i += 1) {
    const depth = 0.16 + ((i * 17) % 80) / 100;
    const y = 353 + depth * 167;
    const halfWidth = 18 + depth * 452;
    const x = 480 - halfWidth + ((i * 83) % (halfWidth * 2));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 12 + (i % 4) * 4, y - 3);
    ctx.strokeStyle = 'rgba(228, 192, 138, 0.13)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = '#35271d';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(357, 342);
  ctx.lineTo(0, 523);
  ctx.moveTo(603, 342);
  ctx.lineTo(WIDTH, 523);
  ctx.stroke();
  ctx.strokeStyle = '#b38a58';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(350, 347);
  ctx.lineTo(480, 327);
  ctx.lineTo(610, 347);
  ctx.moveTo(354, 344);
  ctx.lineTo(0, 469);
  ctx.moveTo(606, 344);
  ctx.lineTo(WIDTH, 469);
  ctx.stroke();

  for (let i = 0; i <= 8; i += 1) {
    const depth = i / 8;
    const y = 342 + depth * 127;
    const leftX = 354 - depth * 354;
    const rightX = 606 + depth * 354;
    ctx.strokeStyle = '#443127';
    ctx.lineWidth = 7 - depth * 2;
    ctx.beginPath();
    ctx.moveTo(leftX, y + 18);
    ctx.lineTo(leftX, y - 1);
    ctx.moveTo(rightX, y + 18);
    ctx.lineTo(rightX, y - 1);
    ctx.stroke();
  }

  const vignette = ctx.createLinearGradient(0, 338, 0, 455);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(14, 11, 10, 0.44)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 338, WIDTH, 120);
}

function drawRiggingAndFlag() {
  const flagWave = Math.sin(elapsed * 3.2) * 7;
  ctx.strokeStyle = 'rgba(57, 39, 27, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(332, 155);
  ctx.lineTo(86, 460);
  ctx.moveTo(332, 155);
  ctx.lineTo(733, 438);
  ctx.moveTo(332, 210);
  ctx.lineTo(428, 353);
  ctx.stroke();

  ctx.strokeStyle = '#493622';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(332, 150);
  ctx.lineTo(332, 378);
  ctx.stroke();
  ctx.strokeStyle = '#b28a58';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(329, 163);
  ctx.lineTo(329, 368);
  ctx.stroke();

  ctx.fillStyle = '#eee3c9';
  ctx.beginPath();
  ctx.moveTo(326, 190);
  ctx.lineTo(224, 301);
  ctx.lineTo(326, 287);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d9c9a7';
  ctx.beginPath();
  ctx.moveTo(337, 211);
  ctx.lineTo(406, 293);
  ctx.lineTo(337, 285);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(104, 78, 51, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(326, 190);
  ctx.lineTo(224, 301);
  ctx.moveTo(337, 211);
  ctx.lineTo(406, 293);
  ctx.stroke();

  ctx.fillStyle = '#241f1a';
  ctx.beginPath();
  ctx.moveTo(336, 156);
  ctx.lineTo(400, 165 + flagWave * 0.25);
  ctx.lineTo(382 + flagWave, 174);
  ctx.lineTo(399, 187);
  ctx.lineTo(336, 180);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eee4cc';
  ctx.beginPath();
  ctx.arc(362, 170, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(358, 174, 8, 5);
  ctx.fillStyle = '#241f1a';
  ctx.beginPath();
  ctx.arc(360, 170, 1.3, 0, Math.PI * 2);
  ctx.arc(364, 170, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eee4cc';
  ctx.fillRect(356, 181, 3, 4);
  ctx.fillRect(362, 181, 3, 4);
}

function drawSailor(x, y, scale, shirtColor, hasHat) {
  const step = Math.sin(elapsed * 8 + x * 0.04) * 2.5;
  ctx.save();
  ctx.translate(x, y + Math.abs(step) * 0.25);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(22, 18, 14, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#40342b';
  ctx.beginPath();
  ctx.moveTo(-7, -7);
  ctx.lineTo(-1, -7);
  ctx.lineTo(-2, 1);
  ctx.lineTo(-6 - step, 8);
  ctx.lineTo(-11 - step, 8);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.moveTo(1, -7);
  ctx.lineTo(7, -7);
  ctx.lineTo(8, 0);
  ctx.lineTo(6 + step, 8);
  ctx.lineTo(1 + step, 8);
  ctx.lineTo(2, 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#241f1b';
  ctx.beginPath();
  ctx.ellipse(-8 - step, 8, 5, 2, -0.15, 0, Math.PI * 2);
  ctx.ellipse(4 + step, 8, 5, 2, 0.15, 0, Math.PI * 2);
  ctx.fill();

  const shirt = ctx.createLinearGradient(-11, -18, 12, -3);
  shirt.addColorStop(0, shirtColor);
  shirt.addColorStop(1, '#786249');
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.moveTo(-9, -19);
  ctx.lineTo(-13, -7);
  ctx.lineTo(-7, -3);
  ctx.lineTo(8, -3);
  ctx.lineTo(13, -8);
  ctx.lineTo(8, -19);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#33271e';
  ctx.beginPath();
  ctx.moveTo(-4, -18);
  ctx.lineTo(4, -18);
  ctx.lineTo(7, -5);
  ctx.lineTo(0, -2);
  ctx.lineTo(-7, -5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b89059';
  ctx.fillRect(-7, -7, 14, 2);
  ctx.fillStyle = '#e0bd7b';
  ctx.fillRect(-1, -7, 3, 3);

  ctx.strokeStyle = '#33271e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, -16);
  ctx.lineTo(-15, -9 + step);
  ctx.lineTo(-12, -5 + step);
  ctx.moveTo(9, -16);
  ctx.lineTo(15, -9 - step);
  ctx.lineTo(12, -5 - step);
  ctx.stroke();
  ctx.strokeStyle = '#c28e63';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-12, -5 + step);
  ctx.lineTo(-10, -3 + step);
  ctx.moveTo(12, -5 - step);
  ctx.lineTo(10, -3 - step);
  ctx.stroke();

  ctx.fillStyle = '#c28e63';
  ctx.beginPath();
  ctx.ellipse(0, -26, 5.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#49352a';
  ctx.beginPath();
  ctx.arc(0, -29, 5.8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a64030';
  ctx.fillRect(-5.5, -28, 11, 2);
  ctx.fillStyle = '#372820';
  ctx.beginPath();
  ctx.moveTo(-4, -23);
  ctx.quadraticCurveTo(0, -20, 4, -23);
  ctx.lineTo(2, -20);
  ctx.lineTo(-2, -20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f1d7b1';
  ctx.fillRect(-2.5, -28, 1.2, 1.2);
  ctx.fillRect(1.5, -28, 1.2, 1.2);

  if (hasHat) {
    ctx.fillStyle = '#29231f';
    ctx.beginPath();
    ctx.moveTo(-11, -30);
    ctx.lineTo(-7, -38);
    ctx.lineTo(1, -35);
    ctx.lineTo(7, -38);
    ctx.lineTo(11, -30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ad873e';
    ctx.fillRect(-4, -34, 8, 2);
    ctx.fillStyle = '#29231f';
    ctx.fillRect(-12, -31, 24, 3);
  }
  ctx.restore();
}

function drawCaptainCabin() {
  ctx.save();
  ctx.translate(-570, 0);
  const cabinWall = ctx.createLinearGradient(0, 340, 0, 438);
  cabinWall.addColorStop(0, '#79563a');
  cabinWall.addColorStop(1, '#4b3324');

  ctx.fillStyle = '#38281f';
  ctx.beginPath();
  ctx.moveTo(688, 348);
  ctx.lineTo(760, 309);
  ctx.lineTo(851, 342);
  ctx.lineTo(851, 361);
  ctx.lineTo(693, 371);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#67462e';
  ctx.beginPath();
  ctx.moveTo(695, 346);
  ctx.lineTo(760, 316);
  ctx.lineTo(840, 345);
  ctx.lineTo(837, 354);
  ctx.lineTo(698, 362);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(207, 165, 104, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(705 + i * 22, 345 - i * 2);
    ctx.lineTo(704 + i * 22, 355 - i * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#35261e';
  ctx.beginPath();
  ctx.moveTo(700, 358);
  ctx.lineTo(837, 350);
  ctx.lineTo(837, 425);
  ctx.lineTo(701, 437);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = cabinWall;
  ctx.beginPath();
  ctx.moveTo(707, 363);
  ctx.lineTo(831, 356);
  ctx.lineTo(831, 421);
  ctx.lineTo(707, 432);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2c211b';
  ctx.beginPath();
  ctx.moveTo(837, 350);
  ctx.lineTo(851, 344);
  ctx.lineTo(851, 419);
  ctx.lineTo(837, 425);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 190, 95, 0.24)';
  ctx.fillRect(716, 374, 32, 29);
  ctx.fillStyle = '#233335';
  ctx.fillRect(720, 378, 24, 21);
  ctx.fillStyle = 'rgba(255, 196, 106, 0.8)';
  ctx.fillRect(722, 380, 20, 17);
  ctx.fillStyle = '#4b3224';
  ctx.fillRect(730, 378, 3, 21);
  ctx.fillRect(720, 388, 24, 3);
  ctx.strokeStyle = '#bd925e';
  ctx.lineWidth = 3;
  ctx.strokeRect(716, 374, 32, 29);

  ctx.fillStyle = '#271e19';
  ctx.fillRect(765, 366, 43, 61);
  ctx.fillStyle = '#5b3e2a';
  ctx.beginPath();
  ctx.moveTo(769, 371);
  ctx.lineTo(802, 368);
  ctx.lineTo(802, 425);
  ctx.lineTo(769, 428);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#bd925e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(773, 378);
  ctx.lineTo(797, 376);
  ctx.moveTo(773, 389);
  ctx.lineTo(797, 387);
  ctx.moveTo(773, 400);
  ctx.lineTo(797, 398);
  ctx.moveTo(773, 411);
  ctx.lineTo(797, 409);
  ctx.stroke();
  ctx.fillStyle = '#e0b56d';
  ctx.beginPath();
  ctx.arc(795, 400, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#64462e';
  ctx.beginPath();
  ctx.moveTo(754, 430);
  ctx.lineTo(814, 425);
  ctx.lineTo(821, 432);
  ctx.lineTo(754, 438);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b58a57';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(755, 430);
  ctx.lineTo(815, 425);
  ctx.stroke();
  drawTreasureChest(778, 426);
  ctx.restore();
}

function drawTreasureChest(x, y) {
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, -13, 1, 0, -13, 42);
  glow.addColorStop(0, 'rgba(255, 197, 79, 0.34)');
  glow.addColorStop(1, 'rgba(255, 197, 79, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-43, -56, 86, 56);

  ctx.fillStyle = '#53371f';
  ctx.beginPath();
  ctx.moveTo(-20, -18);
  ctx.lineTo(-18, -30);
  ctx.quadraticCurveTo(0, -42, 18, -30);
  ctx.lineTo(20, -18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9b6c31';
  ctx.fillRect(-20, -19, 40, 18);
  ctx.strokeStyle = '#e0b65c';
  ctx.lineWidth = 2;
  ctx.strokeRect(-20, -19, 40, 18);
  ctx.fillStyle = '#d9ac51';
  ctx.fillRect(-16, -16, 5, 14);
  ctx.fillRect(11, -16, 5, 14);
  ctx.fillStyle = '#f2d078';
  ctx.fillRect(-2, -15, 5, 10);
  ctx.fillStyle = '#57391f';
  ctx.fillRect(-1, -12, 4, 4);

  ctx.fillStyle = '#eec862';
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.arc(-15 + i * 5, -30 - (i % 2) * 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBarrel(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(20, 15, 11, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#68452b';
  ctx.beginPath();
  ctx.moveTo(-12, -25);
  ctx.quadraticCurveTo(0, -30, 12, -25);
  ctx.lineTo(10, -3);
  ctx.quadraticCurveTo(0, 1, -10, -3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#39291e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, -22);
  ctx.quadraticCurveTo(0, -18, 12, -22);
  ctx.moveTo(-11, -7);
  ctx.quadraticCurveTo(0, -3, 11, -7);
  ctx.stroke();
  ctx.strokeStyle = '#ad8654';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-4, -25);
  ctx.lineTo(-4, -4);
  ctx.moveTo(4, -25);
  ctx.lineTo(4, -4);
  ctx.stroke();
  ctx.restore();
}

function drawCrate(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(20, 15, 11, 0.35)';
  ctx.fillRect(-18, -2, 39, 7);
  ctx.fillStyle = '#755033';
  ctx.fillRect(-16, -29, 32, 29);
  ctx.strokeStyle = '#39291e';
  ctx.lineWidth = 2;
  ctx.strokeRect(-16, -29, 32, 29);
  ctx.strokeStyle = '#bd9460';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-13, -26);
  ctx.lineTo(13, -3);
  ctx.moveTo(13, -26);
  ctx.lineTo(-13, -3);
  ctx.stroke();
  ctx.restore();
}

function drawHelm(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#38281e';
  ctx.fillRect(-4, 1, 8, 21);
  ctx.fillStyle = '#805b34';
  ctx.beginPath();
  ctx.arc(0, -8, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d0a76a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -8, 15, 0, Math.PI * 2);
  ctx.moveTo(-15, -8);
  ctx.lineTo(15, -8);
  ctx.moveTo(0, -23);
  ctx.lineTo(0, 7);
  ctx.moveTo(-11, -19);
  ctx.lineTo(11, 3);
  ctx.moveTo(11, -19);
  ctx.lineTo(-11, 3);
  ctx.stroke();
  ctx.fillStyle = '#d3b276';
  ctx.beginPath();
  ctx.arc(0, -8, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShipDetails() {
  drawRiggingAndFlag();
  drawCaptainCabin();
  drawBarrel(181, 474, 1.15);
  drawCrate(355, 480, 1.1);
  drawBarrel(414, 489, 0.9);
  drawHelm(500, 457);

  ctx.strokeStyle = '#9b774b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(273, 490, 17, 7, -0.2, 0, Math.PI * 2);
  ctx.ellipse(273, 490, 11, 4, -0.2, 0, Math.PI * 2);
  ctx.ellipse(273, 490, 5, 2, -0.2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#433025';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(230, 417);
  ctx.lineTo(254, 417);
  ctx.lineTo(254, 438);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 190, 94, 0.13)';
  ctx.beginPath();
  ctx.arc(242, 428, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e4b66e';
  ctx.fillRect(235, 420, 13, 16);
  ctx.fillStyle = '#342a20';
  ctx.fillRect(233, 418, 17, 3);
  ctx.fillRect(233, 436, 17, 3);

  drawSailor(300 + Math.sin(elapsed * 0.62) * 43, 442 + Math.sin(elapsed * 1.1) * 3, 0.92, '#d2c2a0', false);
  drawSailor(600 + Math.sin(elapsed * 0.78 + 1) * 28, 401 + Math.cos(elapsed * 0.9) * 4, 0.88, '#a84736', true);
  drawSailor(500 + Math.sin(elapsed * 0.58 + 2) * 22, 372 + Math.sin(elapsed * 0.8) * 2, 0.68, '#d3d0c0', true);
  drawSailor(414 + Math.sin(elapsed * 0.7 + 3) * 34, 418 + Math.cos(elapsed * 0.6) * 3, 0.78, '#657d78', false);
  drawSailor(846 + Math.sin(elapsed * 0.66 + 4) * 10, 495 + Math.sin(elapsed * 0.75) * 2, 0.82, '#a84736', false);

  drawSailor(175, 451, 0.86, '#536d69', true);
  drawSailor(241, 451, 0.86, '#a84736', true);
}

function drawCannonModel(origin, angle, scale, recoil) {
  const recoilDistance = recoil * 11;
  const drawX = origin.x - Math.cos(angle) * recoilDistance;
  const drawY = origin.y - Math.sin(angle) * recoilDistance;
  ctx.save();
  ctx.translate(drawX, drawY);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(15, 17, 16, 0.4)';
  ctx.beginPath();
  ctx.ellipse(-31, 27, 46, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#35271d';
  ctx.beginPath();
  ctx.moveTo(-64, 10);
  ctx.lineTo(-11, 9);
  ctx.lineTo(-4, 25);
  ctx.lineTo(-61, 27);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#211c17';
  ctx.strokeStyle = '#a27a4d';
  ctx.lineWidth = 2;
  for (const wheelX of [-49, -19]) {
    ctx.beginPath();
    ctx.arc(wheelX, 20, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#9b7549';
    ctx.lineWidth = 1;
    for (let spoke = 0; spoke < 6; spoke += 1) {
      const spokeAngle = spoke * Math.PI / 3;
      ctx.beginPath();
      ctx.moveTo(wheelX, 20);
      ctx.lineTo(wheelX + Math.cos(spokeAngle) * 6, 20 + Math.sin(spokeAngle) * 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#c19b63';
    ctx.strokeStyle = '#a27a4d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wheelX, 20, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#211c17';
  }
  ctx.fillStyle = '#84633b';
  ctx.fillRect(-57, 7, 45, 7);
  ctx.strokeStyle = '#c19b63';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-53, 12);
  ctx.lineTo(-47, 21);
  ctx.lineTo(-17, 20);
  ctx.lineTo(-12, 12);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(207, 165, 104, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-57, 14);
  ctx.lineTo(-51, 24);
  ctx.moveTo(-29, 13);
  ctx.lineTo(-24, 23);
  ctx.stroke();

  const barrel = ctx.createLinearGradient(0, -13, 0, 12);
  barrel.addColorStop(0, '#a18c63');
  barrel.addColorStop(0.38, '#574b38');
  barrel.addColorStop(1, '#282721');
  ctx.fillStyle = barrel;
  ctx.beginPath();
  ctx.moveTo(-72, -10);
  ctx.lineTo(-5, -8);
  ctx.lineTo(0, -5);
  ctx.lineTo(0, 5);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-72, 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d1b680';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-58, -10);
  ctx.lineTo(-58, 10);
  ctx.moveTo(-39, -9);
  ctx.lineTo(-39, 9);
  ctx.moveTo(-19, -8);
  ctx.lineTo(-19, 8);
  ctx.moveTo(-5, -8);
  ctx.lineTo(-5, 8);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(238, 222, 181, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-66, -5);
  ctx.lineTo(-9, -4);
  ctx.stroke();
  ctx.fillStyle = '#7b694a';
  ctx.strokeStyle = '#c9ad78';
  ctx.lineWidth = 1.5;
  for (const trunnionY of [-10, 10]) {
    ctx.beginPath();
    ctx.arc(-36, trunnionY, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#141817';
  ctx.strokeStyle = '#d1b680';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 4, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  if (recoil > 0.72) {
    ctx.save();
    ctx.translate(drawX, drawY);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.shadowColor = '#ffae45';
    ctx.shadowBlur = 20;
    const flame = ctx.createRadialGradient(7, 0, 1, 20, 0, 32);
    flame.addColorStop(0, 'rgba(255, 250, 203, 0.98)');
    flame.addColorStop(0.28, 'rgba(255, 177, 64, 0.92)');
    flame.addColorStop(1, 'rgba(236, 70, 25, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-2, -5);
    ctx.quadraticCurveTo(10, -15, 42, 0);
    ctx.quadraticCurveTo(10, 15, -2, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawPlayerCannon() {
  drawCannonModel(playerCannonOrigin(), player.aim, 1, playerRecoil);
}

function drawSideCannon(cannon, index) {
  const origin = { x: cannon.x, y: cannon.y };
  const angle = firingAngle(origin, enemy, 425);
  drawCannonModel(origin, angle, cannon.scale, sideCannonRecoil[index]);
}

function drawDeckCannons() {
  for (let i = 0; i < sideCannons.length; i += 1) {
    drawSideCannon(sideCannons[i], i);
  }
}

function drawReloadCrew() {
  if (playerCooldown <= 0) return;
  const progress = 1 - playerCooldown / RELOAD_DURATION;
  const loaders = [
    { origin: playerCannonOrigin(), angle: player.aim, scale: 1, start: { x: 275, y: 453 }, shirt: '#d2c2a0' },
    ...sideCannons.map((cannon, index) => ({
      origin: { x: cannon.x, y: cannon.y },
      angle: firingAngle(cannon, enemy, 425),
      scale: cannon.scale,
      start: index === 0 ? { x: 650, y: 491 } : { x: 835, y: 493 },
      shirt: index === 0 ? '#d3d0c0' : '#a84736',
    })),
  ];

  for (const loader of loaders) {
    const station = { x: loader.origin.x + 31, y: loader.origin.y + 31 };
    let x;
    let y;

    if (progress < 0.44) {
      const travel = progress / 0.44;
      const eased = travel * travel * (3 - 2 * travel);
      x = loader.start.x + (station.x - loader.start.x) * eased;
      y = loader.start.y + (station.y - loader.start.y) * eased;
      drawSailor(x, y, 0.88, loader.shirt, false);
      if (progress > 0.1) drawIronSphere(x + 11, y - 16, 3.2);
      continue;
    }

    if (progress < 0.76) {
      x = station.x;
      y = station.y;
      drawSailor(x, y, 0.88, loader.shirt, false);
      const loadProgress = (progress - 0.44) / 0.32;
      const ramMotion = Math.sin(elapsed * 20) * 2;

      ctx.save();
      ctx.translate(loader.origin.x, loader.origin.y);
      ctx.rotate(loader.angle);
      ctx.scale(loader.scale, loader.scale);
      ctx.strokeStyle = '#79532f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-55 + ramMotion, 9);
      ctx.lineTo(22, 9);
      ctx.stroke();
      ctx.strokeStyle = '#d5b77d';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-48 + ramMotion, 7);
      ctx.lineTo(19, 7);
      ctx.stroke();
      ctx.restore();

      const ballPosition = -7 - loadProgress * 45;
      const ballX = loader.origin.x + Math.cos(loader.angle) * ballPosition * loader.scale - Math.sin(loader.angle) * 5;
      const ballY = loader.origin.y + Math.sin(loader.angle) * ballPosition * loader.scale + Math.cos(loader.angle) * 5;
      drawIronSphere(ballX, ballY, 4);
      continue;
    }

    const retreat = (progress - 0.76) / 0.24;
    const eased = retreat * retreat * (3 - 2 * retreat);
    x = station.x + (loader.start.x - station.x) * eased;
    y = station.y + (loader.start.y - station.y) * eased;
    drawSailor(x, y, 0.88, loader.shirt, false);
  }
}

function drawIronSphere(x, y, radius) {
  ctx.save();
  ctx.shadowColor = 'rgba(8, 11, 12, 0.8)';
  ctx.shadowBlur = 5;
  const iron = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.08, x, y, radius);
  iron.addColorStop(0, '#d0d1cb');
  iron.addColorStop(0.22, '#737a7b');
  iron.addColorStop(0.66, '#343a3d');
  iron.addColorStop(1, '#101518');
  ctx.fillStyle = iron;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(241, 238, 224, 0.76)';
  ctx.beginPath();
  ctx.arc(x - radius * 0.34, y - radius * 0.4, Math.max(0.7, radius * 0.16), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCannonball(ball) {
  const radius = Math.max(2.8, 7 - ball.age * 4);
  const velocityAngle = Math.atan2(ball.vy, ball.vx);
  const trailLength = 12 + Math.min(ball.age * 18, 30);
  const trail = ctx.createLinearGradient(
    ball.x - Math.cos(velocityAngle) * trailLength,
    ball.y - Math.sin(velocityAngle) * trailLength,
    ball.x,
    ball.y
  );
  trail.addColorStop(0, 'rgba(45, 47, 45, 0)');
  trail.addColorStop(1, 'rgba(231, 220, 189, 0.52)');
  ctx.strokeStyle = trail;
  ctx.lineWidth = radius * 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ball.x - Math.cos(velocityAngle) * trailLength, ball.y - Math.sin(velocityAngle) * trailLength);
  ctx.lineTo(ball.x, ball.y);
  ctx.stroke();

  drawIronSphere(ball.x, ball.y, radius);
}

function drawAimGuide() {
  if (gameState !== 'running') return;
  const origin = playerCannonOrigin();
  ctx.save();
  ctx.setLineDash([4, 8]);
  ctx.strokeStyle = 'rgba(249, 218, 154, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(origin.x, origin.y);
  ctx.lineTo(origin.x + Math.cos(player.aim) * 125, origin.y + Math.sin(player.aim) * 125);
  ctx.stroke();
  ctx.restore();
}

function render() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.save();
  if (screenShake > 0) {
    ctx.translate((Math.random() - 0.5) * 7 * screenShake, (Math.random() - 0.5) * 5 * screenShake);
  }
  drawSea();
  drawDistantShip(132 + Math.sin(elapsed * 0.13) * 14, 220, 0.28, '#514336');
  drawDistantShip(534 + Math.sin(elapsed * 0.1 + 1) * 9, 208, 0.34, '#59483a');
  drawShip(enemy, -1, true);
  drawDeck();
  drawShipDetails();
  drawDeckCannons();
  drawAimGuide();
  drawPlayerCannon();
  drawReloadCrew();

  for (const ball of cannonballs) {
    if (ball.delay <= 0) drawCannonball(ball);
  }

  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function frame(timestamp) {
  const delta = lastFrame ? Math.min((timestamp - lastFrame) / 1000, 0.035) : 0;
  lastFrame = timestamp;
  update(delta);
  render();
  window.requestAnimationFrame(frame);
}

function updateAim(event) {
  if (gameState !== 'running') return;
  const rect = canvas.getBoundingClientRect();
  const targetX = (event.clientX - rect.left) * WIDTH / rect.width;
  const targetY = (event.clientY - rect.top) * HEIGHT / rect.height;
  if (targetX < player.x + 40) return;
  const origin = playerCannonOrigin();
  player.aim = Math.max(-0.74, Math.min(0.74, firingAngle(origin, { x: targetX, y: targetY }, 425)));
}

canvas.addEventListener('pointermove', updateAim);
canvas.addEventListener('pointerdown', (event) => {
  if (gameState !== 'running') return;
  updateAim(event);
  shootPlayer();
});

document.addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  keys.add(event.key);
  if (event.code === 'Space' && !event.repeat) shootPlayer();
});

document.addEventListener('keyup', (event) => keys.delete(event.key));
window.addEventListener('blur', () => keys.clear());
window.addEventListener('resize', resizeCanvas);
startButton.addEventListener('click', advanceLevel);
document.querySelector('#restart-button').addEventListener('click', resetGame);

resizeCanvas();
updateHud();
setOverlay('ზღვა გეძახის, კაპიტანო!', 'ჩაძირე მოწინააღმდეგის გემი და წაიღე მისი განძი.', 'დაიწყე ბრძოლა');
render();
window.requestAnimationFrame(frame);
