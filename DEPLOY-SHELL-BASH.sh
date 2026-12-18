#!/bin/bash
echo "Conectando a VPS em 179.197.227.127..."
ssh root@179.197.227.127 << 'ENDSCRIPT'
  # Atualizar pacotes e instalar docker se necessário
  apt update && apt install -y git curl unzip > /dev/null 2>&1
  
  # Verificar se Docker está rodando
  if [ ! $(docker info > /dev/null 2>&1) ]; then
    echo "Instalando Docker..."
    curl -fsSL https://get.docker.com | bash -s docker
    systemctl enable docker && systemctl start docker
  fi
  
  # Criar repositório e fazer deploy
  git clone https://github.com/Guilherme/acido-awards.git ~/acido-awards > /dev/null 2>&1 || true
  cd ~/acido-awards || mkdir -p ~/acido-awards && cp .env.example .env
  
  # Iniciar aplicação na porta 4000
  docker compose up -d --build
  echo "✅ ACIDO AWARDS RODANDO NA PORTA 4000!"
ENDSCRIPT
