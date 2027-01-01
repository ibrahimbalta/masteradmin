// Supabase Edge Function: Lemon Squeezy Subscription Webhook
// Deploy with: supabase functions deploy lemon-webhook
// Required secrets: LEMON_SQUEEZY_WEBHOOK_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifySignature(rawBody: string, signature: string, secret: string): Promise<boolean> {
  if (!signature || !secret) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(rawBody));
  const computed = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return timingSafeEqualStr(computed, signature.toLowerCase());
}

function resolvePlanFromVariant(variantName: string): 'pro' | 'agency' {
  return variantName.toLowerCase().includes('agency') || variantName.toLowerCase().includes('ajans')
    ? 'agency'
    : 'pro';
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const secret = Deno.env.get('LEMON_SQUEEZY_WEBHOOK_SECRET') ?? '';
  const signature = req.headers.get('X-Signature') ?? '';
  const rawBody = await req.text();

  if (!secret || !(await verifySignature(rawBody, signature, secret))) {
    return new Response('Invalid signature', { status: 401 });
  }

  let event: Record<string, any>;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return new Response('Invalid JSON payload', { status: 400 });
  }
  const eventName: string = event?.meta?.event_name ?? '';
  const userId: string | undefined = event?.meta?.custom_data?.user_id;
  const attrs = event?.data?.attributes ?? {};

  if (!userId) {
    return new Response('Missing custom_data.user_id', { status: 200 });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  );

  if (
    eventName === 'subscription_created' ||
    eventName === 'subscription_updated' ||
    eventName === 'subscription_resumed'
  ) {
    const isActive = attrs.status === 'active' || attrs.status === 'on_trial';
    const plan = isActive ? resolvePlanFromVariant(String(attrs.variant_name ?? '')) : 'starter';

    const { error } = await supabase
      .from('profiles')
      .update({
        plan,
        lemon_customer_id: String(attrs.customer_id ?? ''),
        lemon_subscription_id: String(event?.data?.id ?? ''),
        subscription_status: String(attrs.status ?? 'active'),
        current_period_end: attrs.renews_at ?? attrs.ends_at ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);
    if (error) {
      return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }
  } else if (eventName === 'subscription_expired' || eventName === 'subscription_cancelled') {
    const { error } = await supabase
      .from('profiles')
      .update({
        plan: 'starter',
        subscription_status: String(attrs.status ?? 'cancelled'),
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);
    if (error) {
      return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
