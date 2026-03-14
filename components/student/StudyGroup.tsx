
import React, { useState, useEffect, useRef } from 'react';
import { useStore, useUiStore } from '../../services/store';
import { socketService } from '../../services/socket';
import { Icons } from '../common/Icons';
import { Viewport } from '../tutor/board/Viewport';
import { useEvent } from '../../hooks/useEvent';
import { CanvasState } from '../../types';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from '../../services/toast';

export const StudyGroup = () => {
    const { currentUser } = useStore();
    const { navigateTo } = useUiStore();
    const { emit, useEventListener } = useEvent();

    const [isInRoom, setIsInRoom] = useState(false);
    const [roomId, setRoomId] = useState('');
    const [inputCode, setInputCode] = useState('');
    
    // Local State for Collaboration
    const [canvasState, setCanvasState] = useState<CanvasState>({ 
        mode: 'scientific', 
        data: { commands: [], isGraph: false },
        title: "Collaboration Board"
    });
    const [chatMessages, setChatMessages] = useState<{sender: string, text: string, id: string}[]>([]);
    const [chatInput, setChatInput] = useState('');

    // Listener for Peer Updates
    useEventListener('VISUAL_UPDATE_REQUIRED', (event) => {
        if (event.payload.sessionId === roomId && event.payload.canvasState) {
            setCanvasState(event.payload.canvasState);
        }
    });

    useEventListener('PEER_MESSAGE_RECEIVED', (event) => {
        const { sender, text } = event.payload;
        setChatMessages(prev => [...prev, { sender, text, id: `msg-${Date.now()}` }]);
    });

    const handleJoin = () => {
        if (!inputCode.trim()) return;
        setRoomId(inputCode);
        socketService.joinSession(inputCode);
        setIsInRoom(true);
        toast.success("Connected", `Joined Study Room: ${inputCode}`);
    };

    const handleCreate = () => {
        const code = `ROOM-${Math.floor(1000 + Math.random() * 9000)}`;
        setRoomId(code);
        socketService.joinSession(code);
        setIsInRoom(true);
    };

    const handleLeave = () => {
        socketService.leaveSession(roomId);
        setIsInRoom(false);
        setRoomId('');
        setChatMessages([]);
    };

    const sendChat = () => {
        if (!chatInput.trim()) return;
        const msg = { sender: currentUser?.name || 'Me', text: chatInput, id: `my-${Date.now()}` };
        setChatMessages(prev => [...prev, msg]);
        socketService.sendPeerMessage(currentUser?.id || 'anon', currentUser?.name || 'Anon', roomId, chatInput);
        setChatInput('');
    };

    // --- COLLABORATION TOOLS ---
    const addVisual = (type: 'triangle' | 'circle' | 'rect') => {
        const newCmd = type === 'triangle' 
            ? { type: 'triangle', points: [[20,20], [80,20], [50,80]], color: '#6366f1', opacity: 0.5 }
            : type === 'circle'
            ? { type: 'circle', start: [50,50], radius: 20, color: '#10b981', opacity: 0.5 }
            : { type: 'rect', coords: [50,50], width: 40, height: 30, color: '#f59e0b', opacity: 0.5 };

        // 1. Update Local
        const newState = {
            ...canvasState,
            data: {
                ...canvasState.data,
                commands: [...(canvasState.data?.commands || []), newCmd]
            }
        };
        setCanvasState(newState);

        // 2. Broadcast
        socketService.emit('broadcastState', { sessionId: roomId, canvasState: newState });
    };

    if (!isInRoom) {
        return (
            <div className="flex flex-col items-center justify-center h-screen bg-gray-50 dark:bg-[#020617] p-6 animate-in fade-in">
                <button onClick={() => navigateTo('dashboard')} className="absolute top-6 left-6 p-2 rounded-full hover:bg-gray-200 dark:hover:bg-white/10"><Icons.ArrowLeft /></button>
                
                <div className="max-w-md w-full text-center space-y-8">
                    <div className="w-24 h-24 bg-indigo-100 dark:bg-indigo-900/30 rounded-3xl flex items-center justify-center mx-auto text-4xl text-indigo-600">
                        <Icons.UsersThree />
                    </div>
                    <div>
                        <h1 className="text-3xl font-display font-black text-slate-900 dark:text-white">Study Groups</h1>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Collaborate with classmates on a shared whiteboard.</p>
                    </div>

                    <div className="bg-white dark:bg-[#1E293B] p-6 rounded-3xl shadow-xl border border-gray-100 dark:border-white/5 space-y-4">
                        <input 
                            value={inputCode}
                            onChange={e => setInputCode(e.target.value.toUpperCase())}
                            placeholder="Enter Room Code (e.g. MATH-101)"
                            className="w-full text-center text-lg font-mono font-bold tracking-widest p-4 bg-gray-50 dark:bg-black/20 rounded-2xl border-2 border-gray-100 dark:border-white/10 outline-none focus:border-indigo-500 uppercase"
                        />
                        <button onClick={handleJoin} className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl shadow-lg transition-all">
                            Join Room
                        </button>
                        <div className="relative py-2">
                            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200 dark:border-white/10"></div></div>
                            <div className="relative flex justify-center"><span className="bg-white dark:bg-[#1E293B] px-4 text-xs text-gray-400 uppercase font-bold">Or</span></div>
                        </div>
                        <button onClick={handleCreate} className="w-full py-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 text-slate-700 dark:text-white font-bold rounded-2xl hover:bg-gray-50 dark:hover:bg-white/10 transition-all">
                            Create New Session
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-[#0F172A] overflow-hidden">
            {/* Left: Shared Board */}
            <div className="flex-1 flex flex-col relative p-4">
                <div className="absolute top-6 left-6 z-20 flex gap-4">
                    <div className="bg-black/40 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 flex items-center gap-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        <span className="text-white font-mono font-bold">{roomId}</span>
                    </div>
                    <button onClick={handleLeave} className="px-4 py-2 bg-red-500/20 hover:bg-red-500/40 text-red-400 rounded-xl font-bold text-xs border border-red-500/30 transition-all">Leave</button>
                </div>

                <div className="flex-1 bg-[#020617] rounded-[32px] border border-white/5 overflow-hidden relative">
                    <Viewport 
                        payload={{ mode: 'scientific', data: canvasState.data || {}, theme: 'slate', incremental: true }} 
                        subject="Collaborative Space"
                    />
                    
                    {/* Collaboration Toolbar */}
                    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-white/10 backdrop-blur-xl p-2 rounded-2xl border border-white/10 flex gap-2 shadow-2xl">
                        <button onClick={() => addVisual('triangle')} className="p-3 hover:bg-white/10 rounded-xl text-white tooltip" title="Add Triangle"><Icons.Triangle /></button>
                        <button onClick={() => addVisual('circle')} className="p-3 hover:bg-white/10 rounded-xl text-white tooltip" title="Add Circle"><div className="w-4 h-4 border-2 border-current rounded-full"></div></button>
                        <button onClick={() => addVisual('rect')} className="p-3 hover:bg-white/10 rounded-xl text-white tooltip" title="Add Box"><div className="w-4 h-4 border-2 border-current rounded-sm"></div></button>
                        <div className="w-px bg-white/20 mx-1"></div>
                        <button onClick={() => socketService.emit('broadcastState', { sessionId: roomId, canvasState: { ...canvasState, data: { commands: [] } } })} className="p-3 hover:bg-red-500/20 text-red-400 rounded-xl"><Icons.Trash /></button>
                    </div>
                </div>
            </div>

            {/* Right: Chat Panel */}
            <div className="w-80 bg-[#1E293B] border-l border-white/5 flex flex-col">
                <div className="p-6 border-b border-white/5">
                    <h3 className="text-white font-bold flex items-center gap-2"><Icons.ChatCircle /> Group Chat</h3>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {chatMessages.map((msg) => (
                        <div key={msg.id} className={`flex flex-col ${msg.sender === (currentUser?.name || 'Me') ? 'items-end' : 'items-start'}`}>
                            <span className="text-[10px] text-gray-400 mb-1 px-1">{msg.sender}</span>
                            <div className={`p-3 rounded-2xl max-w-[90%] text-sm ${msg.sender === (currentUser?.name || 'Me') ? 'bg-indigo-600 text-white' : 'bg-white/10 text-gray-200'}`}>
                                {msg.text}
                            </div>
                        </div>
                    ))}
                </div>
                <div className="p-4 border-t border-white/5 bg-black/20">
                    <div className="flex gap-2">
                        <input 
                            value={chatInput}
                            onChange={e => setChatInput(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && sendChat()}
                            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
                            placeholder="Message..."
                        />
                        <button onClick={sendChat} className="p-2 bg-indigo-600 rounded-xl text-white hover:bg-indigo-700"><Icons.PaperPlaneRight /></button>
                    </div>
                </div>
            </div>
        </div>
    );
};
