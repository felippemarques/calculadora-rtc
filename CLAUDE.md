# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## O que é este repositório

Só infraestrutura de deploy. Não há código-fonte próprio, build, lint nem testes. O repositório empacota a **Calculadora oficial da Reforma Tributária do Consumo (RTC)**, da Receita Federal/SERPRO, versão offline, num compose Docker publicado pelo Coolify em calc.wm10.cloud. O WM10 consome a API do regime geral para calcular IBS, CBS e IS (quem chama é a procedure `mkfNF_nota_item_rtc`).

Serviços do `docker-compose.yml`:

| Serviço | O que é | Porta |
|---|---|---|
| `calculadora` | nginx (`front/`): front oficial com senha + proxy para as APIs. É a porta de entrada do domínio | 8080, publicada em 8081 |
| `regime-geral` | `api-regime-geral.jar`, perfil `offline` | 8080 |
| `split-payment` | `api-split-payment-simplificado.jar`, sem perfil, banco `split.db` | 8081 |
| `simples-nacional` | `api-simples-nacional.jar`, perfil `offline`, lê o mesmo `calculadora-pro.db` | 8082 |

As três APIs usam a mesma imagem (`Dockerfile` da raiz, `eclipse-temurin:25-jre-jammy`). O `entrypoint.sh` recebe o nome do jar e sobe a API com as opções da JVM do `start.sh` oficial. Os bancos vêm dentro da imagem, sem volume.

Arquivos:

- Jars em `api-*.jar`, versionados direto no git (75–90 MB cada, sem LFS). Desde a 1.7.3 exigem Java 25.
- `calculadora/db/calculadora-pro.db`: banco com alíquotas, cClassTrib, NCM/NBS etc. **Gerado por `scripts/atualizar_calculadora.py`, não copiado do pacote** (ver "Atualizar a calculadora").
- `calculadora/db/split.db`: banco do split payment, copiado do pacote.
- `front/html/`: front Angular já compilado, extraído do pacote (o código-fonte não é publicado). `front/nginx.conf` é o equivalente ao nginx da imagem oficial.
- `versoes.txt`: versão e commit de cada componente do pacote em uso.
- `calculadora/db/calculadora.db` e `calculadora-nonpro.db`: bancos antigos, fora da imagem.

`fonte/` (ignorada pelo git) guarda os pacotes oficiais baixados (`calculadora-completo-<versão>.zip`, `calculadora-jar-<versão>.zip`, pacotes antigos). O `application*.yml` de dentro de cada jar é a configuração efetiva.

## Comandos

```bash
FRONT_USUARIO=teste FRONT_SENHA=teste API_TOKEN_WM10=$(openssl rand -hex 32) docker compose up --build -d   # sobe local em http://localhost:8081
curl http://localhost:8081/api/calculadora/dados-abertos/versao      # versão do app e do banco (sem senha)
curl -u teste:teste http://localhost:8081/                            # front (com senha)
python scripts/atualizar_calculadora.py <calculadora.zip>             # atualiza jars, bancos e front
```

Quem entra onde (segredo do WM10, senha do front, ninguém): `scripts/testar_acesso.sh`. Sem variáveis, testa só os bloqueios. Com `TOKEN`, `FRONT_USUARIO` e `FRONT_SENHA`, testa também as entradas. Não imprime segredo.

```bash
BASE=https://calc.wm10.cloud scripts/testar_acesso.sh
BASE=http://localhost:8081 TOKEN=... FRONT_USUARIO=teste FRONT_SENHA=teste scripts/testar_acesso.sh
```

Versão de um banco sem subir o container (tabela `VERSAO_BASE_DADO`). Abrir com `immutable=1`: os bancos antigos estão em modo WAL e uma conexão comum cria `-shm`/`-wal` ao lado do `.db`.

```bash
python -c "import sqlite3;c=sqlite3.connect('file:calculadora/db/calculadora-pro.db?immutable=1',uri=True);print(c.execute('select * from VERSAO_BASE_DADO order by rowid desc limit 3').fetchall())"
```

