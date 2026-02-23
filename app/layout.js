import './globals.css';

export const metadata = {
  title: 'FinDash - Office Management',
  description: 'Office management software',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning={true}>{children}</body>
    </html>
  );
}