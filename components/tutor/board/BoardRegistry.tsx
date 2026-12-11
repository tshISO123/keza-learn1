
import React from 'react';
import { ScientificSlate } from './ScientificSlate';
import { LedgerPaper } from './LedgerPaper';
import { LogicTrace } from './LogicTrace';
import { IntuitionCanvas } from './IntuitionCanvas';
import { SvgSlate } from './SvgSlate'; // Imported
import { Icons } from '../../common/Icons';

export type BoardMode = 'scientific' | 'graph' | 'geometry' | 'ledger' | 'trace' | 'canvas' | 'none' | 'intuition' | 'multi' | 'svg-scientific';

export interface BoardPayload {
    mode: BoardMode;
    title?: string;
    data: any;
    theme?: 'slate' | 'paper';
    incremental?: boolean;
    // Interaction Props
    onObjectClick?: (id: string, label: string) => void;
    highlightedId?: string | null;
    // Display options (graphing)
    angleMode?: 'degrees' | 'radians';
    showGrid?: boolean;
    showAxes?: boolean;
    showLabels?: boolean;
    showCriticalPoints?: boolean;
    /** Locks pan/drag on the board. */
    isLocked?: boolean;
}

export const BOARD_RENDERERS: Record<string, React.FC<{ payload: BoardPayload }>> = {
    'scientific': ScientificSlate,
    'graph': ScientificSlate,
    'geometry': ScientificSlate,
    'ledger': LedgerPaper,
    'trace': LogicTrace,
    'canvas': ScientificSlate,
    'intuition': (props) => <IntuitionCanvas scene={props.payload.data} currentTime={0} highlightedId={props.payload.highlightedId} />,
    'svg-scientific': SvgSlate // New SVG-based renderer for Chat
};

export const getRendererForMode = (mode: string) => {
    return BOARD_RENDERERS[mode] || null;
};

export const getEmptyState = () => (
    <div className="h-full flex flex-col items-center justify-center opacity-20 group">
        <div className="relative">
            <Icons.Sparkle className="text-8xl mb-4 text-keza-primary-500 animate-pulse-slow" />
            <div className="absolute inset-0 bg-keza-primary-500/20 blur-3xl rounded-full scale-150 group-hover:scale-175 transition-transform duration-1000"></div>
        </div>
        <p className="text-sm font-black uppercase tracking-[0.4em] text-keza-neutral-400">Awaiting Node Logic</p>
    </div>
);
