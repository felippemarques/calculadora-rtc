# Proteção da API do regime geral: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a `/api` do regime geral passa a aceitar só pedidos com o segredo do WM10 (`X-WM10-Token`) ou com a senha do front. Na borda, o Cloudflare barra quem não vem do IP do SQL Server e não traz `Authorization`.

**Architecture:** o nginx do serviço `calculadora` confere o segredo com dois `map`. O primeiro gera `$wm10` (`ok`, `sem` ou `errado`). O segundo transforma `$wm10` em `$api_realm` (`off` ou `"Calculadora RTC"`), que vai em `auth_basic $api_realm;`. A linha do segredo é gerada na subida pelo `front/senha.sh`, a partir de `API_TOKEN_WM10`. A procedure `mkf.dbo.mkfHTTPRequest_API_Calc` passa a mandar o cabeçalho.

**Tech Stack:** nginx:stable-alpine (`front/Dockerfile`), sh, curl, T-SQL (SQL Server 2022, `sp_OAMethod` sobre `MSXML2.ServerXMLHttp`).

**Spec:** `docs/superpowers/specs/2026-12-14-protecao-api-design.md`

## Global Constraints

- O repositório é público: nada de segredo, IP ou nome do SQL Server em arquivo commitado, nem em saída de teste.
- Cabeçalho: `X-WM10-Token`. Variável: `API_TOKEN_WM10`. Segredo válido: `^[A-Za-z0-9]{32,}$`.
- Sem segredo válido, a `/api` exige a senha do front. A ausência do segredo nunca abre a API.
- `GET /api/calculadora/dados-abertos/versao` fica sem senha.
- Split payment e Simples Nacional continuam só com a senha do front. O segredo do WM10 não abre essas rotas.
- O log nunca grava o valor do segredo.
- Commit e push só com o OK do autor. Push na `main` dispara deploy no Coolify: só depois dos passos 1 e 2 da Task 3.

## Review Focus

- **Segredo certo com rota de split ou Simples:** tem de dar 401. A `location` mais específica não herda o `$api_realm`. Teste em `scripts/testar_acesso.sh` ("token não abre split").
- **Cabeçalho `X-WM10-Token` vazio (`X-WM10-Token:`):** tem de cair em `sem` e dar 401, nunca casar com um arquivo de `map` vazio. Teste "token vazio".
- **`API_TOKEN_WM10` com espaço, aspas ou `;`:** um valor desses quebraria o `map` e derrubaria o nginx. O `senha.sh` recusa, avisa no log e o nginx sobe. Verificação na Task 1, passo 6.
- **Front no navegador:** as chamadas XHR à `/api` têm de levar `Authorization`. Sem isso, a regra do Cloudflare barra o front. Verificação na Task 1, passo 7.
- **Rota de versão com query string ou barra no fim:** `location =` não casa com `/versao/`, que passa a exigir senha. É aceitável, porque o monitoramento usa o caminho exato. Fica registrado em CLAUDE.md.

---

### Task 1: trava no nginx, script de teste e documentação

**Files:**
- Create: `scripts/testar_acesso.sh`
- Modify: `front/nginx.conf` (topo do arquivo e `location /api`)
- Modify: `front/senha.sh`
- Modify: `CLAUDE.md` (seções "Comandos" e "Acesso e senha")
- Modify: `README.md` (passo 5, variáveis do Coolify)

**Interfaces:**
- Produces:
  - `scripts/testar_acesso.sh`. Entrada por variáveis de ambiente:
    - `BASE`: URL, padrão `http://localhost:8081`;
    - `TOKEN`: segredo a mandar, opcional;
    - `TOKEN_VALE`: `1` se o segredo deve ser aceito (padrão), `0` se deve ser recusado;
    - `FRONT_USUARIO` e `FRONT_SENHA`: opcionais.

    Imprime `OK`/`FALHOU <esperado> <obtido>` por verificação, sem segredos, e sai com código ≠ 0 se algo falhar. Manda o segredo e a senha ao curl por `--config -` (stdin), nunca na linha de comando.
  - Arquivo `/etc/nginx/token-wm10.map` no container, com zero ou uma linha `<segredo> ok;`.

- [ ] **Step 1: escrever `scripts/testar_acesso.sh` com estas verificações** (método GET; status esperado):

