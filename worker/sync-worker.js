// Cloudflare Worker: giữ token GitHub bí mật và kích hoạt workflow khi bấm "Cập nhật ngay"
const COOLDOWN_MINUTES = 10;

export default {
  async fetch(request, env) {
    const headers = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    };
    const reply = (status, error) => Response.json({ error }, { status, headers });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST' || request.headers.get('Origin') !== env.ALLOWED_ORIGIN) {
      return reply(403, 'Không được phép.');
    }

    const base = `https://api.github.com/repos/${env.REPO}/actions/workflows/deploy.yml`;
    const github = (path, init = {}) =>
      fetch(base + path, {
        ...init,
        headers: {
          Authorization: `Bearer ${env.GITHUB_TOKEN}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'cinepulse-sync',
        },
      });

    const list = await github('/runs?per_page=1');
    if (!list.ok) return reply(502, `GitHub trả về mã ${list.status}. Kiểm tra token và REPO.`);
    const last = (await list.json()).workflow_runs?.[0];
    if (last && last.status !== 'completed') return reply(409, 'Đang cập nhật sẵn.');
    if (last && Date.now() - Date.parse(last.created_at) < COOLDOWN_MINUTES * 60_000) {
      return reply(429, `Vừa cập nhật xong, hãy thử lại sau ${COOLDOWN_MINUTES} phút.`);
    }

    const run = await github('/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main' }) });
    if (!run.ok) return reply(502, `Không chạy được workflow (mã ${run.status}).`);
    return reply(202, null);
  },
};
