# Fundraiser

[English](README.md) | **Português**

Fundraiser é um site de campanhas de doação de código aberto, desenvolvido com React, Express, Stripe e Amazon DynamoDB. Ele oferece uma história para a campanha, total público arrecadado, mensagens de doadores, compartilhamento em redes sociais e doações com cartão.

> **Estado do projeto:** O processamento agora usa PaymentIntents do Stripe validados no servidor, persistência idempotente no DynamoDB e webhook assinado. Antes de receber doações reais, configure credenciais de produção e entrega do webhook, revise obrigações legais e tributárias e conclua a lista de implantação em [IMPROVEMENT_PLAN.md](IMPROVEMENT_PLAN.md).

## Recursos

- História da campanha e detalhes configuráveis
- Total arrecadado e lista de doadores, com opção de exibição anônima
- Stripe PaymentIntents e autenticação de cartão
- Webhook assinado do Stripe para persistência do pagamento
- Links para compartilhamento em redes sociais
- Registros de doações no DynamoDB

## Tecnologias

- React 19 e Vite
- Express 5
- Stripe PaymentIntents com Stripe.js Elements
- Amazon DynamoDB pelo AWS SDK for JavaScript v3

## Requisitos

- Node.js 20.19.0 ou superior e pnpm 11.25.0
- Credenciais AWS com acesso à tabela DynamoDB e à região configurada
- Chaves de teste da API Stripe para desenvolvimento; mantenha chaves secretas no servidor

## Configuração local

1. Clone o repositório, copie os modelos de ambiente e instale as dependências:

   ```powershell
   git clone https://github.com/lemworld/fundraiser.git
   cd fundraiser
   Copy-Item .env.example .env
   Copy-Item server/.env.example server/.env
   pnpm install
   pnpm --dir server install
   ```

2. Defina `VITE_STRIPE_PUBLISHABLE_KEY` no `.env` da raiz. Defina `STRIPE_SECRET_KEY_TEST` e `STRIPE_WEBHOOK_SECRET` em `server/.env`. Nunca coloque chaves secretas em variáveis `VITE_` nem em arquivos do cliente. Personalize o conteúdo da campanha em `src/constants.js`.

3. Configure as credenciais AWS pela cadeia padrão de credenciais. Altere `AWS_REGION` e `DONATIONS_TABLE` em `server/.env` se não quiser usar os padrões (`us-east-1` e `Donations`).

4. Crie a tabela DynamoDB caso ainda não exista. Tabelas novas incluem o índice de doações e o modelo de resumo; o script aguarda a ativação dos dois:

   ```powershell
   pnpm --dir server create-table
   ```

   Para uma tabela existente, pare a API, execute `pnpm --dir server migrate-table`, aguarde o fim da migração e reinicie a API. O script adiciona o índice cronológico e recalcula os totais da campanha. Revise a capacidade do DynamoDB e faça backup dos dados antes da migração. A migração usa os registros de data `created` das doações existentes.

5. Configure no Stripe um endpoint de webhook em `/api/stripe/webhook` para o evento `payment_intent.succeeded`. Coloque o segredo de assinatura em `server/.env` como `STRIPE_WEBHOOK_SECRET`.

6. Inicie o cliente e a API juntos:

   ```powershell
   pnpm start
   ```

O cliente roda na porta `3000` e encaminha `/api` para a API na porta `3001`. Em implantações atrás de proxy reverso, defina `TRUST_PROXY_HOPS` com o número de proxies confiáveis. Defina `ALLOWED_ORIGINS` com as origens exatas do frontend publicado.

## Pagamentos e privacidade

- Os valores são enviados em centavos inteiros e validados pelo servidor. O navegador não determina o valor cobrado.
- O valor informado é cobrado integralmente. As tarifas de processamento Stripe são descontadas da doação; o valor depende da conta, do meio de pagamento e da região.
- Nome, e-mail e mensagem opcional são armazenados nos registros. A API pública não retorna e-mail e oculta o nome quando o doador escolhe anonimato.
- A confirmação por webhook é necessária para persistência confiável. Falhas de entrega devem ser monitoradas e reenviadas pelo Stripe.

## Plano de melhorias

Consulte [IMPROVEMENT_PLAN.md](IMPROVEMENT_PLAN.md) para ver os achados da auditoria, mudanças concluídas e trabalho de infraestrutura restante.

## Contribuições

Contribuições são bem-vindas. Abra uma issue para mudanças significativas e inclua verificações focadas para o comportamento alterado.

## Licença

Este projeto está licenciado sob a licença MIT. Consulte [LICENSE.md](LICENSE.md).