| Verificação | Rota | Credencial | Esperado |
|---|---|---|---|
| versão aberta | `/api/calculadora/dados-abertos/versao` | nenhuma | 200 |
| api sem nada | `/api/calculadora/dados-abertos/ufs` | nenhuma | 401 |
| token errado | idem | `X-WM10-Token: errado0000000000000000000000000000000` | 401 |
| token vazio | idem | `X-WM10-Token:` (vazio) | 401 |
| token | idem | `TOKEN` | 200 se `TOKEN_VALE=1`, 401 se `0` (só com `TOKEN`) |
| front na api | idem | senha do front | 200 (só com senha) |
| token não abre split | `/api/split-payment/cnpj-cpf?dataOperacao=2027-01-01` | `TOKEN` | 401 (só com `TOKEN`) |
| split sem senha | idem | nenhuma | 401 |
| split com senha | idem | senha do front | 200 (só com senha) |
| simples sem senha | `/api/calculadora/simples-nacional/atividades?data=2027-01-01` | nenhuma | 401 |
| simples com senha | idem | senha do front | 200 (só com senha) |
| front sem senha | `/` | nenhuma | 401 |

- [ ] **Step 2: rodar contra o compose local na configuração de hoje e ver falhar**

Run:
```bash
FRONT_USUARIO=teste FRONT_SENHA=<gerada> docker compose up --build -d
```
Esperar o `versao` responder 200 e rodar o script.

Expected: `FALHOU` em "api sem nada", "token errado" e "token vazio" (hoje dão 200).

- [ ] **Step 3: mudar `front/senha.sh`**

Depois da senha do front, gravar `/etc/nginx/token-wm10.map`:
- `API_TOKEN_WM10` casa com `^[A-Za-z0-9]{32,}$`: uma linha `<valor> ok;`;
- vazia: arquivo vazio e aviso `AVISO: API_TOKEN_WM10 não definida; a /api só aceita a senha do front.`;
- inválida: arquivo vazio e aviso `AVISO: API_TOKEN_WM10 inválida (só letras e números, 32 ou mais); a /api só aceita a senha do front.`.

Mesmo `chown root:nginx` e `chmod 640`. Atualizar o comentário do topo.

- [ ] **Step 4: mudar `front/nginx.conf`**

No nível `http`, antes do `server`:
- `log_format calc` com `$remote_addr`, `cf=$http_cf_connecting_ip`, `$time_local`, `"$request"`, `$status`, `$body_bytes_sent`, `wm10=$wm10` e `$request_time`;
- `map $http_x_wm10_token $wm10 { default errado; "" sem; include /etc/nginx/token-wm10.map; }`;
- `map $wm10 $api_realm { ok off; default "Calculadora RTC"; }`.

No `server`:
- `access_log /var/log/nginx/access.log calc;`;
- em `location /api`, trocar `auth_basic off;` por `auth_basic $api_realm;` e atualizar o comentário;
- nova `location = /api/calculadora/dados-abertos/versao` com `auth_basic off;` e o mesmo `proxy_pass` do regime geral.

- [ ] **Step 5: subir com segredo e rodar o script**

Run: subir o compose com `API_TOKEN_WM10=<gerado com openssl rand -hex 32>` mais a senha do front. Rodar o script com `TOKEN`, `FRONT_USUARIO` e `FRONT_SENHA`.

Expected: todas `OK`, código 0. `docker compose logs calculadora` mostra linhas com `wm10=ok`, `wm10=sem` e `wm10=errado`, sem o valor do segredo.

- [ ] **Step 6: variantes de configuração**

Run: recriar só o `calculadora` em duas variantes e rodar o script em cada uma:
- (a) sem `API_TOKEN_WM10`, script com `TOKEN=<o mesmo>` e `TOKEN_VALE=0`;
- (b) `API_TOKEN_WM10='abc def;"x'`, script sem `TOKEN`.

Expected: todas `OK` nas duas, e o aviso correspondente em `docker compose logs calculadora`. Na (b), o nginx sobe.

- [ ] **Step 7: navegador**

Abrir o front local no Chrome (você digita a senha de teste no aviso do navegador) e ir ao simulador do regime regular. Ver em `read_network_requests` as chamadas a `/api/calculadora/dados-abertos/ufs` e `/versao/status`.

Expected: status 200. Para conferir o envio de `Authorization` (aparece como REDACTED), compare com um `curl` sem senha na mesma rota, que dá 401.

- [ ] **Step 8: documentação**

- `CLAUDE.md`, "Acesso e senha": a `/api` exige `X-WM10-Token` ou a senha do front; `versao` é aberta (caminho exato); fica fechada sem `API_TOKEN_WM10`; o log traz `cf=` e `wm10=`.
- `CLAUDE.md`, "Comandos": `scripts/testar_acesso.sh`.
- `CLAUDE.md`: a expressão do Cloudflare, com `<IP do SQL Server>` no lugar do IP.
- `README.md`, passo 5: incluir `API_TOKEN_WM10`.

- [ ] **Step 9: derrubar o compose local e pedir OK para commit**

Commit sugerido:
```bash
git add front/nginx.conf front/senha.sh scripts/testar_acesso.sh CLAUDE.md README.md docs/superpowers
git commit -m "ADD: /api do regime geral só com o segredo do WM10 ou a senha do front"
```
Sem push até a Task 3.

