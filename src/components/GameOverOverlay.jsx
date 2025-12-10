import React from 'react';

const GameOverOverlay = ({ level, score, combo, highScore, onRestart }) => {
  return (
    <div className="overlay">
      <h1>JUEGO TERMINADO</h1>
      <div className="h3">Nivel alcanzado: {level}</div>
      <div className="h4">Puntaje final: {score.toFixed(0)}</div>
      {combo.count > 1 && (
        <div>Mejor combo: x{combo.count}</div>
      )}
      <div className="mt-2">
        Mejor puntaje: {highScore.toFixed(0)}
      </div>
      <button className="btn-custom mt-4" onClick={onRestart}>
        Reiniciar
      </button>
    </div>
  );
};

export default GameOverOverlay;
