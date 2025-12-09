'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { REQUEST_STATUSES, STATUS_LABELS, type RequestStatus } from '@/lib/utils'

interface StatusUpdateFormProps {
  requestId: string
  currentStatus: RequestStatus
}

export function StatusUpdateForm({ requestId, currentStatus }: StatusUpdateFormProps) {
  const router = useRouter()
  const [status, setStatus] = useState<RequestStatus>(currentStatus)
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (status === currentStatus) return

    setIsSubmitting(true)
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      setError('You must be logged in')
      setIsSubmitting(false)
      return
    }

    // Update the request status
    const { error: updateError } = await (supabase as any)
      .from('sample_requests')
      .update({
        current_status: status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', requestId)

    if (updateError) {
      setError(updateError.message)
      setIsSubmitting(false)
      return
    }

    // Add status history entry
    await (supabase as any).from('status_history').insert({
      request_id: requestId,
      status,
      changed_by: user.id,
      notes: notes || null,
    })

    setNotes('')
    router.refresh()
    setIsSubmitting(false)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Update Status</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="status">New Status</Label>
            <Select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as RequestStatus)}
            >
              {REQUEST_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add a note about this status change"
              rows={2}
            />
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          <Button
            type="submit"
            className="w-full"
            isLoading={isSubmitting}
            disabled={status === currentStatus}
          >
            Update Status
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
