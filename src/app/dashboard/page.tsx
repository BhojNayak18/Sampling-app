import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Package, Clock, CheckCircle, Truck, AlertCircle } from 'lucide-react'
import { DashboardTable } from './dashboard-table'
import type { SampleRequest } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const supabase = await createClient()

  // Get all requests
  const { data: requests } = await supabase
    .from('sample_requests')
    .select('*')
    .order('created_at', { ascending: false }) as { data: SampleRequest[] | null }

  // Calculate stats
  const stats = {
    total: requests?.length || 0,
    pending: requests?.filter(r => r.current_status === 'submitted').length || 0,
    inProgress: requests?.filter(r => r.current_status === 'in_progress').length || 0,
    ready: requests?.filter(r => r.current_status === 'ready').length || 0,
    dispatched: requests?.filter(r => r.current_status === 'dispatched').length || 0,
    delivered: requests?.filter(r => r.current_status === 'delivered').length || 0,
  }

  const statCards = [
    { label: 'Total Requests', value: stats.total, icon: Package, color: 'text-blue-600 bg-blue-100' },
    { label: 'Pending', value: stats.pending, icon: Clock, color: 'text-yellow-600 bg-yellow-100' },
    { label: 'In Progress', value: stats.inProgress, icon: AlertCircle, color: 'text-orange-600 bg-orange-100' },
    { label: 'Ready', value: stats.ready, icon: CheckCircle, color: 'text-purple-600 bg-purple-100' },
    { label: 'Dispatched', value: stats.dispatched, icon: Truck, color: 'text-blue-600 bg-blue-100' },
    { label: 'Delivered', value: stats.delivered, icon: CheckCircle, color: 'text-green-600 bg-green-100' },
  ]

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Sampling Dashboard</h1>
        <p className="text-muted-foreground">
          Manage and track all sample requests in real-time
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 mb-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={`rounded-full p-2 ${stat.color}`}>
                  <stat.icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Requests Table with Realtime */}
      <Card>
        <CardHeader>
          <CardTitle>All Requests</CardTitle>
          <CardDescription>
            Live updates enabled. Changes will appear automatically.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DashboardTable initialRequests={requests || []} />
        </CardContent>
      </Card>
    </div>
  )
}
