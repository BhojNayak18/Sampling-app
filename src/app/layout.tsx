import type { Metadata } from 'next'
import './globals.css'
import { UserProvider } from '@/hooks/use-user'

export const metadata: Metadata = {
  title: 'Sample Request Management',
  description: 'Manage sample requests between marketing and sampling departments',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <UserProvider>{children}</UserProvider>
      </body>
    </html>
  )
}