### Task 2: procedure manda o cabeçalho (repositório WM10)

**Files:**
- Create: `C:\dev\wm10.com.br\app\database\2026-12-14_calc_token_wm10.sql`. Codificação Windows-1252 e CRLF, como `2026-10-21_rtc_erro_detail.sql`.

**Interfaces:**
- Consumes: nome do cabeçalho `X-WM10-Token`, da Task 1.
- Produces: `ALTER PROCEDURE [dbo].[mkfHTTPRequest_API_Calc]` no banco `mkf`, com o literal `<SEGREDO>`.

- [ ] **Step 1: base**

Partir da definição de produção (`sys.sql_modules` em `mkf`, lida com o login de leitura). Ela já foi conferida igual ao `mkf.sql`, fora espaços.

> Revisão final: o segredo foi para a tabela `mkf.dbo.mkfCalculadora_token` (`INSERT` com o marcador, depois `DENY ... TO public`). A procedure lê a tabela para `@token`. O texto da procedure vai para os dumps versionados do `mkf.sql`.

- [ ] **Step 2: escrever o script**

- `USE mkf; GO`.
- Comentário de topo: o que muda, trocar `<SEGREDO>` pelo valor de `API_TOKEN_WM10` antes de rodar, e não commitar o valor.
- `ALTER PROCEDURE` com o corpo de produção e um bloco novo logo depois do `setRequestHeader` do `Content-Type`:
  - `EXEC @hResult = sp_OAMethod @objectID, 'setRequestHeader', null, 'X-WM10-Token', '<SEGREDO>'`;
  - o mesmo tratamento de erro do bloco anterior, com `FailPoint` e `@Erro` = `'SetRequestHeader X-WM10-Token failed'`.
- No fim, uma conferência: `SELECT` que mostra se a definição contém `X-WM10-Token` e não contém `<SEGREDO>`.

- [ ] **Step 3: conferir**

Run: diff entre a definição de produção e o corpo do script, normalizando espaços.

Expected: só `CREATE` → `ALTER` e o bloco novo.

- [ ] **Step 4: pedir OK para commit no repositório WM10**

Commit sugerido:
```bash
git add app/database/2026-12-14_calc_token_wm10.sql
git commit -m "ADD: mkfHTTPRequest_API_Calc manda X-WM10-Token para a calculadora"
```
O autor aplica no `mkf` com o valor real.

### Task 3: troca em produção (autor + Claude)

- [ ] **Step 1 (autor):** gerar o segredo (`openssl rand -hex 32`) e definir `API_TOKEN_WM10` no Coolify, serviço `calculadora`, **sem refazer o deploy**.
- [ ] **Step 2 (autor):** aplicar `2026-12-14_calc_token_wm10.sql` no `mkf` com o mesmo valor. A conferência do fim tem de mostrar `X-WM10-Token` presente e `<SEGREDO>` ausente.
- [ ] **Step 3 (Claude):** push da Task 1 e esperar o deploy (`/` responde 401 e `versao` responde 200 com 1.7.3/V0074).
  - Logo depois, o autor procura `AVISO: API_TOKEN_WM10` no log de subida. Se aparecer, rollback na hora, sem esperar o tráfego do WM10. O Coolify pode só levar uma variável nova depois de um "Reload compose".
- [ ] **Step 4 (Claude):** rodar `BASE=https://calc.wm10.cloud scripts/testar_acesso.sh` sem `TOKEN` e sem senha. Expected: todas `OK`.
- [ ] **Step 5 (autor):** no log do serviço `calculadora` no Coolify, confirmar POST `/api/calculadora/regime-geral` com `wm10=ok` e status 200, e anotar o `cf=` dessas linhas, que é o IP do SQL Server.
  - Se houver `wm10=errado` ou `sem` nos POST do WM10: rollback com `git revert` + push.
- [ ] **Step 6 (autor):** criar no Cloudflare (zona `wm10.cloud`) a regra personalizada do WAF, ação Block, com a expressão do `CLAUDE.md` (seção "Acesso e senha").
  - A expressão usa `lower()` no nome do cabeçalho. Por HTTP/2 os nomes chegam em minúsculas, e sem `lower()` a regra barra o front.
  - Pôr todos os `cf=` distintos das linhas `wm10=ok`, porque o SQL Server pode sair por IPv4 e por IPv6.
  - Se o painel recusar `starts_with`, usar `http.request.uri.path wildcard r"/api*"`.

- [ ] **Step 7 (Claude):** da máquina local, conferir três respostas:
  - `/api/...` sem nada: bloqueio do Cloudflare (403);
  - com `Authorization` falso: 401 do nginx;
  - `versao`: 200.

  O autor confirma uma nota emitida com IBS/CBS.
- [ ] **Step 8 (Claude):** atualizar o #79 do Dash do CTO e seguir para a parte 2 (Google Cloud).