Ler arquivos de dentro dos jars ou dos zips: não há `unzip` nesta máquina; usar o `zipfile`/`tarfile` do Python.

## Atualizar a calculadora

O banco que vem no pacote oficial **é de teste**. O `versoes.txt` do pacote de 28/11/2026 diz "vigências antecipadas para testes", e o `afterMigrate.sql` da Receita aplica:

- vigência retroativa de 2026 para 2025, com o aviso "devem ser removidas antes de entrar em producao";
- regras de 2027 antecipadas para 01/11/2026: CBS 11,2%, IBS 0,05% + 0,05%;
- Imposto Seletivo a partir de 2026.

Copiado direto para produção, o banco erra as notas do ano corrente. Nos pacotes antigos isso era separado em `afterMigrate-pro.sql` e `afterMigrate-nonpro.sql`.

Rotina:

1. Baixar o pacote completo. A URL vem de `GET https://piloto-cbs.tributos.gov.br/servico/calculadora-consumo/api/calculadora/download/url?platform=default`, e a versão publicada de `.../api/calculadora/dados-abertos/versao`. Guardar o zip em `fonte/`.
2. `python scripts/atualizar_calculadora.py <zip>`. O script extrai da imagem `calculadora.tar.gz` os três jars, o `split.db`, o `versoes.txt` e o front. Depois regera o banco a partir do `codigo-fonte-backend.zip`, na mesma ordem do Flyway oficial (`beforeMigrate`, `B0001`, `V0002…`, `afterMigrate`), sem os `UPDATE`/`INSERT`/`DELETE` do `afterMigrate.sql`. Antes de gravar, prova que a geração com o `afterMigrate` inteiro sai idêntica ao banco do pacote e lista as tabelas que ficaram diferentes.
3. Conferir a saída: as diferenças têm de vir só dos ajustes de teste. Em produção: `TRIBUTO` 1 (IS) a partir de 2027-01-01, `ALIQUOTA_REFERENCIA` sem linha a partir de 2026-11-01, nenhuma vigência antes de 2026-01-01.
4. Se o pacote mudar a versão do Java (`Build-Jdk-Spec` no `META-INF/MANIFEST.MF` dos jars), ajustar o `FROM` do `Dockerfile`. Se mudar portas, perfis ou rotas, comparar `/calculadora/start.sh` e `/etc/nginx/nginx.conf` da imagem com `entrypoint.sh` e `front/nginx.conf`.
5. Testar local: subir o compose e comparar o mesmo pedido com a produção. Um pedido de data no ano corrente tem de dar as alíquotas vigentes. Ver as provas dos itens #76 e #77 do Dash do CTO.

O banco regerado sai com o mesmo conteúdo, mas não com os mesmos bytes. Se a versão do banco não mudou, mantenha o arquivo commitado (`git checkout -- calculadora/db/calculadora-pro.db`).

Se o layout do pacote mudar (outro nome de arquivo, outra pasta do SQL, outro bloco de teste fora do `afterMigrate.sql`), o script falha ou a prova 1 não passa. Nesse caso, reler o `afterMigrate.sql` antes de ajustar o script.

## Acesso e senha

- `front/nginx.conf` exige senha (basic auth) para o front e para as rotas das APIs de split payment e Simples Nacional.
- `/api` (regime geral) só atende dois tipos de pedido:
  - com o segredo do WM10 no cabeçalho `X-WM10-Token`, que a `mkf.dbo.mkfHTTPRequest_API_Calc` manda;
  - com a senha do front, que o navegador manda já no primeiro pedido depois do login.

  Exceção: `GET /api/calculadora/dados-abertos/versao` (caminho exato) fica sem senha, para monitoramento.

  As rotas mais específicas (`/api/split-payment`, `/api/calculadora/simples-nacional`, `/api/calculadora/observabilidade/simples-nacional`) vão para as outras APIs e exigem a senha do front. O segredo do WM10 não abre essas rotas.
