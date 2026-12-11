/**
 * Demo mode loads the bundled mock data and allows the mock-user shortcuts on
 * the sign-in screen. It needs VITE_DEMO_MODE=true AND a non-production build,
 * so a production bundle can never contain a working login bypass.
 */
export const DEMO_MODE: boolean =
    import.meta.env.VITE_DEMO_MODE === 'true' && !import.meta.env.PROD;
