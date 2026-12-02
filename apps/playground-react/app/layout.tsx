import '@heliumui/tokens/all.css';
import '@heliumui/ui/styles/global.css';
import '../src/styles.css';

import type { ReactNode } from 'react';

export const metadata = { title: 'heliumui · Next.js playground', icons: 'data:,' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