- **Senha do front:** vem de `FRONT_USUARIO` e `FRONT_SENHA`, variáveis do serviço `calculadora` no Coolify. O `front/senha.sh` gera o arquivo de senha na subida. Sem as duas variáveis, ninguém entra no front.
- **Segredo do WM10:** vem de `API_TOKEN_WM10`, também no Coolify (gerar com `openssl rand -hex 32`). O `front/token-wm10.sh` grava o segredo em `/etc/nginx/token-wm10.map`, que o `map` do `front/nginx.conf` inclui.
  - Só aceita letras e números, de 32 a 100 caracteres. Um valor maior não cabe no `map_hash_bucket_size` e o nginx não sobe.
  - Sem a variável, ou com valor inválido, a `/api` fecha: só a senha do front passa, e as notas do WM10 saem sem IBS/CBS. Nunca abre.
  - Só passa sem senha quando o pedido não traz `Authorization`. O Cloudflare deixa passar de qualquer IP quem traz esse cabeçalho; sem essa condição, um segredo vazado furaria a regra de IP.
  - No WM10, o mesmo valor fica na tabela `mkf.dbo.mkfCalculadora_token`, que a procedure lê. Não fica no texto da procedure, porque esse texto vai para os dumps do `mkf.sql`. O script é `wm10.com.br/app/database/2026-12-14_calc_token_wm10.sql`, com `<SEGREDO>` no lugar do valor.
  - Para trocar o segredo, mudar a tabela (`UPDATE`) e o Coolify juntos. Entre um e outro, as notas falham.
- **Log do nginx** (formato `calc`): `cf=` é o IP do cliente segundo o Cloudflare, só informativo; `usuario=` é o usuário do front; `wm10=` vale `ok`, `sem` ou `errado`. O valor do segredo nunca vai ao log.
- **Cloudflare (zona `wm10.cloud`):** regra personalizada do WAF, ação Block. Barra a `/api` que não vem do IP do SQL Server do WM10 e não traz `Authorization`. O IP sai das linhas `wm10=ok` do log e não vai para este repositório público. Expressão, com o IP no lugar indicado:

  ```
  (http.host eq "calc.wm10.cloud" and starts_with(http.request.uri.path, "/api") and not ip.src in {<IP do SQL Server>} and not any(lower(http.request.headers.names[*])[*] == "authorization") and http.request.uri.path ne "/api/calculadora/dados-abertos/versao")
  ```

  Se o SQL Server mudar de IP, as notas param até a regra ser atualizada. Quem bate direto no servidor, sem passar pelo Cloudflare, ainda precisa do segredo.

  A regra de IP só vale se a origem não aceitar pedido de fora do Cloudflare. Até 14/12/2026, a Hostinger respondia direto na 8081 e no 443 com `Host: calc.wm10.cloud`. Como ficou:
  - a 8081 só escuta em `127.0.0.1` (`docker-compose.yml`);
  - o firewall da VPS (hPanel: VPS → Security → Firewall) aceita TCP `80:443` só das faixas do Cloudflare (cloudflare.com/ips-v4 e ips-v6) e TCP 22 de qualquer lugar, e descarta o resto, inclusive o 8000 (Coolify) e o 6001/6002;
  - o painel do Coolify é aberto por https://coolify.wm10.cloud.

  Se o Cloudflare mudar as faixas, atualizar o firewall.
- **Repositório público:** segredo, IP e nome do SQL Server não entram em arquivo commitado.
- O nginx resolve os nomes dos serviços a cada pedido (`resolver 127.0.0.11`): sobe mesmo com uma API ainda iniciando.

## API do regime geral (context-path `/api`)

