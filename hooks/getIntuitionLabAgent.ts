let _IntuitionLabAgentCtor: any = null;

export async function getIntuitionLabAgentCtor() {
    if (_IntuitionLabAgentCtor) return _IntuitionLabAgentCtor;
    try {
        const mod = await import('../backend/src/tutor/agents/intuition-lab.agent');
        _IntuitionLabAgentCtor = mod.IntuitionLabAgent;
        return _IntuitionLabAgentCtor;
    } catch (e) {
        console.warn('[getIntuitionLabAgent] dynamic import failed', e);
        throw e;
    }
}

export function resetIntuitionLabAgentCache() {
    _IntuitionLabAgentCtor = null;
}
