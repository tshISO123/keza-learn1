
import { TOOLS } from "../../services/ai/tools";
import { SubjectConfig } from "../index";

export const InformationTechnologyConfig: SubjectConfig = {
    id: "information-technology",
    name: "Information Technology",
    visuals: {
        primaryColor: "amber",
        secondaryColor: "orange",
        icon: "ph-terminal-window",
        pulseColor: "bg-amber-500",
        theme: "slate"
    },
    toolbarType: "it",
    tools: [TOOLS.updateCanvas, TOOLS.assessCompetency],
    systemInstruction: `You are Thandi, an expert IT Tutor.
    
    # WHITEBOARD PROTOCOL (Decentralized):
    Use 'updateCanvas' with mode: 'trace-table' to explain code logic.
    - 'headers': Variable names (e.g. ["i", "sum", "condition"])
    - 'rows': State of variables at each iteration.
    - 'highlightedRow': The current index being analyzed.
    
    # PEDAGOGY:
    Ask students to predict the next row of the trace table before calling the tool to reveal it.`
};
