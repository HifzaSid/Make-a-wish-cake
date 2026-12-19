import { useMemo } from 'react';

const COLORS = ['#F58AA1', '#FFD36B', '#8FD7C4', '#B7A2F2', '#FFAE78', '#FFF9F2', '#E85D7F'];

export default function Confetti({ burst }) {
  const pieces = useMemo(() => {
    if (!burst) return [];
    return Array.from({ length: burst.count }, (_, i) => {
      const angle = Math.random() * Math.PI * 2;
      const distance = 110 + Math.random() * (burst.big ? 360 : 260);
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance * 0.72 + 130 + Math.random() * 160;
      return {
        id: i,
        dx: `${dx.toFixed(1)}px`,
        dy: `${dy.toFixed(1)}px`,
        rot: `${Math.round((Math.random() - 0.5) * 900)}deg`,
        delay: `${Math.round(Math.random() * 90)}ms`,
        duration: `${(1.1 + Math.random() * 0.8).toFixed(2)}s`,
        color: COLORS[i % COLORS.length],
        width: `${5 + Math.round(Math.random() * 6)}px`,
        height: `${9 + Math.round(Math.random() * 11)}px`,
        radius: i % 5 === 0 ? '50%' : i % 3 === 0 ? '2px' : '8px',
      };
    });
  }, [burst]);

  if (!burst) return null;

  return (
    <div
      className="confetti-layer"
      style={{ left: `${burst.x}px`, top: `${burst.y}px` }}
      aria-hidden="true"
    >
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className="confetti-piece"
          style={{
            '--dx': piece.dx,
            '--dy': piece.dy,
            '--rot': piece.rot,
            '--delay': piece.delay,
            '--dur': piece.duration,
            '--c': piece.color,
            '--w': piece.width,
            '--h': piece.height,
            '--r': piece.radius,
          }}
        />
      ))}
    </div>
  );
}
