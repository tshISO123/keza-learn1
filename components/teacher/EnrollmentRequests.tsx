import React, { useMemo, useState } from 'react';
import { useStore } from '../../services/store';
import { Icons } from '../common/Icons';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from '../../services/toast';
import { Course } from '../../types';

interface EnrollmentRequestsProps {
    courses: Course[];
    onClose: () => void;
}

export const EnrollmentRequests = ({ courses, onClose }: EnrollmentRequestsProps) => {
    const { users, approveEnrollment, rejectEnrollment } = useStore();
    const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

    // Get all pending enrollments across all teacher's courses
    const allPendingRequests = useMemo(() => {
        const requests: any[] = [];
        courses.forEach(course => {
            const pending = course.enrollments?.filter(e => e.status === 'pending') || [];
            pending.forEach(enrollment => {
                const student = users.find(u => u.id === enrollment.studentId);
                requests.push({
                    enrollmentId: `${course.id}-${enrollment.studentId}`,
                    courseId: course.id,
                    courseTitle: course.title,
                    courseGrade: course.grade,
                    courseSubject: course.subject,
                    studentId: enrollment.studentId,
                    studentName: enrollment.studentName,
                    requestDate: enrollment.date,
                    studentGrade: student?.grade,
                    enrollment
                });
            });
        });
        return requests.sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime());
    }, [courses, users]);

    const filteredRequests = selectedCourseId 
        ? allPendingRequests.filter(r => r.courseId === selectedCourseId)
        : allPendingRequests;

    const handleApprove = async (request: any) => {
        try {
            await approveEnrollment(request.courseId, request.studentId);
            toast.success("Enrollment Approved", `${request.studentName} has been added to ${request.courseTitle}`);
        } catch (e) {
            toast.error("Error", "Failed to approve enrollment");
        }
    };

    const handleReject = async (request: any) => {
        try {
            await rejectEnrollment(request.courseId, request.studentId);
            toast.success("Enrollment Rejected", `${request.studentName}'s request has been declined`);
        } catch (e) {
            toast.error("Error", "Failed to reject enrollment");
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-[#1E293B] rounded-[32px] shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="px-8 py-6 border-b border-gray-200 dark:border-white/10 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 flex items-center justify-center text-xl">
                            <Icons.UserPlus />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-gray-900 dark:text-white">Enrollment Requests</h2>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{allPendingRequests.length} pending request{allPendingRequests.length !== 1 ? 's' : ''}</p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors"
                    >
                        <Icons.X />
                    </button>
                </div>

                {/* Filter Bar */}
                {allPendingRequests.length > 0 && (
                    <div className="px-8 py-4 border-b border-gray-100 dark:border-white/5 flex items-center gap-2 overflow-x-auto">
                        <button
                            onClick={() => setSelectedCourseId(null)}
                            className={`px-4 py-2 rounded-xl font-bold text-xs uppercase tracking-wide transition-all whitespace-nowrap ${
                                selectedCourseId === null
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/10'
                            }`}
                        >
                            All ({allPendingRequests.length})
                        </button>
                        {[...new Set(allPendingRequests.map(r => r.courseId))].map(courseId => {
                            const course = allPendingRequests.find(r => r.courseId === courseId);
                            const count = allPendingRequests.filter(r => r.courseId === courseId).length;
                            return (
                                <button
                                    key={courseId}
                                    onClick={() => setSelectedCourseId(courseId)}
                                    className={`px-4 py-2 rounded-xl font-bold text-xs uppercase tracking-wide transition-all whitespace-nowrap ${
                                        selectedCourseId === courseId
                                            ? 'bg-indigo-600 text-white'
                                            : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/10'
                                    }`}
                                >
                                    {course?.courseTitle} ({count})
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Content */}
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {filteredRequests.length === 0 ? (
                        <div className="flex items-center justify-center py-20 px-8">
                            <div className="text-center">
                                <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-white/5 flex items-center justify-center mx-auto mb-4">
                                    <Icons.CheckCircle className="text-3xl text-gray-400" />
                                </div>
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">All Caught Up!</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400">No pending enrollment requests at the moment.</p>
                            </div>
                        </div>
                    ) : (
                        <div className="p-8 space-y-4">
                            <AnimatePresence>
                                {filteredRequests.map((request, idx) => (
                                    <motion.div
                                        key={request.enrollmentId}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -20 }}
                                        transition={{ delay: idx * 0.05 }}
                                        className="bg-gray-50 dark:bg-white/5 border-2 border-gray-200 dark:border-white/10 rounded-[24px] p-6 hover:border-indigo-300 dark:hover:border-indigo-500/30 transition-all"
                                    >
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 flex items-center justify-center font-bold text-sm shrink-0">
                                                        {request.studentName.charAt(0)}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h4 className="font-bold text-gray-900 dark:text-white truncate">{request.studentName}</h4>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400">Grade {request.studentGrade}</p>
                                                    </div>
                                                </div>
                                                <div className="mt-3 space-y-2">
                                                    <div className="flex items-center gap-2 text-sm">
                                                        <Icons.Books className="text-gray-400 text-lg" />
                                                        <span className="text-gray-700 dark:text-gray-300 font-medium">{request.courseTitle}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                                        <Icons.Calendar className="text-gray-400" />
                                                        <span>Requested {formatDate(request.requestDate)}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="flex items-center gap-2 shrink-0">
                                                <motion.button
                                                    whileHover={{ scale: 1.05 }}
                                                    whileTap={{ scale: 0.95 }}
                                                    onClick={() => handleReject(request)}
                                                    className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
                                                    title="Reject request"
                                                >
                                                    <Icons.X />
                                                </motion.button>
                                                <motion.button
                                                    whileHover={{ scale: 1.05 }}
                                                    whileTap={{ scale: 0.95 }}
                                                    onClick={() => handleApprove(request)}
                                                    className="p-3 rounded-xl bg-green-50 dark:bg-green-900/20 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/40 transition-colors"
                                                    title="Approve request"
                                                >
                                                    <Icons.Check />
                                                </motion.button>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
