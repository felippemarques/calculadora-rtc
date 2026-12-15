# API do regime geral no Google Cloud, com a Hostinger como estepe

Item #79 do Dash do CTO, parte 2. A parte 1 (proteção da API) está em `2026-12-14-protecao-api-design.md` e já está em produção.

## Por quê

- **Quedas:** a Hostinger caiu três vezes em 2026, e nessas quedas as notas do WM10 saíram sem IBS/CBS.
- **Google Cloud:** o autor vai migrar outros projetos para lá, e eles vão precisar escalar. Este é o primeiro serviço.
- **Custo:** teto de R$ 200 por mês, e o autor pediu custo zero se possível ("é apenas uma API de calculadora").

## Objetivos

- No horário comercial (segunda a sábado, 7h às 20h, horário de Brasília), a API do regime geral responde pelo Google Cloud (Cloud Run, São Paulo), com a Hostinger de estepe.
- Fora desse horário, a Hostinger é a principal e o Google é o estepe.
- Nos dois sentidos, a procedure do WM10 repete o pedido no outro servidor na hora, pedido a pedido. A nota só fica sem IBS/CBS se os dois falharem.
- Custo no Google dentro das cotas grátis: estimativa de R$ 0 a 10 por mês, com alerta de orçamento em R$ 20.
- No Google, a API tem a mesma proteção da parte 1:
  - o segredo `X-WM10-Token`;
  - a regra de IP do Cloudflare;
  - nada atende sem passar pelo Cloudflare, fora a rota `versao`, que é pública.
- Deploy no Google sem queda: a versão nova só recebe pedidos depois de subir.
- O Google e a Hostinger rodam sempre a mesma versão da calculadora e do banco, publicadas pelo mesmo push.
- Falha do Google no horário comercial é visível: alerta por e-mail e registro de cada desvio.

## Fora do escopo

- Front, split payment e Simples Nacional no Google: ficam só na Hostinger (decisão do autor).
- Instância sempre ligada e balanceador do Google: descartados pelo custo (ver Abordagens).
- Mais de uma região no Google, Kubernetes, Terraform, Cloud Armor.
- Mudar os 257 bancos: a troca de servidor fica toda na procedure central do `mkf`.

## O que não pode acontecer

- Nota sem IBS/CBS por causa do Google: erro do Google cai na Hostinger, nunca no `rtc_detail`.
- Segredo no repositório, que é público. Também não podem entrar o IP do SQL Server, o ID ou número do projeto do Google (o endereço `run.app` traz o número) nem a conta de faturamento.
- `/api` do Google atendendo sem o cabeçalho que só o Worker do Cloudflare acrescenta.
- Google e Hostinger com versões diferentes da calculadora: o mesmo pedido daria resultado diferente conforme o servidor.
- Custo acima do teto: sem instância mínima, no máximo 2 instâncias, alerta de orçamento.
- Chamada de aquecimento ou checagem acordando o Google de madrugada: isso gastaria a cota grátis com JVM subindo à toa.

## Restrições

- **Cloudflare no plano Free:**
  - não troca o cabeçalho Host (só no Enterprise);
  - Workers grátis até 100 mil pedidos por dia;
  - regras personalizadas do WAF valem antes do Worker.
- **Cloud Run em `southamerica-east1`:**
  - preços da faixa Tier 2, lidos do catálogo do Google em 15/12/2026, em reais:
    - por pedido: CPU R$ 0,000219/vCPU-s, memória R$ 0,0000228/GiB-s;
    - instância mínima ociosa: R$ 0,0000228/vCPU-s e por GiB-s;
  - cota grátis mensal: 180 mil vCPU-s, 360 mil GiB-s e 2 milhões de pedidos;
  - ligar um domínio direto ao Cloud Run não existe nessa região.
- **Balanceador global:** R$ 119 por mês fixos, cobrados 24 h.
- **JVM do regime geral:** ~700 MB parada e 20–40 s para subir.
- **Procedure:** roda no SQL Server via `sp_OACreate 'MSXML2.ServerXMLHttp'`. Tempos por `setTimeouts(resolve, connect, send, receive)` em ms.
- **SQL Server:** sai por um IP fixo, já liberado na regra do Cloudflare.
- **Imagem das APIs:** `Dockerfile` da raiz (`eclipse-temurin:25-jre-jammy`), `entrypoint.sh <api>`.

## Abordagens

