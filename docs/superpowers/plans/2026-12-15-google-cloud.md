# API do regime geral no Google Cloud: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a API do regime geral responde pelo Cloud Run (São Paulo) de segunda a sábado, das 7h às 20h. Fora desse horário responde pela Hostinger. A procedure do WM10 troca de servidor nos dois sentidos, a custo de R$ 0 a 10 por mês.

**Architecture:**
- **Cloud Run:** um serviço sem instância mínima, com dois containers: `gateway` (nginx, porta 8080) e `regime-geral` (jar, porta 8090).
- **Entrada:** `api-calc.wm10.cloud` é domínio de um Worker do Cloudflare. O Worker acrescenta `X-Origem-Cloudflare` e repassa ao `run.app`.
- **Aquecimento:** o Cloud Scheduler chama a rota `versao` no horário comercial.
- **Deploy:** o Cloud Build publica a cada push na `main`, como o Coolify faz na Hostinger.
- **Troca de servidor:** a `mkf.dbo.mkfHTTPRequest_API_Calc` decide o principal pela hora, repete no estepe, registra o desvio e tem um disjuntor de 2 minutos.

**Tech Stack:** Cloud Run (YAML Knative v1), Cloud Build, Artifact Registry, Secret Manager, Cloud Scheduler, Cloud Monitoring e Logging, Billing Budgets, `gcloud` 596; nginx:stable-alpine; Cloudflare Workers (JS); SQL Server 2022 (T-SQL, `sp_OA*` com `MSXML2.ServerXMLHttp`).

**Spec:** `docs/superpowers/specs/2026-12-15-google-cloud-design.md`

## Global Constraints

- **Repositório público:** nada de segredo, IP do SQL Server, ID ou número do projeto, URL do `run.app` ou conta de faturamento em arquivo commitado ou em saída de teste. O `gcp/criar.sh` lê o projeto do `gcloud config`.
- **Nomes:**
  - serviço Cloud Run: `calculadora-regime-geral`, região `southamerica-east1`;
  - host do Google: `api-calc.wm10.cloud`;
  - cabeçalhos: `X-WM10-Token`, `X-Origem-Cloudflare`, `X-Cliente-IP`;
  - variáveis: `API_TOKEN_WM10` e `ORIGEM_CLOUDFLARE`, segredos de letras e números com 32 a 100 caracteres.
- **Cloud Run:**
  - mínimo 0 e máximo 2 instâncias, cobrança por pedido, startup CPU boost;
  - `regime-geral` com 1 vCPU e 2 GiB, `SERVER_PORT=8090`, `JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=75`;
  - ingress `all`, com a URL `run.app` ligada.
- **Janela:** segunda a sábado, das 07:00 às 19:59:59, horário de Brasília. O Scheduler usa `*/5 6-19 * * 1-6`, fuso `America/Sao_Paulo`.
- **Tempos (ms):**
  - Google como principal: 5000, 5000, 10000, 15000;
  - Google como estepe: 5000, 5000, 10000, 60000;
  - Hostinger: 30000 nos quatro.
- **Repetição no estepe:** falha de envio, status 5xx, 401 ou 403. Status 400, 404 e 422 voltam como estão. O disjuntor dura 2 minutos.
- **Gateway no Google:**
  - `versao` aberta;
  - resto de `/api`: 403 sem `X-Origem-Cloudflare` certo, 401 sem token certo ou com `Authorization`;
  - outras rotas: 404;
  - não repassa os dois cabeçalhos secretos à API.
- **Orçamento:** alerta em R$ 20 por mês.
- **Commit e push só com o OK do autor.** Push na `main` publica na Hostinger, com uns 20 s de queda da `/api`, e, depois da Task 2, também no Google.
- **Comandos `gcloud` que criam algo cobrável:** pedir confirmação ao autor antes de cada passo.

## Review Focus

