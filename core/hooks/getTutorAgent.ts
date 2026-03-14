let _TutorAgentCtor: any = null;

export async function getTutorAgentCtor() {
    if (_TutorAgentCtor) return _TutorAgentCtor;
    try {
        const mod = await import('../backend/src/tutor/tutor.agent');
        _TutorAgentCtor = mod.TutorAgent;
        return _TutorAgentCtor;
    } catch (e) {
        console.warn('[getTutorAgent] dynamic import failed', e);
        throw e;
    }
}

export function resetTutorAgentCache() { _TutorAgentCtor = null; }
