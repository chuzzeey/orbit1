import "./globals.css";

export const metadata = {
  title: "Orbit — money, made more manageable",
  description:
    "A fresh take on everyday money tools. Meet Orbit, a fictional banking concept designed for calmer money days.",
};

export const viewport = {
  themeColor: "#f6f7f0",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
