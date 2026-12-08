import type { ReactNode } from 'react';
import './styles.css';
export const metadata = { title: 'Voice Review Desk', description: 'Review synthetic voice-agent sessions and their audit trails.' };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
