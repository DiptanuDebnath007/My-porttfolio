/**
 * Portfolio content.
 *
 * Everything the page renders comes from this file. The projects, roles,
 * awards, metrics and links below are SAMPLE CONTENT — replace them with
 * your real work before publishing.
 */

export type ProjectCategory = "Web App" | "Creative" | "Open Source" | "Design";

export type Project = {
  slug: string;
  title: string;
  year: string;
  category: ProjectCategory;
  role: string;
  summary: string;
  description: string;
  tags: string[];
  /** Accent for the generated ink cover. */
  accent: "vermilion" | "sienna" | "moss" | "ink";
  live?: string;
  github?: string;
  featured?: boolean;
};

export type Role = {
  period: string;
  company: string;
  title: string;
  location: string;
  summary: string;
  highlights: string[];
};

export type Recognition = {
  year: string;
  title: string;
  issuer: string;
  kind: "Award" | "Certification" | "Milestone" | "Feature";
};

export const profile = {
  firstName: "Diptanu",
  lastName: "Debnath",
  wordmark: "DIPTANU",
  role: "Creative Developer & Visual Storyteller",
  intro:
    "I build quiet, tactile interfaces where engineering discipline meets the patience of a brush stroke — fast, accessible and made to be felt.",
  location: "India · Working worldwide",
  availability: "Available for new projects",
  // TODO: replace with your real address.
  email: "hello@example.com",
  // Drop your CV at public/cv.pdf so this link resolves.
  cvUrl: "/cv.pdf",
  metrics: [
    { value: "4+", label: "Years crafting interfaces" },
    { value: "30+", label: "Projects shipped" },
    { value: "60", label: "Frames per second, always" },
  ],
  socials: [
    { label: "GitHub", href: "https://github.com/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/" },
    { label: "X / Twitter", href: "https://x.com/" },
    { label: "Dribbble", href: "https://dribbble.com/" },
  ],
} as const;

export const projects: Project[] = [
  {
    slug: "kumo-studio",
    title: "Kumo Studio",
    year: "2026",
    category: "Creative",
    role: "Lead Creative Developer",
    summary: "A scroll-driven gallery for a ceramics studio, painted in real time.",
    description:
      "An immersive web gallery where each ceramic piece is introduced by a procedurally painted ink wash. Built on canvas shaders and GSAP timelines, tuned to hold 60fps on mid-range phones.",
    tags: ["Next.js", "GSAP", "Canvas", "WebGL"],
    accent: "vermilion",
    live: "https://example.com",
    github: "https://github.com/",
    featured: true,
  },
  {
    slug: "ledger-zen",
    title: "Ledger Zen",
    year: "2025",
    category: "Web App",
    role: "Frontend Engineer",
    summary: "A calm, keyboard-first finance dashboard for small teams.",
    description:
      "A budgeting app that trades dashboard noise for focus: streaming updates, optimistic UI, and a command palette that makes every action two keystrokes away.",
    tags: ["React", "TypeScript", "tRPC", "Tailwind"],
    accent: "moss",
    live: "https://example.com",
    featured: true,
  },
  {
    slug: "hanga",
    title: "Hanga Type Lab",
    year: "2025",
    category: "Design",
    role: "Designer & Developer",
    summary: "An experimental type specimen inspired by woodblock printing.",
    description:
      "A variable-font playground where letters are carved, inked and pressed. Pointer pressure controls ink density; every specimen can be exported as print-ready SVG.",
    tags: ["Variable Fonts", "SVG", "Framer Motion"],
    accent: "sienna",
    github: "https://github.com/",
    featured: true,
  },
  {
    slug: "brushkit",
    title: "Brushkit",
    year: "2024",
    category: "Open Source",
    role: "Author",
    summary: "A tiny library for brush-like strokes on canvas.",
    description:
      "Pressure-aware stroke smoothing and dry-brush texturing in under 4kb. Used in a handful of drawing tools and generative art projects.",
    tags: ["TypeScript", "Canvas", "npm"],
    accent: "ink",
    github: "https://github.com/",
  },
  {
    slug: "tide-tables",
    title: "Tide Tables",
    year: "2024",
    category: "Web App",
    role: "Full-stack Developer",
    summary: "Offline-first tide and weather planner for coastal walkers.",
    description:
      "A progressive web app that caches regional tide data, works without signal and visualises the day as a single flowing curve.",
    tags: ["PWA", "Next.js", "D3"],
    accent: "moss",
    live: "https://example.com",
  },
  {
    slug: "enso",
    title: "Ensō Generator",
    year: "2024",
    category: "Creative",
    role: "Creative Coder",
    summary: "Generative zen circles, one imperfect stroke at a time.",
    description:
      "A generative art piece that paints a unique ensō for every visitor, seeded by the time of day and the movement of their cursor.",
    tags: ["p5.js", "Generative Art", "Noise"],
    accent: "ink",
    live: "https://example.com",
  },
  {
    slug: "matsuri-ui",
    title: "Matsuri UI",
    year: "2023",
    category: "Design",
    role: "Design Systems",
    summary: "A festival-themed component kit with motion baked in.",
    description:
      "A Figma and React component library with documented motion tokens, accessible defaults and a playful festival palette.",
    tags: ["Figma", "Storybook", "React"],
    accent: "vermilion",
  },
  {
    slug: "a11y-lint",
    title: "Motion A11y Lint",
    year: "2023",
    category: "Open Source",
    role: "Maintainer",
    summary: "ESLint rules that keep animations kind to every user.",
    description:
      "Flags animations that ignore prefers-reduced-motion and suggests static fallbacks, so motion stays a delight rather than a barrier.",
    tags: ["ESLint", "Accessibility", "Node"],
    accent: "sienna",
    github: "https://github.com/",
  },
];

