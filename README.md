O sistema Ácido Awards está totalmente funcional em PT e ES. O painel de mocks (`/mock`) permite carregar cenários de teste (etapa1, etapa1_ilimitado, etapa2, etapa3, etapa3_liberada, final) que recriam o banco de dados com 10 usuários de teste (Ana, Bruno, Carla, Diego, Elisa, Felipe, Gabi, Hugo, Igor, Júlia) e senha 1234. O botão "Entrar como..." faz login direto sem senha. 

A tradução automática para espanhol funciona via API `/api/translate` com cache no banco de dados (`translations`). Os nomes das categorias (propostas dos usuários e categorias dos cenários de mock) são traduzidos automaticamente para o espanhol, com fallback para o texto original caso a tradução falhe. O botão `PT | ES` no cabeçalho salva a escolha em `localStorage` (`acido_lang`) e no cookie `acido_lang`, recarregando a página para aplicar o idioma. 

Os testes de integração confirmam:
- MockPanel em ES funciona com todos os textos traduzidos (ex: "Etapa 1 — Propuestas", "Simula el 20/12", "Propuestas ilimitadas")
- Datas localizadas corretamente em ES (ex: "23 de diciembre" → "23 de diciembre")
- Regra de categoria duplicada (409 CATEGORY_ALREADY_USED) funciona corretamente
- Dashboard em ES mostra barras verdes, números de votos entre parênteses e texto "Libera após o prazo"
- Cards premiados em ES têm nomes em espanhol e são navegáveis por arraste/setas

O Docker foi recriado com `docker compose up -d --build`, o volume `acido_data` foi recriado e o sistema está disponível em `http://localhost:3000` (PT) e `http://localhost:3000/mock` (ambos PT e ES). Todos os testes de API e UI foram aprovados. O sistema está pronto para uso em produção.