- **JVM fria no horário comercial:** a nota espera no máximo uns 15 s e vai para a Hostinger. O disjuntor evita que as notas seguintes esperem. Teste na Task 4 (lógica do disjuntor no SQL local) e no ensaio da Task 5.
- **Virada de horário (19:59 → 20:00, sábado → domingo, segunda 06:59 → 07:00):** a procedure escolhe o principal certo. Teste da função de janela na Task 4, com essas horas.
- **Cabeçalho `X-Origem-Cloudflare` vazio, errado ou ausente no `run.app`:** a `/api` dá 403, e a `versao` continua 200. Teste no `testar_acesso.sh`, modo Google (Task 1).
- **Variável de segredo ausente no Cloud Run:** a `/api` fecha (403 ou 401), e a `versao` responde, para o aquecimento não alarmar à toa. Teste na Task 1, variante sem variáveis.
- **Build do Google falhando, ou versões diferentes:** o check vermelho aparece no GitHub. Verificação na Task 5, depois do primeiro deploy.

---

### Task 1: gateway do Google e script do segredo compartilhado

**Files:**
- Create: `front/token-wm10.sh`. É a parte do segredo que hoje está no `front/senha.sh`, com a mesma validação e os mesmos avisos.
- Modify: `front/senha.sh` (fica só com a senha do front) e `front/Dockerfile` (copia `token-wm10.sh` para `/docker-entrypoint.d/41-token-wm10.sh`).
- Create: `gcp/gateway/Dockerfile`, `gcp/gateway/Dockerfile.dockerignore`, `gcp/gateway/nginx.conf` e `gcp/gateway/origem.sh`.
- Create: `gcp/teste-local.yml`. Compose de teste que imita o Cloud Run: o `gateway` usa `network_mode: service:regime-geral`, e a porta 8082 da máquina vai para a 8080.
- Modify: `scripts/testar_acesso.sh` (modo `ESCOPO=api` e variável `ORIGEM`).

**Interfaces:**
- Produces:
  - Imagem `gateway`, construída com `docker build -f gcp/gateway/Dockerfile .` a partir da raiz. Lê `API_TOKEN_WM10` e `ORIGEM_CLOUDFLARE` e encaminha para `127.0.0.1:8090`.
  - `/etc/nginx/token-wm10.map`, gerado pelo `token-wm10.sh`, e `/etc/nginx/origem.map`, gerado pelo `origem.sh`. Cada um tem zero ou uma linha `<valor> ok;`.
  - `scripts/testar_acesso.sh`:
    - `ESCOPO=api` testa só a `/api` e a `versao`;
    - `ORIGEM=<valor>` acrescenta `X-Origem-Cloudflare` a todo pedido, imitando o Worker.

- [ ] **Step 1: estender o `testar_acesso.sh`.**

  Com `ESCOPO=api`, rodar só estas verificações. `ORIGEM`, quando definida, vai em todos os pedidos, pelo `--config -`:

| Verificação | Rota | Credencial | Esperado |
|---|---|---|---|
| versão aberta | `versao` | nenhuma | 200 |
| versão aberta sem origem | `versao` | nenhuma, sem `ORIGEM` | 200 |
| api sem nada | `ufs` | nenhuma | recusado |
| token errado | `ufs` | token errado | recusado |
| token vazio | `ufs` | `X-WM10-Token;` | recusado |
| Authorization falso | `ufs` | `Authorization: Basic Og==` | recusado |
| token | `ufs` | `TOKEN` | 200 se `TOKEN_VALE=1` (só com `TOKEN`) |
| token com Authorization falso | `ufs` | `TOKEN` + `Authorization` | recusado (só com `TOKEN`) |
| token sem origem | `ufs` | `TOKEN`, sem `ORIGEM` | 403 (só com `TOKEN` e `ORIGEM`) |
| origem errada | `ufs` | `TOKEN` + origem errada | 403 (só com `TOKEN` e `ORIGEM`) |

  O modo padrão (Hostinger) continua igual.

