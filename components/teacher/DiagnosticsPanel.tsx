
import React, { useState } from 'react';
import { Icons } from '../common/Icons';
import { Card, Button, Typography, Badge } from '../common/DesignSystem';
import { ConcurrencyStressTester } from '../../core/concurrency/StressTester';
import { logger } from '../../services/logger';
import { motion } from 'framer-motion';

export const DiagnosticsPanel = () => {
    const [isTesting, setIsTesting] = useState(false);
    const [testResults, setTestResults] = useState<any>(null);
    const logs = logger.getRecentLogs();

    const runStressTest = async () => {
        setIsTesting(true);
        const results = await ConcurrencyStressTester.testTaskRunner(10);
        setTestResults(results);
        setIsTesting(false);
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center justify-between px-2">
                <div>
                    <Typography.H2>System Health</Typography.H2>
                    <Typography.Body className="text-gray-500">Diagnostics and concurrency monitoring for Keza Intelligence.</Typography.Body>
                </div>
                <div className="flex gap-3">
                    <Button variant="outline" size="sm" onClick={() => window.location.reload()} icon={<Icons.Lightning />}>Hard Reset</Button>
                    <Button variant="primary" size="sm" onClick={runStressTest} isLoading={isTesting} icon={<Icons.Terminal />}>Run Stress Test</Button>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                {/* Latency & Concurrency Stats */}
                <Card className="p-6 xl:col-span-2 space-y-6">
                    <div className="flex items-center justify-between">
                        <h3 className="font-black text-xs uppercase tracking-widest text-gray-400">Concurrency Performance</h3>
                        {testResults && <Badge color="success">Test Passed</Badge>}
                    </div>

                    {testResults ? (
                        <div className="space-y-6">
                            <div className="grid grid-cols-3 gap-4">
                                <div className="bg-gray-50 dark:bg-white/5 p-4 rounded-2xl">
                                    <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Total Tasks</p>
                                    <p className="text-2xl font-black text-indigo-600">{testResults.successCount}</p>
                                </div>
                                <div className="bg-gray-50 dark:bg-white/5 p-4 rounded-2xl">
                                    <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Duration</p>
                                    <p className="text-2xl font-black text-indigo-600">{testResults.totalDuration.toFixed(0)}ms</p>
                                </div>
                                <div className="bg-gray-50 dark:bg-white/5 p-4 rounded-2xl">
                                    <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Avg Latency</p>
                                    <p className="text-2xl font-black text-indigo-600">{(testResults.totalDuration / testResults.successCount).toFixed(1)}ms</p>
                                </div>
                            </div>
                            
                            <div className="h-40 bg-black rounded-2xl p-4 overflow-y-auto font-mono text-[10px] text-green-400 custom-scrollbar">
                                {testResults.logs.map((l: any, i: number) => (
                                    <div key={i} className="mb-1">
                                        <span className="opacity-40">[{l.start.toFixed(0)}]</span> Task #{l.id} completed in {(l.end - l.start).toFixed(0)}ms
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="h-60 flex flex-col items-center justify-center text-gray-300 border-2 border-dashed border-gray-100 rounded-3xl">
                            <Icons.ChartBar className="text-4xl mb-2" />
                            <p className="text-sm font-bold">No test data available.</p>
                            <p className="text-xs">Run a stress test to measure parallel I/O throughput.</p>
                        </div>
                    )}
                </Card>

                {/* Resilience Logs */}
                <Card className="p-6 space-y-6 flex flex-col max-h-[400px]">
                    <div className="flex items-center justify-between">
                        <h3 className="font-black text-xs uppercase tracking-widest text-gray-400">Security & Error Log</h3>
                        <span className="text-[10px] font-black text-red-500 animate-pulse">LIVE</span>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                        {logs.length === 0 ? (
                            <p className="text-center py-10 text-gray-400 text-xs italic">No system exceptions recorded.</p>
                        ) : logs.map((log, i) => (
                            <div key={i} className="p-3 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-xl space-y-1">
                                <div className="flex justify-between items-center">
                                    <span className="text-[9px] font-black text-red-600 dark:text-red-400 uppercase">{log.error_type}</span>
                                    <span className="text-[8px] text-gray-400">{new Date(log.timestamp).toLocaleTimeString()}</span>
                                </div>
                                <p className="text-[10px] font-bold text-gray-800 dark:text-gray-200 line-clamp-2">{log.context}</p>
                                <p className="text-[8px] text-gray-500 uppercase tracking-widest">Action: {log.user_action}</p>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </div>
    );
};
