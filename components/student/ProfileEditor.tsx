
import React, { useState, useRef } from 'react';
import { Icons } from '../common/Icons';
import { useStore } from '../../services/store';
import { api } from '../../services/api';
import { toast } from '../../services/toast';

export const ProfileEditor = ({ onClose }: { onClose: () => void }) => {
    const { currentUser, updateCurrentUser } = useStore();
    const [mode, setMode] = useState<'view' | 'camera' | 'upload'>('view');
    const [preview, setPreview] = useState<string | null>(currentUser?.profilePicture || null);
    const [uploading, setUploading] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isStreamActive, setIsStreamActive] = useState(false);

    const handleStartCamera = async () => {
        try {
            setMode('camera');
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                setIsStreamActive(true);
            }
        } catch (err) {
            alert('Could not access camera. Please check permissions.');
        }
    };

    const handleStopCamera = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const stream = videoRef.current.srcObject as MediaStream;
            stream.getTracks().forEach(track => track.stop());
            setIsStreamActive(false);
        }
    };

    const handleCapture = () => {
        if (videoRef.current && canvasRef.current) {
            const context = canvasRef.current.getContext('2d');
            if (context) {
                canvasRef.current.width = videoRef.current.videoWidth;
                canvasRef.current.height = videoRef.current.videoHeight;
                context.drawImage(videoRef.current, 0, 0);
                const dataUrl = canvasRef.current.toDataURL('image/jpeg');
                setPreview(dataUrl);
                handleStopCamera();
                setMode('view');
            }
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Upload to server
            try {
                setUploading(true);
                // PHASE 1: Real S3 Upload
                const response = await api.uploadFile(file);
                if (response.url) {
                    setPreview(response.url);
                    setMode('view');
                    toast.success("Photo Uploaded", "Your new profile picture is ready.");
                }
            } catch (error) {
                console.error('Upload failed', error);
                toast.error("Upload Failed", "Using local preview only.");
                
                // Fallback to local reader for UX if server fails
                const reader = new FileReader();
                reader.onloadend = () => {
                    setPreview(reader.result as string);
                    setMode('view');
                };
                reader.readAsDataURL(file);
            } finally {
                setUploading(false);
            }
        }
    };

    const handleSave = () => {
        if (preview !== currentUser?.profilePicture) {
            updateCurrentUser({ profilePicture: preview || undefined });
        }
        handleStopCamera();
        onClose();
    };

    const handleRemove = () => {
        setPreview(null);
    };

    const handleCancel = () => {
        handleStopCamera();
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in zoom-in-95">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-lg text-gray-900">Edit Profile Photo</h3>
                    <button onClick={handleCancel} className="p-1 hover:bg-gray-100 rounded-full text-gray-400 hover:text-gray-600"><Icons.X /></button>
                </div>

                <div className="flex flex-col items-center gap-6 mb-6">
                    {mode === 'camera' ? (
                        <div className="relative w-64 h-64 bg-black rounded-full overflow-hidden border-4 border-white shadow-lg">
                            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover transform scale-x-[-1]" />
                            <canvas ref={canvasRef} className="hidden" />
                        </div>
                    ) : (
                        <div className="relative group">
                            <div className="w-40 h-40 rounded-full overflow-hidden border-4 border-white shadow-lg bg-gray-100 flex items-center justify-center">
                                {preview ? (
                                    <img src={preview} alt="Profile" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full bg-gradient-to-br from-[#E87C7C] to-[#C06C5D] text-white flex items-center justify-center text-4xl font-bold">
                                        {currentUser?.name.charAt(0)}
                                    </div>
                                )}
                                {uploading && (
                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                        <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    </div>
                                )}
                            </div>
                            {preview && (
                                <button onClick={handleRemove} className="absolute top-0 right-0 bg-red-500 text-white p-2 rounded-full shadow-md hover:bg-red-600 transition-transform hover:scale-110" title="Remove photo">
                                    <Icons.Trash />
                                </button>
                            )}
                        </div>
                    )}

                    {mode === 'camera' ? (
                        <div className="flex gap-3">
                            <button onClick={handleCapture} className="bg-white border-4 border-red-500 w-16 h-16 rounded-full shadow-lg hover:scale-105 transition-transform flex items-center justify-center">
                                <div className="w-12 h-12 bg-red-500 rounded-full"></div>
                            </button>
                            <button onClick={() => { handleStopCamera(); setMode('view'); }} className="absolute top-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-xs hover:bg-black/70">Cancel</button>
                        </div>
                    ) : (
                        <div className="flex gap-3 w-full">
                            <button onClick={handleStartCamera} className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors">
                                <Icons.Camera /> Use Camera
                            </button>
                            <label className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors">
                                <Icons.Upload /> Upload
                                <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                            </label>
                        </div>
                    )}
                </div>

                {mode !== 'camera' && (
                    <div className="flex gap-3 pt-4 border-t border-gray-100">
                        <button onClick={handleCancel} className="flex-1 py-2.5 text-gray-500 font-bold hover:bg-gray-50 rounded-xl transition-colors">Cancel</button>
                        <button onClick={handleSave} disabled={uploading} className="flex-1 py-2.5 bg-keza-primary text-black font-bold rounded-xl hover:bg-yellow-500 shadow-md transition-colors disabled:opacity-50">Save Photo</button>
                    </div>
                )}
            </div>
        </div>
    );
};
