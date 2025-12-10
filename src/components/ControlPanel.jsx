import React from 'react';

const ControlPanel = ({
  difficulty,
  onDifficultyChange,
  running,
  gameOver,
  paused,
  muted,
  score,
  level,
  shields,
  bombs,
  onStart,
  onTogglePause,
  onToggleMute
}) => {
  const getButtonText = () => {
    if (running && !gameOver) return 'En curso...';
    if (gameOver) return 'Reiniciar';
    return 'Iniciar';
  };

  return (
    <div className="controls ui-panel">
      <div className="mb-2">
        <label className="me-2 small">Dificultad:</label>
        <select
          value={difficulty}
          onChange={(e) => onDifficultyChange(e.target.value)}
          className="form-select form-select-sm select-custom"
          disabled={running}
        >
          <option value="facil">Fácil</option>
          <option value="media">Media</option>
          <option value="alta">Alta</option>
        </select>
      </div>
      <button className="btn-custom" onClick={onStart}>
        {getButtonText()}
      </button>
      {running && !gameOver && (
        <button className="btn-custom btn-custom-secondary ms-1" onClick={onTogglePause}>
          {paused ? 'Reanudar' : 'Pausar'}
        </button>
      )}
      <button className="btn-custom btn-custom-secondary ms-1" onClick={onToggleMute}>
        {muted ? '🔇' : '🔊'}
      </button>
      {running && (
        <div className="mt-3 small" style={{ opacity: 0.7 }}>
          <hr className="my-1" />
          Puntaje: {score.toFixed(0)}<br />
          Nivel: {level}<br />
          Escudos: {shields} | Bombas: {bombs}
        </div>
      )}
    </div>
  );
};

export default ControlPanel;
