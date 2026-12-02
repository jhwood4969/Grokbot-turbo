export const metadata = { title: "GROKBOT TURBO", description: "Secure Grok chat" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "Arial, sans-serif", background: "#090d16", color: "#f5f7fb" }}>
        {children}
      </body>
    </html>
  );
}
