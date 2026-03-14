
import React from 'react';
import { Icons } from '../../common/Icons';
import { SchoolEvent } from '../../../types';

interface SchoolCalendarProps {
    events: SchoolEvent[];
    title: string;
    setTitle: (v: string) => void;
    date: string;
    setDate: (v: string) => void;
    type: SchoolEvent['type'];
    setType: (v: SchoolEvent['type']) => void;
    onAdd: () => void;
    onDelete: (id: string) => void;
}

export const SchoolCalendar = ({ 
    events, title, setTitle, date, setDate, type, setType, onAdd, onDelete 
}: SchoolCalendarProps) => {
    return (
        <div id="calendar-section" className="bg-white rounded-3xl border border-gray-100 shadow-soft p-6">
            <div className="flex items-center gap-2 mb-4 text-purple-600">
                <Icons.Calendar />
                <h3 className="font-bold text-gray-900">School Calendar</h3>
            </div>
            
            {/* Add Event Form */}
            <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 mb-4 space-y-3">
                <input 
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-purple-200 focus:outline-none focus:ring-1 focus:ring-purple-500"
                    placeholder="Event Title"
                />
                <div className="flex gap-2">
                    <input 
                        type="date"
                        value={date}
                        onChange={e => setDate(e.target.value)}
                        className="flex-1 text-xs p-2 rounded-lg border border-purple-200 focus:outline-none"
                    />
                    <select 
                        value={type}
                        onChange={e => setType(e.target.value as SchoolEvent['type'])}
                        className="flex-1 text-xs p-2 rounded-lg border border-purple-200 focus:outline-none"
                    >
                        <option value="meeting">Meeting</option>
                        <option value="exam">Exam</option>
                        <option value="holiday">Holiday</option>
                        <option value="sport">Sport</option>
                    </select>
                </div>
                <button 
                    onClick={onAdd}
                    disabled={!title || !date}
                    className="w-full bg-purple-600 text-white text-xs font-bold py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50"
                >
                    Add Event
                </button>
            </div>

            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {events.map(event => (
                    <div key={event.id} className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-xl hover:shadow-sm">
                        <div>
                            <div className="text-xs font-bold text-gray-900">{event.title}</div>
                            <div className="text-[10px] text-gray-500 flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${event.type === 'holiday' ? 'bg-green-500' : event.type === 'exam' ? 'bg-red-500' : 'bg-blue-500'}`}></span>
                                {event.date}
                            </div>
                        </div>
                        <button onClick={() => onDelete(event.id)} className="text-gray-300 hover:text-red-500 p-1"><Icons.Trash /></button>
                    </div>
                ))}
                {events.length === 0 && <div className="text-center text-xs text-gray-400 py-4">No events scheduled.</div>}
            </div>
        </div>
    );
};
