import React from 'react';

const HUD = ({
  score,
  combo,
  level,
  levelTimeRemaining,
  shotLevel,
  shields,
  bombs,
  multiplierTimer,
  onTogglePause,
  paused
}) => {
  return (
    <div className="in-game-hud">
      <div className="hud-item">
        Puntaje: {score.toFixed(0)}
      </div>
      <div className="hud-item combo-slot">
        {combo.count > 1 && (
          <span className="combo-display">
            COMBO x{combo.count}
          </span>
        )}
      </div>
      <div className="hud-item">
        Nivel: {level}
      </div>
      <div className="hud-item level-countdown">
        Siguiente Nivel: {levelTimeRemaining.toFixed(1)}s
      </div>
      <div className="hud-item">
        Arma: Lvl {shotLevel}
      </div>
      <div className="hud-item">
        Escudos: {shields} | Bombas: {bombs}
      </div>
      <div className="hud-item multiplier-slot">
        {multiplierTimer > 0 && (
          <span className="multiplier-active">
            x2 {multiplierTimer.toFixed(1)}s
          </span>
        )}
      </div>
      <div className="hud-item">
        <button className="btn-custom btn-custom-secondary" onClick={onTogglePause}>
          {paused ? 'Reanudar' : 'Pausar'}
        </button>
      </div>
    </div>
  );
};

export default HUD;
