let _TutorSessionAgentCtor: any = null;

export async function getTutorSessionAgentCtor() {
    if (_TutorSessionAgentCtor) return _TutorSessionAgentCtor;
    try {
        const mod = await import('../backend/src/tutor/agents/tutor-session.agent');
        _TutorSessionAgentCtor = mod.TutorSessionAgent;
        return _TutorSessionAgentCtor;
    } catch (e) {
        console.warn('[getTutorSessionAgent] dynamic import failed', e);
        throw e;
    }
}

export function resetTutorSessionAgentCache() {
    _TutorSessionAgentCtor = null;
}
