/**
 * Real Yajurvedh website content & verified asset paths
 * Source: reference/index.html (yajurvedh.com — HariKrishnaKumar/anand_sir_website)
 * All paths use forward slashes and are encoded safely via assetUrl() for GitHub Pages subpath hosting.
 */

export function assetUrl(relPath) {
  if (!relPath) return '';
  const clean = String(relPath).replace(/\\/g, '/').replace(/^\.?\//, '');
  return './' + encodeURI(clean);
}

export const COMPANY = {
  name: 'Yajurvedh',
  tagline: 'Next gen, Built-to-last, Values-driven HR Enterprise',
  heroHeadline: 'Connecting great ambition with noble companies',
  heroPoster: 'images/growth.webp',
  heroVideos: [
    'videos/hero-720.mp4',
    'videos/hero-480.mp4',
    'videos/hero-1080.mp4',
  ],
  aboutImage: 'images/about.webp',
  logo: 'images/logo.webp',
  logoLarge: 'images/logo-large.webp',
  values: ['Credence', 'Precision', 'Delivery'],
  about:
    'Yajurvedh is built-to-last, next-generation, values-driven recruitment and placement consultancy firm focused on disrupting the status quo and creating a visible impact for our clients.',
  coreLine:
    'High-growth organisations need elite teams to survive and scale. Building them happens to be our Core competency.',
  aboutAgility:
    'At Yajurvedh, we combine the resources and expertise of a large enterprise with the agility of a focused entrepreneurial team.',
  approach: 'Mentoring · Monitoring · Metamorphing',
  whyWhatHow: [
    { label: 'Why', text: "At our core, we're about recruitment & placements." },
    { label: 'What', text: 'Tailored solutions for skill growth, workforce optimization and strategic transformation.' },
    { label: 'How', text: 'Mentoring · Monitoring · Metamorphing' },
  ],
  contact: {
    email: 'hr@yajurvedh.com',
    phone: '+91 9663355044',
    address: '#5 and 6 JB Complex, International Airport Road, Bangalore',
  },
  stats: [
    { target: 15, suffix: '+', label: 'Years Experience' },
    { target: 100, suffix: '+', label: 'Projects Delivered' },
    { target: 50, suffix: '+', label: 'Corporate Clients' },
    { target: 98, suffix: '%', label: 'Client Satisfaction' },
  ],
  edge: [
    {
      id: 'industry-expertise',
      title: 'Industry Expertise',
      icon: 'building',
      image: 'images/Industry Expertise.webp',
      alt: 'Industry Expertise',
      items: [
        'Investment banking',
        'Automobile',
        'AI and Data science',
        "Ed'tech and Assessment",
      ],
    },
    {
      id: 'growth-enablement',
      title: 'Growth Enablement',
      icon: 'chart',
      image: 'images/growth.webp',
      alt: 'Growth Enablement',
      items: [
        'Workforce optimization',
        'Skill readiness',
        'Operational precision',
        'Long-term capability building',
      ],
    },
    {
      id: 'strategic-execution',
      title: 'Strategic Execution',
      icon: 'compass',
      image: "images/Kunlunxin_ China's troef in de mondiale chipoorlog_.webp",
      alt: 'Strategic Execution',
      items: [
        'People first implementation',
        'Measurable transformation',
        'Agile delivery model',
        'Business focussed planning',
      ],
    },
  ],
  partnersTrack1: [
    { src: 'images/bgs-logo.webp', alt: 'BGS' },
    { src: 'images/arkance.webp', alt: 'Arkance' },
    { src: 'images/fund_a_child_india.webp', alt: 'Fund A Child India' },
    { src: 'images/zyoin.webp', alt: 'Zyoin' },
    { src: 'images/VTU-logo.webp', alt: 'VTU' },
    { src: 'images/phonepay.svg.webp', alt: 'PhonePe' },
    { src: 'images/anz.webp', alt: 'ANZ' },
    { src: 'images/Maruti-suzuki_logo_v1.svg.webp', alt: 'Maruti Suzuki' },
    { src: 'images/capricot.webp', alt: 'Capricot' },
    { src: 'images/kotak_life.webp', alt: 'Kotak Life' },
    { src: 'images/span.webp', alt: 'Span' },
    { src: 'images/RP-tech-Nvidia_Logo.webp', alt: 'RP Tech Nvidia' },
  ],
  partnersTrack2: [
    { src: 'images/christ.webp', alt: 'Christ University' },
    { src: 'images/Aditya_Birla_Group_logo.webp', alt: 'Aditya Birla Group' },
    { src: 'images/redhat.webp', alt: 'Red Hat' },
    { src: 'images/Toyota.webp', alt: 'Toyota' },
    { src: 'images/airtel.webp', alt: 'Airtel' },
    { src: 'images/amd.webp', alt: 'AMD' },
    { src: 'images/icici bank.webp', alt: 'ICICI Bank' },
    { src: 'images/nayara.webp', alt: 'Nayara Energy' },
    { src: 'images/sail.webp', alt: 'SAIL' },
    { src: 'images/samsung.webp', alt: 'Samsung' },
  ],
  programs: [
    {
      id: 'boot-camp',
      image: 'images/boot camp.webp',
      title: 'Boot Camp',
      tag: 'Program',
      icon: 'graduation',
      alt: 'boot camp',
      bullets: [
        'Rapid Upskilling',
        'Focused Career Alignment',
        'Case study way of analysing',
      ],
    },
    {
      id: 'cognitive-skill',
      image: 'images/aptitude.webp',
      title: 'Cognitive Skill',
      tag: 'Program',
      icon: 'brain',
      alt: 'aptitude',
      bullets: [
        'Aptitude',
        'Analytical Decision-Making',
        'Data Crunch-Crush',
      ],
    },
    {
      id: 'hr-interviews',
      image: 'images/interview.webp',
      title: 'HR Interviews',
      tag: 'Program',
      icon: 'users',
      alt: 'HR Interviews',
      bullets: [
        'Assessing Long-Term Retention',
        'Vetting Emotional Intelligence',
        'Alignment-Logistics',
      ],
    },
    {
      id: 'elevate-and-excel',
      image: 'images/elevitate.webp',
      title: 'Elevate & Excel',
      tag: 'Program',
      icon: 'handshake',
      alt: 'Elevate & Excel',
      bullets: [
        'High-Stakes Networking',
        'Survival in High-Pressure Team',
        'Individual Contributor 2 Leader',
      ],
    },
    {
      id: 'business-analytics',
      image: 'images/Analytics.webp',
      title: 'Business Analytics',
      tag: 'Program',
      icon: 'chart',
      alt: 'Business Analytics',
      bullets: [
        'Plug Industry-Academia Gap',
        'Profile Differentiator',
        'Interdisciplinary Skills',
      ],
    },
    {
      id: 'ai-and-digital-literacy',
      image: 'images/icons/Ai and Digital literacy.webp',
      title: 'Ai and Digital literacy',
      tag: 'Program',
      icon: 'cpu',
      alt: 'ai and dl',
      bullets: [
        'The New Reality',
        'Radical Learning Enhancement',
        'Futureproof: AI-Infused Jobs',
      ],
    },
    {
      id: 'finance-workshops',
      image: 'images/icons/Finance Workshops.webp',
      title: 'Finance Workshops',
      tag: 'Program',
      icon: 'clipboard',
      alt: 'Finance Workshops',
      bullets: [
        'Employability in Growth Sectors',
        'Language of Wall Street',
        'Handling massive datasets',
      ],
    },
    {
      id: 'outbound-activities',
      image: 'images/icons/Outbound activities.webp',
      title: 'Outbound activities',
      tag: 'Program',
      icon: 'lightbulb',
      alt: 'Outbound activities',
      bullets: [
        'Acceleration',
        'Post-Activity "Debriefing"',
        'Enhancing Agility',
      ],
    },
  ],
  services: [
    {
      id: 'recruitment',
      image: 'images/icons/1_placements.webp',
      title: 'Recruitment',
      tag: 'Why Yajurvedh',
      icon: 'userSearch',
      alt: '100% Placement Assistance',
      bullets: [
        'Interview Readiness',
        'Providing Employer Access',
        'Profile Building in sync with JD',
      ],
    },
    {
      id: 'internship-opportunities',
      image: 'images/icons/2_Internship.webp',
      title: 'Internship Opportunities',
      tag: 'Why Yajurvedh',
      icon: 'graduation',
      alt: 'Internship Opportunities',
      bullets: [
        'Career Pipeline guaranteed',
        'Resume Enhancement',
        'Professional Exposure',
      ],
    },
    {
      id: 'workshop-by-ceos',
      image: 'images/icons/4_Workshops by CEOs.webp',
      title: 'Workshop by CEOs',
      tag: 'Why Yajurvedh',
      icon: 'users',
      alt: 'Workshop by CEOs',
      bullets: [
        'Trend Awareness',
        'Enhanced Employability',
        'Real-World Application',
      ],
    },
    {
      id: 'industry-visit',
      image: 'images/icons/8_Company visit.webp',
      title: 'Industry Visit',
      tag: 'Why Yajurvedh',
      icon: 'building',
      alt: 'Company Visit',
      bullets: [
        'Bridging Theory and Practice',
        'Corporate Exposure',
        'Confidence Building',
      ],
    },
    {
      id: 'hr-summit',
      image: 'images/icons/7_HR Summit.webp',
      title: 'HR Summit',
      tag: 'Why Yajurvedh',
      icon: 'handshake',
      alt: 'HR Summit',
      bullets: [
        'Career Insights',
        'Networking Opportunities',
        'Culture Fit Understanding',
      ],
    },
    {
      id: 'live-projects',
      image: 'images/icons/5_Live Corporate Projects.webp',
      title: 'Live Projects',
      tag: 'Why Yajurvedh',
      icon: 'clipboard',
      alt: 'Live Projects',
      bullets: [
        'Modern Framework Usage',
        'Automation Solutions',
        'Skill Validation',
      ],
    },
    {
      id: 'entrepreneurship',
      image: 'images/icons/3_Entreprenuership.webp',
      title: 'Entrepreneurship',
      tag: 'Why Yajurvedh',
      icon: 'lightbulb',
      alt: 'Entrepreneurship Building',
      bullets: [
        'Accelerated Skill Building',
        'Low-Risk Environment',
        'Built-in Networking',
      ],
    },
    {
      id: 'tech-symposium',
      image: 'images/icons/6_Tech symposium.webp',
      title: 'Tech Symposium',
      tag: 'Why Yajurvedh',
      icon: 'cpu',
      alt: 'Tech Symposium',
      bullets: [
        'Showcase Innovative Projects',
        'Present Research Papers',
        'Technology Networking',
      ],
    },
  ],
  aiSolutions: [
    {
      id: 'yaju-san',
      image: 'images/icons/1.webp',
      title: 'Yaju – San',
      tag: 'Yaju AI',
      icon: 'chart',
      alt: 'Yaju – San',
      summary: 'Turn enterprise data into measurable business value with a proven framework',
    },
    {
      id: 'yaju-mesh',
      image: 'images/icons/2.webp',
      title: 'Yaju – Mesh',
      tag: 'Yaju AI',
      icon: 'compass',
      alt: 'Yaju – Mesh',
      summary: 'Deliver the right knowledge to the right people at the right time',
    },
    {
      id: 'yaju-len',
      image: 'images/icons/3.webp',
      title: 'Yaju – Len',
      tag: 'Yaju AI',
      icon: 'fileCheck',
      alt: 'Yaju – Len',
      summary: 'Simplify enterprise migrations to Microsoft Fabric quickly',
    },
    {
      id: 'yaju-flip',
      image: 'images/icons/4.webp',
      title: 'Yaju – Flip',
      tag: 'Yaju AI',
      icon: 'hardHat',
      alt: 'Yaju – Flip',
      summary: 'Connect plant data & drawings with AI for smarter asset operations',
    },
    {
      id: 'yaju-mint',
      image: 'images/icons/5.webp',
      title: 'Yaju – Mint',
      tag: 'Yaju AI',
      icon: 'cpu',
      alt: 'Yaju – Mint',
      summary: 'Enable real time AI ML processing and intelligent edge operations',
    },
    {
      id: 'yaju-anex',
      image: 'images/icons/6th.webp',
      title: 'Yaju – Anex',
      tag: 'Yaju AI',
      icon: 'shield',
      alt: 'Yaju – Anex',
      summary: 'Centralize data, isolate tenants, and scale secure multi-tenant apps on MS Fabric',
    },
    {
      id: 'yaju-den',
      image: 'images/icons/7.webp',
      title: 'Yaju – Den',
      tag: 'Yaju AI',
      icon: 'brain',
      alt: 'Yaju – Den',
      summary: 'Turn enterprise knowledge into AI-ready business context',
    },
    {
      id: 'yaju-kiev',
      image: 'images/icons/8.webp',
      title: 'Yaju – Kiev',
      tag: 'Yaju AI',
      icon: 'lock',
      alt: 'Yaju – Kiev',
      summary: 'Strengthen governance with AI insights and enterprise compliance',
    },
  ],
};

export const PROGRAMS = COMPANY.programs;
export const SERVICES = COMPANY.services;
export const AI_SOLUTIONS = COMPANY.aiSolutions;
export const EDGE_PILLARS = COMPANY.edge;
export const HOME_STATS = COMPANY.stats;

export const ROLES = [
  { id: 'Admin', label: 'Admin', icon: 'shield', desc: 'All programs, services & counts' },
  { id: 'Candidate', label: 'Candidate', icon: 'user', desc: 'Apply to Programs Offered' },
  { id: 'Customer', label: 'Customer', icon: 'handshake', desc: 'Request Services & Yaju AI' },
  { id: 'Worker', label: 'Worker', icon: 'hardHat', desc: 'Programs & Why Yajurvedh' },
];

export function searchCatalog(query) {
  const q = (query || '').trim().toLowerCase();
  const all = [
    ...COMPANY.programs.map((p) => ({
      type: 'Program',
      title: p.title,
      sub: p.bullets.join(' · '),
      icon: p.icon,
      route: '#/services',
    })),
    ...COMPANY.services.map((s) => ({
      type: 'Why Yajurvedh',
      title: s.title,
      sub: s.bullets.join(' · '),
      icon: s.icon,
      route: '#/',
    })),
    ...COMPANY.aiSolutions.map((a) => ({
      type: 'Yaju AI',
      title: a.title,
      sub: a.summary,
      icon: a.icon,
      route: '#/services',
    })),
  ];
  if (!q) return all.slice(0, 6);
  return all.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.sub.toLowerCase().includes(q) ||
      item.type.toLowerCase().includes(q)
  );
}

export async function loadCredits() {
  try {
    const res = await fetch(assetUrl('credits.json'));
    if (!res.ok) return { note: 'Photos from Unsplash', items: [] };
    return await res.json();
  } catch {
    return { note: 'Photos from Unsplash', items: [] };
  }
}
