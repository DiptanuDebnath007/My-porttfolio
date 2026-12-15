/**
 * Portfolio content.
 *
 * Everything the page renders comes from this file. The projects, roles,
 * awards, metrics and links below are SAMPLE CONTENT — replace them with
 * your real work before publishing.
 */

export type ProjectCategory = "Full-Stack" | "App" | "Creative" | "Hardware";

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
  role: "Full-Stack Developer & App Builder",
  intro:
    "I build end-to-end products — from database and API to the last pixel of the interface. Off-screen I photograph quiet details and build robots and drones.",
  /** The two primary professional highlights, shown in the hero. */
  highlights: [
    {
      title: "Full-Stack Developer",
      body: "End-to-end web platforms, backend architecture, APIs and responsive frontends.",
    },
    {
      title: "App Builder",
      body: "Complete, production-ready mobile and web apps — from idea to launch.",
    },
  ],
  location: "India · Working worldwide",
  availability: "Available for new projects",
  email: "diptanudebnath43@gmail.com",
  // Drop your CV at public/cv.pdf so this link resolves.
  cvUrl: "/cv.pdf",
  metrics: [
    { value: "4+", label: "Years building products" },
    { value: "30+", label: "Projects shipped" },
    { value: "10+", label: "Apps launched" },
  ],
  socials: [
    { label: "GitHub", href: "https://github.com/DiptanuDebnath007" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/diptanu-developer" },
    { label: "Instagram", href: "https://www.instagram.com/__t._a._n._u.__" },
  ],
} as const;

export const projects: Project[] = [
  {
    slug: "ledger-zen",
    title: "Ledger Zen",
    year: "2026",
    category: "Full-Stack",
    role: "Full-Stack Developer",
    summary: "A calm finance platform for small teams — API, dashboard and billing.",
    description:
      "An end-to-end budgeting platform: a typed REST + webhook API, Postgres with row-level security, background jobs for bank sync, and a keyboard-first dashboard with optimistic updates.",
    tags: ["Next.js", "Node.js", "PostgreSQL", "Prisma", "Stripe"],
    accent: "moss",
    live: "https://example.com",
    github: "https://github.com/",
    featured: true,
  },
  {
    slug: "tide-tables",
    title: "Tide Tables",
    year: "2025",
    category: "App",
    role: "App Builder",
    summary: "An offline-first mobile app for coastal walkers, shipped to both stores.",
    description:
      "A React Native app that caches regional tide and weather data, works without signal, sends low-tide reminders and visualises the day as a single flowing curve.",
    tags: ["React Native", "Expo", "SQLite", "Push notifications"],
    accent: "sienna",
    live: "https://example.com",
    featured: true,
  },
  {
    slug: "kumo-bookings",
    title: "Kumo Bookings",
    year: "2025",
    category: "Full-Stack",
    role: "Full-Stack Developer",
    summary: "Booking system and admin app for a ceramics studio.",
    description:
      "Class scheduling, payments and waitlists with a real-time admin view, plus a companion PWA for students. Built with server actions, a queue for reminders and role-based auth.",
    tags: ["Next.js", "tRPC", "PostgreSQL", "PWA"],
    accent: "vermilion",
    live: "https://example.com",
    github: "https://github.com/",
    featured: true,
  },
  {
    slug: "field-notes",
    title: "Field Notes",
    year: "2024",
    category: "App",
    role: "App Builder",
    summary: "A photo journal app with on-device edits and cloud sync.",
    description:
      "Capture, tag and lightly edit photos on the go, then sync albums across devices with conflict-free merges.",
    tags: ["Flutter", "Firebase", "Image processing"],
    accent: "ink",
    github: "https://github.com/",
  },
  {
    slug: "api-forge",
    title: "API Forge",
    year: "2024",
    category: "Full-Stack",
    role: "Backend Developer",
    summary: "A typed API starter with auth, rate limits and docs built in.",
    description:
      "Opinionated Node.js starter with OpenAPI docs, JWT + session auth, rate limiting and a test harness — used to bootstrap several client backends.",
    tags: ["Node.js", "OpenAPI", "Redis", "Docker"],
    accent: "moss",
    github: "https://github.com/",
  },
  {
    slug: "kite-fpv",
    title: "Kite FPV",
    year: "2024",
    category: "Hardware",
    role: "Builder",
    summary: "A 5-inch FPV quad, designed, soldered and tuned from scratch.",
    description:
      "Custom frame layout, flight controller tuning and a small web app for logging flights and battery cycles.",
    tags: ["Betaflight", "Soldering", "CAD"],
    accent: "sienna",
  },
  {
    slug: "line-bot",
    title: "Line Bot",
    year: "2023",
    category: "Hardware",
    role: "Builder",
    summary: "A PID line-following robot with a live telemetry dashboard.",
    description:
      "An ESP32 robot that streams sensor data over WebSockets to a browser dashboard for tuning in real time.",
    tags: ["ESP32", "C++", "WebSockets"],
    accent: "ink",
    github: "https://github.com/",
  },
  {
    slug: "enso",
    title: "Ensō Generator",
    year: "2023",
    category: "Creative",
    role: "Creative Coder",
    summary: "Generative zen circles, one imperfect stroke at a time.",
    description:
      "A generative art piece that paints a unique ensō for every visitor, seeded by the time of day and the movement of their cursor.",
    tags: ["Canvas", "Generative Art", "Noise"],
    accent: "vermilion",
    live: "https://example.com",
  },
];

