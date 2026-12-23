import { Smartphone, Globe, Code2, Bot, Workflow, type LucideProps } from 'lucide-react';
const map = { 'app-development': Smartphone, 'web-development': Globe, 'software-development': Code2, 'ai-chatbot-development': Bot, 'ai-automation': Workflow } as const;
export function ServiceIcon({ slug, ...p }: { slug: string } & LucideProps) {
  const I = (map as any)[slug] ?? Code2;
  return <I {...p} />;
}
