'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { StatusBadge } from '@/components/layout/status-badge'
import { formatDate, REQUEST_STATUSES, STATUS_LABELS, type RequestStatus } from '@/lib/utils'
import { Eye, Search, RefreshCw } from 'lucide-react'
import { SampleRequest } from '@/types/database'

interface DashboardTableProps {
  initialRequests: SampleRequest[]
}

export function DashboardTable({ initialRequests }: DashboardTableProps) {
  const [requests, setRequests] = useState<SampleRequest[]>(initialRequests)
  const [filteredRequests, setFilteredRequests] = useState<SampleRequest[]>(initialRequests)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [isConnected, setIsConnected] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    // Set up realtime subscription
    const channel = supabase
      .channel('sample_requests_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sample_requests',
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setRequests((prev) => [payload.new as SampleRequest, ...prev])
          } else if (payload.eventType === 'UPDATE') {
            setRequests((prev) =>
              prev.map((r) =>
                r.id === (payload.new as SampleRequest).id
                  ? (payload.new as SampleRequest)
                  : r
              )
            )
          } else if (payload.eventType === 'DELETE') {
            setRequests((prev) =>
              prev.filter((r) => r.id !== (payload.old as SampleRequest).id)
            )
          }
        }
      )
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED')
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  useEffect(() => {
    let filtered = requests

    // Apply search filter
    if (search) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(
        (r) =>
          r.requester_name.toLowerCase().includes(searchLower) ||
          r.sample_names.some((s) => s.toLowerCase().includes(searchLower)) ||
          r.id.toLowerCase().includes(searchLower)
      )
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter((r) => r.current_status === statusFilter)
    }

    setFilteredRequests(filtered)
  }, [requests, search, statusFilter])

  const handleRefresh = async () => {
    const { data } = await supabase
      .from('sample_requests')
      .select('*')
      .order('created_at', { ascending: false })

    if (data) {
      setRequests(data)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name, sample, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-40"
          >
            <option value="all">All Status</option>
            {REQUEST_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`flex items-center gap-1 text-xs ${
              isConnected ? 'text-green-600' : 'text-yellow-600'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isConnected ? 'bg-green-600' : 'bg-yellow-600'
              }`}
            />
            {isConnected ? 'Live' : 'Connecting...'}
          </span>
          <Button variant="outline" size="sm" onClick={handleRefresh}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
        </div>
      </div>

      {filteredRequests.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Request ID</TableHead>
              <TableHead>Requester</TableHead>
              <TableHead>Samples</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>Requested</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRequests.map((request) => (
              <TableRow key={request.id}>
                <TableCell className="font-mono text-xs">
                  {request.id.slice(0, 8)}...
                </TableCell>
                <TableCell>{request.requester_name}</TableCell>
                <TableCell>
                  <span className="max-w-[150px] truncate block">
                    {request.sample_names.join(', ')}
                  </span>
                </TableCell>
                <TableCell>{request.sample_size}</TableCell>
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
          <p className="text-muted-foreground">
            {search || statusFilter !== 'all'
              ? 'No requests match your filters'
              : 'No requests yet'}
          </p>
        </div>
      )}
    </div>
  )
}
