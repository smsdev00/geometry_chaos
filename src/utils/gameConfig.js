export const gameConfig = {
  player: {
    baseSpeed: 200,
    baseBombs: 1,
    baseShields: 1,
    baseShotLevel: 1
  },
  bullets: {
    playerSpeed: 600,
    baseWidth: 10,
    baseHeight: 3
  },
  powerups: {
    firerateMultiplier: 1.4,
    speedBoost: 50,
    multiplierDuration: 10
  },
  world: {
    starSpeed: 20,
    levelDuration: 20
  },
  difficulties: {
    facil: {
      spawnInterval: 12000,
      enemyBaseSpeed: 80,
      initialEnemies: 4,
      enemies: {
        sniper: { bulletSpeedMultiplier: 4, chargeTime: 2.0, cooldown: 3.5 },
        zigzag: { dodgeStrength: 200, dodgeRadius: 60 },
        shooter: { bulletSpeed: 300 }
      }
    },
    media: {
      spawnInterval: 9000,
      enemyBaseSpeed: 100,
      initialEnemies: 5,
      enemies: {
        sniper: { bulletSpeedMultiplier: 5, chargeTime: 1.5, cooldown: 3.0 },
        zigzag: { dodgeStrength: 400, dodgeRadius: 80 },
        shooter: { bulletSpeed: 350 }
      }
    },
    alta: {
      spawnInterval: 6000,
      enemyBaseSpeed: 120,
      initialEnemies: 6,
      enemies: {
        sniper: { bulletSpeedMultiplier: 6, chargeTime: 1.2, cooldown: 2.5 },
        zigzag: { dodgeStrength: 800, dodgeRadius: 100 },
        shooter: { bulletSpeed: 400 }
      }
    }
  },
  bgColors: ['#0d1b2a', '#1a2c42', '#3a2e58', '#542a51', '#442233'],
  colorPalette: ['#FF00FF', '#00FFFF', '#FFFF00', '#FF6700', '#8B00FF', '#00FF9F', '#FF1493']
};

export const createInitialPlayer = () => ({
  x: 0,
  y: 0,
  r: 15,
  speed: gameConfig.player.baseSpeed,
  shields: gameConfig.player.baseShields,
  angle: -Math.PI / 2,
  bombs: gameConfig.player.baseBombs,
  color: '#00FF00',
  shotLevel: gameConfig.player.baseShotLevel,
  bulletSizeMultiplier: 1.0
});

export const createInitialGameState = () => ({
  enemies: [],
  powerups: [],
  bonusCoins: [],
  bullets: [],
  particles: [],
  stars: [],
  enemyBullets: [],
  effects: [],
  combo: { count: 0, timer: 0, maxTime: 3 },
  screenShake: { active: false, magnitude: 0, timeRemaining: 0 },
  bombEffect: { active: false, x: 0, y: 0, radius: 0, maxRadius: 400, speed: 800 },
  elapsedTime: 0,
  score: 0,
  level: 1,
  shootCooldown: 0,
  fireRate: 0.2,
  scoreMultiplier: 1,
  multiplierTimer: 0,
  spawnTimer: 0,
  powerupTimer: 0,
  powerupInterval: 10000
});
