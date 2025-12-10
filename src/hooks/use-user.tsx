'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { User as SupabaseUser } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { User } from '@/types/database'

interface UserContextType {
  user: SupabaseUser | null
  profile: User | null
  isLoading: boolean
  signOut: () => Promise<void>
}

const UserContext = createContext<UserContextType | undefined>(undefined)

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [profile, setProfile] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const getUser = async () => {
      console.log('[Auth] Starting getUser...')

      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        console.log('[Auth] getUser result:', { user: user?.id, authError })

        setUser(user)

        if (user) {
          console.log('[Auth] Fetching profile for user:', user.id)
          const { data: profile, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', user.id)
            .single()

          console.log('[Auth] Profile result:', { profile, error })

          if (error) {
            console.error('Error fetching profile:', error)
            setProfile({
              id: user.id,
              email: user.email || '',
              full_name: user.email?.split('@')[0] || 'User',
              role: 'marketing',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
          } else {
            setProfile(profile)
          }
        } else {
          console.log('[Auth] No user found')
        }
      } catch (err) {
        console.error('[Auth] Unexpected error:', err)
      }

      console.log('[Auth] Setting isLoading to false')
      setIsLoading(false)
    }

    getUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setUser(session?.user ?? null)
        if (session?.user) {
          const { data: profile, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', session.user.id)
            .single()

          if (error) {
            console.error('Error fetching profile:', error)
            setProfile({
              id: session.user.id,
              email: session.user.email || '',
              full_name: session.user.email?.split('@')[0] || 'User',
              role: 'marketing',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
          } else {
            setProfile(profile)
          }
        } else {
          setProfile(null)
        }
        setIsLoading(false)
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [supabase])

  const signOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
  }

  return (
    <UserContext.Provider value={{ user, profile, isLoading, signOut }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  const context = useContext(UserContext)
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider')
  }
  return context
}
