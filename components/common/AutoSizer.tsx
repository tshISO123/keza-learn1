
import React, { useRef, useState, useLayoutEffect, ReactNode } from 'react';

interface Size {
    width: number;
    height: number;
}

export interface AutoSizerProps {
    children?: (size: Size) => ReactNode;
    className?: string;
    style?: React.CSSProperties;
}

export const AutoSizer = ({ children, className = '', style = {} }: AutoSizerProps) => {
    const ref = useRef<HTMLDivElement>(null);
    const [size, setSize] = useState<Size>({ width: 0, height: 0 });

    useLayoutEffect(() => {
        if (!ref.current) return;
        
        const resizeObserver = new ResizeObserver((entries) => {
            for (const entry of entries) {
                 const { width, height } = entry.contentRect;
                 // Only update if dimensions actually changed to avoid cycles
                 setSize(prev => {
                     if (prev.width === width && prev.height === height) return prev;
                     return { width, height };
                 });
            }
        });
        
        resizeObserver.observe(ref.current);
        
        // Initial size
        const { width, height } = ref.current.getBoundingClientRect();
        setSize({ width, height });

        return () => resizeObserver.disconnect();
    }, []);

    return (
        <div ref={ref} className={className} style={{ width: '100%', height: '100%', overflow: 'hidden', ...style }}>
            {size.width > 0 && size.height > 0 && children && children(size)}
        </div>
    );
};