- [ ] **Step 2: ver falhar.** Subir `gcp/teste-local.yml`, que ainda não existe, e rodar `ESCOPO=api BASE=http://localhost:8082 ORIGEM=… TOKEN=…`.

  Expected: falha de conexão, porque o compose e o gateway não existem.

- [ ] **Step 3: tirar a parte do segredo do `senha.sh`.**
  - Criar `front/token-wm10.sh` com o mesmo texto e a mesma validação de hoje (`^[A-Za-z0-9]{32,100}$`) e os mesmos avisos.
  - Ajustar o `front/Dockerfile`.
  - Expected (regressão da Hostinger): com o compose da raiz, o `scripts/testar_acesso.sh` padrão e as variantes sem segredo e com segredo inválido passam como na parte 1.

- [ ] **Step 4: gateway.**
  - **`gcp/gateway/nginx.conf`:**
    - `listen 8080`, `upstream` em `127.0.0.1:8090`;
    - maps `$wm10` (como na Hostinger) e `$origem` (`origem.map`, padrão `errado`, `""` → `sem`);
    - `location = /api/calculadora/dados-abertos/versao` aberta;
    - `location /api`: `if ($origem != ok) { return 403; }`, depois `if ($api_ok != 1) { return 401; }`, com `$api_ok` vindo de `map "$wm10:$http_authorization"` (`"ok:"` → 1);
    - `location /` → 404;
    - `proxy_set_header X-WM10-Token ""; proxy_set_header X-Origem-Cloudflare "";`;
    - `log_format` com `cf=$http_x_cliente_ip`, `wm10=$wm10` e `origem=$origem`;
    - `map_hash_bucket_size 128`.
  - **`gcp/gateway/origem.sh`:** mesma validação do segredo do WM10, sobre `ORIGEM_CLOUDFLARE`, com aviso próprio.
  - **`gcp/gateway/Dockerfile`:** nginx:stable-alpine; copia `nginx.conf`, `origem.sh` e `front/token-wm10.sh` para o `docker-entrypoint.d`.
  - **`Dockerfile.dockerignore`:** deixa entrar só esses arquivos.

- [ ] **Step 5: compose de teste e GREEN.**
  - `gcp/teste-local.yml`:
    - `regime-geral` na imagem da raiz, com `command: ["api-regime-geral"]`, `SERVER_PORT=8090` e `ports: "127.0.0.1:8082:8080"`;
    - `gateway` com `network_mode: service:regime-geral`, recebendo `API_TOKEN_WM10` e `ORIGEM_CLOUDFLARE`.
  - Run: `ESCOPO=api BASE=http://localhost:8082 ORIGEM=… TOKEN=… scripts/testar_acesso.sh`.
  - Expected: tudo `OK`. O log mostra `wm10=` e `origem=`, sem os valores.

- [ ] **Step 6: variantes.** Recriar o `gateway` sem as duas variáveis e depois com valores inválidos.

  Expected: a `versao` responde 200, a `/api` é recusada, o aviso aparece no log e o nginx sobe.

- [ ] **Step 7: pedir OK de commit** (sem push).

### Task 2: Cloud Run, Cloud Build e criação no Google

**Files:**
- Create: `gcp/service.yaml`. Serviço Knative v1 com:
  - anotações `autoscaling.knative.dev/minScale: "0"`, `maxScale: "2"` e `run.googleapis.com/startup-cpu-boost: "true"`;
  - `run.googleapis.com/container-dependencies: '{"gateway":["regime-geral"]}'`;
  - ingress `all`;
  - containers `gateway` (porta 8080, env pelos segredos `api-token-wm10` e `origem-cloudflare`, `latest`) e `regime-geral` (env, startup probe HTTP em 8090 na `versao`, 1 vCPU e 2Gi);
  - imagens com marcadores `IMAGEM_GATEWAY` e `IMAGEM_REGIME_GERAL`.