export const skillGroups = [
  {
    title: "Frontend Engineering",
    kanji: "技",
    note: "Solid foundations",
    items: [
      "TypeScript",
      "React 19 & Next.js",
      "Tailwind CSS",
      "Accessibility (WCAG)",
      "Performance budgets",
      "Testing (Vitest, Playwright)",
    ],
  },
  {
    title: "Creative Coding & Motion",
    kanji: "動",
    note: "Things that move well",
    items: [
      "GSAP & ScrollTrigger",
      "Framer Motion",
      "Canvas 2D",
      "WebGL & shaders",
      "SVG filters",
      "Generative art",
    ],
  },
  {
    title: "Design & 3D",
    kanji: "形",
    note: "Shape and feel",
    items: [
      "Figma",
      "Editorial typography",
      "Design systems",
      "Blender",
      "Prototyping",
      "Art direction",
    ],
  },
] as const;

export const experience: Role[] = [
  {
    period: "2025 — Now",
    company: "Independent",
    title: "Creative Developer",
    location: "Remote",
    summary:
      "Partnering with studios and founders on interactive sites, product launches and design-engineering.",
    highlights: [
      "Shipped 8 launch sites with Lighthouse performance scores above 95",
      "Built a reusable motion toolkit shared across client projects",
      "Mentor junior developers on animation and accessibility",
    ],
  },
  {
    period: "2023 — 2025",
    company: "Studio Name",
    title: "Frontend Engineer",
    location: "Hybrid",
    summary:
      "Owned the component library and interaction layer for a portfolio of e-commerce brands.",
    highlights: [
      "Cut median page weight by 40% with a new image and font pipeline",
      "Introduced motion tokens and reduced-motion fallbacks across products",
      "Led the migration to the Next.js App Router",
    ],
  },
  {
    period: "2022 — 2023",
    company: "Agency Name",
    title: "Junior Web Developer",
    location: "On-site",
    summary:
      "Built marketing sites and campaign microsites under tight timelines.",
    highlights: [
      "Delivered 15+ campaign pages from design to launch",
      "Set up visual regression testing for the team",
    ],
  },
];

export const recognition: Recognition[] = [
  { year: "2026", title: "Site of the Day", issuer: "Awwwards", kind: "Award" },
  { year: "2025", title: "Developer Award", issuer: "CSS Design Awards", kind: "Award" },
  { year: "2025", title: "Professional Developer", issuer: "Google Cloud", kind: "Certification" },
  { year: "2024", title: "1k stars on Brushkit", issuer: "GitHub", kind: "Milestone" },
  { year: "2024", title: "Featured in Creative Coding Weekly", issuer: "Newsletter", kind: "Feature" },
];

export const navItems = [
  { id: "work", label: "Work" },
  { id: "craft", label: "Craft" },
  { id: "journey", label: "Journey" },
  { id: "contact", label: "Contact" },
] as const;
