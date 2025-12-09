'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createClient } from '@/lib/supabase/client'
import { useUser } from '@/hooks/use-user'
import { sampleRequestSchema, type SampleRequestFormData } from '@/lib/validations/request'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function NewRequestPage() {
  const router = useRouter()
  const { profile } = useUser()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SampleRequestFormData>({
    resolver: zodResolver(sampleRequestSchema),
    defaultValues: {
      requester_name: profile?.full_name || '',
      requested_date: new Date().toISOString().split('T')[0],
    },
  })

  const onSubmit = async (data: SampleRequestFormData) => {
    setIsSubmitting(true)
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      setError('You must be logged in to create a request')
      setIsSubmitting(false)
      return
    }

    // Convert comma-separated sample names to array
    const sampleNames = data.sample_names
      .split(',')
      .map((name) => name.trim())
      .filter((name) => name.length > 0)

    const { data: request, error: insertError } = await (supabase as any)
      .from('sample_requests')
      .insert({
        requester_id: user.id,
        requester_name: data.requester_name,
        requested_date: data.requested_date,
        sample_names: sampleNames,
        sample_size: data.sample_size,
        sample_finish: data.sample_finish,
        remarks: data.remarks || null,
        delivery_address: data.delivery_address,
        dispatch_date: data.dispatch_date || null,
        current_status: 'submitted',
      })
      .select()
      .single()

    if (insertError) {
      setError(insertError.message)
      setIsSubmitting(false)
      return
    }

    // Add initial status history entry
    await (supabase as any).from('status_history').insert({
      request_id: request.id,
      status: 'submitted',
      changed_by: user.id,
      notes: 'Request submitted',
    })

    router.push(`/requests/${request.id}`)
  }

  return (
    <div>
      <Link
        href="/requests"
        className="mb-6 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to requests
      </Link>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>New Sample Request</CardTitle>
          <CardDescription>
            Fill in the details below to submit a new sample request
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="requester_name">Requester Name *</Label>
                <Input
                  id="requester_name"
                  {...register('requester_name')}
                  placeholder="Your name"
                />
                {errors.requester_name && (
                  <p className="text-sm text-destructive">{errors.requester_name.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="requested_date">Requested Date *</Label>
                <Input
                  id="requested_date"
                  type="date"
                  {...register('requested_date')}
                />
                {errors.requested_date && (
                  <p className="text-sm text-destructive">{errors.requested_date.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="sample_names">Sample Names *</Label>
              <Textarea
                id="sample_names"
                {...register('sample_names')}
                placeholder="Enter sample names separated by commas (e.g., Sample A, Sample B, Sample C)"
                rows={3}
              />
              {errors.sample_names && (
                <p className="text-sm text-destructive">{errors.sample_names.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="sample_size">Sample Size *</Label>
                <Input
                  id="sample_size"
                  {...register('sample_size')}
                  placeholder="e.g., 100ml, 500g, 10 units"
                />
                {errors.sample_size && (
                  <p className="text-sm text-destructive">{errors.sample_size.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="sample_finish">Sample Finish *</Label>
                <Input
                  id="sample_finish"
                  {...register('sample_finish')}
                  placeholder="e.g., Matte, Glossy, Textured"
                />
                {errors.sample_finish && (
                  <p className="text-sm text-destructive">{errors.sample_finish.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="delivery_address">Delivery Address *</Label>
              <Textarea
                id="delivery_address"
                {...register('delivery_address')}
                placeholder="Full delivery address"
                rows={2}
              />
              {errors.delivery_address && (
                <p className="text-sm text-destructive">{errors.delivery_address.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="dispatch_date">Expected Dispatch Date</Label>
              <Input
                id="dispatch_date"
                type="date"
                {...register('dispatch_date')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="remarks">Remarks</Label>
              <Textarea
                id="remarks"
                {...register('remarks')}
                placeholder="Any additional notes or special requirements"
                rows={3}
              />
            </div>

            {error && (
              <div className="rounded-md bg-destructive/10 p-3">
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            <div className="flex gap-4">
              <Button type="submit" isLoading={isSubmitting}>
                Submit Request
              </Button>
              <Link href="/requests">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
