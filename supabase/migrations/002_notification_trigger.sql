-- Trigger to call notification Edge Function on status change
-- This uses pg_net extension to make HTTP calls from PostgreSQL

-- Enable pg_net extension (may already be enabled)
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Function to send notification on status change
CREATE OR REPLACE FUNCTION notify_status_change()
RETURNS TRIGGER AS $$
DECLARE
  edge_function_url TEXT;
  payload JSONB;
BEGIN
  -- Only trigger on status changes
  IF OLD.current_status IS DISTINCT FROM NEW.current_status THEN
    -- Get the Edge Function URL from environment or hardcode
    edge_function_url := current_setting('app.edge_function_url', true);

    -- If not set, use a default (update this with your actual URL)
    IF edge_function_url IS NULL OR edge_function_url = '' THEN
      edge_function_url := 'https://your-project-ref.supabase.co/functions/v1/notify-status-change';
    END IF;

    -- Build payload
    payload := jsonb_build_object(
      'request_id', NEW.id,
      'old_status', OLD.current_status,
      'new_status', NEW.current_status,
      'changed_by', auth.uid()
    );

    -- Make async HTTP call to Edge Function
    -- Note: This requires pg_net extension
    PERFORM net.http_post(
      url := edge_function_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.service_role_key', true)
      ),
      body := payload
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger (disabled by default - enable when Edge Function is deployed)
-- DROP TRIGGER IF EXISTS on_status_change ON sample_requests;
-- CREATE TRIGGER on_status_change
--   AFTER UPDATE ON sample_requests
--   FOR EACH ROW
--   EXECUTE FUNCTION notify_status_change();

-- Alternative: Use database webhooks via Supabase Dashboard
-- Go to Database > Webhooks and create a webhook that:
-- 1. Listens to UPDATE on sample_requests table
-- 2. Calls your Edge Function URL
-- 3. Filters for status changes
