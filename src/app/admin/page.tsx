import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, Package, Activity } from 'lucide-react'
import { UsersTable } from './users-table'
import type { User, SampleRequest } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const supabase = await createClient()

  // Get all users
  const { data: users } = await supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: false }) as { data: User[] | null }

  // Get request stats
  const { data: requests } = await supabase
    .from('sample_requests')
    .select('id, current_status') as { data: Pick<SampleRequest, 'id' | 'current_status'>[] | null }

  const stats = {
    totalUsers: users?.length || 0,
    marketingUsers: users?.filter((u) => u.role === 'marketing').length || 0,
    samplingUsers: users?.filter((u) => u.role === 'sampling').length || 0,
    adminUsers: users?.filter((u) => u.role === 'admin').length || 0,
    totalRequests: requests?.length || 0,
    activeRequests: requests?.filter((r) =>
      !['delivered', 'cancelled'].includes(r.current_status)
    ).length || 0,
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Admin Panel</h1>
        <p className="text-muted-foreground">
          Manage users and system settings
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 mb-8 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-full p-2 bg-blue-100 text-blue-600">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalUsers}</p>
                <p className="text-xs text-muted-foreground">Total Users</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-full p-2 bg-green-100 text-green-600">
                <Package className="h-4 w-4" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalRequests}</p>
                <p className="text-xs text-muted-foreground">Total Requests</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-full p-2 bg-yellow-100 text-yellow-600">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.activeRequests}</p>
                <p className="text-xs text-muted-foreground">Active Requests</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Users by Role</p>
              <div className="flex gap-4 text-sm">
                <span>Marketing: <strong>{stats.marketingUsers}</strong></span>
                <span>Sampling: <strong>{stats.samplingUsers}</strong></span>
                <span>Admin: <strong>{stats.adminUsers}</strong></span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users Management */}
      <Card>
        <CardHeader>
          <CardTitle>User Management</CardTitle>
          <CardDescription>
            View and manage user roles. Users are automatically created when they first sign in.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UsersTable initialUsers={users || []} />
        </CardContent>
      </Card>
    </div>
  )
}
