import { z } from 'zod'

export const sampleRequestSchema = z.object({
  requester_name: z.string().min(1, 'Requester name is required'),
  requested_date: z.string().min(1, 'Requested date is required'),
  sample_names: z.string().min(1, 'At least one sample name is required'),
  sample_size: z.string().min(1, 'Sample size is required'),
  sample_finish: z.string().min(1, 'Sample finish is required'),
  remarks: z.string().optional(),
  delivery_address: z.string().min(1, 'Delivery address is required'),
  dispatch_date: z.string().optional(),
})

export type SampleRequestFormData = z.infer<typeof sampleRequestSchema>

export const statusUpdateSchema = z.object({
  status: z.enum(['draft', 'submitted', 'in_progress', 'ready', 'dispatched', 'delivered', 'cancelled']),
  notes: z.string().optional(),
})

export type StatusUpdateFormData = z.infer<typeof statusUpdateSchema>

export const commentSchema = z.object({
  content: z.string().min(1, 'Comment cannot be empty'),
})

export type CommentFormData = z.infer<typeof commentSchema>
