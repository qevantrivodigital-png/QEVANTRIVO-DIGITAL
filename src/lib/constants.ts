export const SERVICES = [
  { slug: 'app-development', title: 'App Development', description: 'Building modern, scalable, and user-friendly applications designed to deliver seamless digital experiences.', icon: 'app' },
  { slug: 'web-development', title: 'Web Development', description: 'Creating professional, responsive, and high-performance websites that establish a powerful online presence.', icon: 'web' },
  { slug: 'software-development', title: 'Software Development', description: 'Developing customized software solutions designed around specific business requirements and workflows.', icon: 'software' },
  { slug: 'ai-chatbot-development', title: 'AI ChatBot Development', description: 'Creating intelligent AI-powered chatbots that understand conversations and help businesses communicate more efficiently.', icon: 'chatbot' },
  { slug: 'ai-automation', title: 'AI Automation', description: 'Building intelligent automation workflows that reduce repetitive tasks and improve business efficiency.', icon: 'automation' },
] as const;

export type ServiceSlug = (typeof SERVICES)[number]['slug'];
export const SERVICE_SLUGS = SERVICES.map((s) => s.slug) as [ServiceSlug, ...ServiceSlug[]];
/** Titles of admin-created services, filled in on the client by useServices(). */
export const DYNAMIC_TITLES: Record<string, string> = {};
export const serviceTitle = (slug: string) => SERVICES.find((s) => s.slug === slug)?.title ?? DYNAMIC_TITLES[slug] ?? slug;

export const INQUIRY_STATUSES = ['New', 'Contacted', 'Discussion', 'Proposal', 'In Progress', 'Completed', 'Cancelled'] as const;
export const PROJECT_STATUSES = ['Planning', 'In Progress', 'Review', 'Completed', 'On Hold'] as const;

export const BUDGET_OPTIONS = ['Under $1,000', '$1,000 – $5,000', '$5,000 – $10,000', '$10,000 – $25,000', '$25,000+', 'Not sure yet'];

export const SESSION_COOKIE = 'qv_admin_session';
export const SESSION_DAYS = 7;

export const DEFAULT_CONTENT = {
  hero_heading: 'Building Digital Experiences That Move Businesses Forward.',
  hero_description:
    'From powerful websites and custom applications to intelligent AI chatbots and automation solutions, QEVANTRIVO transforms ideas into digital experiences.',
  hero_cta_primary: 'Start Your Project',
  hero_cta_secondary: 'Explore Our Services',
  about_heading: 'Transforming Ideas Into Digital Solutions',
  about_body:
    'QEVANTRIVO is a digital development and AI solutions agency. We design and build digital products and intelligent solutions around five focused services: App Development, Web Development, Software Development, AI ChatBot Development and AI Automation.\n\nEvery project starts with your goals. We listen, plan the right approach and build a solution shaped around how your business actually works.',
  team_heading: 'Meet the People Behind QEVANTRIVO',
  team_text: 'A focused team of designers, engineers and automation specialists who care about the details of your project.',
  services_heading: 'Digital Solutions Built Around Your Vision',
  contact_heading: 'Have a Project in Mind?',
  contact_text: "Let's discuss your idea and explore how QEVANTRIVO can help bring it to life.",
  cta_heading: "Let's Build Something Great Together.",
  cta_text: 'Have an idea or need a digital solution? Get in touch with QEVANTRIVO and discuss your project.',
  footer_description:
    'QEVANTRIVO is a digital development and AI solutions agency building apps, websites, software, AI chatbots and automation.',
};
export type SiteContent = typeof DEFAULT_CONTENT;

export const DEFAULT_CONTACT = {
  email: '',
  phone: '',
  whatsapp: '',
  address: '',
  facebook: '',
  instagram: '',
  linkedin: '',
  x: '',
  github: '',
  youtube: '',
};
export type ContactSettings = typeof DEFAULT_CONTACT;

export const DEFAULT_FAQS = [
  { question: 'What services does QEVANTRIVO provide?', answer: 'QEVANTRIVO focuses on five services: App Development, Web Development, Software Development, AI ChatBot Development and AI Automation.' },
  { question: 'How can I start a project?', answer: "Fill in the project inquiry form on this website, choose the service you need and describe your idea. We'll review it and get back to you using the contact details you provide." },
  { question: 'Can I request a customized digital solution?', answer: 'Yes. Every solution is built around your specific requirements and workflows, so you can describe exactly what you need and we will shape the approach around it.' },
  { question: 'How does the project development process work?', answer: 'Projects move through four stages: Discovery, Planning, Development and Delivery. We first understand your goals, define the scope and approach, build and refine the solution, and finally present the finished project and handle your feedback.' },
  { question: 'How can I contact QEVANTRIVO?', answer: 'The quickest way is the project inquiry form on this page. Any additional contact details we have published are listed in the footer and contact section.' },
  { question: 'How can I discuss my project requirements?', answer: 'Send an inquiry with as much detail as you can about what you want to build. After reviewing it, we will reach out to discuss your requirements and next steps.' },
];
