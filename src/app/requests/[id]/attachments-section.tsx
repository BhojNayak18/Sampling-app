'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDateTime } from '@/lib/utils'
import { Paperclip, Upload, Download, Trash2, FileIcon } from 'lucide-react'

interface Attachment {
  id: string
  file_name: string
  file_path: string
  file_size: number
  mime_type: string
  created_at: string
}

interface AttachmentsSectionProps {
  requestId: string
  attachments: Attachment[]
  canUpload: boolean
}

export function AttachmentsSection({ requestId, attachments, canUpload }: AttachmentsSectionProps) {
  const router = useRouter()
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB')
      return
    }

    setIsUploading(true)
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      setError('You must be logged in')
      setIsUploading(false)
      return
    }

    // Upload to Supabase Storage
    const filePath = `${requestId}/${Date.now()}-${file.name}`
    const { error: uploadError } = await supabase.storage
      .from('attachments')
      .upload(filePath, file)

    if (uploadError) {
      setError(uploadError.message)
      setIsUploading(false)
      return
    }

    // Save attachment record
    const { error: insertError } = await (supabase as any).from('attachments').insert({
      request_id: requestId,
      file_path: filePath,
      file_name: file.name,
      file_size: file.size,
      mime_type: file.type,
      uploaded_by: user.id,
    })

    if (insertError) {
      setError(insertError.message)
    } else {
      router.refresh()
    }

    setIsUploading(false)
    // Reset input
    e.target.value = ''
  }

  const handleDownload = async (attachment: Attachment) => {
    const { data, error } = await supabase.storage
      .from('attachments')
      .createSignedUrl(attachment.file_path, 60) // 60 seconds

    if (error) {
      setError(error.message)
      return
    }

    window.open(data.signedUrl, '_blank')
  }

  const handleDelete = async (attachment: Attachment) => {
    if (!confirm('Are you sure you want to delete this attachment?')) return

    const { error: deleteStorageError } = await supabase.storage
      .from('attachments')
      .remove([attachment.file_path])

    if (deleteStorageError) {
      setError(deleteStorageError.message)
      return
    }

    const { error: deleteRecordError } = await supabase
      .from('attachments')
      .delete()
      .eq('id', attachment.id)

    if (deleteRecordError) {
      setError(deleteRecordError.message)
    } else {
      router.refresh()
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Paperclip className="h-5 w-5" />
          Attachments ({attachments.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {attachments.length > 0 && (
          <div className="space-y-2">
            {attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileIcon className="h-8 w-8 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">
                      {attachment.file_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(attachment.file_size)} • {formatDateTime(attachment.created_at)}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDownload(attachment)}
                    title="Download"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  {canUpload && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(attachment)}
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {canUpload && (
          <div>
            <label className="cursor-pointer">
              <div className="flex items-center justify-center rounded-lg border-2 border-dashed p-6 hover:border-primary hover:bg-primary/5 transition-colors">
                <div className="text-center">
                  <Upload className="mx-auto h-8 w-8 text-muted-foreground" />
                  <p className="mt-2 text-sm text-muted-foreground">
                    {isUploading ? 'Uploading...' : 'Click to upload (max 5MB)'}
                  </p>
                </div>
              </div>
              <input
                type="file"
                className="hidden"
                onChange={handleFileUpload}
                disabled={isUploading}
              />
            </label>
          </div>
        )}

        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}
      </CardContent>
    </Card>
  )
}
