import React, { useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import { gameConfig } from '../utils/gameConfig';

const GameCanvas = forwardRef(({
  gameState,
  player,
  keysRef,
  difficulty,
  onUpdate,
  running,
  paused,
  playSound
}, ref) => {
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const lastTimeRef = useRef(0);
  const animationRef = useRef(null);

  useImperativeHandle(ref, () => ({
    getCanvas: () => canvasRef.current,
    getContext: () => ctxRef.current
  }));

  const initStars = useCallback((width, height) => {
    const stars = [];
    for (let i = 0; i < 300; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        z: Math.random() * 3 + 0.5
      });
    }
    return stars;
  }, []);

  const handleResize = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight - 50;
      return initStars(canvas.width, canvas.height);
    }
    return [];
  }, [initStars]);

  const calculateDodgeVector = useCallback((enemy, bullets) => {
    let totalDodgeVx = 0;
    let totalDodgeVy = 0;
    const diffSettings = gameConfig.difficulties[difficulty];
    const DODGE_RADIUS = diffSettings.enemies.zigzag.dodgeRadius;
    const DODGE_STRENGTH = diffSettings.enemies.zigzag.dodgeStrength;

    for (const bullet of bullets) {
      const dx = enemy.x - bullet.x;
      const dy = enemy.y - bullet.y;
      const dist = Math.hypot(dx, dy);

      if (dist < DODGE_RADIUS) {
        const dotProduct = bullet.vx * dx + bullet.vy * dy;
        if (dotProduct > 0) {
          const repulsion = (1 - (dist / DODGE_RADIUS)) * DODGE_STRENGTH;
          totalDodgeVx += (dx / dist) * repulsion;
          totalDodgeVy += (dy / dist) * repulsion;
        }
      }
    }
    return { vx: totalDodgeVx, vy: totalDodgeVy };
  }, [difficulty]);

  const draw = useCallback((ctx, state, playerData, elapsedTime) => {
    const canvas = ctx.canvas;
    ctx.save();

    if (state.screenShake.active) {
      const dx = (Math.random() - 0.5) * state.screenShake.magnitude;
      const dy = (Math.random() - 0.5) * state.screenShake.magnitude;
      ctx.translate(dx, dy);
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Stars
    state.stars.forEach(s => {
      ctx.fillStyle = `rgba(255, 255, 255, ${s.z * 0.3})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.z * 0.5, 0, 2 * Math.PI);
      ctx.fill();
    });

    // Effects (shockwaves)
    state.effects.forEach(effect => {
      const alpha = 1 - (effect.radius / effect.maxRadius);
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, effect.radius, 0, 2 * Math.PI);
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.lineWidth = 3 * alpha;
      ctx.stroke();
    });

    // Particles
    state.particles.forEach(p => {
      ctx.globalAlpha = p.lifespan / p.maxLifespan;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 7;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    });
    ctx.globalAlpha = 1.0;
    ctx.shadowBlur = 0;

    // Player bullets
    state.bullets.forEach(b => {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 10;
      ctx.fillRect(-b.width / 2, -b.height / 2, b.width, b.height);
      ctx.restore();
    });
    ctx.shadowBlur = 0;

    // Enemy bullets
    state.enemyBullets.forEach(eb => {
      ctx.fillStyle = eb.color;
      ctx.shadowColor = eb.color;
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(eb.x, eb.y, eb.r, 0, 2 * Math.PI);
      ctx.fill();
    });
    ctx.shadowBlur = 0;

    // Player
    const { x, y, r, color } = playerData;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(playerData.angle);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(-r * 0.8, r * 0.8);
    ctx.lineTo(r * 0.8, r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.shadowBlur = 0;

    // Enemies
    state.enemies.forEach(e => {
      ctx.fillStyle = e.color;
      ctx.shadowColor = e.borderColor || e.color;

      if (e.type === 'shooter' && e.isShooting) {
        ctx.shadowBlur = 25 + Math.sin(elapsedTime * 30) * 10;
      } else if (e.type === 'sniper') {
        const hue = (elapsedTime * 50) % 360;
        e.borderColor = `hsl(${hue}, 100%, 70%)`;
        ctx.shadowBlur = 15;
        if (e.isCharging) {
          const diffSettings = gameConfig.difficulties[difficulty];
          const chargeRatio = 1 - (e.chargeTimer / diffSettings.enemies.sniper.chargeTime);
          e.borderColor = `hsl(60, 100%, ${70 + chargeRatio * 30}%)`;
          ctx.shadowBlur = 15 + chargeRatio * 15;
        }
        ctx.shadowColor = e.borderColor;
      } else {
        ctx.shadowBlur = 15;
      }

      ctx.beginPath();
      if (e.type === 'tracker' || e.type === 'zigzag') {
        ctx.moveTo(e.x, e.y - e.r);
        ctx.lineTo(e.x + e.r, e.y);
        ctx.lineTo(e.x, e.y + e.r);
        ctx.lineTo(e.x - e.r, e.y);
      } else if (e.type === 'shooter') {
        for (let i = 0; i < 6; i++) {
          ctx.lineTo(e.x + e.r * Math.cos(i * Math.PI / 3), e.y + e.r * Math.sin(i * Math.PI / 3));
        }
      } else if (e.type === 'sniper') {
        for (let i = 0; i < 8; i++) {
          ctx.lineTo(e.x + e.r * Math.cos(i * Math.PI / 4), e.y + e.r * Math.sin(i * Math.PI / 4));
        }
      } else {
        ctx.arc(e.x, e.y, e.r, 0, 2 * Math.PI);
      }
      ctx.closePath();
      ctx.fill();

      if (e.type === 'sniper') {
        ctx.strokeStyle = e.borderColor;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    });
    ctx.shadowBlur = 0;

    // Bonus coins
    state.bonusCoins.forEach(c => {
      ctx.fillStyle = '#FFD700';
      ctx.shadowColor = '#FFD700';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, 2 * Math.PI);
      ctx.fill();
    });

    // Powerups
    state.powerups.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 15;

      if (p.type === 'firerate') {
        const barWidth = 4;
        ctx.fillRect(p.x - p.r, p.y - barWidth / 2, p.r * 2, barWidth);
        ctx.fillRect(p.x - barWidth / 2, p.y - p.r, barWidth, p.r * 2);
      } else if (p.type === 'bomb') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 2 * Math.PI);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (p.type === 'spreadshot') {
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          const angle = Math.PI * 1.5 + (i - 1) * 0.6;
          ctx.arc(
            p.x + Math.cos(angle) * p.r * 0.6,
            p.y + Math.sin(angle) * p.r * 0.6,
            p.r * 0.3, 0, 2 * Math.PI
          );
          ctx.fill();
        }
      } else {
        ctx.beginPath();
        if (p.type === 'speed') {
          ctx.moveTo(p.x, p.y - p.r);
          ctx.lineTo(p.x - p.r, p.y + p.r);
          ctx.lineTo(p.x + p.r, p.y + p.r);
        } else if (p.type === 'shield') {
          ctx.moveTo(p.x, p.y - p.r);
          ctx.lineTo(p.x + p.r, p.y);
          ctx.lineTo(p.x, p.y + p.r);
          ctx.lineTo(p.x - p.r, p.y);
        } else if (p.type === 'multiplier') {
          for (let i = 0; i < 5; i++) {
            ctx.lineTo(
              p.x + p.r * Math.cos(i * 4 * Math.PI / 5),
              p.y + p.r * Math.sin(i * 4 * Math.PI / 5)
            );
          }
        }
        ctx.closePath();
        ctx.fill();
      }
    });
    ctx.shadowBlur = 0;

    // Bomb effect
    if (state.bombEffect.active) {
      const alpha = 1 - (state.bombEffect.radius / state.bombEffect.maxRadius);
      ctx.beginPath();
      ctx.arc(state.bombEffect.x, state.bombEffect.y, state.bombEffect.radius, 0, 2 * Math.PI);
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.lineWidth = 15 * alpha;
      ctx.shadowColor = '#FFFFFF';
      ctx.shadowBlur = 30;
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    ctx.restore();
  }, [difficulty]);

  const gameLoop = useCallback((now) => {
    if (!running || paused) return;

    const dt = (now - lastTimeRef.current) / 1000;
    lastTimeRef.current = now;

    if (onUpdate) {
      onUpdate(dt, canvasRef.current, keysRef.current, calculateDodgeVector);
    }

    if (ctxRef.current && gameState) {
      draw(ctxRef.current, gameState, player, gameState.elapsedTime);
    }

    animationRef.current = requestAnimationFrame(gameLoop);
  }, [running, paused, onUpdate, gameState, player, keysRef, calculateDodgeVector, draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      ctxRef.current = canvas.getContext('2d');
      handleResize();
    }

    const onResize = () => handleResize();
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [handleResize]);

  useEffect(() => {
    if (running && !paused) {
      lastTimeRef.current = performance.now();
      animationRef.current = requestAnimationFrame(gameLoop);
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [running, paused, gameLoop]);

  const currentBg = gameConfig.bgColors[(gameState?.level - 1) % gameConfig.bgColors.length] || gameConfig.bgColors[0];

  return (
    <div className="game-area">
      <svg id="bgSvg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
        <rect width="100%" height="100%" fill={currentBg} />
      </svg>
      <canvas ref={canvasRef} id="gameCanvas" />
    </div>
  );
});

GameCanvas.displayName = 'GameCanvas';

export default GameCanvas;
