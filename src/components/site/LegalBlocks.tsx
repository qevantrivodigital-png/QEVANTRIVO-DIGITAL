import type { Block } from '@/lib/legal';
export function LegalBlocks({ blocks }: { blocks: Block[] }) {
  return <>{blocks.map((b, i) => b.t === 'h' ? <h2 key={i}>{b.text}</h2> : b.t === 'p' ? <p key={i}>{b.text}</p> : <ul key={i}>{b.items.map((x, j) => <li key={j}>{x}</li>)}</ul>)}</>;
}
