import { useEffect, useRef, useCallback } from 'react';
import { Howl, Howler } from 'howler';

export const useAudio = (muted) => {
  const soundsRef = useRef(null);
  const bgMusicRef = useRef(null);

  useEffect(() => {
    soundsRef.current = {
      shoot: new Howl({ src: ['/sounds/shoot.mp3'], volume: 0.2 }),
      explosion: new Howl({ src: ['/sounds/explosion.mp3'], volume: 0.5 }),
      playerHit: new Howl({ src: ['/sounds/player_hit.mp3'], volume: 0.6 }),
      shieldDown: new Howl({ src: ['/sounds/shield_down.mp3'], volume: 0.5 }),
      powerup: new Howl({ src: ['/sounds/powerup.mp3'], volume: 0.1 }),
      coin: new Howl({ src: ['/sounds/coin.mp3'], volume: 0.3, rate: 1.5 }),
      bomb: new Howl({ src: ['/sounds/bomb_explosion.mp3'], volume: 0.8 }),
      gameOver: new Howl({ src: ['/sounds/game_over.mp3'], volume: 0.7 }),
      levelUp: new Howl({ src: ['/sounds/level_up.mp3'], volume: 0.6 }),
      enemyShoot: new Howl({ src: ['/sounds/enemy_shoot.mp3'], volume: 0.15 }),
      sniperShoot: new Howl({ src: ['/sounds/sniper_shoot.mp3'], volume: 0.7 })
    };

    bgMusicRef.current = new Audio('/sounds/theme.mp3');
    bgMusicRef.current.loop = true;
    bgMusicRef.current.preload = 'auto';

    return () => {
      if (bgMusicRef.current) {
        bgMusicRef.current.pause();
      }
    };
  }, []);

  useEffect(() => {
    Howler.mute(muted);
    if (bgMusicRef.current) {
      bgMusicRef.current.muted = muted;
    }
  }, [muted]);

  const playSound = useCallback((soundName) => {
    if (soundsRef.current && soundsRef.current[soundName] &&
        soundsRef.current[soundName].state() === 'loaded') {
      soundsRef.current[soundName].play();
    }
  }, []);

  const playBgMusic = useCallback(() => {
    if (bgMusicRef.current) {
      bgMusicRef.current.playbackRate = 1;
      bgMusicRef.current.currentTime = 0;
      bgMusicRef.current.play().catch(e => console.error("Audio error:", e));
    }
  }, []);

  const pauseBgMusic = useCallback(() => {
    if (bgMusicRef.current) {
      bgMusicRef.current.pause();
    }
  }, []);

  const resumeBgMusic = useCallback(() => {
    if (bgMusicRef.current) {
      bgMusicRef.current.play().catch(e => console.error("Audio error:", e));
    }
  }, []);

  return { playSound, playBgMusic, pauseBgMusic, resumeBgMusic, bgMusicRef };
};