export const skillGroups = [
  {
    title: "Full-Stack Engineering",
    kanji: "技",
    note: "End to end",
    items: [
      "TypeScript",
      "React & Next.js",
      "Node.js & REST / GraphQL APIs",
      "PostgreSQL, Prisma & Redis",
      "Auth, payments & webhooks",
      "Docker & CI/CD",
    ],
  },
  {
    title: "App Development",
    kanji: "作",
    note: "Idea to launch",
    items: [
      "React Native & Expo",
      "Flutter",
      "Progressive Web Apps",
      "Offline-first sync",
      "Push notifications",
      "App Store & Play releases",
    ],
  },
  {
    title: "Creative & Hardware",
    kanji: "形",
    note: "What I love",
    items: [
      "Photography & photo editing",
      "Motion & interaction design",
      "Robotics (ESP32, Arduino)",
      "FPV drone building & tuning",
      "CAD & 3D printing",
      "Figma",
    ],
  },
] as const;

export const experience: Role[] = [
  {
    period: "2025 — Now",
    company: "Independent",
    title: "Full-Stack Developer",
    location: "Remote",
    summary:
      "Partnering with founders and studios to design, build and launch web platforms and apps end to end.",
    highlights: [
      "Shipped platforms with Lighthouse performance scores above 95",
      "Designed APIs and data models that scaled from MVP to paying customers",
      "Launched cross-platform apps to the App Store and Google Play",
    ],
  },
  {
    period: "2023 — 2025",
    company: "Studio Name",
    title: "Software Engineer",
    location: "Hybrid",
    summary:
      "Owned features across the stack for a portfolio of e-commerce and booking products.",
    highlights: [
      "Cut median page weight by 40% with a new image and font pipeline",
      "Built a shared component library and API client used across products",
      "Led the migration to the Next.js App Router",
    ],
  },
  {
    period: "2022 — 2023",
    company: "Agency Name",
    title: "Junior Web Developer",
    location: "On-site",
    summary: "Built marketing sites, dashboards and campaign microsites under tight timelines.",
    highlights: [
      "Delivered 15+ projects from design to launch",
      "Set up automated testing and deploy previews for the team",
    ],
  },
];

export const recognition: Recognition[] = [
  { year: "2026", title: "Site of the Day", issuer: "Awwwards", kind: "Award" },
  { year: "2025", title: "Hackathon winner — best app", issuer: "Local hackathon", kind: "Award" },
  { year: "2025", title: "Professional Developer", issuer: "Google Cloud", kind: "Certification" },
  { year: "2024", title: "First custom FPV drone flight", issuer: "Personal", kind: "Milestone" },
  { year: "2024", title: "Featured photo series", issuer: "Photography community", kind: "Feature" },
];

/** Liquid-glass marquee bands between sections. */
export const marquees = {
  stack: [
    "Full-Stack Developer",
    "App Builder",
    "Next.js",
    "React Native",
    "Node.js APIs",
    "TypeScript",
    "PostgreSQL",
    "Flutter",
    "Realtime & WebSockets",
    "Auth & Payments",
  ],
  passions: [
    "Photography",
    "Photo editing",
    "After the rain",
    "Night & long exposure",
    "Macro",
    "FPV drones",
    "Robotics",
    "Soldering iron",
    "ESP32",
  ],
  availability: [
    "Open for new projects",
    "Web platforms",
    "Mobile apps",
    "From idea to launch",
    "India · Remote worldwide",
    "Replies within 48 hours",
    "Let's build something",
  ],
} as const;

export const navItems = [
  { id: "work", label: "Work" },
  { id: "craft", label: "Craft" },
  { id: "photos", label: "Photos" },
  { id: "lab", label: "Lab" },
  { id: "journey", label: "Journey" },
  { id: "contact", label: "Contact" },
] as const;
