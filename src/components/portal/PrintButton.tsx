'use client';
export function PrintButton() { return <button onClick={() => window.print()} style={{ padding: '10px 18px', borderRadius: 999, background: '#191827', color: '#fff', border: 0, fontWeight: 600, cursor: 'pointer' }}>Print / Save as PDF</button>; }
