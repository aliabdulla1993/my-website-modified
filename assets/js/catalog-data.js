/*=============================================================================
  CONTENT REGISTRY — PROJECTS, TOOLS, TESTS & BLOGS
  ---------------------------------------------------------------------------
  1) ADD A PYTHON SCRIPT:
     Drop your .py file in `scripts/` (e.g. `scripts/my_check.py`) and add
     one object to `SITE_DATA.projects`. The homepage showcase and Tools
     directory both use that entry. See HOW-TO-UPDATE.md for the fields.

  2) ADD AN INTERACTIVE TEST / CALCULATOR:
     Add an object to `SITE_DATA.customTests` with `inputs` and `run(values)`.
     The site automatically builds the interactive form and live outputs!

  3) ADD A BLOG POST:
     Add one object to `SITE_DATA.blogs` with `title`, `category`, `date`,
     `readTime`, `summary`, and a `sections` array with the full article text.
=============================================================================*/
window.SITE_DATA = {
   projects: [
      {
         id: "dynamo-parameter-audit",
         title: "Revit Structural Parameter Audit",
         category: "BIM automation",
         summary: "Find missing parameters in structural model elements with a small, adaptable Python starter.",
         description: "A starter function for checking an existing collection of Revit elements for missing Mark and Comments values. It is intended to be adapted to a Dynamo or pyRevit workflow and reviewed against the model's parameter conventions.",
         problem: "Missing or inconsistent model parameters can make schedules and coordination harder to review.",
         approach: "Pass a collection of elements to a Python function that identifies empty values for the requested parameter names.",
         limitations: [
            "The starter does not collect elements automatically and needs a Revit Python environment.",
            "Review parameter conventions and results against the actual model before use."
         ],
         visual: {
            type: "bim-audit",
            elements: [
               { name: "Beam B-01", parameters: [{ name: "Mark", value: "" }, { name: "Comments", value: "Coordination" }] },
               { name: "Column C-02", parameters: [{ name: "Mark", value: "C-02" }, { name: "Comments", value: "" }] },
               { name: "Beam B-03", parameters: [{ name: "Mark", value: "B-03" }, { name: "Comments", value: "Reviewed" }] }
            ]
         },
         technologies: ["Python", "Revit API", "Dynamo / pyRevit"],
         workflow: [
            { label: "Model elements", detail: "Provide a collection" },
            { label: "Parameters", detail: "Read requested values" },
            { label: "Python audit", detail: "Identify missing values" },
            { label: "Review list", detail: "Inspect flagged elements" }
         ],
         thumbnail: "",
         screenshots: [],
         animatedPreviewUrl: "",
         videoUrl: "",
         githubUrl: "",
         downloadUrl: "scripts/revit_parameter_audit.py",
         status: "Starter script",
         requirements: ["A Revit Python environment and a collection of elements to audit."],
         documentation: "Pass elements to audit_missing_parameters; provide parameter names if the defaults are not appropriate. The script does not collect elements automatically.",
         date: "",
         featured: true
      },
      {
         id: "python-schedule-export",
         title: "Structural Concrete Volume Summary",
         category: "Data & schedules",
         summary: "Group concrete volumes by grade from a structural schedule exported as CSV.",
         description: "A Python example that reads a CSV schedule and sums volume by concrete grade. The standalone example uses sample rows; real schedules should be checked for missing or invalid values before use.",
         problem: "Concrete schedules can contain many rows, making grade-by-grade quantity review time-consuming.",
         approach: "Read a CSV schedule and group its volume values by concrete grade for review.",
         limitations: [
            "Missing volumes are treated as zero by the starter; invalid numeric values can raise an error.",
            "Check units, completeness and source data before relying on any summary."
         ],
         visual: {
            type: "quantity-summary",
            rows: [
               { grade: "C32/40", volume: 48.5 },
               { grade: "C40/50", volume: 112 },
               { grade: "C32/40", volume: 19.25 }
            ],
            summary: [
               { grade: "C32/40", volume: 67.75 },
               { grade: "C40/50", volume: 112 }
            ]
         },
         technologies: ["Python", "CSV", "BIM"],
         workflow: [
            { label: "CSV schedule", detail: "Provide exported data" },
            { label: "Read columns", detail: "Grade and volume" },
            { label: "Group by grade", detail: "Sum with Python" },
            { label: "Review totals", detail: "Check source data" }
         ],
         thumbnail: "",
         screenshots: [],
         animatedPreviewUrl: "",
         videoUrl: "",
         githubUrl: "",
         downloadUrl: "scripts/concrete_volume_summary.py",
         status: "Starter script",
         requirements: ["Python 3", "A CSV with Concrete_Grade and Volume_m3 columns."],
         documentation: "Call summarise_concrete_volume with the path to a CSV schedule. Running the file directly prints a small built-in example.",
         date: ""
      }
   ],

   tools: [
      {
         id: "beam-quick-check",
         public: false,
         title: "Simply Supported Beam Quick Check",
         category: "Structural Calculators",
         status: "Interactive Demo",
         stack: ["Eurocodes", "Mechanics", "Vanilla JS"],
         summary: "Preliminary reactions, maximum shear Vmax, bending moment Mmax, and deflection ratio estimator for a uniformly loaded simply supported span with an optional midspan point load.",
         demoTarget: "demo-beam-calc",
         snippetTitle: "Core Equations (Illustrative Mechanics)",
         snippet:
`// Simply supported span L (m), UDL w (kN/m), midspan point load P (kN)
R_A = R_B = (w * L) / 2 + P / 2
V_max = R_A
M_max = (w * L * L) / 8 + (P * L) / 4
delta_max = (5 * w * L^4) / (384 * E * I) + (P * L^3) / (48 * E * I)`
      },
      {
         id: "rc-bar-spacing",
         public: false,
         title: "RC Reinforcement Area & Spacing Helper",
         category: "Structural Calculators",
         status: "Interactive Demo",
         stack: ["RC Design", "Eurocodes", "Detailing"],
         summary: "Calculate steel area As (mm²/m) across bar diameters (10–32 mm) and centre-to-centre spacings, with quick nearest-equivalent bar spacing comparison.",
         demoTarget: "demo-rebar-calc",
         snippetTitle: "Bar Area Formula",
         snippet:
`// Area per metre width for bar diameter d (mm) at spacing s (mm)
As_per_bar = Math.PI * (d / 2) ** 2
As_per_m   = As_per_bar * (1000 / s)`
      },
      {
         id: "pad-footing-test",
         public: false,
         title: "Concentric Pad Footing Bearing Check",
         category: "Structural Calculators",
         status: "Interactive Test",
         stack: ["Foundations", "Eurocodes", "Quick Test"],
         summary: "Declarative quick test checking gross pad footing contact pressure under concentric axial load + self-weight against an assumed allowable bearing capacity.",
         demoTarget: "custom-tests-section"
      },
      {
         id: "ai-spec-checklist",
         title: "Technical Specification & CDM Review Checklist",
         category: "AI Workflows",
         status: "Planned",
         stack: ["AI", "CDM 2015", "Technical Review"],
         summary: "Structured prompt and verification checklist template for cross-checking basis-of-design assumptions, temporary works interfaces, and Eurocode parameter tables.",
         snippetTitle: "Review Structured Schema",
         snippet:
`{
  "discipline": "Structural Engineering",
  "checks": ["Load combinations", "Exposure classes", "Temporary works interface", "CDM 2015 residual risks"],
  "sign_off_note": "Human chartered engineer verification required."
}`
      }
   ],

   /* Declarative Tests: add an object here and tools.html auto-builds the UI! */
   customTests: [
      {
         id: "pad-bearing-test",
         title: "Concentric Pad Footing Bearing Pressure Test",
         badge: "Interactive Check",
         description: "Illustrative check for gross bearing pressure q = (N + W_pad) / (B × L).",
         inputs: [
            { id: "N", label: "Column Axial Load N (kN)", default: 450, min: 10, max: 10000, step: 10 },
            { id: "B", label: "Pad Width B (m)", default: 2.0, min: 0.5, max: 10, step: 0.1 },
            { id: "L", label: "Pad Length L (m)", default: 2.0, min: 0.5, max: 10, step: 0.1 },
            { id: "h", label: "Pad Thickness h (m)", default: 0.5, min: 0.2, max: 2.5, step: 0.05 },
            { id: "qAllow", label: "Assumed Bearing Capacity (kPa)", default: 150, min: 30, max: 1000, step: 10 }
         ],
         run: (v) => {
            const area = v.B * v.L;
            const selfWeight = area * v.h * 25; // kN (25 kN/m3 RC)
            const totalLoad = v.N + selfWeight;
            const pressure = totalLoad / area;
            const utilisation = (pressure / v.qAllow) * 100;
            return [
               { label: "Plan Area", value: `${area.toFixed(2)} m²` },
               { label: "Pad Self-Weight", value: `${selfWeight.toFixed(1)} kN` },
               { label: "Gross Pressure q", value: `${pressure.toFixed(1)} kPa` },
               { label: "Utilisation", value: `${utilisation.toFixed(0)}% (${utilisation <= 100 ? "OK" : "Exceeds"})` }
            ];
         }
      },
      {
         id: "concrete-carbon-test",
         title: "Concrete Volume & Embodied Carbon Estimator",
         badge: "Interactive Check",
         description: "Quick conceptual comparison of structural element volume and indicative embodied carbon (A1–A3) across concrete mix replacement assumptions.",
         inputs: [
            { id: "vol", label: "Concrete Volume (m³)", default: 45, min: 1, max: 5000, step: 1 },
            { id: "factor", label: "Mix Carbon Factor (kgCO₂e/m³)", default: 265, min: 120, max: 450, step: 5 }
         ],
         run: (v) => {
            const totalKg = v.vol * v.factor;
            const tonnes = totalKg / 1000;
            return [
               { label: "Total Volume", value: `${v.vol.toFixed(1)} m³` },
               { label: "Indicative CO₂e", value: `${tonnes.toFixed(2)} tCO₂e` }
            ];
         }
      }
   ],

   visualisations: [
      {
         id: "beam-diagram-lab",
         title: "Beam Shear, Moment & Deflection Lab",
         category: "Structural Mechanics",
         status: "Interactive Lab",
         method: "HTML5 Canvas + Analytical Mechanics",
         summary: "Explore how support boundary conditions (Simply Supported vs Cantilever), span length, UDL, and movable point load position shape SFD, BMD, and deflected profiles.",
         labTarget: "vis-beam-lab",
         note: "Illustrative educational diagram using linear elastic beam theory."
      },
      {
         id: "retaining-earth-pressure",
         title: "Retaining Wall & Conceptual Earth Pressure Section",
         category: "Terrain & Civil",
         status: "Interactive Lab",
         method: "Dynamic SVG Cross-Section",
         summary: "Adjust retained height, surcharge, and groundwater level to observe conceptual Rankine active pressure distribution and hydrostatic thrust proportions.",
         labTarget: "vis-retaining-lab",
         note: "Conceptual geotechnical visualisation only — not for retaining wall design sign-off."
      },
      {
         id: "bim-clash-matrix",
         title: "Multidisciplinary BIM Coordination Matrix",
         category: "BIM & Geometry",
         status: "Starter Slot",
         method: "Interactive Matrix / Chart Slot",
         summary: "Reserved visualisation slot for tracking structural vs MEP/process pipework clash density across water and civil treatment assets.",
         note: "Ready to connect JSON coordination summary exports."
      },
      {
         id: "embodied-carbon-mix",
         title: "Low-Carbon Concrete Mix & Section Comparison",
         category: "AI & Data",
         status: "Starter Slot",
         method: "SVG Bar & Pareto Visualiser",
         summary: "Reserved lab slot comparing embodied carbon intensity across CEM I, GGBS replacement mixes, and section depth optimisation.",
         note: "Educational comparison slot aligned with Low-Carbon Design workflows."
      }
   ],

   courses: [
      {
         id: "ec2-rc-workflows",
         title: "Practical Eurocode 2 RC Workflows for Infrastructure",
         track: "Eurocodes & Design Workflows",
         level: "Intermediate",
         summary: "From basis of design and exposure classes to flexural design, shear, crack-width control, and buildable reinforcement detailing for civil and water structures.",
         videoUrl: "",
         modules: [
            "01 · Basis of Design, Load Combinations & Exposure Classes",
            "02 · Flexural Sizing & Redistribution in Slabs and Walls",
            "03 · Shear, Punching Shear & Bearing Checks",
            "04 · Serviceability: Crack Control & Liquid-Retaining Considerations",
            "05 · Detailing Clarity: Bridging Calculations to CADS RC / Revit"
         ]
      },
      {
         id: "temp-works-constructability",
         title: "Foundations, Retaining Structures & Temporary Works",
         track: "Structural Engineering",
         level: "Intermediate",
         summary: "Connecting permanent structural design with excavation support, propping sequences, CDM 2015 risk reduction, and practical site constructability.",
         videoUrl: "",
         modules: [
            "01 · Ground Investigation Inputs & Bearing Interfaces",
            "02 · Retaining Wall Stability & Water Pressure Effects",
            "03 · Temporary Works Briefs, Propping & Construction Sequencing",
            "04 · Design Review & CDM 2015 Residual Risk Communication"
         ]
      },
      {
         id: "dynamo-python-revit",
         title: "Python & Dynamo Automation for Structural BIM",
         track: "Python, Dynamo & AI Automation",
         level: "Beginner to Intermediate",
         summary: "Hands-on engineering automation covering repeatable Dynamo graphs, Python nodes with the Revit API, parameter QA checks, and clean schedule exports.",
         videoUrl: "",
         modules: [
            "01 · Structuring Maintainable Dynamo Graphs for Teams",
            "02 · Python Nodes & Revit Element Collectors",
            "03 · Automated Model Auditing & Naming QA",
            "04 · Packaging Scripts & Documentation for Delivery Teams"
         ]
      },
      {
         id: "applied-ai-engineers",
         title: "Applied AI & Python Utilities for Civil & Structural Engineers",
         track: "Python, Dynamo & AI Automation",
         level: "All Levels",
         summary: "Bridging postgraduate Computer Science with AI into transparent, verifiable engineering workflows—covering structured extraction, data checks, and guardrails.",
         videoUrl: "",
         modules: [
            "01 · Where Deterministic Scripts Beat Probabilistic AI (and Vice Versa)",
            "02 · Parsing Engineering Schedules & Technical Notes with Python",
            "03 · Retrieval & Citation Workflows for Standards & Specs",
            "04 · Verification, Ethics & Chartership Responsibility"
         ]
      }
   ],

   /* Blogs & Technical Notes: add a new object here to publish a new post on blogs.html */
   blogs: [
      {
         id: "deterministic-python-vs-ai",
         title: "Where Deterministic Python Scripts Beat Probabilistic AI in Structural Design",
         category: "AI & Python",
         date: "2026-12-14",
         readTime: "4 min read",
         tags: ["Python", "AI", "Technical Review"],
         summary: "Why repeatable engineering checks, quantity schedules, and BIM QA belong in deterministic code, while AI adds value in structuring notes and accelerating documentation review.",
         sections: [
            {
               heading: "1. Keep Calculations Deterministic",
               body: "Eurocode and British Standard checks require transparent, repeatable arithmetic and traceable assumptions. Whenever a calculation or BIM parameter audit can be expressed cleanly in Python or Dynamo, deterministic scripts should own the numbers."
            },
            {
               heading: "2. Where Applied AI Fits Best",
               body: "Unstructured tasks—such as comparing technical query logs, organising basis-of-design checklists, or drafting starter test scripts—benefit from language models paired with strict chartered-engineer verification."
            }
         ]
      },
      {
         id: "buildable-rc-water-structures",
         title: "Bridging Eurocode 2 Calculations and Buildable RC Detailing in Water Infrastructure",
         category: "Structural Engineering",
         date: "2026-12-14",
         readTime: "5 min read",
         tags: ["RC Design", "Eurocodes", "CADS RC / PowerRebar"],
         summary: "Practical notes from designing water-retaining tanks and treatment structures—aligning crack-width control, bar congestion, and construction joints early in the BIM model.",
         sections: [
            {
               heading: "1. Think About Bar Congestion Before Issuing Calculations",
               body: "Wall-to-base junctions and pipework penetrations in treatment works often fail constructability if theoretical reinforcement ratios ignore lap zones, waterbars, and poker-vibrator access."
            },
            {
               heading: "2. Coordinate Temporary Works Interfaces Early",
               body: "Excavation propping, crane hardstandings, and phased pours directly influence permanent starter bars and construction joint placement."
            }
         ]
      },
      {
         id: "dynamo-qa-workflows",
         title: "Small Dynamo & Python Habits That Save Hours in Multidisciplinary BIM Coordination",
         category: "BIM & Automation",
         date: "2026-12-14",
         readTime: "3 min read",
         tags: ["Dynamo", "Revit", "BIM Coordination"],
         summary: "How lightweight parameter audits and consistent schedule exports prevent late-stage drawing revisions across large infrastructure programmes.",
         sections: [
            {
               heading: "1. Audit Parameters Continuously",
               body: "Running a 30-line Python audit node before model issue catches blank structural marks, mismatched concrete grades, and missing level references before clashes reach construction."
            }
         ]
      }
   ]
};
