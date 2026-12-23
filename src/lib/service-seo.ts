import type { ServiceSlug } from './constants';

/** Original, factual copy for each service page. No prices, guarantees, rankings or client claims. */
export type ServiceSeo = { h1: string; metaTitle: string; metaDescription: string; keywords: string[]; intro: string; build: { title: string; text: string }[]; whoFor: string[]; deliverables: string[] };

export const SERVICE_SEO: Record<ServiceSlug, ServiceSeo> = {
  'web-development': {
    h1: 'Web Development Services',
    metaTitle: 'Web Development Services',
    metaDescription: 'Business websites, web apps and online stores built to be fast, responsive and easy to manage. Tell QEVANTRIVO about your project and get a plan.',
    keywords: ['web development', 'website development agency', 'business website', 'responsive website', 'web application development', 'ecommerce website development'],
    intro: 'We design and build websites and web applications that load quickly, work on every screen size and can be updated by your own team.',
    build: [
      { title: 'Business and brand websites', text: 'Clear, well-structured sites that explain what you do and make it easy for visitors to contact you.' },
      { title: 'Online stores', text: 'Product catalogues, carts and checkout flows connected to the payment and delivery tools you already use.' },
      { title: 'Web applications and portals', text: 'Dashboards, booking systems and customer portals with secure sign-in and an admin area.' },
      { title: 'Search-friendly foundations', text: 'Clean page structure, fast loading and correct metadata so search engines can understand your pages.' },
    ],
    whoFor: ['Businesses launching a first website', 'Companies replacing a slow or outdated site', 'Teams that need a portal or dashboard for customers or staff'],
    deliverables: ['Responsive design for phone, tablet and desktop', 'Admin area for content you need to change', 'Basic SEO setup and analytics-ready pages', 'Handover and a walkthrough of how to manage the site'],
  },
  'app-development': {
    h1: 'Mobile and App Development Services',
    metaTitle: 'App Development Services',
    metaDescription: 'Mobile and cross-platform apps designed around your users, with secure back-ends and clean interfaces. Share your idea with QEVANTRIVO.',
    keywords: ['app development', 'mobile app development', 'cross platform app', 'custom app development agency', 'android and ios apps'],
    intro: 'We plan, design and build apps that are simple to use and ready to grow, from a first version to a full product.',
    build: [
      { title: 'Android and iOS apps', text: 'Native-feeling apps for the platforms your users are on, planned around the features that matter most first.' },
      { title: 'Cross-platform apps', text: 'One codebase that serves several platforms when that is the better fit for your budget and timeline.' },
      { title: 'Back-ends and APIs', text: 'Secure servers, databases and integrations that power the app and connect it to your other systems.' },
      { title: 'App interface design', text: 'Screens and flows that are easy to follow, tested on real devices.' },
    ],
    whoFor: ['Founders turning an idea into a first release', 'Businesses adding a mobile app to an existing service', 'Teams that need an internal app for field or office staff'],
    deliverables: ['Feature scope agreed before development starts', 'Testing on real devices', 'Support with store submission', 'Source code and documentation handover'],
  },
  'software-development': {
    h1: 'Custom Software Development Services',
    metaTitle: 'Custom Software Development Services',
    metaDescription: 'Custom business software built around your workflows: internal tools, management systems and integrations. Discuss your requirements with QEVANTRIVO.',
    keywords: ['custom software development', 'business software', 'internal tools', 'management system development', 'software integration'],
    intro: 'When off-the-shelf tools do not fit how you work, we build software shaped around your processes, data and team.',
    build: [
      { title: 'Internal tools and management systems', text: 'Systems for orders, inventory, scheduling, clients or reporting that replace scattered spreadsheets.' },
      { title: 'Workflow and process software', text: 'Role-based tools that move work between people with the right approvals and records.' },
      { title: 'System integrations', text: 'Connections between your current tools so data is entered once and stays consistent.' },
      { title: 'Reporting and dashboards', text: 'Clear views of the numbers your team needs, drawn from your own data.' },
    ],
    whoFor: ['Companies outgrowing spreadsheets', 'Teams with a process no existing product handles well', 'Businesses that need their systems to talk to each other'],
    deliverables: ['Requirements and scope document', 'Role-based access and secure data handling', 'Staged delivery so you can review progress', 'Documentation and training for your team'],
  },
  'ai-chatbot-development': {
    h1: 'AI Chatbot Development Services',
    metaTitle: 'AI Chatbot Development Services',
    metaDescription: 'AI chatbots that answer customer questions from your own information and pass conversations to your team when needed. Talk to QEVANTRIVO about yours.',
    keywords: ['AI chatbot development', 'custom chatbot', 'customer support chatbot', 'website chatbot', 'conversational AI'],
    intro: 'We build chatbots that answer common questions using your approved information, collect enquiries and hand over to a person when a conversation needs one.',
    build: [
      { title: 'Website and support chatbots', text: 'Assistants that answer questions about your services, process and policies around the clock.' },
      { title: 'Lead capture assistants', text: 'Guided conversations that gather project requirements and pass them to your team.' },
      { title: 'Knowledge-based answers', text: 'Responses grounded in your own content, with clear limits on what the bot should not answer.' },
      { title: 'Human handover', text: 'A route to your team for anything the chatbot should not handle alone.' },
    ],
    whoFor: ['Businesses with many repeat customer questions', 'Teams that want enquiries qualified before a call', 'Companies that want support available outside office hours'],
    deliverables: ['Conversation flows planned with you', 'Connection to your own content and tools', 'Privacy-aware handling of conversation data', 'Review of real conversations to improve answers'],
  },
  'ai-automation': {
    h1: 'AI Automation Services',
    metaTitle: 'AI Automation Services',
    metaDescription: 'Automate repetitive business tasks like data entry, follow-ups and reporting with workflows that connect your tools. Start a conversation with QEVANTRIVO.',
    keywords: ['AI automation', 'business process automation', 'workflow automation', 'automate repetitive tasks', 'AI workflows'],
    intro: 'We find the repetitive work slowing your team down and build automated workflows that handle it reliably, with a person kept in the loop where it matters.',
    build: [
      { title: 'Task and data-entry automation', text: 'Move information between forms, spreadsheets, email and your systems without retyping.' },
      { title: 'Follow-ups and notifications', text: 'Reminders, status updates and alerts that go out when the right event happens.' },
      { title: 'Document and email processing', text: 'Extract and sort information from incoming documents and messages for review.' },
      { title: 'Reports on a schedule', text: 'Regular summaries built from your own data and delivered to the right people.' },
    ],
    whoFor: ['Teams spending hours on manual copy and paste work', 'Businesses with slow follow-up or reporting routines', 'Operations leads who want fewer errors in repeat tasks'],
    deliverables: ['Process review to pick what is worth automating', 'Workflows with logs and error alerts', 'Approval steps where a person should decide', 'Documentation so you know what runs and when'],
  },
};
export const serviceSeoOf = (slug: string) => (SERVICE_SEO as Record<string, ServiceSeo>)[slug] ?? null;
