# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## O que é este repositório

Só infraestrutura de deploy. Não há código-fonte próprio, build, lint nem testes. O repositório empacota a **Calculadora oficial da Reforma Tributária do Consumo (RTC)**, da Receita Federal/SERPRO, versão offline, num container Docker publicado pelo Coolify. O WM10 consome essa API para calcular IBS, CBS e IS (produção: calc.wm10.cloud; quem chama é a procedure `mkfNF_nota_item_rtc` do WM10).

Peças:

- `api-regime-geral.jar`: binário oficial (Spring Boot, `br.gov.serpro.rtc:CalculadorTributo`), versionado direto no git (~90 MB, sem LFS). Desde a 1.7.3 exige Java 25.
- `calculadora/db/calculadora-pro.db`: banco SQLite com alíquotas, cClassTrib, NCM/NBS etc. **Gerado por `scripts/atualizar_calculadora.py`, não copiado do pacote** (ver "Atualizar a calculadora").
- `Dockerfile` + `entrypoint.sh`: imagem `eclipse-temurin:25-jre-jammy`, roda `java -jar app.jar --spring.profiles.active=offline`.
- `docker-compose.yml`: porta 8080 do container publicada em 8081, volume `calculadora-db` em `/app/calculadora/db`.
- `calculadora/db/calculadora.db` e `calculadora-nonpro.db`: bancos antigos, não usados pela aplicação.

`fonte/` (ignorada pelo git) guarda pacotes oficiais baixados: `calculadora-jar-<versão>.zip` (jar + banco + `codigo-fonte-backend.zip` com o fonte Java e as migrations em `sql/`), e pacotes antigos (imagem WSL/Docker, exemplos Python). O `application-offline.yml` de dentro do jar é a configuração efetiva.

## Comandos

```bash
docker compose up --build -d                         # sobe local em http://localhost:8081
curl http://localhost:8081/api/calculadora/dados-abertos/versao   # versão do app e do banco
curl http://localhost:8081/api/versao/status         # compara app/banco local com o remoto oficial
python scripts/atualizar_calculadora.py <calculadora-jar.zip>     # atualiza jar e banco (ver abaixo)
```

Versão de um banco sem subir o container (tabela `VERSAO_BASE_DADO`). Abrir com `immutable=1`: os bancos antigos estão em modo WAL e uma conexão comum cria `-shm`/`-wal` ao lado do `.db`.

```bash
python -c "import sqlite3;c=sqlite3.connect('file:calculadora/db/calculadora-pro.db?immutable=1',uri=True);print(c.execute('select * from VERSAO_BASE_DADO order by rowid desc limit 3').fetchall())"
```

Ler arquivos de dentro do jar ou dos zips: não há `unzip` nesta máquina; usar o `zipfile` do Python.

## Atualizar a calculadora

O banco que vem no pacote oficial **é de teste**. O `afterMigrate.sql` da Receita aplica ajustes só do ambiente de testes (piloto `apr`):

- vigência retroativa de 2026 para 2025, com o aviso "devem ser removidas antes de entrar em producao";
- regras de 2027 antecipadas para 01/11/2026: CBS 11,2%, IBS 0,05% + 0,05%;
- Imposto Seletivo a partir de 2026.

Copiado direto para produção, o banco erra as notas do ano corrente. Nos pacotes antigos isso era separado em `afterMigrate-pro.sql` e `afterMigrate-nonpro.sql`.

Rotina:

1. Baixar o pacote. A URL vem de `GET https://piloto-cbs.tributos.gov.br/servico/calculadora-consumo/api/calculadora/download/url?platform=jar`, e a versão publicada de `.../api/calculadora/dados-abertos/versao`. Guardar o zip em `fonte/`.
2. `python scripts/atualizar_calculadora.py <zip>`. O script regera o banco a partir do fonte, na mesma ordem do Flyway oficial (`beforeMigrate`, `B0001`, `V0002…`, `afterMigrate`), sem os `UPDATE`/`INSERT`/`DELETE` do `afterMigrate.sql`. Antes de gravar, ele prova que a geração com o `afterMigrate` inteiro sai idêntica ao banco do pacote. Também lista as tabelas que ficaram diferentes. Grava `api-regime-geral.jar` e `calculadora/db/calculadora-pro.db`.
3. Conferir a saída: as diferenças têm de vir só dos ajustes de teste. Em produção: `TRIBUTO` 1 (IS) a partir de 2027-01-01, `ALIQUOTA_REFERENCIA` sem linha a partir de 2026-11-01, nenhuma vigência antes de 2026-01-01.
4. Se o pacote mudar a versão do Java (ver `Build-Jdk-Spec` no `META-INF/MANIFEST.MF` do jar), ajustar o `FROM` do `Dockerfile`.
5. Testar local. Subir o container e comparar o mesmo pedido com a produção. Um pedido de data no ano corrente tem de dar as alíquotas vigentes. Ver as provas do item #76 do Dash do CTO.

