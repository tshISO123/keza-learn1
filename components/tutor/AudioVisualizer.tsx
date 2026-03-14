
import React, { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
    isActive: boolean;
    amplitude: number; // 0.0 to 1.0
    mode: 'listening' | 'speaking' | 'thinking';
}

export const AudioVisualizer = ({ isActive, amplitude, mode }: AudioVisualizerProps) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    // Fix: provide initial value 0 to useRef<number>() to satisfy TypeScript requirement
    const animationRef = useRef<number>(0);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Configuration
        const barCount = 20;
        const barWidth = 4;
        const gap = 3;
        const baseHeight = 4;
        
        // Color Palettes
        const colors = {
            listening: ['#60A5FA', '#3B82F6'], // Blue
            speaking: ['#A855F7', '#7E22CE'],  // Purple
            thinking: ['#FBBF24', '#D97706'],  // Amber
        };

        const render = () => {
            const width = canvas.width;
            const height = canvas.height;
            const centerX = width / 2;

            ctx.clearRect(0, 0, width, height);

            if (!isActive) {
                // Draw a simple flat line or dot when inactive
                ctx.beginPath();
                ctx.arc(centerX, height / 2, 3, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.fill();
                return;
            }

            // If thinking, create a slow pulse regardless of amplitude
            const effectiveAmp = mode === 'thinking' 
                ? 0.3 + Math.sin(Date.now() / 200) * 0.2 
                : Math.max(0.1, amplitude);

            const currentColors = colors[mode];

            for (let i = 0; i < barCount; i++) {
                // Symmetrical calculation from center
                const distFromCenter = Math.abs(i - barCount / 2);
                const normalizeDist = 1 - (distFromCenter / (barCount / 2));
                
                // Height based on amplitude and distance from center (center is taller)
                const h = baseHeight + (effectiveAmp * 30 * normalizeDist * (0.8 + Math.random() * 0.4));
                
                const x = centerX - ((barCount * (barWidth + gap)) / 2) + (i * (barWidth + gap));
                const y = (height - h) / 2;

                // Draw Bar
                ctx.beginPath();
                ctx.roundRect(x, y, barWidth, h, 2);
                ctx.fillStyle = i % 2 === 0 ? currentColors[0] : currentColors[1];
                ctx.globalAlpha = 0.8 * normalizeDist;
                ctx.fill();
                ctx.globalAlpha = 1.0;
            }

            animationRef.current = requestAnimationFrame(render);
        };

        render();

        return () => {
            if (animationRef.current) cancelAnimationFrame(animationRef.current);
        };
    }, [isActive, amplitude, mode]);

    return (
        <canvas 
            ref={canvasRef} 
            width={160} 
            height={40} 
            className="w-40 h-10"
        />
    );
};
