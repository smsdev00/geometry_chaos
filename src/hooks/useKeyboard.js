import { useEffect, useRef, useCallback } from 'react';

export const useKeyboard = (onBomb) => {
  const keysRef = useRef({});

  const handleKeyDown = useCallback((e) => {
    const key = e.key.toLowerCase();
    if (key === 'f1' || key === 'f2' || key === 'f3' || key === ' ') {
      e.preventDefault();
    }
    if (!e.repeat) {
      if (key === ' ' && onBomb) {
        onBomb();
      }
    }
    if (!['f1', 'f2', 'f3', ' '].includes(key)) {
      keysRef.current[key] = true;
    }
  }, [onBomb]);

  const handleKeyUp = useCallback((e) => {
    keysRef.current[e.key.toLowerCase()] = false;
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  return keysRef;
};
