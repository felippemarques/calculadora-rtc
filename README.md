# 🇧🇷 Calculadora da Reforma Tributária do Consumo (RTC) Offline - Deploy com Coolify

Este repositório contém a configuração completa e o guia para fazer o deploy da **Calculadora Oficial da Reforma Tributária do Consumo (RTC) da Receita Federal** em um ambiente Docker, utilizando a plataforma de PaaS **Coolify**.

Esta é a versão *offline* da calculadora, ideal para ser integrada via API RESTful a ERPs e sistemas internos, garantindo autonomia e alta performance nos cálculos da nova Reforma Tributária (CBS, IBS e Imposto Seletivo).

## ✨ Funcionalidades Principais

* **Motor de Cálculo Oficial:** Utiliza o componente JAR fornecido pela Receita Federal, garantindo aderência total à legislação.
* **Deploy Automatizado:** Configuração pronta para Coolify via Docker Compose.
* **Java 25:** Imagem Docker com Java 25 (Temurin), exigido pela calculadora desde a versão 1.7.3.
* **Modo Offline:** Inclui o banco de dados SQLite oficial e o *profile* `offline` para operação totalmente isolada.

---

## 🚀 Guia de Deploy no Coolify

1.  **Crie o Recurso:** No Coolify, crie um **"New Application/Service"**.
2.  **Conecte o Repositório:** Escolha **"Deploy via Git Repository"** e aponte para este repositório.
3.  **Configurações de Build:** Marque a opção **"Use Docker Compose file"**.
4.  **Configurações de Porta e Domínio:**
    * **Domain:** Defina seu domínio (ex: `calculadora.seudominio.com.br`).
    * **Public Port (Porta Exposta):** Defina a porta **`8081`** (conforme definido no `docker-compose.yml`).
    * **Base Path (Opcional):** Para acessar via `calculadora.seudominio.com.br/api`, configure o **Base Path** como `/api` nas configurações de roteamento do Coolify.
5.  **Senhas:** defina três variáveis de ambiente:
    - `FRONT_USUARIO` e `FRONT_SENHA`: protegem a interface gráfica e todas as APIs. Sem elas, a interface fica bloqueada.
    - `API_TOKEN_WM10`: segredo que o WM10 manda no cabeçalho `X-WM10-Token` para usar a API do Regime Geral (`/api`) sem a senha do front. Gere com `openssl rand -hex 32`; só letras e números, de 32 a 100 caracteres. Sem ela, `/api` só aceita a senha do front.

    `GET /api/calculadora/dados-abertos/versao` fica aberto.
6.  **Inicie o Deploy:** O Coolify fará o build, e o serviço deve entrar em estado "Running".

---

## ✅ Teste de Saúde (Health Check)

Após o deploy ser concluído com sucesso, use este endpoint para confirmar que a API está online e acessando o banco de dados:

```
# Exemplo (o prefixo /api é o context-path da própria aplicação):
https://calculadora.seudominio.com.br/api/calculadora/dados-abertos/versao
```

---

## ☁️ API do Regime Geral no Google Cloud (opcional)

A API do Regime Geral também pode rodar no **Google Cloud Run**, atrás de um **Worker do Cloudflare**, com a instalação do Coolify como estepe. Quem escolhe o servidor e repete no outro quando um falha é o sistema que chama a API.

* `gcp/service.yaml`: serviço do Cloud Run com dois containers. Um é o `gateway` (nginx), que exige o cabeçalho do Worker (`X-Origem-Cloudflare`) e o segredo (`X-WM10-Token`). O outro é o `regime-geral`, construído com o mesmo `Dockerfile`.
* `cloudbuild.yaml`: a cada push na `main`, constrói as imagens, publica o serviço e confere que as duas instalações estão na mesma versão da calculadora e do banco.
* `gcp/criar.sh`: cria, uma vez, tudo o que o projeto do Google precisa (APIs, registro de imagens, segredos, contas, orçamento, gatilho do build, aquecimento e alertas). Nada do projeto fica no repositório.
* `cloudflare/`: o Worker e o passo a passo para publicá-lo no painel do Cloudflare.

Sem instância mínima, o serviço cabe na cota gratuita do Cloud Run. O aquecimento só roda em horário comercial.

---
## 🤝 Contribuições

Contribuições são bem-vindas! Sinta-se à vontade para abrir issues ou Pull Requests para melhorias na configuração.

## 📄 Licença

O código de infraestrutura (Dockerfile e docker-compose.yml) é disponibilizado sob a licença MIT.

O software da Calculadora da Reforma Tributária do Consumo é um componente oficial e de código aberto da Receita Federal do Brasil.

