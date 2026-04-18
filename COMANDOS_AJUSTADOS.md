# 🔧 COMANDOS MANUAIS - ESTRUTURA CORRETA

## ⚠️ CAMINHOS DO SERVIDOR:
- **Projeto:** `/home/deploy/saas-bras-dev`
- **Backend (.env):** Precisa verificar onde está (provavelmente `/var/www` ou dentro do container)

---

## 1️⃣ VOCÊ JÁ ESTÁ NO DIRETÓRIO CORRETO ✅

```bash
pwd
# Resultado: /home/deploy/saas-bras-dev
```

---

## 2️⃣ FAZER PULL DAS ALTERAÇÕES

```bash
git pull origin main
```

---

## 3️⃣ VERIFICAR ONDE ESTÁ O .ENV DO BACKEND

Vamos encontrar o .env primeiro:

```bash
find /var/www -name ".env" 2>/dev/null
```

**OU verificar se está montado como volume:**

```bash
docker compose -f docker-compose.prod.yml exec backend pwd
```

```bash
docker compose -f docker-compose.prod.yml exec backend ls -la | grep .env
```

**Me diga o resultado para eu ajustar o próximo passo!**

---

## 3️⃣ (ALTERNATIVA) ADICIONAR PUBLIC_URL VIA DOCKER

Se o .env está dentro do container, podemos editar assim:

```bash
docker compose -f docker-compose.prod.yml exec backend sh -c "grep -q '^PUBLIC_URL=' .env || sed -i '/^FRONTEND_URL=/a PUBLIC_URL=https://feirafy.com.br' .env"
```

**Verificar se foi adicionado:**

```bash
docker compose -f docker-compose.prod.yml exec backend grep PUBLIC_URL .env
```

---

## 4️⃣ PARAR CONTAINERS

```bash
docker compose -f docker-compose.prod.yml down
```

---

## 5️⃣ RECONSTRUIR CONTAINERS (2-5 minutos)

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

---

## 6️⃣ AGUARDAR 30 SEGUNDOS

```bash
sleep 30
```

---

## 7️⃣ LIMPAR CACHE DO LARAVEL

```bash
docker compose -f docker-compose.prod.yml exec backend php artisan config:clear
```

```bash
docker compose -f docker-compose.prod.yml exec backend php artisan cache:clear
```

```bash
docker compose -f docker-compose.prod.yml exec backend php artisan route:clear
```

---

## 8️⃣ VERIFICAR STATUS

```bash
docker compose -f docker-compose.prod.yml ps
```

---

## 🔍 VER LOGS (se necessário)

```bash
docker compose -f docker-compose.prod.yml logs backend --tail=50
```

---

## ✅ PRIMEIRO PASSO AGORA:

Execute este comando para encontrar o .env:

```bash
docker compose -f docker-compose.prod.yml exec backend ls -la | grep .env
```

**Me mostre o resultado para eu saber como adicionar o PUBLIC_URL corretamente!**
