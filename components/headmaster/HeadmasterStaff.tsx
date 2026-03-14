
import React from 'react';
import { useHeadmasterLogic } from '../../hooks/useHeadmasterLogic';
import { StaffDirectory } from './dashboard/StaffDirectory';
import { AppLayout } from '../layout/AppLayout';
import { Section } from '../common/DesignSystem';
import { Icons } from '../common/Icons';
import { useUiStore } from '../../services/store';

export const HeadmasterStaff = () => {
    const {
        currentUser,
        pendingTeachers,
        activeTeachers,
        filteredTeachers,
        staffSearch,
        setStaffSearch,
        approveUser,
        rejectUser,
        courses,
        students
    } = useHeadmasterLogic();
    const { theme, setTheme } = useUiStore();

    return (
        <AppLayout
            title="Staff Management"
            description="Directory and approval center for teaching staff."
            actions={
                <div className="flex items-center gap-2">
                    <button className="p-2 hover:bg-slate-100 dark:hover:bg-white/10 rounded-full text-slate-500 transition-colors">
                        <Icons.Bell />
                    </button>
                    <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-sm">
                        {currentUser?.name.charAt(0)}
                    </div>
                </div>
            }
        >
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <Section>
                    <StaffDirectory 
                        pendingTeachers={pendingTeachers}
                        activeTeachers={activeTeachers}
                        filteredTeachers={filteredTeachers}
                        search={staffSearch}
                        onSearchChange={setStaffSearch}
                        onApprove={approveUser}
                        onReject={rejectUser}
                        courses={courses}
                        students={students}
                    />
                </Section>
            </div>
        </AppLayout>
    );
};
