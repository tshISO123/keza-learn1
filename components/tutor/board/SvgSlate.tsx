
import React, { useMemo } from 'react';
import { BoardPayload } from './BoardRegistry';
import { IntuitionCanvas } from './IntuitionCanvas';

export const SvgSlate: React.FC<{ payload: BoardPayload }> = ({ payload }) => {
    const data = payload.data || {};
    const commands = data.commands || data.geometryData?.commands || [];

    // Transform ScientificSlate commands into IntuitionScene objects
    const sceneObjects = useMemo(() => {
        return commands.map((cmd: any, index: number) => {
            // Map 'formula' (Canvas) to 'latex' (SVG Engine)
            const latex = cmd.formula || cmd.latex;
            
            return {
                id: cmd.id || `obj-${index}`,
                type: cmd.type,
                // Spread common props (color, coords, start, end, label)
                ...cmd,
                // Ensure formula compatibility
                latex: latex,
                // Default styles for SVG if missing
                strokeWidth: cmd.width || 3,
                opacity: cmd.opacity || 1
            };
        });
    }, [commands]);

    // Construct a static scene for the IntuitionCanvas
    const scene = {
        title: payload.title || "Visual Context",
        bounds: data.bounds || { minX: -10, maxX: 10, minY: -10, maxY: 10 },
        steps: [
            {
                duration: 1,
                label: "Current State",
                commentary: "",
                objects: sceneObjects
            }
        ]
    };

    return (
        <div className="w-full h-full">
            <IntuitionCanvas 
                scene={scene} 
                currentTime={0} // Static view
                highlightedId={payload.highlightedId}
            />
        </div>
    );
};
