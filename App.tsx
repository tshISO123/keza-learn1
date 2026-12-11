
import React, { Suspense, useEffect } from 'react';
import { useAuthStore, useUiStore, useContentStore, useStudentStore } from './services/store';
import { UserRole } from './types';
import { AuthScreen } from './components/AuthScreen';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { ToastContainer } from './components/common/ToastContainer';
import { OnboardingFlow } from './components/common/OnboardingFlow';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AppRouter } from './components/AppRouter';
import { safeLazy, Loading } from './components/common/lazy';
import { MOCK_COURSES, MOCK_USERS, MOCK_STUDENTS } from './data/mockData';
import { DEMO_MODE } from './core/config';

const ModulePlayer = safeLazy(() => import('./components/student/ModulePlayer').then(module => ({ default: module.ModulePlayer })), "Content Player");

const App = () => {
  const { currentUser, setUsers, refreshProfile } = useAuthStore();
  const { setCourses } = useContentStore();
  const { setStudents } = useStudentStore();
  const { activePreview, setPreview, liteMode, navigateTo } = useUiStore();

  // --- DATA SEEDER ---
  // Forces the application to use the latest Mock Data from file, 
  // overriding potentially stale local storage for the demo.
  useEffect(() => {
    const seedData = () => {
                // Mock data is loaded only in demo mode (never in a production build).
                if (!DEMO_MODE) return;

                console.log("[App] Seeding Mock Data for Demo...");
                setUsers(MOCK_USERS);
                setCourses(MOCK_COURSES);
                setStudents(MOCK_STUDENTS);
    };
    seedData();
  }, []); // Run once on mount

  // Re-validate a persisted session against the backend (role, approval, expiry).
  useEffect(() => { refreshProfile(); }, []);

  if (!currentUser) {
      return (
        <React.Fragment>
            <ToastContainer />
            <AuthScreen />
        </React.Fragment>
      );
  }

  // --- IMMERSIVE LAYER (High Priority) ---
  // If we are in preview mode, bypass the entire shell
  if (activePreview) {
      return (
        <MotionConfig transition={liteMode ? { duration: 0 } : undefined}>
            <Suspense fallback={<Loading />}>
                <ToastContainer />
                <ErrorBoundary onReset={() => setPreview(null)}>
                    <ModulePlayer 
                        module={activePreview.module} 
                        course={activePreview.course} 
                        onBack={() => setPreview(null)} 
                    />
                </ErrorBoundary>
            </Suspense>
        </MotionConfig>
      );
  }

  return (
      <React.Fragment>
          {/* PHASE 2: Global Animation Control for Performance */}
          <MotionConfig transition={liteMode ? { duration: 0 } : undefined}>
              <ToastContainer />
              <Suspense fallback={<Loading />}>
                  {/* Global Error Boundary to catch Route-Level crashes */}
                  <ErrorBoundary onReset={() => navigateTo('dashboard')}>
                      <AppRouter />
                  </ErrorBoundary>
                  
                  <OfflineIndicator />
                  <OnboardingFlow />
              </Suspense>
          </MotionConfig>
      </React.Fragment>
  );
};

export default App;
