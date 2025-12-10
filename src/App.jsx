import React, { useState, useRef, useCallback, useEffect } from 'react';
import HUD from './components/HUD';
import ControlPanel from './components/ControlPanel';
import GameOverOverlay from './components/GameOverOverlay';
import GameCanvas from './components/GameCanvas';
import { useKeyboard } from './hooks/useKeyboard';
import { useAudio } from './hooks/useAudio';
import { gameConfig, createInitialPlayer, createInitialGameState } from './utils/gameConfig';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';

function App() {
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [muted, setMuted] = useState(false);
  const [difficulty, setDifficulty] = useState('alta');
  const [highScore, setHighScore] = useState(() => {
    return parseInt(localStorage.getItem('highScore')) || 0;
  });

  const [player, setPlayer] = useState(createInitialPlayer);
  const [gameState, setGameState] = useState(createInitialGameState);

  const gameCanvasRef = useRef(null);
  const difficultySettingsRef = useRef(null);

  const { playSound, playBgMusic, pauseBgMusic, resumeBgMusic } = useAudio(muted);

  const useBomb = useCallback(() => {
    if (player.bombs > 0 && !gameState.bombEffect.active && running && !paused) {
      setPlayer(p => ({ ...p, bombs: p.bombs - 1 }));
      setGameState(state => {
        const newScore = state.score + state.enemies.length * 50;
        state.enemies.forEach(e => spawnParticlesImmediate(e.x, e.y, 30, e.color, state.particles));
        return {
          ...state,
          screenShake: { active: true, magnitude: 20, timeRemaining: 0.5 },
          score: newScore,
          enemies: [],
          bombEffect: {
            active: true,
            radius: 0,
            maxRadius: 400,
            speed: 800,
            x: player.x,
            y: player.y
          },
          combo: { ...state.combo, count: 0, timer: 0 }
        };
      });
      playSound('bomb');
    }
  }, [player.bombs, player.x, player.y, gameState.bombEffect.active, running, paused, playSound]);

  const keysRef = useKeyboard(useBomb);

  const spawnParticlesImmediate = (x, y, count, color, particlesArray) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * 2 * Math.PI;
      const speed = Math.random() * 150 + 50;
      particlesArray.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: Math.random() * 3 + 1,
        lifespan: Math.random() * 1.5 + 0.5,
        maxLifespan: 2
      });
    }
  };

  const spawnEnemy = useCallback((canvas, playerPos, level) => {
    const r = 18;
    let x, y;
    do {
      x = r + Math.random() * (canvas.width - 2 * r);
      y = r + Math.random() * (canvas.height - 2 * r);
    } while (Math.hypot(x - playerPos.x, y - playerPos.y) < 200);

    let enemy = { x, y, r, vx: 0, vy: 0 };
    const rand = Math.random();
    const sniperConfig = gameConfig.difficulties[difficulty].enemies.sniper;

    if (level >= 4 && rand < 0.15) {
      Object.assign(enemy, {
        type: 'sniper',
        color: '#1C1C1C',
        borderColor: '#FF0000',
        r: 18,
        shootCooldown: Math.random() * 1 + sniperConfig.cooldown,
        isCharging: false,
        chargeTimer: sniperConfig.chargeTime,
        vx: (Math.random() - 0.5) * 40,
        vy: (Math.random() - 0.5) * 40
      });
    } else if (level >= 2 && rand < 0.40) {
      Object.assign(enemy, {
        type: 'zigzag',
        color: '#FF8C00',
        r: 15,
        zigzagTimer: 1.5,
        zigzagDirection: Math.random() < 0.5 ? 1 : -1
      });
    } else if (level >= 3 && rand < 0.65) {
      Object.assign(enemy, {
        type: 'shooter',
        color: '#f0ad4e',
        r: 15,
        shootCooldown: Math.random() * 2 + 1,
        isShooting: false,
        vx: (Math.random() - 0.5) * 20,
        vy: (Math.random() - 0.5) * 20
      });
    } else if (rand < 0.8 && level > 1) {
      Object.assign(enemy, {
        type: 'tracker',
        color: '#FF4136',
        r: 15
      });
    } else {
      const a = Math.random() * 2 * Math.PI;
      const enemyBaseSpeed = difficultySettingsRef.current?.enemyBaseSpeed || 100;
      Object.assign(enemy, {
        type: 'normal',
        r: 15,
        vx: Math.cos(a) * enemyBaseSpeed / 2,
        vy: Math.sin(a) * enemyBaseSpeed / 2,
        color: gameConfig.colorPalette[Math.floor(Math.random() * gameConfig.colorPalette.length)]
      });
    }

    return enemy;
  }, [difficulty]);

  const spawnPowerup = useCallback((canvas, playerPos) => {
    const r = 10;
    let x, y;
    do {
      x = r + Math.random() * (canvas.width - 2 * r);
      y = r + Math.random() * (canvas.height - 2 * r);
    } while (Math.hypot(x - playerPos.x, y - playerPos.y) < 100);

    const rand = Math.random();
    let type, color;

    if (rand < 0.25) { type = 'shield'; color = '#ffc107'; }
    else if (rand < 0.50) { type = 'speed'; color = '#0dcaf0'; }
    else if (rand < 0.65) { type = 'spreadshot'; color = '#00E5FF'; }
    else if (rand < 0.80) { type = 'firerate'; color = '#dc3545'; }
    else if (rand < 0.90) { type = 'bomb'; color = '#212529'; }
    else { type = 'multiplier'; color = '#FFD700'; }

    return { x, y, r, type, color };
  }, []);

  const spawnBonusCoins = useCallback((count, canvas) => {
    const coins = [];
    for (let i = 0; i < count; i++) {
      const r = 5;
      const x = r + Math.random() * (canvas.width - 2 * r);
      const y = r + Math.random() * (canvas.height - 2 * r);
      coins.push({ x, y, r, color: '#FFD700' });
    }
    return coins;
  }, []);

  const fireEnemyBullet = useCallback((enemy, playerPos, enemyBulletSpeed) => {
    const angleToPlayer = Math.atan2(playerPos.y - enemy.y, playerPos.x - enemy.x);
    const offsets = [-0.2, 0, 0.2];
    const bullets = [];
    offsets.forEach(offset => {
      const angle = angleToPlayer + offset;
      bullets.push({
        x: enemy.x,
        y: enemy.y,
        vx: Math.cos(angle) * enemyBulletSpeed,
        vy: Math.sin(angle) * enemyBulletSpeed,
        r: 5,
        color: '#FF5555'
      });
    });
    playSound('enemyShoot');
    return bullets;
  }, [playSound]);

  const fireSniperBullet = useCallback((enemy, playerPos, keys, playerSpeed, enemyBulletSpeed) => {
    const diffSettings = gameConfig.difficulties[difficulty];
    const bulletSpeed = enemyBulletSpeed * diffSettings.enemies.sniper.bulletSpeedMultiplier;
    const dx = playerPos.x - enemy.x;
    const dy = playerPos.y - enemy.y;
    const dist = Math.hypot(dx, dy);
    const timeToImpact = dist / bulletSpeed;

    let playerMoveX = 0, playerMoveY = 0;
    if (keys['w']) playerMoveY = -1;
    if (keys['s']) playerMoveY = 1;
    if (keys['a']) playerMoveX = -1;
    if (keys['d']) playerMoveX = 1;

    let playerVx = 0, playerVy = 0;
    if (playerMoveX !== 0 || playerMoveY !== 0) {
      const moveNorm = Math.hypot(playerMoveX, playerMoveY) || 1;
      playerVx = (playerMoveX / moveNorm) * playerSpeed;
      playerVy = (playerMoveY / moveNorm) * playerSpeed;
    }

    const futureX = playerPos.x + playerVx * timeToImpact;
    const futureY = playerPos.y + playerVy * timeToImpact;
    const angleToFuturePos = Math.atan2(futureY - enemy.y, futureX - enemy.x);

    playSound('sniperShoot');

    return {
      x: enemy.x,
      y: enemy.y,
      vx: Math.cos(angleToFuturePos) * bulletSpeed,
      vy: Math.sin(angleToFuturePos) * bulletSpeed,
      r: 6,
      color: '#FF005D'
    };
  }, [difficulty, playSound]);

  const handleGameOver = useCallback(() => {
    setGameOver(true);
    setRunning(false);
    setGameState(state => {
      if (state.score > highScore) {
        localStorage.setItem('highScore', state.score.toFixed(0));
        setHighScore(state.score);
      }
      return {
        ...state,
        screenShake: { active: true, magnitude: 25, timeRemaining: 0.8 }
      };
    });
    pauseBgMusic();
    playSound('gameOver');
  }, [highScore, pauseBgMusic, playSound]);

  const handlePlayerHit = useCallback(() => {
    playSound('playerHit');
    if (player.shields > 0) {
      setPlayer(p => ({ ...p, shields: p.shields - 1 }));
      setGameState(state => ({
        ...state,
        screenShake: { active: true, magnitude: 10, timeRemaining: 0.3 }
      }));
      playSound('shieldDown');
    } else {
      handleGameOver();
    }
  }, [player.shields, playSound, handleGameOver]);

  const handleUpdate = useCallback((dt, canvas, keys, calculateDodgeVector) => {
    if (!canvas) return;

    setGameState(state => {
      const newState = { ...state };
      const diffSettings = difficultySettingsRef.current;
      if (!diffSettings) return state;

      // Update timers
      newState.elapsedTime += dt;
      newState.score += 10 * dt * newState.scoreMultiplier;
      if (newState.shootCooldown > 0) newState.shootCooldown -= dt;
      if (newState.multiplierTimer > 0) {
        newState.multiplierTimer -= dt;
        if (newState.multiplierTimer <= 0) {
          newState.scoreMultiplier = 1;
          newState.bonusCoins = [];
        }
      }

      // Bomb effect
      if (newState.bombEffect.active) {
        newState.bombEffect = {
          ...newState.bombEffect,
          radius: newState.bombEffect.radius + newState.bombEffect.speed * dt
        };
        if (newState.bombEffect.radius > newState.bombEffect.maxRadius) {
          newState.bombEffect = { ...newState.bombEffect, active: false };
        }
      }

      // Screen shake
      if (newState.screenShake.active) {
        newState.screenShake = {
          ...newState.screenShake,
          timeRemaining: newState.screenShake.timeRemaining - dt
        };
        if (newState.screenShake.timeRemaining <= 0) {
          newState.screenShake = { ...newState.screenShake, active: false };
        }
      }

      // Combo timer
      if (newState.combo.timer > 0) {
        newState.combo = { ...newState.combo, timer: newState.combo.timer - dt };
      } else {
        newState.combo = { ...newState.combo, count: 0 };
      }

      // Level up check
      const newLevel = Math.floor(newState.elapsedTime / gameConfig.world.levelDuration) + 1;
      if (newLevel !== newState.level) {
        newState.level = newLevel;
        diffSettings.initialCount += 1;
        diffSettings.enemyBaseSpeed *= 1.15;
        newState.enemies = [];
        for (let i = 0; i < diffSettings.initialCount; i++) {
          newState.enemies.push(spawnEnemy(canvas, player, newLevel));
        }
        newState.screenShake = { active: true, magnitude: 10, timeRemaining: 0.4 };
        playSound('levelUp');
      }

      // Update effects
      newState.effects = newState.effects.filter(effect => {
        effect.radius += effect.speed * dt;
        effect.lifespan -= dt;
        return effect.lifespan > 0;
      });

      // Update stars
      newState.stars = newState.stars.map(s => {
        let newY = s.y + s.z * gameConfig.world.starSpeed * dt;
        if (newY > canvas.height) {
          return { ...s, y: 0, x: Math.random() * canvas.width };
        }
        return { ...s, y: newY };
      });

      // Spawn timers
      newState.spawnTimer = (newState.spawnTimer || 0) + dt * 1000;
      newState.powerupTimer = (newState.powerupTimer || 0) + dt * 1000;

      if (newState.spawnTimer >= diffSettings.spawnInterval) {
        newState.enemies.push(spawnEnemy(canvas, player, newState.level));
        newState.spawnTimer = 0;
      }

      if (newState.powerupTimer >= newState.powerupInterval) {
        newState.powerups.push(spawnPowerup(canvas, player));
        newState.powerupTimer = 0;
      }

      // Update particles
      newState.particles = newState.particles.filter(p => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.lifespan -= dt;
        return p.lifespan > 0;
      });

      // Update bullets
      newState.bullets = newState.bullets.filter(b => {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        return b.x >= 0 && b.x <= canvas.width && b.y >= 0 && b.y <= canvas.height;
      });

      // Update enemy bullets
      newState.enemyBullets = newState.enemyBullets.filter(eb => {
        eb.x += eb.vx * dt;
        eb.y += eb.vy * dt;
        return eb.x >= 0 && eb.x <= canvas.width && eb.y >= 0 && eb.y <= canvas.height;
      });

      // Update enemies
      newState.enemies = newState.enemies.map(e => {
        const newEnemy = { ...e };

        if (e.type === 'tracker') {
          const dx = player.x - e.x;
          const dy = player.y - e.y;
          const dist = Math.hypot(dx, dy) || 1;
          newEnemy.vx = (dx / dist) * diffSettings.enemyBaseSpeed;
          newEnemy.vy = (dy / dist) * diffSettings.enemyBaseSpeed;
        } else if (e.type === 'shooter') {
          newEnemy.shootCooldown = e.shootCooldown - dt;
          if (newEnemy.shootCooldown <= 0 && !e.isShooting) {
            newEnemy.isShooting = true;
            newEnemy.shootCooldown = Math.random() * 1.5 + 2;
            setTimeout(() => {
              if (newEnemy.isShooting) {
                const bullets = fireEnemyBullet(newEnemy, player, diffSettings.enemyBulletSpeed);
                setGameState(s => ({
                  ...s,
                  enemyBullets: [...s.enemyBullets, ...bullets]
                }));
                newEnemy.isShooting = false;
              }
            }, 700);
          }
        } else if (e.type === 'zigzag') {
          const dx = player.x - e.x;
          const dy = player.y - e.y;
          const dist = Math.hypot(dx, dy) || 1;
          const baseVx = (dx / dist) * diffSettings.enemyBaseSpeed * 0.75;
          const baseVy = (dy / dist) * diffSettings.enemyBaseSpeed * 0.75;

          newEnemy.zigzagTimer = e.zigzagTimer - dt;
          if (newEnemy.zigzagTimer <= 0) {
            newEnemy.zigzagTimer = 1.5;
            newEnemy.zigzagDirection = e.zigzagDirection * -1;
          }

          const perpVx = -baseVy;
          const perpVy = baseVx;
          const norm = Math.hypot(perpVx, perpVy) || 1;
          newEnemy.vx = baseVx + newEnemy.zigzagDirection * (perpVx / norm) * 140;
          newEnemy.vy = baseVy + newEnemy.zigzagDirection * (perpVy / norm) * 140;

          const dodge = calculateDodgeVector(newEnemy, newState.bullets);
          newEnemy.vx += dodge.vx;
          newEnemy.vy += dodge.vy;
        } else if (e.type === 'sniper') {
          newEnemy.shootCooldown = e.shootCooldown - dt;
          if (newEnemy.shootCooldown <= 0 && !e.isCharging) {
            newEnemy.isCharging = true;
            newEnemy.chargeTimer = gameConfig.difficulties[difficulty].enemies.sniper.chargeTime;
          }
          if (e.isCharging) {
            newEnemy.chargeTimer = e.chargeTimer - dt;
            if (newEnemy.chargeTimer <= 0) {
              const bullet = fireSniperBullet(newEnemy, player, keys, player.speed, diffSettings.enemyBulletSpeed);
              newState.enemyBullets.push(bullet);
              newState.effects.push({
                x: newEnemy.x,
                y: newEnemy.y,
                radius: 10,
                maxRadius: 100,
                speed: 400,
                lifespan: 0.25
              });
              newEnemy.isCharging = false;
              newEnemy.shootCooldown = Math.random() * 1 + gameConfig.difficulties[difficulty].enemies.sniper.cooldown;
            }
          }
          if (newEnemy.x < newEnemy.r || newEnemy.x > canvas.width - newEnemy.r) {
            newEnemy.vx *= -1;
          }
          if (newEnemy.y < newEnemy.r || newEnemy.y > canvas.height - newEnemy.r) {
            newEnemy.vy *= -1;
          }
        } else if (e.type === 'normal') {
          if (newEnemy.x < newEnemy.r || newEnemy.x > canvas.width - newEnemy.r) {
            newEnemy.vx *= -1;
          }
          if (newEnemy.y < newEnemy.r || newEnemy.y > canvas.height - newEnemy.r) {
            newEnemy.vy *= -1;
          }
        }

        newEnemy.x = e.x + newEnemy.vx * dt;
        newEnemy.y = e.y + newEnemy.vy * dt;

        return newEnemy;
      });

      // Enemy collision
      for (let i = 0; i < newState.enemies.length; i++) {
        for (let j = i + 1; j < newState.enemies.length; j++) {
          const e1 = newState.enemies[i];
          const e2 = newState.enemies[j];
          const dx = e2.x - e1.x;
          const dy = e2.y - e1.y;
          const dist = Math.hypot(dx, dy);

          if (dist < e1.r + e2.r) {
            const overlap = 0.5 * (e1.r + e2.r - dist);
            const nx_overlap = dx / dist;
            const ny_overlap = dy / dist;

            e1.x -= overlap * nx_overlap;
            e1.y -= overlap * ny_overlap;
            e2.x += overlap * nx_overlap;
            e2.y += overlap * ny_overlap;

            const nx = dx / dist;
            const ny = dy / dist;
            const tx = -ny;
            const ty = nx;
            const v1n = e1.vx * nx + e1.vy * ny;
            const v1t = e1.vx * tx + e1.vy * ty;
            const v2n = e2.vx * nx + e2.vy * ny;
            const v2t = e2.vx * tx + e2.vy * ty;

            e1.vx = v2n * nx + v1t * tx;
            e1.vy = v2n * ny + v1t * ty;
            e2.vx = v1n * nx + v2t * tx;
            e2.vy = v1n * ny + v2t * ty;
          }
        }
      }

      // Bullet-enemy collision
      for (let i = newState.bullets.length - 1; i >= 0; i--) {
        for (let j = newState.enemies.length - 1; j >= 0; j--) {
          const b = newState.bullets[i];
          const e = newState.enemies[j];
          if (!b || !e) continue;

          if (Math.hypot(b.x - e.x, b.y - e.y) < e.r) {
            spawnParticlesImmediate(e.x, e.y, 20, e.color, newState.particles);
            newState.combo = {
              ...newState.combo,
              count: newState.combo.count + 1,
              timer: newState.combo.maxTime
            };
            const comboBonus = (newState.combo.count - 1) * 25;
            newState.score += (75 + comboBonus) * newState.scoreMultiplier;
            newState.enemies.splice(j, 1);
            newState.bullets.splice(i, 1);
            playSound('explosion');
            break;
          }
        }
      }

      // Enemy bullet-player collision
      for (let i = newState.enemyBullets.length - 1; i >= 0; i--) {
        const eb = newState.enemyBullets[i];
        if (Math.hypot(eb.x - player.x, eb.y - player.y) < eb.r + player.r) {
          newState.enemyBullets.splice(i, 1);
          handlePlayerHit();
          break;
        }
      }

      // Powerup collection
      for (let i = newState.powerups.length - 1; i >= 0; i--) {
        const p = newState.powerups[i];
        if (Math.hypot(p.x - player.x, p.y - player.y) < p.r + player.r) {
          if (p.type === 'speed') {
            setPlayer(pl => ({ ...pl, speed: pl.speed + gameConfig.powerups.speedBoost }));
          } else if (p.type === 'shield') {
            setPlayer(pl => ({ ...pl, shields: pl.shields + 1 }));
            newState.score += 100;
          } else if (p.type === 'multiplier') {
            newState.scoreMultiplier = 2;
            newState.multiplierTimer = gameConfig.powerups.multiplierDuration;
            newState.bonusCoins = spawnBonusCoins(10, canvas);
          } else if (p.type === 'firerate') {
            newState.fireRate = Math.max(0.05, newState.fireRate / gameConfig.powerups.firerateMultiplier);
            newState.score += 150;
          } else if (p.type === 'bomb') {
            setPlayer(pl => ({ ...pl, bombs: pl.bombs + 1 }));
            newState.score += 200;
          } else if (p.type === 'spreadshot') {
            setPlayer(pl => ({
              ...pl,
              shotLevel: pl.shotLevel + 1,
              bulletSizeMultiplier: pl.bulletSizeMultiplier + 0.2
            }));
            newState.score += 250;
          }
          newState.powerups.splice(i, 1);
          playSound('powerup');
        }
      }

      // Coin collection
      for (let i = newState.bonusCoins.length - 1; i >= 0; i--) {
        const c = newState.bonusCoins[i];
        if (Math.hypot(c.x - player.x, c.y - player.y) < c.r + player.r) {
          newState.score += 50 * newState.scoreMultiplier;
          newState.bonusCoins.splice(i, 1);
          playSound('coin');
        }
      }

      // Enemy-player collision
      for (let i = newState.enemies.length - 1; i >= 0; i--) {
        const e = newState.enemies[i];
        if (Math.hypot(e.x - player.x, e.y - player.y) < e.r + player.r) {
          handlePlayerHit();
          newState.enemies.splice(i, 1);
          break;
        }
      }

      return newState;
    });

    // Update player
    setPlayer(p => {
      const newPlayer = { ...p };
      let moveX = 0, moveY = 0;
      if (keys['w']) moveY = -1;
      if (keys['s']) moveY = 1;
      if (keys['a']) moveX = -1;
      if (keys['d']) moveX = 1;

      let shootX = 0, shootY = 0;
      if (keys['arrowup']) shootY = -1;
      if (keys['arrowdown']) shootY = 1;
      if (keys['arrowleft']) shootX = -1;
      if (keys['arrowright']) shootX = 1;

      if (moveX !== 0 || moveY !== 0) {
        const moveNorm = Math.hypot(moveX, moveY) || 1;
        newPlayer.x += moveX / moveNorm * newPlayer.speed * dt;
        newPlayer.y += moveY / moveNorm * newPlayer.speed * dt;
        if (shootX === 0 && shootY === 0) {
          newPlayer.angle = Math.atan2(moveY, moveX) + Math.PI / 2;
        }
      }

      newPlayer.x = Math.min(Math.max(newPlayer.r, newPlayer.x), canvas.width - newPlayer.r);
      newPlayer.y = Math.min(Math.max(newPlayer.r, newPlayer.y), canvas.height - newPlayer.r);

      if (shootX !== 0 || shootY !== 0) {
        newPlayer.angle = Math.atan2(shootY, shootX) + Math.PI / 2;
      }

      return newPlayer;
    });

    // Handle shooting
    setGameState(state => {
      if (state.shootCooldown > 0) return state;

      let shootX = 0, shootY = 0;
      if (keys['arrowup']) shootY = -1;
      if (keys['arrowdown']) shootY = 1;
      if (keys['arrowleft']) shootX = -1;
      if (keys['arrowright']) shootX = 1;

      if (shootX !== 0 || shootY !== 0) {
        playSound('shoot');
        const SPREAD_ANGLE = 0.1;
        const numShots = player.shotLevel;
        const totalArc = (numShots - 1) * SPREAD_ANGLE;
        const startAngle = Math.atan2(shootY, shootX) - totalArc / 2;
        const bulletWidth = gameConfig.bullets.baseWidth * player.bulletSizeMultiplier;
        const bulletHeight = gameConfig.bullets.baseHeight * player.bulletSizeMultiplier;
        const newBullets = [];

        for (let i = 0; i < numShots; i++) {
          const angle = startAngle + i * SPREAD_ANGLE;
          newBullets.push({
            x: player.x,
            y: player.y,
            vx: Math.cos(angle) * gameConfig.bullets.playerSpeed,
            vy: Math.sin(angle) * gameConfig.bullets.playerSpeed,
            width: bulletWidth,
            height: bulletHeight,
            angle: angle,
            color: '#FFFFFF'
          });
        }

        return {
          ...state,
          shootCooldown: state.fireRate,
          bullets: [...state.bullets, ...newBullets]
        };
      }

      return state;
    });
  }, [player, difficulty, spawnEnemy, spawnPowerup, spawnBonusCoins, fireEnemyBullet, fireSniperBullet, handlePlayerHit, playSound]);

  const startGame = useCallback(() => {
    const diffSettings = gameConfig.difficulties[difficulty];
    difficultySettingsRef.current = {
      spawnInterval: diffSettings.spawnInterval,
      enemyBaseSpeed: diffSettings.enemyBaseSpeed,
      initialCount: diffSettings.initialEnemies,
      enemyBulletSpeed: diffSettings.enemies.shooter.bulletSpeed
    };

    const newPlayer = createInitialPlayer();
    const canvas = gameCanvasRef.current?.getCanvas();
    if (canvas) {
      newPlayer.x = canvas.width / 2;
      newPlayer.y = canvas.height / 2;
    }

    setPlayer(newPlayer);

    const initialState = createInitialGameState();
    // Initialize stars
    if (canvas) {
      for (let i = 0; i < 300; i++) {
        initialState.stars.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          z: Math.random() * 3 + 0.5
        });
      }

      // Spawn initial enemies
      for (let i = 0; i < diffSettings.initialEnemies; i++) {
        initialState.enemies.push(spawnEnemy(canvas, newPlayer, 1));
      }
    }

    setGameState(initialState);
    setRunning(true);
    setGameOver(false);
    setPaused(false);
    playBgMusic();
  }, [difficulty, spawnEnemy, playBgMusic]);

  const togglePause = useCallback(() => {
    setPaused(p => {
      if (p) {
        resumeBgMusic();
      } else {
        pauseBgMusic();
      }
      return !p;
    });
  }, [pauseBgMusic, resumeBgMusic]);

  const toggleMute = useCallback(() => {
    setMuted(m => !m);
  }, []);

  useEffect(() => {
    const handleBlur = () => {
      if (running && !paused) {
        togglePause();
      }
    };
    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  }, [running, paused, togglePause]);

  const levelTimeRemaining = Math.max(0, gameState.level * gameConfig.world.levelDuration - gameState.elapsedTime);

  return (
    <div id="app">
      {running && !paused && (
        <HUD
          score={gameState.score}
          combo={gameState.combo}
          level={gameState.level}
          levelTimeRemaining={levelTimeRemaining}
          shotLevel={player.shotLevel}
          shields={player.shields}
          bombs={player.bombs}
          multiplierTimer={gameState.multiplierTimer}
          onTogglePause={togglePause}
          paused={paused}
        />
      )}

      {(!running || paused) && (
        <ControlPanel
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          running={running}
          gameOver={gameOver}
          paused={paused}
          muted={muted}
          score={gameState.score}
          level={gameState.level}
          shields={player.shields}
          bombs={player.bombs}
          onStart={startGame}
          onTogglePause={togglePause}
          onToggleMute={toggleMute}
        />
      )}

      {gameOver && (
        <GameOverOverlay
          level={gameState.level}
          score={gameState.score}
          combo={gameState.combo}
          highScore={highScore}
          onRestart={startGame}
        />
      )}

      <GameCanvas
        ref={gameCanvasRef}
        gameState={gameState}
        player={player}
        keysRef={keysRef}
        difficulty={difficulty}
        onUpdate={handleUpdate}
        running={running}
        paused={paused}
        playSound={playSound}
      />
    </div>
  );
}

export default App;
