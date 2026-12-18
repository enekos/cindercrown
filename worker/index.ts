import { MatchRoomDO } from './MatchRoomDO.ts';

export { MatchRoomDO };

export interface Env {
  MATCH_ROOMS: DurableObjectNamespace<MatchRoomDO>;
  DB: D1Database;
  AI?: Ai;
  ASSETS: Fetcher;
}

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

function roomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  let code = '';
  for (const b of bytes) code += LETTERS[b % LETTERS.length];
  return code;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path.startsWith('/ws/')) {
      const code = path.slice(4).toUpperCase();
      if (!/^[A-Z]{4}$/.test(code)) return new Response('Bad room code', { status: 400 });
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
      return env.MATCH_ROOMS.get(env.MATCH_ROOMS.idFromName(code)).fetch(request);
    }

    if (path === '/api/rooms' && request.method === 'POST') {
      return Response.json({ code: roomCode() });
    }

    if (path === '/api/leaderboard') {
      const { results } = await env.DB.prepare(
        'SELECT players_json, total_score, ending_type, stages_cleared, created_at FROM leaderboard ORDER BY total_score DESC LIMIT 15',
      ).all();
      return Response.json({ rows: results }, { headers: { 'Cache-Control': 'public, max-age=30' } });
    }

    if (path === '/api/fallen') {
      const { results } = await env.DB.prepare(
        'SELECT stage_id, hero_class, player_name, corrupted_title, taunt_line, times_slain FROM fallen_revenants ORDER BY id DESC LIMIT 10',
      ).all();
      return Response.json({ rows: results }, { headers: { 'Cache-Control': 'public, max-age=30' } });
    }

    if (path.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
