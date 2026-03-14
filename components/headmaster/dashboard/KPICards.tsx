
import React, { useEffect, useState } from 'react';
import { Icons } from '../../common/Icons';
import { api } from '../../../services/api';

interface KPICardsProps {
    activeTeachersCount: number;
    totalStudents: number;
    atRiskCount: number;
    pendingTeachersCount: number;
}

export const KPICards = ({ activeTeachersCount, totalStudents, atRiskCount, pendingTeachersCount }: KPICardsProps) => {
  const [billingStats, setBillingStats] = useState<any>(null);

  useEffect(() => {
      api.billing.getStats().then(setBillingStats).catch(() => {});
  }, []);

  const creditPercent = billingStats ? billingStats.percent : 0;
  const creditsRemaining = billingStats ? billingStats.remaining : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6 animate-enter">
        <div className="bg-white dark:bg-keza-dark-surface p-5 rounded-3xl border border-gray-100 dark:border-white/5 shadow-soft flex flex-col justify-between h-32 relative overflow-hidden group">
            <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:scale-110 transition-transform"><Icons.ChalkboardTeacher className="dark:text-white" /></div>
            <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Teaching Staff</p>
                <h3 className="text-3xl font-extrabold text-gray-900 dark:text-white mt-1">{activeTeachersCount}</h3>
            </div>
            <div className="text-xs font-bold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 w-fit px-2 py-1 rounded flex items-center gap-1">
                <Icons.CheckCircle /> Active
            </div>
        </div>

        <div className="bg-white dark:bg-keza-dark-surface p-5 rounded-3xl border border-gray-100 dark:border-white/5 shadow-soft flex flex-col justify-between h-32 relative overflow-hidden group">
            <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:scale-110 transition-transform"><Icons.Student className="dark:text-white" /></div>
            <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Enrollment</p>
                <h3 className="text-3xl font-extrabold text-gray-900 dark:text-white mt-1">{totalStudents}</h3>
            </div>
            <div className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 w-fit px-2 py-1 rounded flex items-center gap-1">
                <Icons.ChartBar /> +12% YoY
            </div>
        </div>

        <div className="bg-white dark:bg-keza-dark-surface p-5 rounded-3xl border border-gray-100 dark:border-white/5 shadow-soft flex flex-col justify-between h-32 relative overflow-hidden group">
            <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:scale-110 transition-transform"><Icons.Warning className="dark:text-white" /></div>
            <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Students At Risk</p>
                <h3 className="text-3xl font-extrabold text-gray-900 dark:text-white mt-1">{atRiskCount}</h3>
            </div>
            <div className={`text-xs font-bold w-fit px-2 py-1 rounded flex items-center gap-1 ${atRiskCount > 0 ? 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/20' : 'text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-900/20'}`}>
                {atRiskCount > 0 ? <><Icons.Warning className="text-red-500" /> Needs Action</> : <><Icons.CheckCircle /> All Clear</>}
            </div>
        </div>

        <div className="bg-white dark:bg-keza-dark-surface p-5 rounded-3xl border border-gray-100 dark:border-white/5 shadow-soft flex flex-col justify-between h-32 relative overflow-hidden group">
            <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:scale-110 transition-transform"><Icons.UserGear className="dark:text-white" /></div>
            <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Pending Approvals</p>
                <h3 className="text-3xl font-extrabold text-gray-900 dark:text-white mt-1">{pendingTeachersCount}</h3>
            </div>
            <div className={`text-xs font-bold w-fit px-2 py-1 rounded flex items-center gap-1 ${pendingTeachersCount > 0 ? 'text-orange-600 bg-orange-50 dark:text-orange-400 dark:bg-orange-900/20' : 'text-gray-400 bg-gray-100 dark:bg-gray-800'}`}>
                    {pendingTeachersCount > 0 ? 'Review Required' : 'Up to date'}
            </div>
        </div>

        {/* AI Credits Card */}
        <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-5 rounded-3xl shadow-lg border border-white/10 flex flex-col justify-between h-32 relative overflow-hidden group">
            <div className="absolute -right-4 -bottom-4 p-4 opacity-20 group-hover:rotate-12 transition-transform duration-500 text-white"><Icons.Lightning className="text-7xl" /></div>
            <div>
                <p className="text-[10px] font-black text-indigo-200 uppercase tracking-widest">AI Credits</p>
                <h3 className="text-2xl font-extrabold text-white mt-1">
                    {billingStats ? (creditsRemaining / 1000000).toFixed(1) + 'M' : '...'}
                </h3>
            </div>
            <div className="w-full bg-black/20 h-1.5 rounded-full overflow-hidden mt-2">
                <div 
                    className={`h-full ${creditPercent > 90 ? 'bg-red-400' : 'bg-green-400'}`} 
                    style={{ width: `${Math.min(100, creditPercent)}%` }}
                ></div>
            </div>
            <p className="text-[9px] text-indigo-100 font-bold mt-1 text-right">
                {billingStats ? `${creditPercent.toFixed(1)}% Used` : 'Calculating...'}
            </p>
        </div>
    </div>
  );
};
