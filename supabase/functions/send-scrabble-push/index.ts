import { createClient } from 'jsr:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { roomId, targetSeat, title, body, url } = await req.json();

    const vapidPub = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
    const vapidPriv = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
    const vapidSub = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@myfriendsaretulpas.com';
    if (!vapidPub || !vapidPriv) {
      throw new Error('Missing VAPID_PUBLIC_KEY or VAPID_PRIVATE_KEY secret');
    }
    webpush.setVapidDetails(vapidSub, vapidPub, vapidPriv);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: subs, error } = await supabase
      .from('scrabble_push_subs')
      .select('endpoint, subscription')
      .eq('room_id', roomId)
      .eq('seat', targetSeat);

    if (error) throw new Error(`DB query failed: ${error.message}`);

    const payload = JSON.stringify({
      title: title || 'Bone & Tile — Your Turn',
      body: body || 'Your opponent made a move.',
      url: url || `/?tiles=${roomId}`,
      tag: `scrabble-${roomId}`,
    });

    const results: Array<{ endpoint: string; ok: boolean; error?: string }> = [];
    for (const row of subs ?? []) {
      try {
        await webpush.sendNotification(row.subscription, payload);
        results.push({ endpoint: row.endpoint.slice(0, 40), ok: true });
      } catch (err: unknown) {
        const status = (err as { statusCode?: number })?.statusCode;
        const msg = err instanceof Error ? err.message : JSON.stringify(err);
        console.error('webpush failed:', status, msg);
        results.push({ endpoint: row.endpoint.slice(0, 40), ok: false, error: `${status ?? ''} ${msg}` });
        if (status === 404 || status === 410) {
          await supabase
            .from('scrabble_push_subs')
            .delete()
            .eq('room_id', roomId)
            .eq('seat', targetSeat)
            .eq('endpoint', row.endpoint);
        }
      }
    }

    return new Response(JSON.stringify({ sent: subs?.length ?? 0, results }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.stack || err.message : JSON.stringify(err);
    console.error('send-scrabble-push error:', msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
