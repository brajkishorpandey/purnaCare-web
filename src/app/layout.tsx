import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PurnaCare — Global Healthcare Community',
  description: 'Free global healthcare and medical tourism community platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