- Create: `cloudbuild.yaml`, na raiz. Passos:
  1. build e push das duas imagens para `southamerica-east1-docker.pkg.dev/$PROJECT_ID/calculadora`, com tag `$SHORT_SHA`;
  2. troca os marcadores pelos digests e roda `gcloud run services replace`;
  3. roda `gcp/comparar_versao.sh`.
- Create: `gcp/comparar_versao.sh`. Espera até 6 min, consultando a cada 30 s. Compara `versaoApp` e `versaoDb` de `https://calc.wm10.cloud` e `https://api-calc.wm10.cloud`. Sai com código 1 se forem diferentes no fim. Enquanto o `api-calc` não existir, passa com aviso.
- Create: `gcp/criar.sh`, com subcomandos idempotentes.
  - Lê `PROJETO` do `gcloud config`; segredos de `API_TOKEN_WM10` e `ORIGEM_CLOUDFLARE`; e-mail de alerta de `ALERTA_EMAIL`.
  - `apis`: liga `run`, `cloudbuild`, `artifactregistry`, `secretmanager`, `cloudscheduler`, `monitoring`, `logging` e `billingbudgets`.
  - `registro`: repositório Docker `calculadora`, com política de limpeza que guarda as 3 versões mais novas.
  - `segredos`: cria ou adiciona versão, passando o valor por stdin (`--data-file=-`).
  - `contas`:
    - SA `calculadora-run` com `secretmanager.secretAccessor`;
    - SA `calculadora-build` com `run.admin`, `artifactregistry.writer`, `iam.serviceAccountUser` sobre `calculadora-run` e `logging.logWriter`.
  - `orcamento`: R$ 20, avisos a 50%, 90% e 100%.
  - `gatilho`: Cloud Build, depois que o autor conectar o GitHub.
  - `agendador`: `aquecer-regime-geral`, GET na `versao` do `run.app`, no cron e fuso da Global Constraints.
  - `alerta`: canal de e-mail e política sobre o log de erro do job `aquecer-regime-geral`.
  - Não imprime segredo.
- Modify: `.dockerignore`, para excluir `gcp/` e `cloudflare/`.

**Interfaces:**
- Consumes: imagem `gateway` (Task 1).
- Produces:
  - serviço `calculadora-regime-geral`;
  - `run.app` lido com `gcloud run services describe … --format='value(status.url)'`, nunca gravado no repositório.

- [ ] **Step 1: validação local.**
  - `gcp/service.yaml` e `cloudbuild.yaml` passam num parser YAML (`python -I -c "import yaml…"` ou leitura equivalente).
  - `bash -n` nos scripts.
  - Expected: sem erro.
- [ ] **Step 2: `comparar_versao.sh` contra produção.** Com `api-calc` ainda inexistente, roda e passa com aviso, saindo com 0.
- [ ] **Step 3: pedir OK de commit** (sem push). A execução real é na Task 5.

### Task 3: Worker do Cloudflare

**Files:**
- Create: `cloudflare/worker.js`. `export default { async fetch(request, env) }`:
  - monta a URL `env.RUN_APP_URL` + caminho + query;
  - copia método, cabeçalhos e corpo;
  - define `X-Origem-Cloudflare: env.ORIGEM_CLOUDFLARE` e `X-Cliente-IP: request.headers.get("CF-Connecting-IP")`;
  - remove `Host`;
  - devolve a resposta do Cloud Run sem mudança;
  - sem `RUN_APP_URL` ou `ORIGEM_CLOUDFLARE`, responde 503.
- Create: `cloudflare/README.md` (como publicar no painel: variável `RUN_APP_URL`, segredo `ORIGEM_CLOUDFLARE`, domínio personalizado `api-calc.wm10.cloud`).

