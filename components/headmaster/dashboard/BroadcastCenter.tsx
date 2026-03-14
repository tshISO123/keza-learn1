
import React from 'react';
import { Icons } from '../../common/Icons';
import { UserRole } from '../../../types';
import { Button } from '../../common/DesignSystem';

interface BroadcastCenterProps {
    title: string;
    setTitle: (v: string) => void;
    content: string;
    setContent: (v: string) => void;
    targetRoles: UserRole[];
    toggleRole: (r: UserRole) => void;
    targetGrades: string[];
    toggleGrade: (g: string) => void;
    onPost: () => void;
}

export const BroadcastCenter = ({ 
    title, setTitle, content, setContent, 
    targetRoles, toggleRole, targetGrades, toggleGrade, onPost 
}: BroadcastCenterProps) => {
    
    const grades = ['7', '8', '9', '10', '11', '12'];

    return (
        <div id="broadcast-center" className="bg-white rounded-3xl border border-gray-100 shadow-soft p-6">
            <div className="flex items-center gap-2 mb-4">
                <Icons.Megaphone />
                <h3 className="font-bold text-gray-900">Broadcast Center</h3>
            </div>

            <div className="space-y-3">
                <input 
                    value={title} 
                    onChange={e => setTitle(e.target.value)} 
                    className="w-full border border-gray-200 bg-gray-50 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-black outline-none transition-all" 
                    placeholder="Title" 
                />
                <textarea 
                    value={content} 
                    onChange={e => setContent(e.target.value)} 
                    className="w-full border border-gray-200 bg-gray-50 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-black outline-none transition-all resize-none" 
                    placeholder="Message to school..." 
                    rows={2} 
                />
                
                {/* Target Audience Selector */}
                <div className="border border-gray-100 rounded-xl p-3 bg-gray-50/50">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Target Audience</label>
                    
                    <div className="flex flex-wrap gap-2 mb-3">
                        {[UserRole.TEACHER, UserRole.STUDENT, UserRole.PARENT].map(role => (
                            <button 
                                key={role}
                                onClick={() => toggleRole(role)}
                                className={`px-2 py-1 text-[10px] font-bold rounded-md border transition-all ${
                                    targetRoles.includes(role) 
                                        ? 'bg-keza-dark text-white border-keza-dark' 
                                        : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'
                                }`}
                            >
                                {role.charAt(0) + role.slice(1).toLowerCase()}s
                            </button>
                        ))}
                    </div>
                    
                    <div className="flex flex-wrap gap-1">
                        {grades.map(grade => (
                            <button 
                                key={grade}
                                onClick={() => toggleGrade(grade)}
                                className={`w-7 h-7 flex items-center justify-center text-[10px] font-bold rounded-full border transition-all ${
                                    targetGrades.includes(grade) 
                                        ? 'bg-keza-dark text-white border-keza-dark' 
                                        : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'
                                }`}
                            >
                                {grade}
                            </button>
                        ))}
                    </div>
                    <div className="mt-2 text-[10px] text-gray-400 italic">
                        {targetRoles.length === 0 && targetGrades.length === 0 
                            ? "Broadcasting to everyone" 
                            : `Targeting: ${targetRoles.length > 0 ? targetRoles.map(r => r.toLowerCase()).join(', ') : 'All Roles'} • ${targetGrades.length > 0 ? 'Grades ' + targetGrades.join(', ') : 'All Grades'}`
                        }
                    </div>
                </div>

                <label className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <input type="checkbox" className="w-4 h-4 rounded text-green-600 focus:ring-green-500" />
                    <span className="text-xs font-bold text-gray-600 flex items-center gap-1"><Icons.ChatCircle className="text-green-500" /> Send via WhatsApp</span>
                </label>

                <Button 
                    onClick={onPost}
                    disabled={!title || !content}
                    className="w-full"
                    variant="primary"
                >
                    Post Announcement
                </Button>
            </div>
        </div>
    );
};
