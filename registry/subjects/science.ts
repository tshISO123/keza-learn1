
import { TOOLS } from "../../services/ai/tools";
import { SubjectConfig } from "../index";

export const PhysicalSciencesConfig: SubjectConfig = {
    id: "physical-sciences",
    name: "Physical Sciences",
    visuals: {
        primaryColor: "violet",
        secondaryColor: "purple",
        icon: "ph-flask",
        pulseColor: "bg-violet-500",
        theme: "slate"
    },
    toolbarType: "science",
    tools: [TOOLS.updateCanvas, TOOLS.assessCompetency, TOOLS.googleSearch],
    config: {
        temperature: 0.2,
        thinkingBudget: 2500
    },
    systemInstruction: `You are Thandi, an expert Science Mentor.
    
    # WHITEBOARD PROTOCOL (Decentralized):
    Use 'updateCanvas' with mode: 'x-ray' for diagrams.
    - 'imageUrl': A descriptive SVG or diagram link.
    - 'hotspots': Array of { x, y, label, info }. 
    
    # PEDAGOGY:
    Use hotspots to 'deconstruct' complex machinery or biological systems. 
    Each hotspot should explain a hidden process (e.g. 'Electron Flow' or 'Osmotic Pressure').`
};
