# Worker do Cloudflare: api-calc.wm10.cloud

O `worker.js` recebe os pedidos de `api-calc.wm10.cloud` e repassa ao Cloud Run (serviço `calculadora-regime-geral`, URL `run.app`). Ele acrescenta o cabeçalho `X-Origem-Cloudflare`, que o gateway do Google exige, e `X-Cliente-IP` com o IP do cliente. A regra de IP do WAF da zona roda antes do Worker.

O repositório é público. A URL do `run.app` traz o número do projeto, e o segredo não pode aparecer. Por isso os dois ficam só no painel do Cloudflare.

## Publicar ou atualizar

1. No painel do Cloudflare, abra **Workers & Pages → Create → Worker**. Na primeira vez, dê o nome `calculadora-api`; depois disso, abra o Worker existente.
2. Em **Edit code**, cole o conteúdo de `cloudflare/worker.js` e clique em **Deploy**.
3. Em **Settings → Variables and Secrets**, configure:
   - **Variável `RUN_APP_URL`:** a URL do serviço. Pegue com `gcloud run services describe calculadora-regime-geral --region=southamerica-east1 --format='value(status.url)'`.
   - **Segredo `ORIGEM_CLOUDFLARE`:** o mesmo valor gravado no segredo `origem-cloudflare` do Google.
4. Em **Settings → Domains & Routes → Add → Custom domain**, informe `api-calc.wm10.cloud`. O Cloudflare cria o DNS e o certificado.
   - Na mesma tela, **desligue `workers.dev` e `Preview URLs`**. Nesses endereços a regra de IP da zona não vale. O código já recusa (404) qualquer host que não seja `api-calc.wm10.cloud`, mas desligar fecha a porta de vez.
5. Em **Security → Security rules**, crie uma regra própria para `api-calc`. A da parte 1 fica só para `calc.wm10.cloud`.
   - Não copie a regra da parte 1: ela deixa passar quem traz `Authorization`, por causa do front, e em `api-calc` não há front.
   - **Nome:** `Calculadora RTC - api-calc só WM10`.
   - **Ação:** Block, em primeiro lugar na lista.
   - **Expressão** (troque `<IP do SQL Server>` pelo mesmo IP da regra da parte 1):

   ```
   (http.host eq "api-calc.wm10.cloud" and not ip.src in {<IP do SQL Server>} and http.request.uri.path ne "/api/calculadora/dados-abertos/versao")
   ```

   A regra bloqueia tudo em `api-calc` que não venha do SQL Server, exceto a `versao`, que o build do Google usa para comparar versões. O Worker também recusa (404) qualquer caminho fora de `/api/`.

## Conferir

```bash
ESCOPO=api BASE=https://api-calc.wm10.cloud scripts/testar_acesso.sh
```

Resultados esperados:
- **De qualquer IP que não seja o do SQL Server:** toda a `/api` dá 403 do Cloudflare, mesmo com `Authorization`.
- **`versao`:** 200.

Sem a variável ou sem o segredo, o Worker responde 503.

Limite do plano grátis: 100 mil pedidos por dia.
