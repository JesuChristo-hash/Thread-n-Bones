import { createClient } from 'jsr:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@myfriendsaretulpas.com',
  Deno.env.get('VAPID_PUBLIC_KEY') ?? '',
  Deno.env.get('VAPID_PRIVATE_KEY') ?? ''
);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { roomId, targetSeat, title, body, url } = await req.json();
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: subs, error } = await supabase
      .from('scrabble_push_subs')
      .select('endpoint, subscription')
      .eq('room_id', roomId)
      .eq('seat', targetSeat);

    if (error) throw error;

    const payload = JSON.stringify({
      title: title || 'Bone & Tile — Your Turn',
      body: body || 'Your opponent made a move.',
      url: url || `/?tiles=${roomId}`,
      tag: `scrabble-${roomId}`,
    });

    await Promise.all(
      (subs ?? []).map(async (row) => {
        try {
          await webpush.sendNotification(row.subscription, payload);
        } catch (err: unknown) {
          const status = (err as { statusCode?: number })?.statusCode;
          if (status === 404 || status === 410) {
            await supabase
              .from('scrabble_push_subs')
              .delete()
              .eq('room_id', roomId)
              .eq('seat', targetSeat)
              .eq('endpoint', row.endpoint);
          }
        }
      })
    );

    return new Response(JSON.stringify({ sent: subs?.length ?? 0 }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