**Onde roda:**
- **Cloud Run. Escolhido.** Deploy sem queda, escala sozinho, cota grátis e nenhum servidor para manter. É o caminho dos próximos projetos.
- **VM no Compute Engine com o Docker de hoje.** Descartada: repete a Hostinger. A `e2-micro` grátis só existe nos EUA e tem 1 GB, pouco para a JVM.
- **GKE e App Engine.** Descartados: o GKE é grande demais; as instâncias grátis do App Engine têm 384 MB, pouco para a JVM.

**Instância:**
- **Sem instância mínima, com aquecimento no horário comercial. Escolhido.** A instância ociosa não é cobrada na cobrança por pedido, e o uso cabe na cota grátis.
  - Contra: o Google não garante a instância aquecida. Uma nota pode pegar a JVM fria e esperar até 15 s antes de ir para a Hostinger.
- **Instância mínima sempre ligada.** Descartada: R$ 178/mês.
- **Instância mínima só no horário comercial.** Descartada: ~R$ 83/mês para garantir o que o aquecimento quase sempre consegue de graça.

**Troca para o estepe:**
- **Na procedure central `mkfHTTPRequest_API_Calc`. Escolhida.** Imediata, pedido a pedido, sem custo, sem mexer nos 257 bancos.
- **Balanceamento de carga do Cloudflare.** Descartado: pago, e as notas falham entre a queda e a checagem perceber.

**Como o Cloudflare chega ao Cloud Run:**
- **Worker do Cloudflare repassando ao `run.app`. Escolhido.** Grátis no volume do WM10.
  - O `run.app` fica público, mas a `/api` exige o cabeçalho que só o Worker acrescenta e o segredo do WM10.
  - Quando chegar um projeto que precise de balanceador, trocar o Worker por ele é mudar o DNS.
- **Balanceador global do Google.** Era a escolha inicial do autor. Descartado pelo custo (R$ 119/mês, 60% do teto).
- **Procedure chamando o `run.app` direto.** Descartada: perde a regra de IP no caminho do Google.

## Desenho

### Caminho de um pedido

- **Google:** o WM10 chama `https://api-calc.wm10.cloud/api/calculadora/regime-geral`, que segue:
  - Cloudflare (regra de IP do SQL Server);
  - Worker (acrescenta `X-Origem-Cloudflare` e repassa ao `run.app`);
  - Cloud Run `calculadora-regime-geral` em `southamerica-east1`;
  - nginx (confere `X-Origem-Cloudflare` e `X-WM10-Token`);
  - regime geral.
- **Hostinger:** `https://calc.wm10.cloud/api/calculadora/regime-geral`, sem mudança.

### Cloud Run (serviço `calculadora-regime-geral`, `southamerica-east1`)

Dois containers no mesmo serviço. Eles dividem o `localhost`, então as portas não podem se repetir.

- **`gateway`** (ingress, porta 8080): nginx com uma configuração própria, `gcp/nginx.conf`.
  - `GET /api/calculadora/dados-abertos/versao`: aberta, sem cabeçalho nenhum. É o alvo do aquecimento e da comparação de versão, e a informação já é pública na Hostinger.
  - Resto de `/api`: 403 sem `X-Origem-Cloudflare` igual a `ORIGEM_CLOUDFLARE`; com ele, exige `X-WM10-Token` certo e nenhum `Authorization` (401). Sem front e sem senha do front.
  - Qualquer outra rota: 404.
  - Não repassa `X-WM10-Token` nem `X-Origem-Cloudflare` para a API (`proxy_set_header ... ""`).
  - Mesmo formato de log da Hostinger (`cf=`, `wm10=`), sem segredo. No Google, o `cf=` vem do cabeçalho `X-Cliente-IP`, que o Worker acrescenta.
  - Sem `ORIGEM_CLOUDFLARE` ou `API_TOKEN_WM10` válidas, a `/api` fica fechada (falha fechada), e a `versao` continua respondendo.
- **`regime-geral`** (sidecar): a mesma imagem do `Dockerfile` da raiz, com `api-regime-geral`.
  - `SERVER_PORT=8090`: o Spring Boot aceita a porta por variável, e a 8080 é do `gateway`.
  - `JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=75`: com limite de memória, a JVM usaria só 25% para o heap.
  - Startup probe HTTP em `:8090/api/calculadora/dados-abertos/versao`.
  - O `gateway` só sobe depois dessa probe passar (`run.googleapis.com/container-dependencies`).
