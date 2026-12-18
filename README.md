# Ácido Awards - Prêmio Brincadeira de Ano Novo com Tradução PT/ES

Jogo gerenciador para prêmios festivos estilo "prêmio" completo, suportando tradução automática entre Português e Espanhol.

---

## ✨ Recursos Implementados

- **Tradição Automática PT/ES**: Traduz nomes de categorias, mensagens da interface e erros
- **Mock Completo**: Painel `/mock` com 6 cenários para cada etapa do jogo (senha: 1234)
- **Regras Complexas**:
  - Etapa 1: Máximo 40 prêmios globais, 4 por usuário inicialmente
  - Etapa 2: Seção de votação com fusão e dashboard de ranking
  - Etapa 3: Votação vencedores + resultados finais em cards alfabéticos
- **Cadastro em qualquer etapa**: Usuários podem se registrar a qualquer momento
- **Regra anti-duplicata (Etapa 3)**: Cada categoria usada apenas uma vez por eleitor

---

## 🚀 Instalação Rápida na Sua VPS

### Método Simples - Comando Único no SSH

```bash
ssh root@179.197.227.127
git clone https://github.com/Guilherme/acido-awards.git ~/acido-awards && cd ~/acido-awards && cp .env.example .env && docker compose up -d --build
```

### Passo a Passo Detalhado

**Passo 1: Conectar ao servidor**
```bash
ssh root@179.197.227.127
```

**Passo 2: Clonar e iniciar com Docker**
```bash
cd /root
git clone https://github.com/Guilherme/acido-awards.git acido-awards
cd acido-awards
cp .env.example .env
docker compose up -d --build
```

**Passo 3: Verificar se está rodando**
```bash
curl http://localhost:3000/mock
```

---

## 📍 URLs de Acesso

Após o deploy na VPS, acesse em:

- **Site principal (Português)**: `http://179.197.227.127:4000/`
- **Alternar para Espanhol**: Clique em `PT | ES` no cabeçalho
- **Painel de testes (mocks)**: `http://179.197.227.127:4000/mock`
- **Senha padrão dos mocks**: `1234`

---

## 📖 Funcionalidades Detalhadas

### Tradução Automática PT/ES
- Botão `PT | ES` no topo de todas as páginas
- Nomes de categorias traduzidos automaticamente via Google Translate
- Cache persistente em banco de dados (`translations`)
- Fallback para texto original se API falhar
- Datas localizadas (ex: "23/12/2026 às 15:00" → "23 de diciembre a las 15:00")

### Mocks para Testes (`/mock`)
6 cenários prontos para teste:
1. Etapa 1 - Propostas (limite 4)
2. Etapa 1 Ilimitadas (até 40)
3. Etapa 2 - Votação e fusão
4. Etapa 3 - Votação vencedores
5. Etapa 3 Liberada (horário Dec 31)
6. Final - Resultados

### Regras do Jogo

**Etapa 1: Propostas de Categorias**
- Máximo 40 prêmios totais no sistema
- Cada usuário pode propor até 4 categorias inicialmente
- Após prazo, janela ilimitada para completar até 40
- Lista própria com aviso amarelo indicando progresso (x/40)

**Etapa 2: Votação e Fusão de Categorias**
- Selecionar 6 categorias candidatas
- Análise de relações sintomáticas entre categorias
- Dashboard de ranking por votos recebidos
- Merge automático de categorias relacionadas

**Etapa 3: Premiação Final**
- Votar nos vencedores para cada usuário (incluindo você mesmo)
- Top 20 categorias combinadas após fusão
- Máximo 2 votos por usuário-alvo
- Cards coloridos: azul (<2 votos), verde (=2 votos)

**Finalização**
- Dashboard com ranking dos ganhadores por categoria
- Cards alfabéticos de todos os prêmios (navegável por arraste/setas)
- Desbloqueio após meia-noite do Dia 1 ou quando último usuário finalizar

---

## 🐳 Docker Compose

Arquivo `docker-compose.yml` inclui:
```yaml
version: '3.9'

services:
  app:
    build: .
    container_name: acido-awards
    ports:
      - "3000:3000"
    env_file:
      - .env
    volumes:
      - ./data:/app/data
```

Variáveis de ambiente disponíveis em `.env`:
- `ENABLE_MOCK=false` (use true apenas para testes)
- `AUTO_SEED_SCENARIO=etapa1` (cenario inicial, opcional)
- `EVENT_YEAR=2026`
- `APP_TZ=America/Sao_Paulo`
- Prazos configuráveis: `STAGE1_DEADLINE`, `STAGE2_DEADLINE`, etc.

---

## 📊 Dados e Persistência

O volume Docker `/data` persiste:
- Banco SQLite com usuários, categorias, votos
- Tabelas de traduções (PT → ES)
- Sessões e progresso dos usuários

Para reiniciar cenário: edite `server/seed.js` ou use painel `/mock`.

---

## 🐛 Solução de Problemas

### Tradução não aparece?
1. Verifique conexão internet (Google Translate usa API pública)
2. Limpe cache do navegador e recarregue a página
3. Tente alternar PT → ES → PT no seletor

### Mocks não funcionam?
```bash
docker exec acido-awards psql -c "SELECT status, active_scenario FROM settings;"
# Se necessário, reseed:
ENABLE_MOCK=true AUTO_SEED_SCENARIO=etapa1 docker compose down && ENABLE_MOCK=true AUTO_SEED_SCENARIO=etapa1 docker compose up --build
```

### Portas em uso?
Edite `docker-compose.yml` e mude a porta de destino (ex: 3000 → 8080).

---

## 📚 Créditos

- **Stack**: Node 22 + Express 4 + SQLite + React 18 + Vite 6
- **Fontes**: Fredoka + Nunito
- **Tradução**: Google Translate API (com cache local)