- [ ] **Step 1:** `node --check cloudflare/worker.js`. Expected: sem erro.
- [ ] **Step 2: teste local com Node 18+.** Chamar `fetch` do módulo com um `env` falso apontando para `http://localhost:8082`, o compose da Task 1.
  - Expected: `ufs` com token dá 200, e o gateway viu a origem `ok`.
  - Sem `env.ORIGEM_CLOUDFLARE`: 503.
- [ ] **Step 3: pedir OK de commit.**

### Task 4: procedure com principal por horário e estepe (repositório WM10)

**Files:**
- Create: `C:\dev\wm10.com.br\app\database\2026-12-15_calc_google_estepe.sql` (Windows-1252, CRLF, `USE mkf`). Cria:
  - **`dbo.mkfCalculadora_reserva`:** `id`, `data DATETIME2 DEFAULT SYSDATETIME()`, `falhou` (`'google'`/`'hostinger'`), `url`, `status INT NULL` e `erro`.
  - **`dbo.mkfCalculadora_config`:** uma linha, `google_ligado BIT`, que vale 1 ao criar.
  - **`dbo.mkfCalculadora_principal(@agora DATETIMEOFFSET) RETURNS VARCHAR(10)`:** devolve `'google'` na janela e com `google_ligado = 1`, senão `'hostinger'`. Calcula a hora de Brasília com `AT TIME ZONE 'E. South America Standard Time'` e o dia da semana por `DATEDIFF(DAY, '19000101', …) % 7`, em que 0 é segunda.
  - **`dbo.mkfHTTPRequest_API_Calc_tentativa`:** `(@URI, @methodName, @requestBody, @receive_ms INT, @status INT OUTPUT, @ResponseJson OUTPUT, @Erro OUTPUT)`. Uma tentativa só, com o corpo de produção de hoje.
    - Tempos: resolve, connect e send como na Global Constraints, conforme o `@receive_ms`.
    - Grava `@Erro` antes do `goto` em toda falha.
    - Lê o segredo de `mkfCalculadora_token`.
  - **`ALTER` da `dbo.mkfHTTPRequest_API_Calc`, com a mesma assinatura:**
    - sem o gatilho de URL: uma tentativa, como hoje;
    - com o gatilho: principal pela função; disjuntor (`EXISTS` em `mkfCalculadora_reserva` com `falhou` = principal e `data` > agora − 2 min); tentativa; desvio e repetição conforme a Global Constraints;
    - devolve a última tentativa.

**Interfaces:**
- Consumes: `mkf.dbo.mkfCalculadora_token` (parte 1), host `api-calc.wm10.cloud`.
- Produces: tabelas e funções acima; desligar o Google com `UPDATE dbo.mkfCalculadora_config SET google_ligado = 0`.

- [ ] **Step 1: testes de lógica em T-SQL, no SQL Server local do Docker (`wm10-mssql`), num banco de teste.** Sem `sp_OA`, que não existe no Linux. Testes:
  - `mkfCalculadora_principal` para:
    - segunda 06:59 → hostinger;
    - segunda 07:00 → google;
    - sábado 19:59 → google;
    - sábado 20:00 → hostinger;
    - domingo 12:00 → hostinger;
    - quarta 12:00 com `google_ligado = 0` → hostinger;
    - os mesmos instantes em UTC: o resultado tem de ser igual.
  - Disjuntor: com uma linha `falhou='google'` de 1 min atrás, vai direto ao estepe; de 3 min atrás, tenta o principal. A decisão do disjuntor é extraída numa expressão testável ou numa função.

  Expected antes de criar os objetos: erro de objeto inexistente.
- [ ] **Step 2: escrever o script e rodar os testes.** Expected: todos verdes.
- [ ] **Step 3: conferir o `ALTER`** contra a definição de produção, lida com o login de leitura. Mudam só a orquestração nova e a chamada à auxiliar; o corpo de tentativa é o de hoje.
- [ ] **Step 4: pedir OK de commit**, num branch novo a partir do `origin/master`.

  Se o SQL local não estiver acessível sem credencial nova, registrar a decisão e validar a lógica no `EXEC` da Task 5, dentro e fora da janela.

