'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useUser } from '@/hooks/use-user'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { LogOut, Menu, X, Package, LayoutDashboard, Users, FileText } from 'lucide-react'
import { useState } from 'react'

export function Navbar() {
  const { profile, signOut, isLoading } = useUser()
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const navigation = [
    { name: 'My Requests', href: '/requests', icon: FileText, roles: ['marketing', 'sampling', 'admin'] },
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['sampling', 'admin'] },
    { name: 'Admin', href: '/admin', icon: Users, roles: ['admin'] },
  ]

  const filteredNavigation = navigation.filter(
    (item) => profile && item.roles.includes(profile.role)
  )

  if (isLoading) {
    return (
      <nav className="border-b bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center">
            <div className="flex items-center gap-2 font-semibold">
              <Package className="h-6 w-6 text-primary" />
              <span>Sample Requests</span>
            </div>
            <div className="ml-4 text-sm text-muted-foreground">Loading...</div>
          </div>
        </div>
      </nav>
    )
  }

  if (!profile) {
    return (
      <nav className="border-b bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-2 font-semibold">
              <Package className="h-6 w-6 text-primary" />
              <span>Sample Requests</span>
            </div>
            <Link href="/login">
              <Button size="sm">Sign In</Button>
            </Link>
          </div>
        </div>
      </nav>
    )
  }

  return (
    <nav className="border-b bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 justify-between">
          <div className="flex">
            <Link href="/requests" className="flex items-center gap-2 font-semibold">
              <Package className="h-6 w-6 text-primary" />
              <span>Sample Requests</span>
            </Link>
            <div className="hidden sm:ml-6 sm:flex sm:space-x-4">
              {filteredNavigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    'inline-flex items-center gap-1 border-b-2 px-1 pt-1 text-sm font-medium',
                    pathname.startsWith(item.href)
                      ? 'border-primary text-foreground'
                      : 'border-transparent text-muted-foreground hover:border-gray-300 hover:text-foreground'
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="hidden sm:ml-6 sm:flex sm:items-center gap-4">
            <div className="text-sm">
              <span className="text-muted-foreground">Signed in as </span>
              <span className="font-medium">{profile.full_name}</span>
              <span className="ml-2 rounded-full bg-secondary px-2 py-1 text-xs capitalize">
                {profile.role}
              </span>
            </div>
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-1" />
              Sign out
            </Button>
          </div>

          <div className="-mr-2 flex items-center sm:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="sm:hidden">
          <div className="space-y-1 pb-3 pt-2">
            {filteredNavigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'block border-l-4 py-2 pl-3 pr-4 text-base font-medium',
                  pathname.startsWith(item.href)
                    ? 'border-primary bg-blue-50 text-primary'
                    : 'border-transparent text-muted-foreground hover:border-gray-300 hover:bg-gray-50 hover:text-foreground'
                )}
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.name}
              </Link>
            ))}
          </div>
          <div className="border-t pb-3 pt-4">
            <div className="px-4">
              <div className="text-base font-medium">{profile.full_name}</div>
              <div className="text-sm text-muted-foreground">{profile.email}</div>
            </div>
            <div className="mt-3 px-2">
              <Button variant="ghost" className="w-full justify-start" onClick={signOut}>
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </Button>
            </div>
          </div>
        </div>
      )}
    </nav>
  )
}
