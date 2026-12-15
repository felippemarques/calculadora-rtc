// Worker do Cloudflare no domínio api-calc.wm10.cloud: repassa cada pedido ao Cloud Run (URL run.app)
// e acrescenta o cabeçalho de origem que o gateway do Google exige (gcp/gateway/nginx.conf). A regra
// de IP do WAF do Cloudflare roda antes do Worker.
//
// Configuração no painel do Cloudflare, e não no código, porque o repositório é público:
//   RUN_APP_URL        variável: URL do serviço calculadora-regime-geral (gcloud run services describe)
//   ORIGEM_CLOUDFLARE  segredo: o mesmo valor do segredo origem-cloudflare do Google
export default {
  async fetch(request, env) {
    if (!env.RUN_APP_URL || !env.ORIGEM_CLOUDFLARE) {
      return new Response("Worker sem configuração\n", { status: 503 });
    }

    const entrada = new URL(request.url);
    // Só pelo domínio api-calc.wm10.cloud, onde vale a regra de IP do WAF da zona. No *.workers.dev e nas
    // URLs de preview do Worker essa regra não existe (desligue-as também no painel).
    if (entrada.hostname !== "api-calc.wm10.cloud") {
      return new Response("Não encontrado\n", { status: 404 });
    }
    // Só a /api do regime geral existe no Google. O resto volta 404 sem acordar o Cloud Run: robôs em
    // "/" e "/.env", e caminhos como "//api/...", que escapam do "/api*" da regra de IP do WAF.
    if (!entrada.pathname.startsWith("/api/")) {
      return new Response("Não encontrado\n", { status: 404 });
    }
    // Destino montado sobre a origem fixa: com new URL(caminho, base), um caminho como
    // "//outro.host/x" trocaria o host e o segredo iria para fora.
    const base = new URL(env.RUN_APP_URL);
    const destino = new URL(base.origin);
    destino.pathname = entrada.pathname;
    destino.search = entrada.search;
    if (destino.origin !== base.origin) {
      return new Response("Pedido inválido\n", { status: 400 });
    }

    const cabecalhos = new Headers(request.headers);
    cabecalhos.delete("host");
    cabecalhos.set("X-Origem-Cloudflare", env.ORIGEM_CLOUDFLARE);
    // Cabeçalho próprio: o Cloudflare pode reescrever os CF-* no repasse.
    cabecalhos.set("X-Cliente-IP", request.headers.get("CF-Connecting-IP") || "");

    return fetch(destino, {
      method: request.method,
      headers: cabecalhos,
      body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
      redirect: "manual",
    });
  },
};
