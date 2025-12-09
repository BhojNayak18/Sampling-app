import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export const REQUEST_STATUSES = [
  'draft',
  'submitted',
  'in_progress',
  'ready',
  'dispatched',
  'delivered',
  'cancelled',
] as const

export type RequestStatus = (typeof REQUEST_STATUSES)[number]

export const STATUS_LABELS: Record<RequestStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  in_progress: 'In Progress',
  ready: 'Ready',
  dispatched: 'Dispatched',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export const STATUS_COLORS: Record<RequestStatus, string> = {
  draft: 'status-draft',
  submitted: 'status-submitted',
  in_progress: 'status-in-progress',
  ready: 'status-ready',
  dispatched: 'status-dispatched',
  delivered: 'status-delivered',
  cancelled: 'status-cancelled',
}

export type UserRole = 'marketing' | 'sampling' | 'admin'

export const ROLE_LABELS: Record<UserRole, string> = {
  marketing: 'Marketing',
  sampling: 'Sampling',
  admin: 'Admin',
}