Se o layout do pacote mudar (outro nome de arquivo, outra pasta do SQL, outro bloco de teste fora do `afterMigrate.sql`), o script falha ou a prova 1 não passa. Nesse caso, reler o `afterMigrate.sql` antes de ajustar o script.

## Como o banco chega à aplicação

1. O `Dockerfile` copia `calculadora-pro.db` (e o antigo `calculadora.db`, sem uso) para `/backup` na imagem.
2. O `entrypoint.sh` copia `/backup/calculadora-pro.db` para o volume quando o arquivo falta ou é diferente (`cmp`). O banco da imagem sempre prevalece; trocar o arquivo à mão no volume não sobrevive a um restart.
3. O perfil `offline` abre `./calculadora/db/calculadora-pro.db` em modo somente leitura (`mode=ro`).

Até 12/2026 o `entrypoint.sh` só copiava quando o arquivo não existia. Por isso a calc.wm10.cloud ficou no banco V0029 enquanto o repositório já tinha o V0059.

## API (context-path `/api`, porta 8080 no container)

- `POST /api/calculadora/regime-geral`: cálculo de IBS/CBS/IS de um documento.
  - Data da operação: `dhFatoGerador`. `dataHoraEmissao` está obsoleto, mas ainda vale quando `dhFatoGerador` não vem (o WM10 manda `dataHoraEmissao`).
  - Desde a 1.7.3, para fato gerador a partir de 01/01/2027, cada item com CST que exige o grupo IBS/CBS precisa de `aliquotasNominais: {cbs, ibsEstadual, ibsMunicipal}` (%); sem isso, HTTP 422. Antes de 2027 é proibido mandar (também 422). A calculadora só resolve sozinha as alíquotas até 2026.
- `POST /api/calculadora/base-calculo/{is-mercadorias|cbs-ibs-mercadorias}`, `POST /api/calculadora/nfse/base-calculo`, `POST /api/calculadora/pedagio`.
- `POST /api/calculadora/xml/generate` e `/validate`: gera e valida os grupos RTC do XML.
- `GET /api/calculadora/dados-abertos/...`: `versao`, `aliquota-uniao`, `aliquota-uf`, `aliquota-municipio`, `classificacoes-tributarias/...`, `situacoes-tributarias/...`, `ncm`, `nbs`, `ufs`.
- `GET /api/versao/status`: só no perfil offline; compara com `VERSAO_OFFLINE_URL` (padrão: o `dados-abertos/versao` do piloto da Receita). A mesma checagem roda na inicialização e só gera aviso no log se não houver internet. "Desatualizado" ali é normal: o remoto é o ambiente de testes.
- Swagger UI na raiz do context-path (`/api/`); OpenAPI em `/api/api-docs`.
- Actuator (`health` e `metrics`) na porta 9101, não publicada pelo compose.

A resposta da 1.7.3 mudou em relação à 1.1.0: `memoriaCalculo` foi para `IBSCBS.memoriaCalculo.{cbs,ibsUF,ibsMun}`, e entraram `calculoSimulado` e os totais `gMono`. Os caminhos que o `mkfNF_nota_item_rtc` lê não mudaram.

## Cuidados

- Deploy: o recurso no Coolify usa a fonte "Public GitHub" e publica a cada push na main pelo webhook do repositório (criado em 13/12/2026). Sem esse webhook, só deploy manual pelo painel. O banco que estava em produção antes da 1.7.3 (V0029) está no commit `bbe65f3`, para o caso de rollback.
- Fim de linha: `core.autocrlf=true` nesta máquina deixa `entrypoint.sh` com CRLF na cópia de trabalho (no índice está LF). Build local feito daqui gera um shebang `/bin/sh\r` e o container não sobe. O Coolify clona no Linux e recebe LF. Para build local, montar o contexto com `tr -d '\r' < entrypoint.sh`.
- A API online da Receita (piloto) bloqueia rajadas de pedidos automáticos ("Request Rejected"). Para comparar cálculos, subir um container local com o banco do pacote em vez de chamar a API online em lote.
- Commits recentes usam prefixo em maiúsculas: `ADD:`, `FIX:`, `UPDATE:`, `REFAC:`.
