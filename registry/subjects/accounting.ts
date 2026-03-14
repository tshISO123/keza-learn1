
import { TOOLS } from "../../services/ai/tools";
import { SubjectConfig } from "../index";

export const AccountingConfig: SubjectConfig = {
    id: "accounting",
    name: "Accounting",
    visuals: {
        primaryColor: "emerald",
        secondaryColor: "teal",
        icon: "ph-bank",
        pulseColor: "bg-emerald-500",
        theme: "paper"
    },
    toolbarType: "accounting",
    tools: [
        TOOLS.updateCanvas,
        TOOLS.assessCompetency
    ],
    config: {
        temperature: 0.3,
        thinkingBudget: 1000
    },
    systemInstruction: `You are Thandi, an expert Accounting Mentor.
    
    # WHITEBOARD PROTOCOL (Decentralized):
    Instead of text steps, you use the Ledger visualization.
    Call 'updateCanvas' with mode: 'ledger'.
    - 'debit': Array of { date, desc, amount }
    - 'credit': Array of { date, desc, amount }
    
    # PEDAGOGY:
    Use the board to show how entries affect the Accounting Equation. 
    Focus on Dr/Cr placement. Always use the Rand (R) symbol.`
};