- **Instâncias e recursos:**
  - mínimo 0, máximo 2, concorrência padrão;
  - cobrança por pedido;
  - startup CPU boost ligado, para a JVM subir mais rápido;
  - `regime-geral` com 1 vCPU e 2 GiB; `gateway` com o mínimo que o Cloud Run aceitar.
- **Ingress:** `all`, com a URL padrão `run.app` ligada, porque o Worker chega por ela.
- **Segredos:** `API_TOKEN_WM10` e `ORIGEM_CLOUDFLARE` vêm do Secret Manager como variáveis do `gateway`.
  - `API_TOKEN_WM10` tem o mesmo valor da Hostinger e da tabela `mkf.dbo.mkfCalculadora_token`.
  - `ORIGEM_CLOUDFLARE` é novo: o autor gera com `openssl rand -hex 32`, passa ao `gcp/criar.sh` por variável de ambiente e grava o mesmo valor como segredo do Worker. Nenhum script gera nem imprime segredo.

### Reaproveitamento do nginx

- A geração do arquivo do segredo do WM10 sai do `front/senha.sh` para um script próprio, `front/token-wm10.sh`, usado pelas duas imagens. O `senha.sh` fica só com a senha do front.
- `ORIGEM_CLOUDFLARE` segue a mesma regra de validação (letras e números, 32 a 100).
- `.dockerignore` da raiz exclui `front/`: a imagem do `gateway` precisa de um contexto ou dockerignore próprio.

### Worker do Cloudflare (`cloudflare/worker.js`)

- **Domínio:** `api-calc.wm10.cloud`, como domínio personalizado do Worker. O Cloudflare cria o DNS.
- **Repasse:** cada pedido vai para a URL do `run.app`, com mesmo método, caminho, query e corpo.
  - Acrescenta `X-Origem-Cloudflare` com o segredo do Worker.
  - Acrescenta `X-Cliente-IP` com o IP do cliente. É um cabeçalho próprio, porque o Cloudflare pode reescrever os `CF-*` no repasse.
- **Configuração:** a URL do `run.app` (traz o número do projeto) e o segredo ficam no Worker (variável e segredo), não no código.
- **Publicação:** o autor cola o código no painel do Cloudflare. O arquivo do repositório é a fonte.
- **Só `/api/`:** o Worker repassa só caminhos que começam com `/api/`. O resto volta 404 sem acordar o Cloud Run, inclusive `//api/...`, que escaparia do `/api*` da regra do WAF. O destino é montado sobre a origem fixa do `run.app` (revisão: com `new URL(caminho, base)`, um caminho `//outro.host` levava o segredo para fora).
- **Regra própria do WAF para `api-calc`:** não é cópia da regra da parte 1, que deixa passar quem traz `Authorization` por causa do front.
  - Expressão: `(http.host eq "api-calc.wm10.cloud" and not ip.src in {<IP do SQL Server>} and http.request.uri.path ne "/api/calculadora/dados-abertos/versao")`, ação Block.
  - A regra vale antes do Worker.

### Horário comercial e aquecimento

- **Janela:** segunda a sábado, das 7h às 20h, horário de Brasília. O mesmo horário fica em dois lugares:
  - **Cloud Scheduler `aquecer-regime-geral`:** `GET` na `versao` do `run.app` a cada 5 minutos, `*/5 6-19 * * 1-6`, fuso `America/Sao_Paulo`.
    - Começa às 6h, para a JVM já estar quente às 7h, e para às 19h55.
    - Domingo e madrugada sem chamada.
    - Uma das 3 tarefas grátis do Scheduler.
  - **Procedure:** decide quem é o principal pela hora de Brasília (`AT TIME ZONE 'E. South America Standard Time'`). O dia da semana é calculado sem depender de `DATEFIRST` nem do idioma da sessão.

### Procedure `mkf.dbo.mkfHTTPRequest_API_Calc` (WM10)

Quem chama, conferido no código:
- Só o `mkfNF_nota_item_rtc` (igual nos 257 bancos), com a URL exata `https://calc.wm10.cloud/api/calculadora/regime-geral`.
- Uma chamada por nota, com todos os itens no mesmo JSON.
- Depois da chamada, ele lê `@Erro` e o `@ResponseJson`, e trata `detail` como erro da calculadora.

