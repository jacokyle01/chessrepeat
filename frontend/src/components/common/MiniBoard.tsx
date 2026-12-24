import { useEffect, useRef } from 'react';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { Key } from 'chessground/types';
import './MiniBoard.css';

/**
 * A small, view-only board in the app's board theme: no coordinates, no
 * interaction, and a short slide when the position changes.
 */
export default function MiniBoard({
  fen,
  orientation = 'white',
  lastMove,
  className = '',
}: {
  fen: string;
  orientation?: 'white' | 'black';
  lastMove?: [string, string];
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    api.current = Chessground(ref.current, {
      fen,
      orientation,
      lastMove: lastMove as Key[] | undefined,
      viewOnly: true,
      coordinates: false,
      animation: { enabled: true, duration: 220 },
      drawable: { enabled: false, visible: false },
    });
    return () => {
      api.current?.destroy();
      api.current = null;
    };
    // created once; the effect below keeps it in step
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    api.current?.set({ fen, orientation, lastMove: lastMove as Key[] | undefined });
  }, [fen, orientation, lastMove]);

  return (
    <div className={`mini-board ${className}`} aria-hidden="true">
      <div className="mini-board-cg merida blue" ref={ref} />
    </div>
  );
}
