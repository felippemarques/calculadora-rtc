# Proteção da API do regime geral: só o WM10 e o front com senha

Item #79 do Dash do CTO. Primeira parte do item; a segunda (principal no Google Cloud, Hostinger como reserva) terá desenho próprio.

## Por quê

Hoje a `/api` do regime geral responde a qualquer um, porque o WM10 chama direto. O autor quer que ela só atenda as chamadas da procedure do WM10 (`mkfNF_nota_item_rtc`, que chama `mkf.dbo.mkfHTTPRequest_API_Calc`). Quem usa o front com senha continua usando.

## Objetivos

- `/api` (regime geral) atende só dois tipos de chamada:
  - pedido com o segredo do WM10 no cabeçalho `X-WM10-Token`;
  - pedido com a senha do front (basic auth), porque o front chama a `/api` pelo navegador.
- Na borda (Cloudflare), a `/api` só passa se vier do IP do SQL Server do WM10 ou se trouxer o cabeçalho `Authorization` (o front).
- A mesma configuração vale na Hostinger e, depois, no Google Cloud.
- A troca não pode deixar nota sem IBS/CBS, fora a janela de ~20 s de cada deploy.

## Fora do escopo

- Split payment e Simples Nacional: continuam só com a senha do front.
- Troca automática para o servidor reserva e tempo limite da procedure: ficam para a parte do Google Cloud.
- Assinatura com data e hora contra reenvio, e certificado de cliente (mTLS): custo alto para o ganho.

## O que não pode acontecer

- Segredo, IP do SQL Server ou nome do servidor no repositório: **o repositório é público**. O segredo entra por variável de ambiente no Coolify.
- Falha aberta: se o segredo não estiver configurado, a `/api` fica fechada (só passa com a senha do front), como o front já faz sem `FRONT_SENHA`.
- Decisão de acesso baseada em cabeçalho de IP repassado (`CF-Connecting-IP`, `X-Forwarded-For`): a origem não tem como saber se é forjado. O IP só é conferido no Cloudflare; no nginx ele vai só para o log.

## Abordagens

- **A. Só o segredo, conferido no nginx.** Simples e vale em qualquer servidor. Se o segredo vazar, funciona de qualquer lugar até ser trocado.
- **B. Segredo no nginx + regra de IP no Cloudflare. Escolhida pelo autor.** O Cloudflare vê o IP verdadeiro, e é a ferramenta que o autor já usa no sistema10.com.br. Quem bater direto no servidor, pulando o Cloudflare, ainda precisa do segredo. Custo: uma regra criada à mão no painel; se o SQL Server mudar de IP, a regra tem de mudar junto.
- **C. Segredo e IP no nginx.** Descartada: o nginx teria de confiar no IP repassado pelo proxy, e cada servidor repassa de um jeito (Traefik do Coolify, borda do Google). Erro ali bloqueia o WM10 ou aceita IP forjado.

## Desenho

### nginx (`front/nginx.conf`)

- Um `map` sobre `$http_x_wm10_token` dá `$wm10` = `ok` (segredo certo), `sem` (sem cabeçalho) ou `errado`. A linha do segredo vem de um arquivo incluído no `map`, gerado na subida.
- Um segundo `map` dá `$api_realm` = `off` quando `$wm10` = `ok` **e o pedido não traz `Authorization`**, senão `"Calculadora RTC"`. A `location /api` usa `auth_basic $api_realm;`.
  - Com o segredo, passa sem senha.
  - Sem ele, exige a senha do front.
  - A condição sem `Authorization` veio da revisão final: o Cloudflare deixa passar de qualquer IP quem traz esse cabeçalho, e sem ela um segredo vazado furaria a regra de IP.
- `location = /api/calculadora/dados-abertos/versao` fica sem senha (decisão do Claude): só mostra a versão, e o monitoramento e a troca automática da segunda parte vão precisar dele.
- As outras rotas não mudam.
- Formato de log com `$http_cf_connecting_ip` e `wm10=$wm10`, sem o valor do segredo. Serve para achar o IP do SQL Server e para acompanhar recusas.

### Subida do nginx (`front/senha.sh`)

- Lê `API_TOKEN_WM10` e grava o arquivo incluído no `map` com a linha `"<segredo>" ok;`.
- Aceita só letras e números, com 32 caracteres ou mais (o autor gera com `openssl rand -hex 32`). Fora disso, ou sem a variável, grava o arquivo vazio e avisa no log: a `/api` fica só com a senha do front.
- Mesmas permissões do arquivo de senha (`root:nginx`, 640).

### WM10 (`mkf.dbo.mkfHTTPRequest_API_Calc`)

- Um `setRequestHeader 'X-WM10-Token', @token` depois do `Content-Type`, com o mesmo tratamento de erro. Sem segredo na tabela, a procedure grava `@Erro` e não chama a API.
- O segredo fica na tabela `mkf.dbo.mkfCalculadora_token`, com `DENY` para `public`. A procedure lê por encadeamento de propriedade.
  - Não fica no texto da procedure (revisão final). O texto vai para os dumps de schema versionados (`database/mkf.sql`) e para quem tem VIEW DEFINITION.
- O script vai para `wm10.com.br/app/database/` com o texto `<SEGREDO>` no lugar do valor, no `INSERT` da tabela. O autor troca na hora de aplicar e não commita o valor.
- Base: a definição que está hoje em produção, não a do `mkf.sql` (dump de 25/10).
- `mkfNF_nota_item_rtc` não muda (são 257 bancos).

### Cloudflare (o autor cria, com a expressão que o Claude entrega)

Regra personalizada do WAF, ação Block, para pedidos em `/api*` quando todas as condições abaixo valem:

- o IP não é o do SQL Server;
- não há cabeçalho `Authorization`;
- o caminho não é `/api/calculadora/dados-abertos/versao`.

O IP sai do log do nginx (linhas `wm10=ok`), depois da trava ligada.

## Ordem da troca

1. O autor gera o segredo e define `API_TOKEN_WM10` no Coolify (serviço `calculadora`), **sem refazer o deploy**.
2. O autor aplica a procedure com o mesmo segredo. O nginx de hoje ignora o cabeçalho, então nada muda.
3. Com 1 e 2 confirmados, push da mudança do nginx. O deploy automático liga a trava.
4. Conferir:
   - sem cabeçalho e sem senha, `/api` responde 401;
   - `versao` responde 200 sem senha;
   - o log mostra os POST do WM10 com `wm10=ok` e status 200;
   - o front com senha funciona.
5. Pegar o IP no log. O autor cria a regra no Cloudflare.
6. Conferir que um pedido de fora, sem `Authorization`, recebe o bloqueio do Cloudflare, e que as notas continuam saindo com IBS/CBS.

Rollback: `git revert` e push (deploy de ~1–2 min). Remover só a variável não abre a `/api`: fecha.

## Testes locais antes do push

Compose local com `API_TOKEN_WM10` de teste:

- sem cabeçalho: 401;
- segredo errado: 401;
- segredo certo: 200;
- senha do front: 200;
- `versao` sem nada: 200;
- split e Simples sem senha: 401;
- sem a variável: `/api` só com senha;
- valor inválido: idem, com aviso no log.

No navegador, conferir que as chamadas do front à `/api` levam o cabeçalho `Authorization`. Sem isso, a regra do Cloudflare barraria o front.

## Fica com quem implementa

- Nomes dos arquivos gerados e texto dos avisos.
- Atualizar `CLAUDE.md` (seção "Acesso e senha") e `README.md` com a `API_TOKEN_WM10`.
- Sintaxe final da expressão do Cloudflare, conferida na documentação.
