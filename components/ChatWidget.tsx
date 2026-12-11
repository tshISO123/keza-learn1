
import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../services/store';
import { Icons } from './common/Icons';
import { geminiService } from '../services/gemini';
import { UiTrigger, UserRole, MasteryLevel } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { TypingDots } from './common/Animations';
import { toast } from '../services/toast';
// Robust import for react-window with safe fallbacks
import * as ReactWindowPkg from 'react-window';
const List = (ReactWindowPkg as any).FixedSizeList || (ReactWindowPkg as any).default?.FixedSizeList;

import { AutoSizer } from './common/AutoSizer'; 
import { LiveSessionOverlay } from './tutor/LiveSessionOverlay';

export const ChatWidget = () => {
  const { currentUser, setUiTrigger, students, courses, schoolEvents, users, schoolAnnouncements, isOffline } = useStore();
  const [showChat, setShowChat] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<{role: string, text: string, id: string}[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isLiveSession, setIsLiveSession] = useState(false);
  const [loadingSpeechId, setLoadingSpeechId] = useState<string | null>(null);
  const turnIdRef = useRef<string | null>(null);
  const listRef = useRef<any>(null);

  // Reset chat when user changes
  useEffect(() => {
    setChatHistory([]);
    setShowChat(false);
    setIsLiveSession(false);
    turnIdRef.current = null;
  }, [currentUser?.id]);

  useEffect(() => {
    if (showChat && listRef.current) {
        // Scroll to bottom when history changes
        if (listRef.current.scrollToItem) {
            listRef.current.scrollToItem(chatHistory.length + (isChatLoading ? 1 : 0), 'end');
        }
    }
  }, [chatHistory.length, showChat, isChatLoading]); 

  // Removed restriction: Chat is now available for all roles including STUDENTS.
  if (!currentUser) return null;

  const getAppContext = () => {
      // (Context gathering logic same as before...)
      if (!currentUser) return {};
      
      const role = currentUser.role;
      const common = {
          role,
          name: currentUser.name,
          upcomingEvents: schoolEvents.slice(0, 5).map(e => `${e.title} (${e.date})`),
          recentAnnouncements: schoolAnnouncements.slice(0, 3).map(a => a.title)
      };

      if (role === UserRole.HEADMASTER) {
          return {
              ...common,
              stats: {
                  totalStudents: students.length,
                  totalTeachers: users.filter(u => u.role === UserRole.TEACHER).length,
                  studentsAtRiskCount: students.filter(s => s.masteryScore < 50).length
              },
              atRiskStudentsList: students.filter(s => s.masteryScore < 50).map(s => ({
                  name: s.name,
                  grade: s.grade,
                  mastery: s.masteryScore,
                  engagement: s.engagementScore,
                  strugglingSkills: Object.entries(s.skills)
                      .filter(([k,v]) => v === MasteryLevel.RED || v === MasteryLevel.YELLOW)
                      .map(([k,v]) => k)
              })),
              staffList: users.filter(u => u.role === UserRole.TEACHER).map(u => ({
                  name: u.name,
                  subject: u.subject,
                  grade: u.grade,
                  status: u.isApproved ? 'Active' : 'Pending'
              }))
          };
      }
      
      if (role === UserRole.TEACHER) {
          const myStudents = currentUser.grade 
            ? students.filter(s => s.grade === currentUser.grade)
            : students;
            
          return {
              ...common,
              myGrade: currentUser.grade,
              mySubject: currentUser.subject,
              studentPerformance: myStudents.map(s => ({
                  name: s.name, 
                  mastery: s.masteryScore, 
                  skills: s.skills,
                  status: s.masteryScore < 50 ? 'At Risk' : 'OK'
              })),
              myCourses: courses.map(c => ({
                  title: c.title,
                  moduleCount: c.modules.length,
                  enrollmentCount: c.enrollments?.length || 0
              }))
          };
      }
      
      if (role === UserRole.STUDENT) {
          const myProfile = students.find(s => s.id === currentUser.id);
          return {
              ...common,
              myGrade: currentUser.grade,
              myStats: {
                  mastery: myProfile?.masteryScore,
                  engagement: myProfile?.engagementScore
              },
              enrolledCourses: courses.filter(c => c.enrollments?.some(e => e.studentId === currentUser.id)).map(c => c.title)
          };
      }
      
      if (role === UserRole.PARENT) {
          const myChildren = students.filter(s => currentUser.childrenIds?.includes(s.id));
          return {
              ...common,
              children: myChildren.map(c => ({
                  name: c.name,
                  grade: c.grade,
                  mastery: c.masteryScore,
                  skills: c.skills
              }))
          };
      }

      return common;
  };

  const handleChatSubmit = async () => {
      if(!chatInput.trim() || !currentUser || isChatLoading) return;
      
      const turnId = Math.random().toString(36).substring(7);
      turnIdRef.current = turnId;
      
      const userMsg = { role: 'user', text: chatInput, id: Date.now().toString() };
      setChatHistory(prev => [...prev, userMsg]);
      setChatInput('');
      setIsChatLoading(true);

      const historyForApi = chatHistory
        .filter(h => h.text && h.text.trim().length > 0)
        .map(h => ({
            role: h.role === 'user' ? 'user' : 'model',
            parts: [{ text: h.text }]
        }));
      
      const appContext = getAppContext();

      try {
          // ✅ Use chatWidgetHelper instead of chatWithThandi
          // This constrains AI to app navigation help ONLY (not teaching or tutoring)
          const response = await geminiService.chatWidgetHelper(historyForApi, userMsg.text, {
              name: currentUser.name,
              role: currentUser.role,
              grade: currentUser.grade
          }, appContext);

          if (turnIdRef.current !== turnId) return;

          if (response.functionCalls && response.functionCalls.length > 0) {
              response.functionCalls.forEach(fc => {
                  if (fc.name === 'controlApp') {
                      const args = fc.args as any;
                      const trigger: UiTrigger = {
                          id: Date.now().toString(),
                          action: args.action,
                          target: args.target,
                          params: args.details
                      };
                      setUiTrigger(trigger);
                  }
              });
          }

          const responseText = response.text || (response.functionCalls?.length ? "On it! 🫡" : "I'm having trouble with that request.");
          setChatHistory(prev => [...prev, { role: 'model', text: responseText, id: 'ai-' + Date.now() }]);
      } catch (e) {
          if (turnIdRef.current === turnId) {
            setChatHistory(prev => [...prev, { role: 'model', text: "Sorry, I'm having trouble connecting right now.", id: 'err-' + Date.now() }]);
          }
      } finally {
          if (turnIdRef.current === turnId) {
            setIsChatLoading(false);
          }
      }
  };

  const toggleLiveSession = async () => {
      if (isLiveSession) {
          await geminiService.stopLiveSession();
          setIsLiveSession(false);
      } else {
          try {
              // Start Live Session
              await geminiService.startLiveSession(
                  (buffer) => {
                      // Callback for raw input chunks. 
                      // We can use this to detect VAD (Voice Activity) on client side if needed.
                      // For now, we rely on the service's analyser, but wiring this up 
                      // confirms the microphone is streaming data to the app.
                      if (process.env.NODE_ENV === 'development' && Math.random() > 0.98) {
                          console.debug("[LiveInput] 🎤 Mic buffer received");
                      }
                  },
                  (videoId) => { toast.info("Resource", `Suggested video: ${videoId}`); },
                  () => { setIsLiveSession(false); }
              );
              setIsLiveSession(true);
          } catch (e) {
              console.error(e);
              toast.error("Voice unavailable", (e as Error)?.message || "Check permissions or network.");
              setIsLiveSession(false);
          }
      }
  };

  const handleSpeakText = async (id: string, text: string) => {
    if (loadingSpeechId) return;
    setLoadingSpeechId(id);
    const activeVoice = currentUser?.activeVoice || 'Kore';
    try {
        await geminiService.generateSpeech(text, activeVoice);
    } finally {
        setLoadingSpeechId(null);
    }
  };

  // Virtualized Row Renderer
  const ChatRow = ({ index, style }: any) => {
      // If loading, show dots at the end
      if (index === chatHistory.length) {
          return (
              <div style={style} className="flex justify-start px-4">
                  <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 p-3 rounded-2xl rounded-bl-none shadow-sm backdrop-blur-md">
                      <TypingDots />
                  </div>
              </div>
          );
      }

      const msg = chatHistory[index];
      
      return (
        <div style={style} className={`flex px-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[90%] p-3 rounded-2xl text-sm leading-relaxed shadow-sm relative group ${
                msg.role === 'user' 
                    ? 'bg-gradient-to-br from-slate-900 to-indigo-700 text-white rounded-br-md' 
                    : 'bg-white/90 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 text-slate-800 dark:text-slate-100 rounded-bl-md backdrop-blur'
            }`}>
                {msg.text}
                {msg.role === 'model' && (
                    <button 
                        onClick={() => handleSpeakText(msg.id, msg.text)}
                        disabled={loadingSpeechId === msg.id}
                        aria-label="Read aloud"
                        className={`absolute -right-8 top-1/2 -translate-y-1/2 p-1.5 transition-all ${loadingSpeechId === msg.id ? 'opacity-100 text-indigo-500' : 'text-slate-400 hover:text-indigo-500 opacity-0 group-hover:opacity-100'}`}
                    >
                        {loadingSpeechId === msg.id ? (
                            <div className="w-3 h-3 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                            <Icons.Microphone className="text-xs" />
                        )}
                    </button>
                )}
            </div>
        </div>
      );
  };

  // If List is undefined (import fail), show basic fallback
  if (!List) {
      return null;
  }

  return (
    <div className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-50">
        <AnimatePresence>
            {isLiveSession && (
                <LiveSessionOverlay onClose={toggleLiveSession} />
            )}

            {showChat && !isLiveSession ? (
                <motion.div 
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 20, scale: 0.95 }}
                    className="bg-white/95 dark:bg-[#0A1122]/95 w-[calc(100vw-2rem)] sm:w-[23rem] md:w-[24rem] h-[500px] rounded-3xl shadow-2xl dark:shadow-glow-dark border border-slate-200/80 dark:border-white/10 flex flex-col overflow-hidden origin-bottom-right backdrop-blur-xl"
                >
                    <div className="bg-gradient-to-r from-slate-900 to-indigo-700 p-3.5 flex justify-between items-center text-white border-b border-transparent">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-white/10 backdrop-blur-md rounded-xl text-white flex items-center justify-center text-sm shadow-sm border border-white/20"><Icons.Sparkle /></div>
                                <div>
                                    <span className="font-bold block leading-none">Thandi AI</span>
                                    <span className={`text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 mt-1 ${isOffline ? 'text-amber-200' : 'text-emerald-200'}`}>
                                        <div className={`w-1.5 h-1.5 rounded-full ${isOffline ? 'bg-amber-300' : 'bg-emerald-300'}`}></div>
                                        {isOffline ? 'Local Mode' : 'Cloud Active'}
                                    </span>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button onClick={toggleLiveSession} disabled={isOffline} aria-label="Start Voice Mode" className="p-2 rounded-full transition-all bg-white/10 hover:bg-white/20 text-white disabled:opacity-50">
                                    <Icons.Microphone />
                                </button>
                                <button onClick={() => setShowChat(false)} aria-label="Close Chat" className="p-2 hover:bg-white/10 rounded-full transition-colors"><Icons.X /></button>
                            </div>
                    </div>

                    <div className="flex-1 bg-gradient-to-b from-slate-50 via-white to-slate-100 dark:from-[#05070F] dark:via-[#05070F] dark:to-[#0A1122] pt-2">
                        {chatHistory.length === 0 && (
                            <div className="text-center text-slate-400 dark:text-slate-500 text-sm mt-10 p-6">
                                <div className="w-12 h-12 mx-auto rounded-2xl bg-white/80 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 flex items-center justify-center shadow-sm">
                                    <Icons.Sparkle className="text-xl" />
                                </div>
                                <p className="font-black text-slate-800 dark:text-slate-200 mb-1 text-base mt-3">Sawubona {currentUser?.name.split(' ')[0]}!</p>
                                <p>I'm your assistant. I can navigate the app or answer quick questions.</p>
                                {isOffline && <p className="text-[10px] mt-3 text-amber-500 font-bold bg-amber-50 dark:bg-amber-900/20 p-2 rounded-lg inline-block">You are offline. My capabilities are limited to local rules.</p>}
                            </div>
                        )}
                        <AutoSizer>
                            {({ height, width }) => (
                                <List
                                    ref={listRef}
                                    height={height}
                                    width={width}
                                    itemCount={chatHistory.length + (isChatLoading ? 1 : 0)}
                                    itemSize={80} 
                                >
                                    {ChatRow}
                                </List>
                            )}
                        </AutoSizer>
                    </div>

                    <div className="p-2.5 bg-white/90 dark:bg-[#0A1122]/90 border-t border-slate-200/80 dark:border-white/10 flex gap-2 shrink-0 backdrop-blur-xl">
                            <input 
                                value={chatInput}
                                onChange={e => setChatInput(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleChatSubmit()}
                                disabled={isChatLoading}
                                placeholder={isChatLoading ? "Thandi is typing..." : "Type your question..."}
                                className="flex-1 bg-slate-100 dark:bg-white/5 border-none rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-indigo-400 outline-none dark:text-white placeholder-slate-400 dark:placeholder-slate-600 disabled:opacity-50"
                            />
                            <button 
                                onClick={handleChatSubmit} 
                                disabled={!chatInput.trim() || isChatLoading}
                                aria-label="Send Message" 
                                className="p-2.5 bg-slate-900 dark:bg-white text-white dark:text-black rounded-xl hover:bg-slate-800 dark:hover:bg-gray-200 disabled:opacity-50 transition-colors shadow-md"
                            >
                                <Icons.PaperPlaneRight />
                            </button>
                    </div>
                </motion.div>
            ) : !isLiveSession && (
                <motion.button 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setShowChat(true)}
                    aria-label="Open AI Tutor"
                    className="w-12 h-12 bg-slate-900 dark:bg-white text-white dark:text-black rounded-full shadow-xl shadow-indigo-500/20 dark:shadow-glow-text flex items-center justify-center z-50 border border-white/10"
                >
                    <Icons.Sparkle className="text-lg" />
                </motion.button>
            )}
        </AnimatePresence>
    </div>
  );
};
