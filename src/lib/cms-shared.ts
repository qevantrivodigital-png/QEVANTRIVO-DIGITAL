/** Client-safe CMS definitions (no server imports). */
export const SECTION_TYPES = [
  { type: 'hero', label: 'Hero Section', bound: false },
  { type: 'about', label: 'About Section', bound: false },
  { type: 'services', label: 'Services Section', bound: true, note: 'Lists your published services automatically.' },
  { type: 'pricing', label: 'Pricing Section', bound: true, note: 'Lists published pricing plans automatically.' },
  { type: 'portfolio', label: 'Portfolio Section', bound: true, note: 'Lists published portfolio items.' },
  { type: 'showcase', label: 'Project Showcase', bound: true, note: 'Shows published showcase projects.' },
  { type: 'testimonials', label: 'Testimonials', bound: true, note: 'Shows approved, published client reviews only.' },
  { type: 'team', label: 'Meet Our Team', bound: true, note: 'Shows published team profiles.' },
  { type: 'stats', label: 'Statistics', bound: false, items: true },
  { type: 'features', label: 'Features Grid', bound: false, items: true },
  { type: 'faq', label: 'FAQ', bound: true, note: 'Shows published FAQs.' },
  { type: 'contact', label: 'Contact Form', bound: true, note: 'Uses the existing inquiry form.' },
  { type: 'cta', label: 'Call To Action', bound: false },
  { type: 'newsletter', label: 'Newsletter', bound: false },
  { type: 'html', label: 'Custom HTML Content', bound: false },
  { type: 'video', label: 'Video Section', bound: false },
  { type: 'gallery', label: 'Image Gallery', bound: false, items: true },
  { type: 'process', label: 'Process / Workflow', bound: false, items: true },
  { type: 'tech', label: 'Technology Stack', bound: false, items: true },
] as const;
export type SectionType = (typeof SECTION_TYPES)[number]['type'];
export const SECTION_TYPE_IDS = SECTION_TYPES.map((s) => s.type) as [SectionType, ...SectionType[]];
export const sectionLabel = (t: string) => SECTION_TYPES.find((s) => s.type === t)?.label ?? t;

export const BG_OPTIONS = [['white', 'White'], ['mist', 'Mist (light grey-blue)'], ['navy', 'Navy'], ['royal', 'Royal blue'], ['electric', 'Electric blue']] as const;
export const SPACING = [['sm', 'Compact'], ['md', 'Normal'], ['lg', 'Spacious']] as const;
export const ANIMATIONS = [['none', 'None'], ['fade', 'Fade in'], ['slide', 'Slide up']] as const;
export const LAYOUTS = [['center', 'Centered'], ['left', 'Text left'], ['right', 'Text right'], ['grid-2', '2 columns'], ['grid-3', '3 columns'], ['grid-4', '4 columns']] as const;
export const TEMPLATES = [['default', 'Default'], ['landing', 'Landing (full width)'], ['minimal', 'Minimal (narrow)']] as const;

export type CmsButton = { label: string; href: string };
export type CmsItem = { title: string; text?: string; image_id?: string };
export type CmsSection = {
  id: string; type: SectionType; visible: boolean; hideMobile?: boolean; hideDesktop?: boolean;
  data: {
    heading?: string; subtitle?: string; description?: string; image_id?: string; bg?: string; layout?: string; spacing?: string; animation?: string;
    buttons?: CmsButton[]; items?: CmsItem[]; html?: string; video_url?: string; limit?: number;
  };
};

/** URLs that must never be taken by a CMS page. */
export const RESERVED_SLUGS = ['admin', 'api', 'account', 'team', 'login', 'services', 'projects', 'pricing', 'offers', 'privacy', 'terms', 'p', 'brand', 'sitemap', 'robots', 'favicon', 'icon', 'apple-icon', '_next', 'static', 'public', 'assets', 'contact', 'about', 'home', 'register', 'logout', 'preview'];

export const newId = () => Math.random().toString(36).slice(2, 10);
export const defaultSection = (type: SectionType): CmsSection => {
  const base: CmsSection = { id: newId(), type, visible: true, data: { bg: type === 'cta' || type === 'hero' ? 'navy' : 'white', spacing: 'md', animation: 'fade', layout: 'center' } };
  const d = base.data;
  if (type === 'hero') { d.heading = 'Your headline'; d.subtitle = 'A short supporting line'; d.buttons = []; }
  if (type === 'cta') { d.heading = 'Ready to start?'; d.buttons = [{ label: 'Contact us', href: '/#contact' }]; }
  if (['features', 'stats', 'process', 'tech', 'gallery'].includes(type)) { d.items = []; d.layout = 'grid-3'; }
  if (type === 'html') d.html = '<p>Write your content here.</p>';
  if (type === 'faq' || type === 'services' || type === 'portfolio' || type === 'showcase' || type === 'testimonials' || type === 'team' || type === 'pricing') d.limit = 6;
  return base;
};
export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

/** Homepage: built-in sections (their text lives in Website Content) plus any custom sections created from the builder. */
export const HOME_BUILTIN = [
  { key: 'hero', label: 'Hero', edit: '/admin/content' }, { key: 'about', label: 'About', edit: '/admin/content' }, { key: 'services', label: 'Services', edit: '/admin/services' },
  { key: 'why', label: 'Why choose us', edit: null }, { key: 'team', label: 'Meet our team', edit: '/admin/team' }, { key: 'work', label: 'Our work (portfolio)', edit: '/admin/portfolio' },
  { key: 'process', label: 'Process', edit: null }, { key: 'contact', label: 'Contact form', edit: '/admin/content' }, { key: 'faq', label: 'FAQ', edit: '/admin/faqs' }, { key: 'cta', label: 'Final call to action', edit: '/admin/content' },
] as const;
export type HomeBuiltinKey = (typeof HOME_BUILTIN)[number]['key'];
export type HomeEntry = { id: string; kind: 'builtin'; key: HomeBuiltinKey; enabled: boolean; hideMobile?: boolean; hideDesktop?: boolean } | { id: string; kind: 'custom'; enabled: boolean; hideMobile?: boolean; hideDesktop?: boolean; section: CmsSection };
export const defaultHomeLayout = (): HomeEntry[] => HOME_BUILTIN.map((b) => ({ id: b.key, kind: 'builtin', key: b.key, enabled: true }));
