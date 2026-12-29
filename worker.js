export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/chat' && request.method === 'POST') {
      const body = await request.text();
      const endpoint = 'https://api.' + 'groq.com' + '/openai/v1/chat/completions';
      const r = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + env.GROQ_API_KEY,
          'Content-Type': 'application/json'
        },
        body
      });
      return new Response(await r.text(), {
        status: r.status,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return env.ASSETS.fetch(request);
  }
};
