// Entrega os vídeos em partes (HTTP 206). O iPhone só toca vídeo assim, e os
// arquivos estáticos da Cloudflare respondem sempre com o arquivo inteiro.
// Só os endereços de "run_worker_first" (wrangler.jsonc) passam por aqui.
export default {
  async fetch(pedido, env) {
    const faixa = pedido.headers.get('Range');
    const cabecalhos = new Headers(pedido.headers);
    cabecalhos.delete('Range');
    const original = await env.ASSETS.fetch(new Request(pedido, { headers: cabecalhos }));
    if (original.status !== 200 || !original.headers.get('Content-Type')?.startsWith('video/')) return original;

    const resposta = new Headers(original.headers);
    resposta.set('Accept-Ranges', 'bytes');
    const partes = pedido.method === 'GET' && /^bytes=(\d*)-(\d*)$/.exec(faixa ?? '');
    const seCondicao = pedido.headers.get('If-Range');
    const mudou = seCondicao && seCondicao !== original.headers.get('ETag');
    if (!partes || (!partes[1] && !partes[2]) || mudou) {
      return new Response(original.body, { status: 200, headers: resposta });
    }

    const dados = await original.arrayBuffer();
    const total = dados.byteLength;
    const inicio = partes[1] ? Number(partes[1]) : Math.max(total - Number(partes[2]), 0);
    const fim = partes[1] && partes[2] ? Math.min(Number(partes[2]), total - 1) : total - 1;
    if (inicio > fim) {
      resposta.set('Content-Range', `bytes */${total}`);
      resposta.delete('Content-Length');
      return new Response(null, { status: 416, headers: resposta });
    }
    resposta.set('Content-Range', `bytes ${inicio}-${fim}/${total}`);
    resposta.set('Content-Length', String(fim - inicio + 1));
    return new Response(dados.slice(inicio, fim + 1), { status: 206, headers: resposta });
  },
};
