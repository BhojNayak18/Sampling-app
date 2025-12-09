import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { StatusBadge } from '@/components/layout/status-badge'
import { formatDate, formatDateTime, RequestStatus } from '@/lib/utils'
import { ArrowLeft, Calendar, MapPin, Package, FileText } from 'lucide-react'
import { StatusUpdateForm } from './status-update-form'
import { CommentsSection } from './comments-section'
import { AttachmentsSection } from './attachments-section'
import type { SampleRequest, User, StatusHistory, Comment, Attachment } from '@/types/database'

export const dynamic = 'force-dynamic'

interface RequestPageProps {
  params: Promise<{ id: string }>
}

export default async function RequestPage({ params }: RequestPageProps) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await (supabase as any)
    .from('users')
    .select('*')
    .eq('id', user?.id || '')
    .single() as { data: User | null }

  const { data: request, error } = await (supabase as any)
    .from('sample_requests')
    .select('*')
    .eq('id', id)
    .single() as { data: SampleRequest | null; error: Error | null }

  if (error || !request) {
    notFound()
  }

  const { data: statusHistory } = await (supabase as any)
    .from('status_history')
    .select(`
      *,
      changed_by_user:users!status_history_changed_by_fkey(full_name)
    `)
    .eq('request_id', id)
    .order('changed_at', { ascending: false }) as { data: (StatusHistory & { changed_by_user: { full_name: string } | null })[] | null }

  const { data: comments } = await (supabase as any)
    .from('comments')
    .select(`
      *,
      user:users!comments_user_id_fkey(full_name)
    `)
    .eq('request_id', id)
    .order('created_at', { ascending: true }) as { data: (Comment & { user: { full_name: string } | null })[] | null }

  const { data: attachments } = await (supabase as any)
    .from('attachments')
    .select('*')
    .eq('request_id', id)
    .order('created_at', { ascending: false }) as { data: Attachment[] | null }

  const canUpdateStatus = profile?.role === 'sampling' || profile?.role === 'admin'

  return (
    <div>
      <Link
        href="/requests"
        className="mb-6 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to requests
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Request Details */}
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Request Details
                  </CardTitle>
                  <CardDescription className="font-mono">
                    ID: {request.id}
                  </CardDescription>
                </div>
                <StatusBadge status={request.current_status as RequestStatus} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-muted-foreground">Requester</p>
                  <p className="font-medium">{request.requester_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Requested Date</p>
                  <p className="font-medium flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {formatDate(request.requested_date)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Sample Names</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {request.sample_names.map((name, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-sm"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-muted-foreground">Sample Size</p>
                  <p className="font-medium">{request.sample_size}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Sample Finish</p>
                  <p className="font-medium">{request.sample_finish}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Delivery Address</p>
                <p className="font-medium flex items-start gap-1">
                  <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                  {request.delivery_address}
                </p>
              </div>

              {request.dispatch_date && (
                <div>
                  <p className="text-sm text-muted-foreground">Expected Dispatch Date</p>
                  <p className="font-medium">{formatDate(request.dispatch_date)}</p>
                </div>
              )}

              {request.remarks && (
                <div>
                  <p className="text-sm text-muted-foreground">Remarks</p>
                  <p className="font-medium flex items-start gap-1">
                    <FileText className="h-4 w-4 mt-0.5 shrink-0" />
                    {request.remarks}
                  </p>
                </div>
              )}

              <div className="border-t pt-4">
                <p className="text-xs text-muted-foreground">
                  Created: {formatDateTime(request.created_at)} |
                  Updated: {formatDateTime(request.updated_at)}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Comments Section */}
          <CommentsSection
            requestId={request.id}
            comments={comments || []}
            currentUserId={user?.id || ''}
          />

          {/* Attachments Section */}
          <AttachmentsSection
            requestId={request.id}
            attachments={attachments || []}
            canUpload={request.current_status !== 'delivered' && request.current_status !== 'cancelled'}
          />
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status Update (for sampling/admin) */}
          {canUpdateStatus && (
            <StatusUpdateForm
              requestId={request.id}
              currentStatus={request.current_status as RequestStatus}
            />
          )}

          {/* Status History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Status History</CardTitle>
            </CardHeader>
            <CardContent>
              {statusHistory && statusHistory.length > 0 ? (
                <div className="space-y-4">
                  {statusHistory.map((history) => (
                    <div key={history.id} className="relative pl-4 border-l-2 border-gray-200">
                      <div className="absolute -left-1.5 top-0 h-3 w-3 rounded-full bg-primary" />
                      <div>
                        <StatusBadge status={history.status as RequestStatus} className="mb-1" />
                        <p className="text-sm text-muted-foreground">
                          by {(history.changed_by_user as { full_name: string } | null)?.full_name || 'Unknown'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateTime(history.changed_at)}
                        </p>
                        {history.notes && (
                          <p className="mt-1 text-sm">{history.notes}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No status history</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