### Task 5: troca em produção (Claude + autor)

- [ ] **1. Commit e push** das Tasks 1–3, com OK do autor.
  - Expected: a Hostinger continua verde no `testar_acesso.sh` padrão.
- [ ] **2. Criação no Google.** Pedir confirmação a cada passo e rodar `gcp/criar.sh` com `apis`, `registro`, `segredos`, `contas` e `orcamento`.
  - Os segredos e o `ALERTA_EMAIL` são passados pelo autor no ambiente do comando.
  - O `API_TOKEN_WM10` é o mesmo do Coolify.
- [ ] **3. GitHub.** O autor conecta o repositório ao Cloud Build (2ª geração, no console). O Claude roda `criar.sh gatilho` e dispara o primeiro build com `gcloud builds triggers run calculadora-main --region=southamerica-east1 --branch=main`. O `gcloud builds submit` deixa `SHORT_SHA` vazio.
  - Expected: serviço publicado;
  - `run.app` na `versao`: 200;
  - `run.app` na `/api`: 403;
  - o passo 3 do build passa com aviso (`api-calc` ainda não existe).
- [ ] **4. Cloudflare (autor, com o roteiro do `cloudflare/README.md`):**
  - Worker com a variável e o segredo;
  - domínio personalizado `api-calc.wm10.cloud`;
  - regra própria do WAF para `api-calc`: bloqueia fora do IP do SQL Server, exceto a `versao`, sem a exceção de `Authorization`. A expressão está no `cloudflare/README.md`.
- [ ] **5. Conferir de fora:**
  - `ESCOPO=api BASE=https://api-calc.wm10.cloud scripts/testar_acesso.sh`: todas `OK` (toda a `/api`, mesmo com `Authorization`: 403 do Cloudflare; `versao`: 200);
  - `run.app` direto, com `ESCOPO=api BASE=<run.app>`: `versao` 200, `/api` 403;
  - redisparar o build: o passo 3 compara e passa.
- [ ] **6. Agendador e alerta:** `criar.sh agendador` e `criar.sh alerta`, com confirmação.
  - Expected: a primeira execução do job dá 200 no log do Cloud Run.
- [ ] **7. Procedure,** em três passos. O autor:
  - aplica `_1_objetos` e confere o `SELECT` (`offset_brasilia = -03:00`);
  - roda o teste da tentativa contra a Hostinger, que está no topo do arquivo, e confere `status = 200` e `json = 1`;
  - só então aplica `_2_procedure`.

  Expected:
  - `EXEC` em `ufs` responde dentro e fora da janela;
  - na janela, o log do Cloud Run mostra `wm10=ok` e `origem=ok`;
  - nenhuma linha nova em `mkfCalculadora_reserva`.
- [ ] **8. Ensaio de queda:**
  - na janela: desligar o domínio do Worker. O `EXEC` responde pela Hostinger e grava a linha `falhou='google'`; o seguinte, em menos de 2 minutos, não espera. Religar.
  - fora da janela, com o Google frio: o autor roda a `mkfHTTPRequest_API_Calc_tentativa` direto contra `https://api-calc.wm10.cloud/api/calculadora/dados-abertos/ufs`, com `@receive_ms = 60000`. Expected: responde em menos de 60 s.
    - Isso prova o lado "Google frio como estepe" sem derrubar a Hostinger. A escolha de quem é o principal já foi testada na Task 4.
- [ ] **9. Documentação:**
  - `CLAUDE.md` e `README.md`: Google como principal na janela, `api-calc`, `gcp/`, `cloudflare/`, fluxo de deploy, estepe, como desligar o Google, custos;
  - item #79 atualizado no Dash do CTO.
