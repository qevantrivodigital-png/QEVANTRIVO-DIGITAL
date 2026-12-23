import type { Metadata } from 'next';
import { BookCall } from '@/components/portal/BookCall';
export const metadata: Metadata = { title: 'Book a Call' };
export default function Page() { return <><div className="pb-6 pt-4"><h1 className="text-3xl font-bold">Book a Call</h1><p className="text-[#191827]/65">Choose a time that suits you. A booking is saved as a request and confirmed by our team.</p></div><BookCall /></>; }
