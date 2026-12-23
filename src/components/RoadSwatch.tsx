import { useEffect, useRef } from 'react';
import type { RoadModel } from '../game/types';
import { drawRoadSwatchToCanvas } from '../game/roads';

interface RoadSwatchProps {
  road: RoadModel;
  className?: string;
}

export function RoadSwatch({ road, className = '' }: RoadSwatchProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawRoadSwatchToCanvas(canvas, road);
  }, [road]);

  return (
    <canvas
      ref={canvasRef}
      width={128}
      height={64}
      className={`block w-full h-full object-cover ${className}`}
      aria-hidden="true"
    />
  );
}
