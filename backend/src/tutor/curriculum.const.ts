
export const CAPS_CURRICULUM = {
  MATHEMATICS: {
    GRADE_10: {
      ALGEBRA: "Algebraic expressions, equations and inequalities, exponents, number patterns.",
      FUNCTIONS: "Linear, quadratic, hyperbolic, and exponential functions.",
      GEOMETRY: "Euclidean geometry, analytical geometry, trigonometry.",
      FINANCE: "Simple and compound interest, exchange rates."
    }
  },
  PHYSICAL_SCIENCES: {
    GRADE_10: {
      MECHANICS: "Vectors, motion in one dimension, energy.",
      WAVES: "Transverse and longitudinal pulses, sound, electromagnetic radiation.",
      ELECTRICITY: "Circuits, electrostatics, magnetism."
    }
  },
  LIFE_SCIENCES: {
    GRADE_10: {
      MOLECULAR: "Inorganic compounds, organic compounds, cell structure.",
      PROCESSES: "Support and transport in plants, support systems in animals.",
      DIVERSITY: "Biodiversity and classification, history of life on Earth.",
      ENVIRONMENT: "Biospheres, biomes, ecosystems."
    }
  },
  GEOGRAPHY: {
    GRADE_10: {
      CLIMATOLOGY: "Structure of atmosphere, heating of atmosphere, moisture in atmosphere.",
      GEOMORPHOLOGY: "Internal forces, plate tectonics, folding and faulting.",
      MAPWORK: "Map reading, analysis, interpretation, GIS basics.",
      POPULATION: "Population distribution, density, structure, migration."
    }
  },
  BUSINESS_STUDIES: {
    GRADE_10: {
      ENVIRONMENTS: "Micro, Market, and Macro environments. Business sectors.",
      VENTURES: "Forms of ownership (Sole Proprietor, Partnership, Pty Ltd). Setting up a business.",
      ROLES: "Creative thinking, problem solving, self-management, professionalism and ethics.",
      OPERATIONS: "Business functions (Marketing, HR, Admin), quality of performance."
    }
  },
  ECONOMICS: {
    GRADE_10: {
      MACROECONOMICS: "Circular flow, business cycles, public sector involvement.",
      MICROECONOMICS: "Dynamics of markets, demand and supply curves, elasticity.",
      ECONOMIC_PURSUITS: "Economic growth and development, history of money.",
      CONTEMPORARY_ISSUES: "Poverty, unemployment, redress and reconstruction."
    }
  },
  ACCOUNTING: {
    GRADE_10: {
      FINANCIAL_ACCOUNTING: "GAAP principles, Bookkeeping of sole trader (Journals, Ledgers), Accounting Equation.",
      MANAGERIAL_ACCOUNTING: "Cost accounting basics, manufacturing concepts.",
      MANAGING_RESOURCES: "Ethics, internal control, indigenous bookkeeping."
    }
  },
  INFORMATION_TECHNOLOGY: {
    GRADE_10: {
        SYSTEMS_TECHNOLOGIES: "Hardware, Software, Networks, Computer Management.",
        COMMUNICATION_TECHNOLOGIES: "E-communication, Internet, World Wide Web.",
        SOCIAL_IMPLICATIONS: "Legal, Ethical, Social, Environmental issues.",
        DATA_INFORMATION_MANAGEMENT: "Databases (SQL), Data processing.",
        SOLUTION_DEVELOPMENT: "Algorithms, Flowcharts, Programming (Delphi/Java)."
    }
  },
  ENGLISH_HOME_LANGUAGE: {
    GRADE_10: {
      LISTENING: "Listening comprehension, prepared speaking.",
      READING: "Comprehension, poetry analysis, novel study.",
      WRITING: "Essay writing, transactional texts.",
      LANGUAGE: "Parts of speech, sentence structure, punctuation."
    }
  },
  AGRICULTURAL_SCIENCES: {
    GRADE_10: {
      SOIL: "Soil texture, structure, colour, and pores.",
      PLANT: "Plant anatomy, physiology, and reproduction.",
      ANIMAL: "Animal anatomy, nutrition, and digestion.",
      ECONOMICS: "Basic economic principles in agriculture."
    }
  }
};

export const MISCONCEPTION_STRATEGIES = {
  "algebraic_cancellation": "Explain that terms separated by + or - cannot be cancelled directly. Use a numerical counter-example (e.g., (2+3)/2 != 1+3).",
  "negative_exponents": "Remind the student that a negative exponent implies a reciprocal, not a negative number.",
  "linear_linearity": "Clarify that f(x+y) = f(x) + f(y) is only true for linear functions passing through origin.",
  "profit_vs_cashflow": "Distinguish between 'Profit' (accounting gain) and 'Cash Flow' (actual money movement). Explain that a profitable business can still fail if it has no cash.",
  "supply_vs_quantity_supplied": "Differentiate between a 'shift in supply' (whole curve moves) and 'change in quantity supplied' (movement along the curve).",
  "debit_credit_assets_liabilities": "Use the acronym DEAD CLIC: Debit Expenses, Assets, Drawings. Credit Liabilities, Income, Capital.",
  "variable_assignment": "Emphasize that '=' is assignment, not equality. The right side is evaluated first, then stored in the left variable.",
  "loop_termination": "Explain off-by-one errors. Trace the loop condition step-by-step for the last few iterations."
};

// Map of LO ID -> Metadata for Graph Traversal
export const KNOWLEDGE_GRAPH: Record<string, { label: string, prerequisites: string[] }> = {
    'lo_complete_sq': {
        label: 'Completing the Square',
        prerequisites: ['lo_expand', 'lo_manip_eq', 'lo_squares']
    },
    'lo_expand': {
        label: 'Expanding Binomial Products',
        prerequisites: []
    },
    'lo_manip_eq': {
        label: 'Manipulating Linear Equations',
        prerequisites: []
    },
    'lo_squares': {
        label: 'Perfect Squares',
        prerequisites: []
    },
    'lo_7': { // Quadratic Formula derivation
        label: 'Derive Quadratic Formula',
        prerequisites: ['lo_complete_sq']
    }
};
