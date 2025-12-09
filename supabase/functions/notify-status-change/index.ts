// Supabase Edge Function for Status Change Notifications
// Deploy: supabase functions deploy notify-status-change

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface StatusChangePayload {
  request_id: string
  old_status: string
  new_status: string
  changed_by: string
  notes?: string
}

interface RequestData {
  id: string
  requester_name: string
  requester_id: string
  sample_names: string[]
  requester_email?: string
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const payload: StatusChangePayload = await req.json()
    const { request_id, old_status, new_status, changed_by, notes } = payload

    // Initialize Supabase client with service role
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Fetch request details
    const { data: request, error: requestError } = await supabase
      .from('sample_requests')
      .select('id, requester_name, requester_id, sample_names')
      .eq('id', request_id)
      .single()

    if (requestError || !request) {
      throw new Error('Request not found')
    }

    // Fetch requester email
    const { data: requester } = await supabase
      .from('users')
      .select('email, full_name')
      .eq('id', request.requester_id)
      .single()

    // Fetch who made the change
    const { data: changer } = await supabase
      .from('users')
      .select('full_name')
      .eq('id', changed_by)
      .single()

    const statusLabels: Record<string, string> = {
      draft: 'Draft',
      submitted: 'Submitted',
      in_progress: 'In Progress',
      ready: 'Ready',
      dispatched: 'Dispatched',
      delivered: 'Delivered',
      cancelled: 'Cancelled',
    }

    // Send email notification via Resend
    const resendApiKey = Deno.env.get('RESEND_API_KEY')
    if (resendApiKey && requester?.email) {
      const emailResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${resendApiKey}`,
        },
        body: JSON.stringify({
          from: Deno.env.get('EMAIL_FROM') || 'Sample Requests <noreply@yourdomain.com>',
          to: requester.email,
          subject: `Sample Request Status Update: ${statusLabels[new_status]}`,
          html: `
            <h2>Sample Request Status Update</h2>
            <p>Hello ${requester.full_name},</p>
            <p>Your sample request has been updated:</p>
            <ul>
              <li><strong>Request ID:</strong> ${request_id.slice(0, 8)}...</li>
              <li><strong>Samples:</strong> ${request.sample_names.join(', ')}</li>
              <li><strong>Previous Status:</strong> ${statusLabels[old_status]}</li>
              <li><strong>New Status:</strong> ${statusLabels[new_status]}</li>
              <li><strong>Updated by:</strong> ${changer?.full_name || 'System'}</li>
              ${notes ? `<li><strong>Notes:</strong> ${notes}</li>` : ''}
            </ul>
            <p>
              <a href="${Deno.env.get('APP_URL') || 'https://your-app.vercel.app'}/requests/${request_id}">
                View Request Details
              </a>
            </p>
          `,
        }),
      })

      if (!emailResponse.ok) {
        console.error('Email send failed:', await emailResponse.text())
      }
    }

    // Send Slack notification
    const slackWebhookUrl = Deno.env.get('SLACK_WEBHOOK_URL')
    if (slackWebhookUrl) {
      const slackResponse = await fetch(slackWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          blocks: [
            {
              type: 'header',
              text: {
                type: 'plain_text',
                text: `Sample Request: ${statusLabels[new_status]}`,
              },
            },
            {
              type: 'section',
              fields: [
                {
                  type: 'mrkdwn',
                  text: `*Requester:*\n${request.requester_name}`,
                },
                {
                  type: 'mrkdwn',
                  text: `*Status:*\n${statusLabels[old_status]} → ${statusLabels[new_status]}`,
                },
                {
                  type: 'mrkdwn',
                  text: `*Samples:*\n${request.sample_names.join(', ')}`,
                },
                {
                  type: 'mrkdwn',
                  text: `*Updated by:*\n${changer?.full_name || 'System'}`,
                },
              ],
            },
            ...(notes ? [{
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: `*Notes:* ${notes}`,
              },
            }] : []),
            {
              type: 'actions',
              elements: [
                {
                  type: 'button',
                  text: {
                    type: 'plain_text',
                    text: 'View Request',
                  },
                  url: `${Deno.env.get('APP_URL') || 'https://your-app.vercel.app'}/requests/${request_id}`,
                },
              ],
            },
          ],
        }),
      })

      if (!slackResponse.ok) {
        console.error('Slack notification failed:', await slackResponse.text())
      }
    }

    return new Response(
      JSON.stringify({ success: true }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    console.error('Error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})