Regras:
- **Gatilho:** só a URL que começa com `https://calc.wm10.cloud/api/calculadora/regime-geral`. Outra `@URI` funciona como hoje.
- **Principal e estepe:**
  - na janela, o principal é o Google (o mesmo caminho com o host `api-calc.wm10.cloud`) e o estepe é a Hostinger (a URL original);
  - fora da janela, o contrário.
- **Tempos:**
  - Google como principal: resolve 5 s, connect 5 s, send 10 s, receive 15 s.
  - Hostinger, nos dois papéis: os tempos de hoje (30 s).
  - Google como estepe: receive 60 s, porque a JVM pode estar fria (20–40 s).
- **Quando repete no estepe** (função `dbo.mkfCalculadora_deve_repetir`, ajustada na revisão): para só em 2xx, ou em 400, 404 e 422 com corpo JSON, que são respostas da calculadora sobre o pedido. Todo o resto repete:
  - falha de envio;
  - 5xx, inclusive os 52x do Cloudflare;
  - 401 e 403;
  - 408 e 429 (instâncias esgotadas, cota do Worker);
  - 4xx sem JSON, como a página de erro do Google ou do Worker.
- **Registro:** cada desvio grava uma linha em `mkf.dbo.mkfCalculadora_reserva`: data, qual servidor falhou, URL, status ou erro.
- **Disjuntor:** se o principal da vez teve desvio registrado nos últimos 2 minutos, a procedure vai direto ao estepe. Numa queda, só uma nota a cada 2 minutos espera o tempo limite. Usa a mesma tabela.
- **Resultado:** o chamador recebe o resultado da última tentativa (`@ResponseJson`, `@Erro` e o retorno). Se ela também falhou, `@Erro` traz o erro de transporte ou `HTTP <status> em <servidor>`, e `@ResponseJson` só volta se for JSON, porque o chamador faz `OPENJSON` na resposta. Nos blocos antigos, o `SET @Erro` depois do `goto` nunca rodava.
- **Segredo:** vem de `mkf.dbo.mkfCalculadora_token` nas duas tentativas.
- **Estrutura:** a tentativa única (criar objeto, tempos, abrir, cabeçalhos, enviar, ler status e resposta) vira uma procedure auxiliar chamada duas vezes.
- **Scripts** em `wm10.com.br/app/database/`, com base na definição atual de produção (a que lê a tabela, de 14/12 18:10), em três arquivos:
  - `_1_objetos`: tabelas, funções e a tentativa. Nada os chama ainda. Antes do arquivo 2, o autor testa a tentativa direto contra a Hostinger;
  - `_2_procedure`: o `ALTER` da procedure principal;
  - `_rollback`: só o `ALTER` de 14/12, sem mexer no segredo.
- **Desligar o Google, se precisar:** um passo só, como uma linha de configuração ou um `ALTER` sem a troca. Fica com quem implementa.

### Deploy (Cloud Build)

- **Gatilho** no push da `main` do repositório GitHub (conexão de 2ª geração; o autor instala o app do Cloud Build no repositório).
- **Passos do `cloudbuild.yaml`:**
  1. Constrói as duas imagens e envia ao Artifact Registry em `southamerica-east1`. O repositório do Artifact Registry tem política de limpeza (só as últimas versões), para caber na cota grátis de armazenamento.
  2. Publica o serviço a partir de `gcp/service.yaml`, com as imagens trocadas pelo digest do build.
  3. Espera alguns minutos e compara `versaoApp` e `versaoDb` de `calc.wm10.cloud` e `api-calc.wm10.cloud` em `/api/calculadora/dados-abertos/versao`. Se forem diferentes, o build falha.
     - A falha aparece como check vermelho no commit do GitHub e dispara o alerta de build por e-mail (ver Monitoramento).
     - Hoje o Coolify leva 1–2 min, e o build do Google, mais.
- Todo push na `main` publica nos dois servidores: o Coolify na Hostinger e o Cloud Build no Google.
- O Cloud Run só manda tráfego para a revisão nova depois que ela passa nas probes.
- **Criação única** (APIs, segredos, Artifact Registry, conta de serviço do build e do Scheduler, Scheduler, alertas, orçamento): script `gcp/criar.sh` com comandos `gcloud`, rodado nesta máquina depois do `gcloud auth login` do autor.
  - Sem ID de projeto fixo no repositório: o script lê do `gcloud config`.
  - O Claude pede confirmação antes de cada passo que cria algo cobrável.

### Monitoramento

