
import React, { useState, useEffect } from 'react';
import { Icons } from '../../common/Icons';
import { getVideoDetails } from '../../../services/youtube';

interface YouTubePlayerProps {
    url: string;
    title: string;
}

const extractVideoId = (url: string): string | null => {
    if (!url) return null;
    try {
        if (url.includes('watch?v=')) return new URL(url).searchParams.get('v');
        if (url.includes('youtu.be/')) return url.split('youtu.be/')[1]?.split('?')[0];
        if (url.includes('/embed/')) return url.split('/embed/')[1]?.split('?')[0];
        return null;
    } catch (e) { return null; }
};

export const YouTubePlayer = ({ url, title }: YouTubePlayerProps) => {
    const videoId = extractVideoId(url);
    const [embeddable, setEmbeddable] = useState<boolean | null>(null);
    const [thumbnail, setThumbnail] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        const fetchDetails = async () => {
            if (!videoId) { setLoading(false); return; }
            setLoading(true);
            try {
                const details = await getVideoDetails(videoId);
                if (active) {
                    if (details) {
                        setEmbeddable(details.isEmbeddable);
                        setThumbnail(details.thumbnail);
                    } else {
                        setEmbeddable(true); 
                        setThumbnail(`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`);
                    }
                }
            } catch (e) {
                if (active) { setEmbeddable(true); setThumbnail(`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`); }
            } finally { if (active) setLoading(false); }
        };
        fetchDetails();
        return () => { active = false; };
    }, [videoId]);

    if (!videoId) return (
        <div className="w-full h-full bg-keza-dark-bg flex flex-col items-center justify-center p-12 text-center">
            <div className="p-8 rounded-full bg-red-500/10 border border-red-500/20 mb-6 scale-110">
                <Icons.YoutubeLogo className="text-red-600 text-7xl" />
            </div>
            <h3 className="text-2xl font-display font-bold text-white mb-2">Video Configuration Required</h3>
            <p className="text-gray-400 max-w-xs mx-auto text-sm">Please check the URL or ensure the video is public.</p>
        </div>
    );

    if (loading) return (
        <div className="w-full h-full flex items-center justify-center bg-keza-dark-bg">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-red-500/50 font-bold text-[10px] uppercase tracking-widest">Loading Stream</p>
            </div>
        </div>
    );

    if (embeddable) return (
        <div className="w-full h-full bg-black">
            <iframe 
                width="100%" 
                height="100%" 
                src={`https://www.youtube.com/embed/${videoId}?modestbranding=1&rel=0`} 
                title={title} 
                frameBorder="0" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowFullScreen
                className="w-full h-full"
            />
        </div>
    );

    return (
        <a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noopener noreferrer" className="w-full h-full relative bg-black flex flex-col items-center justify-center group overflow-hidden">
            <div className="absolute inset-0 bg-cover bg-center opacity-30 blur-lg scale-110" style={{ backgroundImage: `url(${thumbnail})` }}></div>
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent"></div>
            <div className="relative z-10 flex flex-col items-center p-8 max-w-lg text-center animate-in zoom-in-95">
                <Icons.YoutubeLogo className="text-red-600 text-8xl drop-shadow-2xl mb-8 group-hover:scale-110 transition-transform duration-500" />
                <h3 className="text-2xl font-display font-bold text-white mb-4 leading-tight">{title}</h3>
                <div className="bg-white text-black px-8 py-3 rounded-full font-bold text-sm shadow-2xl hover:bg-gray-100 transition-all flex items-center gap-2">
                    Open on YouTube <Icons.Share />
                </div>
                <p className="text-white/40 text-[10px] uppercase tracking-widest font-black mt-8">Copyright restricted from direct embedding</p>
            </div>
        </a>
    );
};
