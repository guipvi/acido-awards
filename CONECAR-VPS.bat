@echo off
REM Script para conectar na VPS e fazer deploy
REM Autor: Guilherme

set HOST=179.197.227.127
set PASSWORD=GlTiFA#WGW#ZX/4A

echo ===========================================
echo CONECTANDO NA VPS REMOTA
echo Host: %HOST%
echo ===========================================

ssh -o StrictHostKeyChecking=no -o BatchMode=no root@%HOST% <<< "%PASSWORD%" << 'SHELL_SCRIPT'
  # Comando para conectar e executar deploy
  
  echo "Conectado! Executando deploy automatico..."
  
  # Atualizar sistema
  apt update -y > /dev/null 2>&1
  
  # Instalar/verificar Docker
  if [ ! $(docker info > /dev/null 2>&1) ]; then
    curl -fsSL https://get.docker.com | bash -s docker - > /dev/null 2>&1
    systemctl enable docker && systemctl start docker > /dev/null 2>&1
  fi
  
  # Clonar repositório
  echo "Clonando repositório do GitHub..."
  git clone https://github.com/Guilherme/acido-awards.git ~/acido-awards
  
  cd ~/acido-awards || mkdir -p ~/acido-awards
  
  # Copiar .env se necessário
  if [ ! -f .env ]; then cp .env.example .env; fi
  
  # Iniciar aplicação na porta 4000
  echo "Iniciando aplicação em Docker..."
  docker compose up -d --build --quiet-pull
  
  echo "✅ DEPLOY COMPLETO!"
  echo "Acesse: http://$(curl -s ifconfig.me):4000"
SHELL_SCRIPT
