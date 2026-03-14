
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Icons } from '../common/Icons';
import { Button, Typography, Card } from '../common/DesignSystem';

interface SessionRatingModalProps {
    topic: string;
    onClose: (rating: number, comment: string) => void;
    onDismiss: () => void;
}

export const SessionRatingModal = ({ topic, onClose, onDismiss }: SessionRatingModalProps) => {
    const [rating, setRating] = useState(0);
    const [hover, setHover] = useState(0);
    const [comment, setComment] = useState('');

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-300">
            <motion.div 
                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                className="w-full max-w-md"
            >
                <Card className="p-8 border border-white/20 shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
                        <Icons.Sparkle className="text-8xl text-indigo-500" />
                    </div>

                    <div className="text-center mb-8">
                        <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 mx-auto mb-4">
                            <Icons.Trophy className="text-3xl" />
                        </div>
                        <Typography.H2>Session Complete!</Typography.H2>
                        <Typography.Body className="text-gray-500 mt-1">How was your session on <span className="font-bold text-indigo-600">{topic}</span>?</Typography.Body>
                    </div>

                    <div className="flex justify-center gap-2 mb-10">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                onMouseEnter={() => setHover(star)}
                                onMouseLeave={() => setHover(0)}
                                onClick={() => setRating(star)}
                                className="p-1 focus:outline-none transform transition-transform active:scale-90"
                            >
                                <i className={`ph-fill ph-star text-4xl transition-colors duration-200 ${
                                    (hover || rating) >= star ? 'text-yellow-400' : 'text-gray-200 dark:text-gray-800'
                                }`}></i>
                            </button>
                        ))}
                    </div>

                    <div className="space-y-4">
                        <div className="relative">
                            <textarea 
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                placeholder="Any feedback for Thandi? (Optional)"
                                className="w-full h-24 p-4 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none dark:text-white transition-all"
                            />
                        </div>

                        <div className="flex gap-3">
                            <button 
                                onClick={onDismiss}
                                className="flex-1 py-3 text-sm font-bold text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                Skip
                            </button>
                            <Button 
                                onClick={() => onClose(rating, comment)}
                                disabled={rating === 0}
                                className="flex-[2] shadow-lg shadow-indigo-500/20"
                            >
                                Submit Rating
                            </Button>
                        </div>
                    </div>
                </Card>
            </motion.div>
        </div>
    );
};