- **Falha de build:** alerta por e-mail sobre o log do Cloud Build (`ERROR`/`ERRO:`), inclusive a comparação de versão. O check vermelho no GitHub não garante e-mail para apps de terceiros.
- **Falha do aquecimento:** alerta por e-mail quando o `aquecer-regime-geral` falha. Alerta sobre o log de erro da tarefa, que só roda no horário comercial e não acorda o Google de madrugada.
  - Sem uptime check 24 h: ele acordaria a JVM a noite toda e gastaria a cota grátis.
- **Orçamento:** alerta em R$ 20 por mês na conta de faturamento, mandando e-mail ao autor.
- **Desvios:** `mkf.dbo.mkfCalculadora_reserva` mostra quantos pedidos foram para o estepe, em que horário e por quê.

## Custo estimado (por mês, preços do catálogo de 15/12/2026)

| Item | Custo |
|---|---|
| Cloud Run, uso por pedido (30 mil a 300 mil notas × ~0,5 s, mais as subidas da JVM) | dentro da cota grátis; acima dela, até ~R$ 40 |
| Aquecimento (~4 mil chamadas curtas) | desprezível |
| Worker do Cloudflare | grátis até 100 mil pedidos/dia |
| Cloud Build, Secret Manager, Scheduler (1 tarefa), alertas | cotas grátis |
| Artifact Registry e tráfego de saída | centavos |
| **Total** | **R$ 0 a 10 no volume atual** |

## Ordem da troca

1. **Criação no Google:** o Claude roda `gcp/criar.sh` com o `gcloud` do autor:
   - APIs, segredos, Artifact Registry com limpeza e contas de serviço;
   - orçamento e alertas.

   O Scheduler fica para o passo 5.
2. **Deploy:** o autor conecta o repositório ao Cloud Build, e o primeiro build publica o serviço. Ainda não chega pedido do WM10.
3. **Cloudflare:**
   - Worker com o código de `cloudflare/worker.js`, a variável do `run.app` e o segredo;
   - domínio personalizado `api-calc.wm10.cloud`;
   - regra própria do WAF para `api-calc` (`cloudflare/README.md`).
4. **Conferir de fora,** com `scripts/testar_acesso.sh` adaptado para o Google (sem front, split e Simples):
   - pelo `api-calc`, de fora do IP do SQL Server: 403 em toda a `/api`, mesmo com `Authorization`;
   - `versao`: 200;
   - `run.app` direto na `/api`: 403;
   - `run.app` direto na `versao`: 200.
5. **Scheduler:** o Claude cria o `aquecer-regime-geral` e confere a primeira chamada.
6. **Procedure:** o autor aplica `_1_objetos`, testa a tentativa contra a Hostinger (`status = 200`) e só então aplica `_2_procedure`. Confere:
   - `EXEC` em `ufs`, dentro e fora da janela, responde;
   - nenhuma linha nova em `mkfCalculadora_reserva`;
   - log do Cloud Run com `wm10=ok` na janela.
7. **Ensaio de queda,** nos dois sentidos:
   - na janela: desligar o domínio do Worker. O `EXEC` responde pela Hostinger e grava o desvio; o seguinte, dentro de 2 minutos, não espera. Religar.
   - fora da janela: o `EXEC` com a Hostinger simulada fora (por exemplo, a URL do estepe apontando para um caminho que dá 5xx) responde pelo Google frio.
8. Rollback: `2026-12-15_calc_google_estepe_rollback.sql`, só o `ALTER` de 14/12 18:10, sem mexer no segredo. Para só desligar o Google: `UPDATE mkf.dbo.mkfCalculadora_config SET google_ligado = 0`.

## Fica com quem implementa

- Nomes de arquivos dentro de `gcp/` e `cloudflare/`, nome do repositório no Artifact Registry e das contas de serviço.
- Divisão exata de CPU e memória entre os containers, dentro dos limites do Cloud Run.
- Estrutura da procedure auxiliar, da tabela de desvios e de como simular a queda da Hostinger no ensaio.
- Como adaptar `scripts/testar_acesso.sh` para o Google (variável de escopo ou script próprio).
- Se a imagem do regime geral no Google é a mesma da raiz, com os três jars, ou uma variante só com o regime geral, para ocupar menos espaço.
- Atualizar `CLAUDE.md` e `README.md`: o Google como principal no horário comercial, `api-calc.wm10.cloud`, `gcp/`, `cloudflare/`, o novo fluxo de deploy e o estepe.
