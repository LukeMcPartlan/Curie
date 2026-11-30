/**
 * Course catalog. Topic order = the order the assessment walks through,
 * from the general start of the course to the end. Edit freely; re-run the
 * seed to sync (topics are upserted by slug, order is updated).
 *
 * NOTE (Dec 2026): NYS is mid-transition in science. "Earth and Space Sciences"
 * and "Life Science: Biology" replace the legacy Earth Science and Living
 * Environment exams; the legacy courses are kept because most of the released
 * multiple-choice bank comes from them. Verify current exam status with NYSED.
 */

export interface CatalogCourse {
  slug: string;
  name: string;
  kind: "REGENTS" | "AP";
  subject: "MATH" | "SCIENCE";
  note?: string;
  topics: string[];
}

export const CATALOG: CatalogCourse[] = [
  // ---------------- NYS Regents: Math ----------------
  {
    slug: "regents-algebra-1", name: "Algebra I (Regents)", kind: "REGENTS", subject: "MATH",
    topics: [
      "Number Systems & Properties",
      "Polynomial Expressions & Operations",
      "Linear Equations & Inequalities in One Variable",
      "Literal Equations & Units",
      "Functions: Notation, Domain & Range",
      "Linear Functions, Slope & Rate of Change",
      "Systems of Equations & Inequalities",
      "Factoring Polynomials",
      "Quadratic Functions & Their Graphs",
      "Solving Quadratic Equations",
      "Exponential Functions, Growth & Decay",
      "Sequences",
      "Comparing & Transforming Functions",
      "Statistics: One-Variable Data",
      "Statistics: Two-Variable Data & Regression",
    ],
  },
  {
    slug: "regents-geometry", name: "Geometry (Regents)", kind: "REGENTS", subject: "MATH",
    topics: [
      "Tools of Geometry & Constructions",
      "Rigid Motions & Transformations",
      "Lines, Angles & Parallel Lines",
      "Triangle Congruence & Proof",
      "Triangle Properties & Special Segments",
      "Dilations & Similarity",
      "Similar Triangles & Proportions",
      "Right Triangle Trigonometry",
      "Coordinate Geometry",
      "Parallelograms & Quadrilaterals",
      "Circles: Arcs, Angles & Segments",
      "Circles in the Coordinate Plane",
      "Area, Volume & Density",
      "Cross Sections & Solids of Revolution",
    ],
  },
  {
    slug: "regents-algebra-2", name: "Algebra II (Regents)", kind: "REGENTS", subject: "MATH",
    topics: [
      "Polynomial Operations & Identities",
      "Polynomial Functions & the Remainder Theorem",
      "Rational Expressions & Equations",
      "Radicals & Rational Exponents",
      "Complex Numbers",
      "Quadratics & Nonlinear Systems",
      "Function Transformations & Inverses",
      "Exponential & Logarithmic Functions",
      "Sequences & Series",
      "Trigonometric Functions & the Unit Circle",
      "Trigonometric Graphs & Modeling",
      "Probability",
      "Normal Distribution",
      "Statistical Inference & Simulation",
    ],
  },

  // ---------------- NYS Regents: Science ----------------
  {
    slug: "regents-earth-space", name: "Earth and Space Sciences (Regents)", kind: "REGENTS", subject: "SCIENCE",
    topics: [
      "The Universe & Stars", "Solar System & Orbits", "Earth's History", "Earth's Interior & Plate Tectonics",
      "Earth Materials & the Rock Cycle", "Weathering, Erosion & Deposition", "Water & Earth's Surface",
      "Weather & the Atmosphere", "Climate & Climate Change", "Natural Resources & Human Impacts",
    ],
  },
  {
    slug: "regents-life-science-biology", name: "Life Science: Biology (Regents)", kind: "REGENTS", subject: "SCIENCE",
    topics: [
      "Cell Structure & Function", "Homeostasis & Feedback", "Matter & Energy in Organisms",
      "Ecosystem Interactions & Energy Flow", "Ecosystem Dynamics & Human Impact", "Inheritance & DNA",
      "Variation of Traits", "Natural Selection & Evolution", "Evidence of Common Ancestry",
    ],
  },
  {
    slug: "regents-chemistry", name: "Chemistry (Regents)", kind: "REGENTS", subject: "SCIENCE",
    topics: [
      "Matter & Energy", "Atomic Structure", "The Periodic Table", "Chemical Bonding",
      "Moles & Stoichiometry", "Physical Behavior of Matter & Gases", "Solutions",
      "Kinetics & Equilibrium", "Organic Chemistry", "Oxidation-Reduction", "Acids, Bases & Salts",
      "Nuclear Chemistry",
    ],
  },
  {
    slug: "regents-physics", name: "Physics (Regents)", kind: "REGENTS", subject: "SCIENCE",
    topics: [
      "Measurement & Vectors", "Kinematics", "Forces & Newton's Laws", "Circular Motion & Gravitation",
      "Momentum", "Work, Energy & Power", "Electrostatics", "Electric Current & Circuits",
      "Magnetism", "Waves", "Light & Optics", "Modern Physics",
    ],
  },
  {
    slug: "regents-living-environment", name: "Living Environment (Regents, legacy)", kind: "REGENTS", subject: "SCIENCE",
    note: "Legacy exam being replaced by Life Science: Biology.",
    topics: [
      "Scientific Inquiry", "Cells & Organelles", "Biochemistry & Enzymes", "Homeostasis & Immunity",
      "Genetics & DNA", "Reproduction & Development", "Evolution", "Ecology", "Human Impact on the Environment",
    ],
  },
  {
    slug: "regents-earth-science", name: "Earth Science (Regents, legacy)", kind: "REGENTS", subject: "SCIENCE",
    note: "Legacy exam being replaced by Earth and Space Sciences.",
    topics: [
      "Measurement & Mapping", "Earth's Dimensions & Coordinates", "Minerals & Rocks",
      "Weathering, Erosion & Deposition", "Plate Tectonics & Earthquakes", "Geologic History",
      "Meteorology", "Climate", "Earth, Moon & Sun", "Solar System & Universe",
    ],
  },

  // ---------------- AP: Math ----------------
  {
    slug: "ap-precalculus", name: "AP Precalculus", kind: "AP", subject: "MATH",
    topics: [
      "Polynomial Functions & Rates of Change", "Rational Functions", "Function Transformations & Modeling",
      "Exponential Functions", "Logarithmic Functions", "Trigonometric Functions", "Polar Functions",
    ],
  },
  {
    slug: "ap-calculus-ab", name: "AP Calculus AB", kind: "AP", subject: "MATH",
    topics: [
      "Limits & Continuity", "Differentiation: Definition & Basic Rules",
      "Composite, Implicit & Inverse Functions", "Contextual Applications of Differentiation",
      "Analytical Applications of Differentiation", "Integration & Accumulation of Change",
      "Differential Equations", "Applications of Integration",
    ],
  },
  {
    slug: "ap-calculus-bc", name: "AP Calculus BC", kind: "AP", subject: "MATH",
    topics: [
      "Limits & Continuity", "Differentiation: Definition & Basic Rules",
      "Composite, Implicit & Inverse Functions", "Contextual Applications of Differentiation",
      "Analytical Applications of Differentiation", "Integration & Accumulation of Change",
      "Differential Equations", "Applications of Integration",
      "Parametric, Polar & Vector-Valued Functions", "Infinite Sequences & Series",
    ],
  },
  {
    slug: "ap-statistics", name: "AP Statistics", kind: "AP", subject: "MATH",
    topics: [
      "Exploring One-Variable Data", "Exploring Two-Variable Data", "Collecting Data",
      "Probability & Random Variables", "Sampling Distributions", "Inference for Proportions",
      "Inference for Means", "Chi-Square Inference", "Inference for Slopes",
    ],
  },

  // ---------------- AP: Science ----------------
  {
    slug: "ap-biology", name: "AP Biology", kind: "AP", subject: "SCIENCE",
    topics: [
      "Chemistry of Life", "Cell Structure & Function", "Cellular Energetics",
      "Cell Communication & Cell Cycle", "Heredity", "Gene Expression & Regulation",
      "Natural Selection", "Ecology",
    ],
  },
  {
    slug: "ap-chemistry", name: "AP Chemistry", kind: "AP", subject: "SCIENCE",
    topics: [
      "Atomic Structure & Properties", "Compound Structure & Properties", "Properties of Substances & Mixtures",
      "Chemical Reactions", "Kinetics", "Thermochemistry", "Equilibrium", "Acids & Bases",
      "Thermodynamics & Electrochemistry",
    ],
  },
  {
    slug: "ap-physics-1", name: "AP Physics 1", kind: "AP", subject: "SCIENCE",
    topics: [
      "Kinematics", "Force & Translational Dynamics", "Work, Energy & Power", "Linear Momentum",
      "Torque & Rotational Dynamics", "Energy & Momentum of Rotating Systems", "Oscillations", "Fluids",
    ],
  },
  {
    slug: "ap-physics-2", name: "AP Physics 2", kind: "AP", subject: "SCIENCE",
    topics: [
      "Thermodynamics", "Electric Force, Field & Potential", "Electric Circuits",
      "Magnetism & Electromagnetism", "Geometric Optics", "Waves, Sound & Physical Optics", "Modern Physics",
    ],
  },
  {
    slug: "ap-physics-c-mechanics", name: "AP Physics C: Mechanics", kind: "AP", subject: "SCIENCE",
    topics: [
      "Kinematics", "Force & Translational Dynamics", "Work, Energy & Power", "Linear Momentum",
      "Torque & Rotational Dynamics", "Energy & Momentum of Rotating Systems", "Oscillations",
    ],
  },
  {
    slug: "ap-physics-c-em", name: "AP Physics C: Electricity & Magnetism", kind: "AP", subject: "SCIENCE",
    topics: [
      "Electric Charges, Fields & Gauss's Law", "Electric Potential", "Conductors & Capacitors",
      "Electric Circuits", "Magnetic Fields & Electromagnetism", "Electromagnetic Induction",
    ],
  },
  {
    slug: "ap-environmental-science", name: "AP Environmental Science", kind: "AP", subject: "SCIENCE",
    topics: [
      "Ecosystems", "Biodiversity", "Populations", "Earth Systems & Resources", "Land & Water Use",
      "Energy Resources & Consumption", "Atmospheric Pollution", "Aquatic & Terrestrial Pollution",
      "Global Change",
    ],
  },
];

export const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
