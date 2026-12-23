export const SOCIALS = [
  { key: 'linkedin_url', label: 'LinkedIn', short: 'in' },
  { key: 'github_url', label: 'GitHub', short: 'GH' },
  { key: 'x_url', label: 'X', short: 'X' },
  { key: 'facebook_url', label: 'Facebook', short: 'f' },
  { key: 'instagram_url', label: 'Instagram', short: 'IG' },
  { key: 'youtube_url', label: 'YouTube', short: 'YT' },
  { key: 'behance_url', label: 'Behance', short: 'Bē' },
  { key: 'dribbble_url', label: 'Dribbble', short: 'Dr' },
  { key: 'website_url', label: 'Website', short: 'www' },
] as const;
export type SocialKey = (typeof SOCIALS)[number]['key'];
export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
