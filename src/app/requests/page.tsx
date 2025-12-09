import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { StatusBadge } from '@/components/layout/status-badge'
import { formatDate, RequestStatus } from '@/lib/utils'
import { Plus, Eye } from 'lucide-react'
import type { User, SampleRequest } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function RequestsPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await (supabase as any)
    .from('users')
    .select('*')
    .eq('id', user?.id || '')
    .single() as { data: User | null }

  // Marketing users see only their requests, sampling/admin see all
  let query = (supabase as any)
    .from('sample_requests')
    .select('*')
    .order('created_at', { ascending: false })

  if (profile?.role === 'marketing') {
    query = query.eq('requester_id', user?.id || '')
  }

  const { data: requests, error } = await query as { data: SampleRequest[] | null; error: Error | null }

  if (error) {
    console.error('Error fetching requests:', error)
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Sample Requests</h1>
          <p className="text-muted-foreground">
            {profile?.role === 'marketing'
              ? 'View and manage your sample requests'
              : 'View all sample requests'}
          </p>
        </div>
        <Link href="/requests/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Request
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Requests</CardTitle>
          <CardDescription>
            {requests?.length ?? 0} total requests
          </CardDescription>
        </CardHeader>
        <CardContent>
          {requests && requests.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Request ID</TableHead>
                  <TableHead>Requester</TableHead>
                  <TableHead>Samples</TableHead>
                  <TableHead>Requested Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell className="font-mono text-xs">
                      {request.id.slice(0, 8)}...
                    </TableCell>
                    <TableCell>{request.requester_name}</TableCell>
                    <TableCell>
                      <span className="max-w-[200px] truncate block">
                        {request.sample_names.join(', ')}
                      </span>
                    </TableCell>
                    <TableCell>{formatDate(request.requested_date)}</TableCell>
                    <TableCell>
                      <StatusBadge status={request.current_status as RequestStatus} />
                    </TableCell>
                    <TableCell>
                      <Link href={`/requests/${request.id}`}>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-12 text-center">
              <p className="text-muted-foreground">No requests yet.</p>
              <Link href="/requests/new">
                <Button className="mt-4">
                  <Plus className="mr-2 h-4 w-4" />
                  Create your first request
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
