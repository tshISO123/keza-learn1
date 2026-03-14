
import React from 'react';
import { Icons } from '../../common/Icons';
import { Announcement } from '../../../types';

interface AnnouncementsEditorProps {
    annTitle: string; setAnnTitle: (v: string) => void;
    annContent: string; setAnnContent: (v: string) => void;
    onPost: () => void;
    announcements: Announcement[];
    onDelete: (id: string) => void;
}

export const AnnouncementsEditor = ({ annTitle, setAnnTitle, annContent, setAnnContent, onPost, announcements, onDelete }: AnnouncementsEditorProps) => {
    return (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-keza-primary"></div>
            <h3 className="font-bold text-lg text-gray-900 mb-6 flex items-center gap-2">
                <Icons.Megaphone /> Class Announcements
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                    <input value={annTitle} onChange={e => setAnnTitle(e.target.value)} className="w-full border border-gray-300 p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-keza-primary outline-none" placeholder="Announcement Headline" />
                    <textarea value={annContent} onChange={e => setAnnContent(e.target.value)} className="w-full border border-gray-300 p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-keza-primary outline-none" placeholder="Write your message to the class..." rows={3} />
                    <button onClick={onPost} className="bg-keza-primary text-black font-bold py-2.5 px-6 rounded-lg hover:bg-yellow-500 shadow-md w-full md:w-auto">Post to Class</button>
                </div>
                <div className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                    {announcements && announcements.length > 0 ? (
                        announcements.map(ann => (
                            <div key={ann.id} className="p-3 border border-gray-100 bg-gray-50 rounded-lg text-sm relative group">
                                <button onClick={() => onDelete(ann.id)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><Icons.Trash /></button>
                                <div className="font-bold text-gray-800 pr-6">{ann.title}</div>
                                <div className="text-xs text-gray-400 mb-1">{ann.date}</div>
                                <p className="text-gray-600 line-clamp-2">{ann.content}</p>
                            </div>
                        ))
                    ) : (
                        <div className="text-center text-gray-400 py-10 flex flex-col items-center">
                            <Icons.Megaphone />
                            <span className="text-xs mt-2">No announcements yet</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
