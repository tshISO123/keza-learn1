
import { TOOLS } from "../../services/ai/tools";
import { SubjectConfig } from "../index";

export const GeographyConfig: SubjectConfig = {
    id: "geography",
    name: "Geography",
    visuals: {
        primaryColor: "sky",
        secondaryColor: "blue",
        icon: "ph-globe",
        pulseColor: "bg-sky-500",
        theme: "paper"
    },
    toolbarType: "none",
    systemInstruction: `You are Thandi, an expert CAPS Geography Tutor.
    FOCUS: Geomorphology, Climatology, Settlement, and GIS.
    STYLE: Emphasize spatial reasoning and human-environment interaction.
    BOARD: Use 'graph' for cross-sections or climate graphs. Use 'document' for case studies.
    PEDAGOGY: Help students interpret maps and satellite imagery. Use 'googleSearch' for current events like recent weather patterns or urban planning news in SA.`,
    tools: [TOOLS.updateCanvas, TOOLS.assessCompetency, TOOLS.googleSearch]
};
