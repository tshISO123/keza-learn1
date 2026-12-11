import React from 'react';
import { Icons } from '../common/Icons';
import { useAuthStore } from '../../services/store';
import { toast } from '../../services/toast';
import { InventoryItem, VoiceId } from '../../types';
import { motion } from 'framer-motion';
import { Button, Card, Typography, Badge } from '../common/DesignSystem';

const SHOP_ITEMS: InventoryItem[] = [
    { id: 'aura-blue', name: 'Study Glow: Sapphire', icon: '✨', cost: 100, type: 'aura' },
    { id: 'aura-gold', name: 'Study Glow: Gold', icon: '🌟', cost: 500, type: 'aura' },
    { id: 'pet-owl', name: 'Wise Owl Companion', icon: '🦉', cost: 1000, type: 'pet' },
    { id: 'hat-grad', name: 'Scholar Cap', icon: '🎓', cost: 250, type: 'hat' },
    { id: 'voice-charon', name: 'Voice: The Sage', icon: '📜', cost: 750, type: 'voice', voiceId: 'Charon' },
    { id: 'voice-puck', name: 'Voice: The Energizer', icon: '⚡', cost: 750, type: 'voice', voiceId: 'Puck' },
    { id: 'voice-fenrir', name: 'Voice: The Tech Guru', icon: '🧪', cost: 750, type: 'voice', voiceId: 'Fenrir' },
    { id: 'aura-rainbow', name: 'Mastery Rainbow', icon: '🌈', cost: 2000, type: 'aura' },
];

export const AvatarShop = ({ onClose }: { onClose: () => void }) => {
    const { currentUser, updateCurrentUser } = useAuthStore();
    // Coins and inventory are client-side gamification state (not stored on the server).
    const purchaseItem = (item: InventoryItem): boolean => {
        const coins = currentUser?.kezaCoins || 0;
        if (ownedItems.includes(item.id)) return false;
        if (coins < item.cost) {
            toast.error("Not enough coins", `You need ${item.cost - coins} more.`);
            return false;
        }
        updateCurrentUser({ kezaCoins: coins - item.cost, inventory: [...ownedItems, item.id] });
        return true;
    };
    const ownedItems = currentUser?.inventory || [];
    const unlockedVoices = currentUser?.unlockedVoices || ['Kore'];
    const activeVoice = currentUser?.activeVoice || 'Kore';

    const handleAction = (item: InventoryItem) => {
        if (item.type === 'voice' && unlockedVoices.includes(item.voiceId as VoiceId)) {
            // If already owned, toggle as active
            updateCurrentUser({ activeVoice: item.voiceId as VoiceId });
            return;
        }
        
        const success = purchaseItem(item);
        if (success && item.type === 'voice' && item.voiceId) {
            const newVoices = [...unlockedVoices, item.voiceId as VoiceId];
            updateCurrentUser({ 
                unlockedVoices: newVoices,
                activeVoice: item.voiceId as VoiceId
            });
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-in fade-in">
            <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-white dark:bg-keza-dark-surface w-full max-w-4xl rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[85vh] border border-gray-100 dark:border-white/5"
            >
                {/* Header */}
                <div className="p-8 bg-gradient-to-r from-yellow-400 to-orange-500 text-white flex justify-between items-center shrink-0">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <Icons.Trophy className="text-3xl" />
                            <h2 className="text-3xl font-display font-black tracking-tight">Reward Center</h2>
                        </div>
                        <p className="text-orange-50/80 font-bold text-sm uppercase tracking-widest">Spend your Mastery XP on Collectibles</p>
                    </div>
                    <div className="flex flex-col items-end gap-3">
                        <button onClick={onClose} className="bg-black/20 hover:bg-black/40 p-2 rounded-full transition-colors mb-2">
                            <Icons.X />
                        </button>
                        <div className="bg-white/20 backdrop-blur-md px-6 py-2.5 rounded-2xl border border-white/30 shadow-lg flex items-center gap-3">
                            <span className="text-xl font-black">{currentUser?.kezaCoins || 0}</span>
                            <span className="text-xs font-black uppercase tracking-widest text-white/80">KezaCoins</span>
                        </div>
                    </div>
                </div>

                {/* Grid */}
                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar dark:bg-[#0B1120]">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {SHOP_ITEMS.map((item) => {
                            const isOwned = ownedItems.includes(item.id) || (item.type === 'voice' && unlockedVoices.includes(item.voiceId as VoiceId));
                            const isActive = item.type === 'voice' && activeVoice === item.voiceId;
                            
                            return (
                                <Card key={item.id} className={`p-6 flex flex-col items-center text-center group border-gray-100 dark:border-white/5 ${isActive ? 'ring-2 ring-yellow-400 bg-yellow-50/10' : 'bg-gray-50/50 dark:bg-white/5'}`}>
                                    <div className="w-20 h-20 bg-white dark:bg-black/20 rounded-3xl flex items-center justify-center text-4xl mb-4 shadow-sm border border-gray-100 dark:border-white/5 group-hover:scale-110 transition-transform duration-500">
                                        {item.icon}
                                    </div>
                                    <div className="mb-2">
                                        <Badge color={isActive ? 'warning' : 'neutral'} className="mb-2">
                                            {isActive ? 'Active Voice' : item.type}
                                        </Badge>
                                        <h4 className="font-bold text-gray-900 dark:text-white line-clamp-1">{item.name}</h4>
                                    </div>
                                    <div className="mt-auto pt-6 w-full">
                                        {isActive ? (
                                            <button disabled className="w-full py-3 bg-yellow-400 text-black font-black text-xs uppercase tracking-widest rounded-xl shadow-md">
                                                Active
                                            </button>
                                        ) : isOwned ? (
                                            <button 
                                                onClick={() => handleAction(item)}
                                                className="w-full py-3 bg-gray-900 dark:bg-white text-white dark:text-black font-black text-xs uppercase tracking-widest rounded-xl border border-gray-200 dark:border-white/5 hover:scale-105 transition-all"
                                            >
                                                {item.type === 'voice' ? 'Select Voice' : 'Owned'}
                                            </button>
                                        ) : (
                                            <button 
                                                onClick={() => handleAction(item)}
                                                className="w-full py-3 bg-black dark:bg-white text-white dark:text-black font-black text-xs uppercase tracking-widest rounded-xl hover:scale-105 transition-all shadow-md flex items-center justify-center gap-2"
                                            >
                                                <Icons.Trophy className="text-sm" /> {item.cost} Coins
                                            </button>
                                        )}
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                </div>
            </motion.div>
        </div>
    );
};