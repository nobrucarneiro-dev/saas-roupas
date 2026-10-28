# Deploy no Coolify

## Ambiente de desenvolvimento compartilhado

O ambiente de desenvolvimento atualmente é o recurso `feirafy`, projeto
`feirafy-site`, identificado internamente por
`apr7xe6mz08rka0r90ndp8jz`. Embora o rótulo gerado pelo Coolify diga
`production`, este recurso atende somente os domínios de prévia:

- frontend: <https://feirafy-preview.137.131.205.250.sslip.io>;
- API: <https://api-feirafy-preview.137.131.205.250.sslip.io>.

O código desse recurso não vem de um checkout Git automático. O contexto de
build é `/data/feirafy/source`, sincronizado a partir do workspace local. O
compose gerado pelo Coolify fica em
`/data/coolify/services/apr7xe6mz08rka0r90ndp8jz/docker-compose.yml`.
Nunca use esse procedimento nos domínios oficiais.

### Procedimento de deploy da prévia

1. Rode os testes do backend e a checagem TypeScript localmente.
2. Confirme que os contêineres com domínio `feirafy-preview` são os alvos.
3. Crie um backup do código remoto antes da sincronização:

```bash
ssh -o BatchMode=yes oracle-coolify \
  "sudo mkdir -p /data/feirafy/backups && \
   sudo tar -czf /data/feirafy/backups/source-pre-deploy-AAAA-MM-DD.tar.gz \
     -C /data/feirafy source"
```

4. Garanta que o usuário de deploy possa atualizar somente o contexto de build:

```bash
ssh -o BatchMode=yes oracle-coolify \
  "sudo chown -R ubuntu:ubuntu /data/feirafy/source"
```

5. Sincronize o workspace. Os `--exclude` evitam publicar segredos,
dependências e artefatos locais:

```bash
rsync -av --delete \
  --exclude='.git/' --exclude='.agents/' --exclude='.codex/' --exclude='.claude/' \
  --exclude='.env' --exclude='.env.local' --exclude='.env.production' \
  --exclude='node_modules/' --exclude='vendor/' --exclude='.next/' \
  --exclude='coverage/' --exclude='*.tsbuildinfo' \
  --exclude='backend/storage/logs/' \
  --exclude='backend/storage/framework/cache/' \
  --exclude='backend/storage/framework/sessions/' \
  --exclude='backend/storage/framework/views/' \
  ./ oracle-coolify:/data/feirafy/source/
```

6. Reconstrua as imagens e troque os serviços de aplicação. PostgreSQL e
Redis não entram no comando e seus volumes são preservados:

```bash
ssh -o BatchMode=yes oracle-coolify \
  "sudo docker compose \
   -f /data/coolify/services/apr7xe6mz08rka0r90ndp8jz/docker-compose.yml \
   build laravel laravel-queue laravel-scheduler nginx nextjs && \
   sudo docker compose \
   -f /data/coolify/services/apr7xe6mz08rka0r90ndp8jz/docker-compose.yml \
   up -d laravel laravel-queue laravel-scheduler nginx nextjs"
```

O entrypoint do Laravel executa as migrações com `--force`. Depois que os
serviços estiverem saudáveis, recrie apenas os acessos fictícios da prévia. A
variável abaixo existe somente no processo desse comando e não deve ser
gravada no Coolify:

```bash
ssh -o BatchMode=yes oracle-coolify \
  "sudo docker exec \
   -e FEIRAFY_PREVIEW_PASSWORD='senha-documentada-em-ACESSOS_TESTE.md' \
   laravel-apr7xe6mz08rka0r90ndp8jz \
   php artisan db:seed --class=PreviewAccessSeeder --force"
```

Valide `GET /health`, frontend, login de dono e equipe, lojas públicas e
`/painel/pdv`. Consulte todas as credenciais em
[ACESSOS_TESTE.md](ACESSOS_TESTE.md).

### Última implantação da prévia