- `POST /api/calculadora/regime-geral`: cálculo de IBS/CBS/IS de um documento.
  - Data da operação: `dhFatoGerador`. `dataHoraEmissao` está obsoleto, mas ainda vale quando `dhFatoGerador` não vem (o WM10 manda `dataHoraEmissao`).
  - Desde a 1.7.3, para fato gerador a partir de 01/01/2027, cada item com CST que exige o grupo IBS/CBS precisa de `aliquotasNominais: {cbs, ibsEstadual, ibsMunicipal}` (%); sem isso, HTTP 422. Antes de 2027 é proibido mandar (também 422). A calculadora só resolve sozinha as alíquotas até 2026.
  - O campo `id` do pedido é de quem chama (o WM10 manda `Cod_emitente` + `Cod_NF_nota`). A calculadora não grava nada nem devolve o `id`.
- `POST /api/calculadora/observabilidade/regime-geral`: mesmo cálculo, com erro por item em vez de falhar o documento inteiro; `GET /api/calculadora/observabilidade/erros?codigo=` descreve o erro.
- `POST /api/calculadora/base-calculo/{is-mercadorias|cbs-ibs-mercadorias}`, `POST /api/calculadora/nfse/base-calculo`, `POST /api/calculadora/pedagio`.
- `POST /api/calculadora/xml/generate` e `/validate`: gera e valida os grupos RTC do XML.
- `GET /api/calculadora/dados-abertos/...`: `versao`, `aliquota-uniao`, `aliquota-uf`, `aliquota-municipio`, `classificacoes-tributarias/...`, `situacoes-tributarias/...`, `ncm`, `nbs`, `ufs`.
- `GET /api/versao/status`: compara com o `dados-abertos/versao` do piloto da Receita. "Desatualizado" ali é normal: o remoto é o ambiente de testes.
- Swagger UI em `/api/`; OpenAPI em `/api/api-docs`. Actuator (`health`, `metrics`) nas portas 9101–9103, não publicadas.

A resposta da 1.7.3 mudou em relação à 1.1.0: `memoriaCalculo` foi para `IBSCBS.memoriaCalculo.{cbs,ibsUF,ibsMun}`, e entraram `calculoSimulado` e os totais `gMono`. Os caminhos que o `mkfNF_nota_item_rtc` lê não mudaram.

## Front

- Telas: simulador do regime regular e do Simples Nacional, pedágio, split payment ("Simplificado"), consultas de NCM/NBS, alíquotas, classificações, compras governamentais.
- Não existe ID de consulta guardado no servidor. Para conferir uma consulta depois, o front oferece:
  - exportar a simulação em JSON `{input, output, extra, hash}`. O `hash` é djb2 de 32 bits sobre `{extra, input, output}` e só detecta arquivo alterado ao reimportar;
  - link `?import=<base64url(zlib(JSON {input, output, extra}))>` e QR Code, com os dados dentro da própria URL;
  - a aba "Chamadas de API", que numera cada ação e mostra requisição, resposta e cURL. Fica só na memória do navegador.
- O nginx aceita URL de até 64 KB (`large_client_header_buffers`) por causa dos links `?import=`.

## Cuidados

- Deploy: o recurso no Coolify usa a fonte "Public GitHub" e publica a cada push na main pelo webhook do repositório (criado em 13/12/2026). O domínio aponta para o serviço `calculadora`. O banco que estava em produção antes da 1.7.3 (V0029) está no commit `bbe65f3`, para o caso de rollback.
- Memória: em repouso, as três JVMs somam cerca de 1,65 GB (regime geral ~700 MB, Simples ~550 MB, split ~390 MB), sem limite de heap configurado.
- `.gitattributes` força LF nos `.sh`. Arquivos `.sh` com CRLF quebram o shebang no container.
- A API online da Receita (piloto) bloqueia rajadas de pedidos automáticos ("Request Rejected"). Para comparar cálculos, subir um container local com o banco do pacote em vez de chamar a API online em lote.
- Commits recentes usam prefixo em maiúsculas: `ADD:`, `FIX:`, `UPDATE:`, `REFAC:`.