Em 30/09/2026, o workspace foi sincronizado e reconstruído por este
procedimento. Antes da atualização foi criado o backup recuperável
`/data/feirafy/backups/source-pre-deploy-20260930.tar.gz`.

- Laravel, worker, scheduler, Nginx, Next.js, PostgreSQL e Redis ficaram ativos;
- a migration `2026_09_29_000001_add_business_profiles_and_pos` foi aplicada no lote 3;
- `GET /api/health` retornou HTTP 200 com `{"status":"ok"}`;
- login, lojas de moda, artesanato, autopeças e cosméticos/perfumes e o PDV responderam HTTP 200;
- os oito logins de dono/equipe documentados foram autenticados com HTTP 200.

### Rollback da prévia

Extraia o backup escolhido novamente em `/data/feirafy/source`, reconstrua as
imagens e execute o mesmo `up -d`. O rollback do código não desfaz migrations;
antes de reverter banco ou volumes, faça um backup separado e revise a migration
envolvida.

## Produção

O deploy de produção usa `docker-compose.prod.yml`. Segredos não devem ser
salvos em arquivos do repositório: cadastre-os em **Environment Variables** no
Coolify usando `.env.production.example` apenas como checklist.

## Aplicação

1. Crie uma aplicação a partir do repositório Git.
2. Selecione **Docker Compose** como build pack.
3. Informe `/docker-compose.prod.yml` como Docker Compose Location.
4. Não habilite Raw Compose Deployment.
5. Importe no painel as variáveis de `.env.production.example` e gere valores
   fortes e exclusivos para `APP_KEY`, `DB_PASSWORD` e `REDIS_PASSWORD`.

Para gerar `APP_KEY` sem instalar PHP no host, use temporariamente uma imagem
Laravel/PHP confiável ou gere uma chave aleatória de 32 bytes no formato
`base64:`. Não altere a chave depois que dados criptografados ou sessões já
existirem.

## Domínios

Configure os domínios nos serviços, sempre usando HTTPS:

- serviço `nextjs`: `https://feirafy.com.br:3000` e, se desejado,
  `https://www.feirafy.com.br:3000`;
- serviço `nginx`: `https://api.feirafy.com.br` (porta interna 80).

O sufixo `:3000` seleciona a porta interna do contêiner; visitantes continuam
acessando HTTPS na porta padrão. TLS e renovação de certificados ficam a cargo
do proxy do Coolify.

## DNS e Oracle

Crie registros DNS `A` para `feirafy.com.br`, `www.feirafy.com.br` e
`api.feirafy.com.br` apontando para o IP público da Oracle. Libere TCP 80 e 443
tanto na Security List/NSG da Oracle quanto no firewall do sistema operacional.
PostgreSQL, Redis e PHP-FPM não devem ser publicados na internet.

O usuário SSH configurado no servidor precisa ser `root` ou ter `sudo` sem
senha. A chave pública correspondente à chave cadastrada no Coolify deve estar
em `~/.ssh/authorized_keys` desse usuário.

## Primeiro deploy e validação

O serviço `laravel` executa `php artisan migrate --force` e `php artisan
optimize` antes de iniciar o PHP-FPM. Worker e scheduler aguardam a API ficar
saudável. Os dados persistentes ficam nos volumes `postgres_data`, `redis_data`
e `laravel_storage`.

Após o deploy, valide:

1. `https://api.feirafy.com.br/api/health` retorna HTTP 200 com `{"status":"ok"}`;
2. frontend abre sem erros e consegue chamar a API;
3. login mantém a sessão após atualizar a página;
4. worker processa e-mail e webhooks;
5. Mercado Pago entrega um webhook sandbox válido;
6. upload e leitura de uma imagem no R2 funcionam;
7. backup dos volumes foi configurado e uma restauração foi testada.

Antes do primeiro deploy real, rotacione credenciais que já tenham aparecido
em documentação, cópias locais ou histórico Git.
