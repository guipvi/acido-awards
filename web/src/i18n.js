/*
 * Traduções da interface (PT → ES).
 *
 * As chaves são os textos em português usados no código. Para textos dinâmicos
 * use placeholders `{nome}`, `{n}`, etc. Mensagens vindas da API são traduzidas
 * por padrões (ver SERVER_PATTERNS) para que erros e status também apareçam em
 * espanhol. Nomes de categorias propostas pelos usuários são traduzidos
 * automaticamente pela API (/api/translate) e ficam em cache no servidor.
 */

const ES = {
  /* ---------------------------------------------------------------- */
  /* Gerais / layout / componentes                                     */
  /* ---------------------------------------------------------------- */
  'Carregando...': 'Cargando...',
  'Carregando etapa 1...': 'Cargando etapa 1...',
  'Carregando etapa 2...': 'Cargando etapa 2...',
  'Carregando etapa 3...': 'Cargando etapa 3...',
  'Carregando dashboard...': 'Cargando panel...',
  'Carregando categorias...': 'Cargando categorías...',
  'Carregando mocks...': 'Cargando mocks...',
  'Carregando cenário...': 'Cargando escenario...',
  'Carregando cenário de mock?': '¿Cargar escenario de mock?',
  'Carregar cenário de mock?': '¿Cargar escenario de mock?',
  'Carregando relações...': 'Cargando relaciones...',
  'Carregando...': 'Cargando...',
  'Tentar novamente': 'Intentar de nuevo',
  'Aguarde...': 'Espera...',
  'Salvando...': 'Guardando...',
  'Entrando...': 'Entrando...',
  'Excluindo...': 'Eliminando...',
  'Avançando...': 'Avanzando...',
  'Cancelar': 'Cancelar',
  'Fechar': 'Cerrar',
  'Fechar aviso': 'Cerrar aviso',
  'Janela': 'Ventana',
  'Sair': 'Salir',
  'Entrar': 'Entrar',
  'Cadastrar': 'Registrarse',
  'Voltar': 'Volver',
  'Continuar': 'Continuar',
  'Pular': 'Omitir',
  'Finalizar': 'Finalizar',
  'Finalizado': 'Finalizado',
  'Ver categorias': 'Ver categorías',
  'Voltar ao dashboard': 'Volver al panel',
  'Voltar ao início / login': 'Volver al inicio / login',
  'Ir para o início': 'Ir al inicio',
  'Dashboard': 'Panel',
  'Etapa 1': 'Etapa 1',
  'Etapa 2': 'Etapa 2',
  'Etapa 3': 'Etapa 3',
  'Final': 'Final',
  'Propostas': 'Propuestas',
  'Votação e mesclagem': 'Votación y fusión',
  'Premiação': 'Premiación',
  'Excluir': 'Eliminar',
  'Remover': 'Quitar',
  'Salvar': 'Guardar',
  'Sim': 'Sí',
  'Não': 'No',
  'Nome': 'Nombre',
  'Senha': 'Contraseña',
  'Foto de {nome}': 'Foto de {nome}',
  'Alterar minha foto': 'Cambiar mi foto',
  'Minha foto': 'Mi foto',
  'Remover foto': 'Quitar foto',
  'Salvar foto': 'Guardar foto',
  'Escolher imagem': 'Elegir imagen',
  'Pré-visualização da foto': 'Vista previa de la foto',
  'Sua foto aparece no seu avatar e nos cards finais caso você vença alguma categoria.':
    'Tu foto aparece en tu avatar y en las tarjetas finales si ganas alguna categoría.',
  'Relógio simulado — abrir painel de mocks': 'Reloj simulado — abrir panel de mocks',
  'Mocks de teste': 'Mocks de prueba',
  'Ácido Awards - início': 'Ácido Awards - inicio',
  'Simulado: {data}': 'Simulado: {data}',
  'Voltar ao dashboard': 'Volver al panel',
  'Ir para o dashboard': 'Ir al panel',
  'Sair da conta': 'Cerrar sesión',
  'Falha ao carregar': 'Error al cargar',

  /* ---------------------------------------------------------------- */
  /* Login / cadastro                                                  */
  /* ---------------------------------------------------------------- */
  'Brincadeira de Ano Novo': 'Juego de Año Nuevo',
  'O gerenciador oficial da nossa premiação de fim de ano: proponha categorias, vote, mescle ideias parecidas e descubra quem leva cada troféu.':
    'El gestor oficial de nuestra premiación de fin de año: propón categorías, vota, fusiona ideas parecidas y descubre quién se lleva cada trofeo.',
  'Cada um propõe suas categorias de awards.': 'Cada uno propone sus categorías de awards.',
  'Escolha 6 categorias e indique as que são a mesma coisa.':
    'Elige 6 categorías e indica las que son lo mismo.',
  'Vote em quem ganha cada categoria e veja os vencedores.':
    'Vota en quién gana cada categoría y mira a los ganadores.',
  'Ambiente de teste ativo:': 'Entorno de prueba activo:',
  'o relógio está simulado. Use o painel de mocks para carregar cada etapa.':
    'el reloj está simulado. Usa el panel de mocks para cargar cada etapa.',
  'Abrir mocks': 'Abrir mocks',
  'Bem-vindo(a) de volta!': '¡Bienvenido(a) de vuelta!',
  'Crie sua conta': 'Crea tu cuenta',
  'Entre com seu nome e senha para continuar.': 'Entra con tu nombre y contraseña para continuar.',
  'Apenas um cadastro por dispositivo. Você pode se cadastrar em qualquer etapa e participar a partir de então.':
    'Solo un registro por dispositivo. Puedes registrarte en cualquier etapa y participar desde ese momento.',
  'Este dispositivo já está registrado. Faça login com o usuário já cadastrado.':
    'Este dispositivo ya está registrado. Inicia sesión con el usuario ya registrado.',
  'Este dispositivo já está registrado. Faça login com o usuário já cadastrado — não é possível criar outra conta aqui.':
    'Este dispositivo ya está registrado. Inicia sesión con el usuario ya registrado — no es posible crear otra cuenta aquí.',
  'Cada dispositivo pode cadastrar apenas um usuário.':
    'Cada dispositivo puede registrar solo un usuario.',
  'Como você aparece no grupo': 'Cómo apareces en el grupo',
  'Mínimo de 4 caracteres': 'Mínimo 4 caracteres',
  'Foto (opcional)': 'Foto (opcional)',
  'Aparece nos cards se você vencer uma categoria.': 'Aparece en las tarjetas si ganas una categoría.',
  'Escolher foto': 'Elegir foto',
  'Tirar foto': 'Tomar foto',
  'Criar conta e começar': 'Crear cuenta y empezar',
  'É a primeira vez no grupo?': '¿Es tu primera vez en el grupo?',
  'Cadastre-se na aba': 'Regístrate en la pestaña',
  'Já tem conta? Use a aba': '¿Ya tienes cuenta? Usa la pestaña',
  'Ácido Awards': 'Ácido Awards',

  /* ---------------------------------------------------------------- */
  /* Etapa 1                                                           */
  /* ---------------------------------------------------------------- */
  'Propostas de categorias': 'Propuestas de categorías',
  'Levante as categorias de awards da nossa premiação. Prazo da etapa:':
    'Propón las categorías de awards de nuestra premiación. Plazo de la etapa:',
  'propostas': 'propuestas',
  'proposta': 'propuesta',
  'No dia': 'El día',
  ', cada usuário poderá propor números indefinidos de categorias até completar':
    ', cada usuario podrá proponer un número ilimitado de categorías hasta completar',
  '40 no total': '40 en total',
  ' (ordem de criação: quem fizer primeiro tem prioridade).':
    ' (orden de creación: quien lo haga primero tiene prioridad).',
  '{n}/{total} até o momento': '{n}/{total} hasta el momento',
  'As propostas ilimitadas já estão liberadas!': '¡Las propuestas ilimitadas ya están liberadas!',
  'Faltam {n} vagas para completar as 40 categorias.': 'Faltan {n} plazas para completar las 40 categorías.',
  'Suas categorias propostas': 'Tus categorías propuestas',
  'Você ainda não propôs nenhuma categoria.': 'Todavía no propusiste ninguna categoría.',
  'Clique em “Adicionar categoria” para começar.': 'Haz clic en “Añadir categoría” para empezar.',
  'Excluir {nome}': 'Eliminar {nome}',
  'Excluir categoria': 'Eliminar categoría',
  'Nome da nova categoria': 'Nombre de la nueva categoría',
  'Ex.: Melhor anfitrião(ã)': 'Ej.: Mejor anfitrión(ona)',
  'Salvar categoria': 'Guardar categoría',
  'Adicionar categoria': 'Añadir categoría',
  'Excluir categoria?': '¿Eliminar categoría?',
  'A categoria {nome} será removida da sua lista de propostas.':
    'La categoría {nome} se eliminará de tu lista de propuestas.',
  'Digite o nome da categoria.': 'Escribe el nombre de la categoría.',
  'Categoria proposta com sucesso!': '¡Categoría propuesta con éxito!',
  'Categoria excluída.': 'Categoría eliminada.',
  'Você já propôs {n} de {limite} categorias.': 'Ya propusiste {n} de {limite} categorías.',
  'Você já propôs {n} categoria (propostas ilimitadas até completar 40 no total).':
    'Ya propusiste {n} categoría (propuestas ilimitadas hasta completar 40 en total).',
  'Você já propôs {n} categorias (propostas ilimitadas até completar 40 no total).':
    'Ya propusiste {n} categorías (propuestas ilimitadas hasta completar 40 en total).',
  'As 40 categorias já foram propostas.': 'Las 40 categorías ya fueron propuestas.',
  'Você já propôs 40 categorias.': 'Ya propusiste 40 categorías.',
  'Você já propôs {n} categorias. No dia {data} o limite será liberado.':
    'Ya propusiste {n} categorías. El {data} se liberará el límite.',
  'Aviso de propostas': 'Aviso de propuestas',
  'A categoria': 'La categoría',
  'será removida da sua lista de propostas.': 'se eliminará de tu lista de propuestas.',

  /* ---------------------------------------------------------------- */
  /* Etapa 2                                                           */
  /* ---------------------------------------------------------------- */
  'Antes de votar': 'Antes de votar',
  'Entendi, vamos lá': 'Entendido, vamos',
  'Se você perceber que existem categorias repetidas ou que são conceitualmente a mesma coisa, selecione apenas uma delas.':
    'Si notas que hay categorías repetidas o que son conceptualmente lo mismo, selecciona solo una de ellas.',
  'Na parte 2 desta etapa você terá a chance de indicar quais categorias devem ser mescladas.':
    'En la parte 2 de esta etapa tendrás la oportunidad de indicar qué categorías deben fusionarse.',
  'Vote nas 6 categorias definitivas': 'Vota por las 6 categorías definitivas',
  'Das {n} categorias propostas, escolha as 6 que devem disputar a premiação. Clique para selecionar e clique de novo para desmarcar.':
    'De las {n} categorías propuestas, elige las 6 que deben disputar la premiación. Haz clic para seleccionar y haz clic de nuevo para desmarcar.',
  '{n} selecionadas': '{n} seleccionadas',
  'selecionadas': 'seleccionadas',
  'Não selecionada': 'No seleccionada',
  'Selecionada': 'Seleccionada',
  'proposta de {nome}': 'propuesta de {nome}',
  'Tudo certo! Você selecionou 6 categorias.': '¡Todo listo! Seleccionaste 6 categorías.',
  'Selecione mais {n} categoria para liberar o botão.': 'Selecciona {n} categoría más para habilitar el botón.',
  'Selecione mais {n} categorias para liberar o botão.': 'Selecciona {n} categorías más para habilitar el botón.',
  'Você já selecionou 6 categorias. Desmarque uma para trocar.':
    'Ya seleccionaste 6 categorías. Desmarca una para cambiarla.',
  'Resetar': 'Restablecer',
  'Resetar votos da etapa 2': 'Restablecer votos de la etapa 2',
  'Resetar votos de {nome}': 'Restablecer votos de {nome}',
  'Isso removerá todas as suas seleções e relações da etapa 2. Você poderá recomeçar a etapa 2.':
    'Esto eliminará todas tus selecciones y relaciones de la etapa 2. Podrás reiniciar la etapa 2.',
  'Tem certeza?': '¿Estás seguro?',
  'Não selecione categorias repetidas ou conceitualmente iguais: seu voto será redundante e não contabilizará duas vezes.':
    'No selecciones categorías repetidas o conceptualmente iguales: tu voto será redundante y no contará dos veces.',
  'Você entendeu e deseja continuar para a parte 2?':
    '¿Entendiste y deseas continuar a la parte 2?',
  'Etapa 2 · Parte 1': 'Etapa 2 · Parte 1',
  'Etapa 2 · Parte 2': 'Etapa 2 · Parte 2',
  'Essa categoria é a mesma que outra?': '¿Esta categoría es la misma que otra?',
  'Você terá uma tela para cada categoria que votou. Selecione todas as categorias que acha que são a mesma coisa e devem ter os votos mesclados — ou pule para não registrar relações.':
    'Tendrás una pantalla para cada categoría que votaste. Selecciona todas las categorías que creas que son lo mismo y deben tener los votos fusionados — u omite para no registrar relaciones.',
  'Progresso da parte 2': 'Progreso de la parte 2',
  'Categoria analisada': 'Categoría analizada',
  'Marque abaixo as categorias que você considera a mesma coisa que {nome}. Você pode selecionar qualquer quantidade.':
    'Marca abajo las categorías que consideras lo mismo que {nome}. Puedes seleccionar cualquier cantidad.',
  'Nenhuma relação marcada. Você pode continuar ou pular.':
    'Ninguna relación marcada. Puedes continuar u omitir.',
  '{n} categoria marcada como a mesma coisa.': '{n} categoría marcada como lo mismo.',
  '{n} categorias marcadas como a mesma coisa.': '{n} categorías marcadas como lo mismo.',
  'A categoria atual mudou. Recarregamos a página para você.':
    'La categoría actual cambió. Recargamos la página por ti.',
  'A categoria atual mudou. Recarregue a página.': 'La categoría actual cambió. Recarga la página.',
  'Respostas inconsistentes': 'Respuestas inconsistentes',
  'Manter alterações': 'Mantener cambios',
  'Ao analisar {nome}, você mudou respostas que já havia dado para estas categorias:':
    'Al analizar {nome}, cambiaste respuestas que ya habías dado para estas categorías:',
  'Você já havia dito que tem relação; agora está dizendo que não tem.':
    'Ya habías dicho que tiene relación; ahora estás diciendo que no la tiene.',
  'Você já havia dito que não tem relação; agora está dizendo que tem.':
    'Ya habías dicho que no tiene relación; ahora estás diciendo que sí la tiene.',
  'Deseja manter essas últimas alterações? Se cancelar, o pop-up fecha e você continua na mesma página.':
    '¿Deseas mantener estos últimos cambios? Si cancelas, el pop-up se cierra y sigues en la misma página.',
  'Relações salvas!': '¡Relaciones guardadas!',

  /* ---------------------------------------------------------------- */
  /* Dashboard                                                         */
  /* ---------------------------------------------------------------- */
  'Ranking das categorias mais votadas': 'Ranking de las categorías más votadas',
  'Cada elemento é um gráfico interativo: a barra verde representa os votos e o número entre parênteses é a quantidade de votos. Clique em uma categoria para (re)fazer suas relações com as outras.':
    'Cada elemento es un gráfico interactivo: la barra verde representa los votos y el número entre paréntesis es la cantidad de votos. Haz clic en una categoría para (re)hacer tus relaciones con las demás.',
  'categorias': 'categorías',
  'Nenhuma categoria proposta ainda.': 'Ninguna categoría propuesta todavía.',
  'Clique para (re)fazer suas relações': 'Haz clic para (re)hacer tus relaciones',
  'Relações de {nome}': 'Relaciones de {nome}',
  '{n} relação marcada': '{n} relación marcada',
  '{n} relações marcadas': '{n} relaciones marcadas',
  'Salvar relações': 'Guardar relaciones',
  'Selecione as categorias que são a mesma coisa que {nome} e que devem ter os votos mesclados. Clique de novo para desmarcar.':
    'Selecciona las categorías que son lo mismo que {nome} y que deben tener los votos fusionados. Haz clic de nuevo para desmarcar.',
  'Resultado final': 'Resultado final',
  'Ranking de vencedores': 'Ranking de ganadores',
  'Ranking de quem tem mais categorias associadas para menos. A barra verde representa o número de categorias que cada usuário está vencendo; o número entre parênteses é essa quantidade.':
    'Ranking de quien tiene más categorías asociadas a menos. La barra verde representa el número de categorías que cada usuario está ganando; el número entre paréntesis es esa cantidad.',
  '{n} participantes': '{n} participantes',
  'Nenhum usuário cadastrado.': 'Ningún usuario registrado.',
  'Dashboard · Etapa 3': 'Panel · Etapa 3',
  'Dashboard · Etapa 2': 'Panel · Etapa 2',
  'Votação finalizada!': '¡Votación finalizada!',
  'Votação encerrada em {data}. Os cards estão em ordem alfabética.':
    'Votación cerrada el {data}. Las tarjetas están en orden alfabético.',
  'Todos os usuários finalizaram! Os cards premiados estão liberados.':
    '¡Todos los usuarios finalizaron! Las tarjetas premiadas están liberadas.',
  'Libera após o prazo ({data}) ou quando o último usuário finalizar — {n}/{total} finalizaram.':
    'Se habilita después del plazo ({data}) o cuando el último usuario finalice — {n}/{total} finalizaron.',

  /* ---------------------------------------------------------------- */
  /* Etapa 3                                                           */
  /* ---------------------------------------------------------------- */
  'Quem ganha cada categoria?': '¿Quién gana cada categoría?',
  'Clique no nome de cada usuário e selecione até 2 categorias para ele (você pode votar em si mesmo). Cada categoria só pode ser usada uma vez na sua votação e você só pode votar no mesmo usuário 2 vezes.':
    'Haz clic en el nombre de cada usuario y selecciona hasta 2 categorías para él (puedes votar por ti mismo). Cada categoría solo puede usarse una vez en tu votación y solo puedes votar 2 veces por el mismo usuario.',
  'Menos de 2 categorias': 'Menos de 2 categorías',
  'completos': 'completos',
  '2 categorias escolhidas': '2 categorías elegidas',
  '(você)': '(tú)',
  'Nenhuma categoria ainda': 'Ninguna categoría todavía',
  'Categoria': 'Categoría',
  'Você deu 2 votos para cada usuário. Pode continuar!': 'Diste 2 votos a cada usuario. ¡Puedes continuar!',
  'Já passou das 00h de 31/12: o Continuar está liberado mesmo com votos parciais.':
    'Ya pasaron las 00h del 31/12: Continuar está habilitado incluso con votos parciales.',
  'Falta {n} usuário com 2 votos. O botão também libera a partir de {data}.':
    'Falta {n} usuario con 2 votos. El botón también se habilita a partir de {data}.',
  'Faltam {n} usuários com 2 votos. O botão também libera a partir de {data}.':
    'Faltan {n} usuarios con 2 votos. El botón también se habilita a partir de {data}.',
  '{n}/2 selecionadas': '{n}/2 seleccionadas',
  'Categorias para {nome}': 'Categorías para {nome}',
  'Selecione até 2 categorias para {nome}. As escolhas são salvas na hora; clique de novo para desmarcar. Categorias já usadas para outros usuários aparecem indisponíveis.':
    'Selecciona hasta 2 categorías para {nome}. Las elecciones se guardan al instante; haz clic de nuevo para desmarcar. Las categorías ya usadas para otros usuarios aparecen deshabilitadas.',
  'Usada para {nome}': 'Usada para {nome}',
  'Já usada para {nome}': 'Ya usada para {nome}',
  'Você só pode votar no mesmo usuário 2 vezes.': 'Solo puedes votar 2 veces por el mismo usuario.',
  'A categoria "{nome}" já foi usada para {outro}. Cada categoria só pode ser usada uma vez na sua votação.':
    'La categoría "{nome}" ya fue usada para {outro}. Cada categoría solo puede usarse una vez en tu votación.',

  /* ---------------------------------------------------------------- */
  /* Categorias / cards                                                */
  /* ---------------------------------------------------------------- */
  'Categorias ainda bloqueadas': 'Categorías aún bloqueadas',
  'O botão “Ver categorias” é liberado após o prazo da etapa 3 ou quando o último usuário finalizar suas votações.':
    'El botón “Ver categorías” se habilita después del plazo de la etapa 3 o cuando el último usuario finalice sus votaciones.',
  'Nenhuma categoria final': 'Ninguna categoría final',
  'Ainda não há categorias calculadas para mostrar.': 'Aún no hay categorías calculadas para mostrar.',
  'Categorias premiadas': 'Categorías premiadas',
  'Em ordem alfabética — deslize os cards para a esquerda ou para a direita.':
    'En orden alfabético — desliza las tarjetas hacia la izquierda o hacia la derecha.',
  'Categoria anterior': 'Categoría anterior',
  'Próxima categoria': 'Categoría siguiente',
  'Categoria premiada': 'Categoría premiada',
  'Troféu de vencedor(a)': 'Trofeo de ganador(a)',
  'Ainda sem vencedor(a) nesta categoria.': 'Aún sin ganador(a) en esta categoría.',
  'Escolher card': 'Elegir tarjeta',
  'Ir para {nome}': 'Ir a {nome}',
  'Deslize para os lados ou use as setas do teclado ← →':
    'Desliza hacia los lados o usa las flechas del teclado ← →',

  /* ---------------------------------------------------------------- */
  /* Painel de mocks                                                   */
  /* ---------------------------------------------------------------- */
  'Ambiente de teste': 'Entorno de prueba',
  'Mocks de cada etapa': 'Mocks de cada etapa',
  'Escolha um cenário para recriar o banco de teste e ajustar o relógio simulado. Depois, entre com um dos usuários fictícios (senha {senha}) ou use o login normal.':
    'Elige un escenario para recrear la base de prueba y ajustar el reloj simulado. Luego, entra con uno de los usuarios ficticios (contraseña {senha}) o usa el login normal.',
  'Relógio do sistema': 'Reloj del sistema',
  'Simulado por um cenário de mock': 'Simulado por un escenario de mock',
  'Relógio real': 'Reloj real',
  'Atenção:': 'Atención:',
  'carregar um cenário apaga os dados atuais do banco (incluindo contas e sessões) e recria os usuários de teste. Cada navegador continua podendo cadastrar apenas um usuário real por dispositivo.':
    'cargar un escenario borra los datos actuales de la base (incluidas cuentas y sesiones) y recrea los usuarios de prueba. Cada navegador sigue pudiendo registrar solo un usuario real por dispositivo.',
  '1. Escolha o cenário': '1. Elige el escenario',
  'Ativo agora': 'Activo ahora',
  'Dica ({nome}):': 'Consejo ({nome}):',
  'Recarregar cenário': 'Recargar escenario',
  'Carregar cenário': 'Cargar escenario',
  '2. Entre como um usuário de teste': '2. Entra como un usuario de prueba',
  'Cenário ativo:': 'Escenario activo:',
  'Nenhum cenário carregado.': 'Ningún escenario cargado.',
  'Escolha um cenário acima para criar os usuários de teste.':
    'Elige un escenario arriba para crear los usuarios de prueba.',
  'senha: {senha}': 'contraseña: {senha}',
  'Recomendado': 'Recomendado',
  'Entrar como {nome}': 'Entrar como {nome}',
  'Dica: estes botões também funcionam com o login normal (nome + senha {senha}).':
    'Consejo: estos botones también funcionan con el login normal (nombre + contraseña {senha}).',
  'Isso apaga o banco atual e recria os dados de teste com o relógio em {data}. Sessões abertas serão desconectadas.':
    'Esto borra la base actual y recrea los datos de prueba con el reloj en {data}. Las sesiones abiertas se desconectarán.',
  'Cenário carregado! Escolha um usuário abaixo para entrar.':
    '¡Escenario cargado! Elige un usuario abajo para entrar.',
  'Mocks desabilitados': 'Mocks deshabilitados',
  'Para usar o painel de mocks, inicie o servidor com': 'Para usar el panel de mocks, inicia el servidor con',

  'Etapa 1 — Propostas (limite de 4)': 'Etapa 1 — Propuestas (límite de 4)',
  'Simula 20/12. Cada usuário pode propor até 4 categorias e o total global é limitado a 40. Ideal para testar a lista, adicionar/excluir propostas, o aviso amarelo e o botão esmaecido.':
    'Simula el 20/12. Cada usuario puede proponer hasta 4 categorías y el total global está limitado a 40. Ideal para probar la lista, añadir/eliminar propuestas, el aviso amarillo y el botón deshabilitado.',
  'Tem 2 propostas e pode adicionar mais 2.': 'Tiene 2 propuestas y puede añadir 2 más.',
  'Etapa 1 — Propostas ilimitadas (até 40 no total)':
    'Etapa 1 — Propuestas ilimitadas (hasta 40 en total)',
  'Simula 23/12. As propostas ilimitadas já foram liberadas: cada usuário pode propor quantas categorias quiser até completar 40 no total (ordem de criação). Já existem 32 propostas.':
    'Simula el 23/12. Las propuestas ilimitadas ya están liberadas: cada usuario puede proponer cuantas categorías quiera hasta completar 40 en total (orden de creación). Ya existen 32 propuestas.',
  'Tem 6 propostas; restam 8 vagas até 40 no total.':
    'Tiene 6 propuestas; quedan 8 plazas hasta 40 en total.',
  'Etapa 2 — Votação, mesclagem e dashboard': 'Etapa 2 — Votación, fusión y panel',
  'Simula 26/12 com 40 categorias propostas. Permite testar a parte 1 (selecionar 6), os pop-ups, a parte 2 (relações e inconsistências) e o dashboard com edição de relações.':
    'Simula el 26/12 con 40 categorías propuestas. Permite probar la parte 1 (seleccionar 6), los pop-ups, la parte 2 (relaciones e inconsistencias) y el panel con edición de relaciones.',
  'Etapa 2 concluída: cai direto no dashboard (clique nas categorias para refazer relações).':
    'Etapa 2 completada: entra directo al panel (haz clic en las categorías para rehacer relaciones).',
  'Etapa 3 — Votação dos vencedores': 'Etapa 3 — Votación de los ganadores',
  'Simula 30/12 às 15h (antes da meia-noite de 31/12). As 20 categorias finais já foram calculadas. O botão Continuar só libera com 2 votos para cada usuário.':
    'Simula el 30/12 a las 15h (antes de la medianoche del 31/12). Las 20 categorías finales ya están calculadas. El botón Continuar solo se habilita con 2 votos para cada usuario.',
  'Ainda não votou: abre a Etapa 3 com todos os cards azuis.':
    'Todavía no votó: abre la Etapa 3 con todas las tarjetas azules.',
  'Etapa 3 — Continuar liberado pelo horário': 'Etapa 3 — Continuar habilitado por horario',
  'Simula 31/12 às 00h30. O botão Continuar já está liberado mesmo com votos parciais. Ana tem votos parciais para testar essa regra.':
    'Simula el 31/12 a las 00h30. El botón Continuar ya está habilitado incluso con votos parciales. Ana tiene votos parciales para probar esa regla.',
  'Votos parciais (5/20), mas o Continuar está liberado por já ser 31/12.':
    'Votos parciales (5/20), pero Continuar está habilitado porque ya es 31/12.',
  'Final — Resultados e cards premiados': 'Final — Resultados y tarjetas premiadas',
  'Simula 01/01 às 06h (após o prazo). Todos votaram e finalizaram: o botão "Ver categorias" está liberado com os cards em ordem alfabética para deslizar.':
    'Simula el 01/01 a las 06h (después del plazo). Todos votaron y finalizaron: el botón "Ver categorías" está habilitado con las tarjetas en orden alfabético para deslizar.',
  'Abre o dashboard final com "Ver categorias" liberado.':
    'Abre el panel final con "Ver categorías" habilitado.',
};

/* Mensagens dinâmicas vindas da API (erros, status, motivos desabilitados). */
const SERVER_PATTERNS = [
  [/^Sem progresso$/, 'Sin progreso'],
  [/^Nenhuma proposta ainda — pode adicionar até 4$/, 'Ninguna propuesta todavía — puede añadir hasta 4'],
  [/^(\d+) proposta\(s\) — ainda pode adicionar (\d+)$/, '$1 propuesta(s) — aún puede añadir $2'],
  [/^(\d+) proposta\(s\) — propostas ilimitadas \(pode adicionar até completar 40 no total; individual restante: (\d+)\)$/, '$1 propuesta(s) — propuestas ilimitadas (puede añadir hasta completar 40 en total; restante individual: $2)'],
  [/^Etapa 2 concluída → abre o Dashboard$/, 'Etapa 2 completada → abre el panel'],
  [/^Etapa 2, parte 2 — respondendo a categoria (\d+) de 6$/, 'Etapa 2, parte 2 — respondiendo la categoría $1 de 6'],
  [/^Etapa 2, parte 1 completa \(6\/6\) → confirmação e parte 2$/, 'Etapa 2, parte 1 completa (6/6) → confirmación y parte 2'],
  [/^Etapa 2, parte 1 — (\d+)\/6 selecionada\(s\)$/, 'Etapa 2, parte 1 — $1/6 seleccionada(s)'],
  [/^Votou e finalizou \((\d+)\/20 votos\) → Dashboard \(Finalizado\)$/, 'Votó y finalizó ($1/20 votos) → Panel (Finalizado)'],
  [/^Votou \((\d+)\/20 votos\) e clicou em Continuar → Dashboard$/, 'Votó ($1/20 votos) e hizo clic en Continuar → Panel'],
  [/^Etapa 3 — (\d+)\/20 votos \(pulou a etapa 2\)$/, 'Etapa 3 — $1/20 votos (omitió la etapa 2)'],
  [/^Etapa 3 — (\d+)\/20 votos \(parcial\) — Continuar liberado pelo horário$/, 'Etapa 3 — $1/20 votos (parcial) — Continuar habilitado por horario'],
  [/^Etapa 3 — (\d+)\/20 votos \(parcial\) — Continuar bloqueado até completar$/, 'Etapa 3 — $1/20 votos (parcial) — Continuar bloqueado hasta completar'],
  [/^Etapa 3 — ainda não votou$/, 'Etapa 3 — todavía no votó'],

  [/^Você já propôs (\d+) categorias?\. No dia (.+) o limite será liberado\.$/, 'Ya propusiste $1 categorías. El $2 se liberará el límite.'],
  [/^Você já propôs (\d+) categorias?\. O limite será liberado no dia (.+)\.$/, 'Ya propusiste $1 categorías. El límite se liberará el $2.'],
  [/^Você precisa entrar para continuar\.$/, 'Debes iniciar sesión para continuar.'],
  [/^Não é possível resetar a etapa 2 depois que a etapa 3 começou\.$/, 'No es posible restablecer la etapa 2 después de que comenzó la etapa 3.'],
  [/^Você já propôs (\d+) categorias?\.$/, 'Ya propusiste $1 categorías.'],
  [/^Você já propôs (\d+) de (\d+) categorias\.$/, 'Ya propusiste $1 de $2 categorías.'],
  [/^As 40 categorias já foram propostas( \(ordem de criação\))?\.$/, 'Las 40 categorías ya fueron propuestas (orden de creación).'],
  [/^Você já selecionou 6 categorias\. Desmarque uma para trocar\.$/, 'Ya seleccionaste 6 categorías. Desmarca una para cambiarla.'],
  [/^Você já votou nesta categoria para outro usuário\. Cada categoria só pode ser usada uma vez\.$/, 'Ya votaste por esta categoría para otro usuario. Cada categoría solo puede usarse una vez.'],
  [/^A categoria "(.+)" já foi usada para (.+)\. Cada categoria só pode ser usada uma vez na sua votação\.$/, 'La categoría "$1" ya fue usada para $2. Cada categoría solo puede usarse una vez en tu votación.'],
  [/^Não foi possível conectar ao servidor\. Tente novamente\.$/, 'No se pudo conectar al servidor. Inténtalo de nuevo.'],
  [/^Escolha uma imagem\.$/, 'Elige una imagen.'],
  [/^Use uma imagem PNG, JPG, WEBP ou GIF\.$/, 'Usa una imagen PNG, JPG, WEBP o GIF.'],
  [/^A imagem é grande demais\. Use uma foto menor ou tire outra\.$/, 'La imagen es demasiado grande. Usa una foto más pequeña o toma otra.'],
  [/^Não foi possível ler a imagem\.$/, 'No se pudo leer la imagen.'],
  [/^Não foi possível concluir: registro duplicado ou inválido\.$/, 'No se pudo completar: registro duplicado o inválido.'],
  [/^Requisição muito grande\.$/, 'Solicitud demasiado grande.'],
  [/^JSON inválido\.$/, 'JSON inválido.'],
  [/^Erro interno do servidor\.$/, 'Error interno del servidor.'],
  [/^Rota não encontrada\.$/, 'Ruta no encontrada.'],
  [/^Erro (\d+)$/, 'Error $1'],

  [/^A etapa 1 foi encerrada\.$/, 'La etapa 1 fue cerrada.'],
  [/^A etapa 2 não está ativa\.$/, 'La etapa 2 no está activa.'],
  [/^A etapa 3 não está ativa\.$/, 'La etapa 3 no está activa.'],
  [/^Etapa indisponível\.$/, 'Etapa no disponible.'],
  [/^O dashboard fica indisponível durante a etapa 1\.$/, 'El panel no está disponible durante la etapa 1.'],
  [/^Conclua a etapa 2 para acessar o dashboard\.$/, 'Completa la etapa 2 para acceder al panel.'],
  [/^As categorias serão liberadas após o prazo ou quando o último usuário finalizar\.$/, 'Las categorías se habilitarán después del plazo o cuando el último usuario finalice.'],
  [/^Para continuar, dê 2 votos para cada usuário \(ou aguarde a meia-noite de 31\/12\)\.$/, 'Para continuar, da 2 votos a cada usuario (o espera la medianoche del 31/12).'],
  [/^Formato de foto inválido\. Use PNG, JPG, WEBP ou GIF\.$/, 'Formato de foto inválido. Usa PNG, JPG, WEBP o GIF.'],
  [/^A foto deve ter no máximo 5 MB\.$/, 'La foto debe tener como máximo 5 MB.'],
  [/^Foto inválida\.$/, 'Foto inválida.'],
  [/^A senha deve ter pelo menos 4 caracteres\.$/, 'La contraseña debe tener al menos 4 caracteres.'],
  [/^Informe um nome entre 1 e 40 caracteres\.$/, 'Informa un nombre de 1 a 40 caracteres.'],
  [/^Informe nome e senha\.$/, 'Informa nombre y contraseña.'],
  [/^Nome ou senha inválidos\.$/, 'Nombre o contraseña inválidos.'],
  [/^Este dispositivo já está registrado\. Faça login com o usuário já cadastrado\.( — não é possível criar outra conta aqui\.)?$/, 'Este dispositivo ya está registrado. Inicia sesión con el usuario ya registrado.'],
  [/^Este nome já está em uso\. Escolha outro\.$/, 'Este nombre ya está en uso. Elige otro.'],
  [/^O nome da categoria deve ter entre 1 e 80 caracteres\.$/, 'El nombre de la categoría debe tener entre 1 y 80 caracteres.'],
  [/^Categoria inválida( na lista de relações)?\.$/, 'Categoría inválida.'],
  [/^Categoria não encontrada\.$/, 'Categoría no encontrada.'],
  [/^Usuário inválido\.$/, 'Usuario inválido.'],
  [/^Usuário não encontrado\.$/, 'Usuario no encontrado.'],
  [/^Usuário de mock não encontrado\.$/, 'Usuario de mock no encontrado.'],
  [/^Cenário de mock inválido\.$/, 'Escenario de mock inválido.'],
  [/^Mocks desabilitados\.$/, 'Mocks deshabilitados.'],
  [/^Você só pode excluir categorias que propôs\.$/, 'Solo puedes eliminar categorías que propusiste.'],
  [/^Dados de voto inválidos\.$/, 'Datos de voto inválidos.'],
  [/^Você não está na parte 2\.$/, 'No estás en la parte 2.'],
  [/^A parte 2 já foi concluída\.$/, 'La parte 2 ya fue completada.'],
  [/^As seleções já foram confirmadas\.$/, 'Las selecciones ya fueron confirmadas.'],
  [/^Você já avançou para a parte 2\.$/, 'Ya avanzaste a la parte 2.'],
  [/^Você precisa concluir a parte 1 primeiro\.$/, 'Primero debes completar la parte 1.'],
  [/^Selecione 6 categorias para continuar\.$/, 'Selecciona 6 categorías para continuar.'],
  [/^Você só pode selecionar 6 categorias\.$/, 'Solo puedes seleccionar 6 categorías.'],
  [/^Você só pode votar no mesmo usuário 2 vezes\.$/, 'Solo puedes votar 2 veces por el mismo usuario.'],
];

const MONTHS_ES = {
  janeiro: 'enero',
  fevereiro: 'febrero',
  março: 'marzo',
  abril: 'abril',
  maio: 'mayo',
  junho: 'junio',
  julho: 'julio',
  agosto: 'agosto',
  setembro: 'septiembre',
  outubro: 'octubre',
  novembro: 'noviembre',
  dezembro: 'diciembre',
};

export function getStoredLang() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem('acido_lang') === 'es' ? 'es' : 'pt';
  } catch {
    return 'pt';
  }
}

export function localizeDateLabel(lang, text) {
  if (lang !== 'es' || !text) return text;
  return String(text)
    .replace(/(^|[^A-Za-zÀ-ÿ])às(?=[^A-Za-zÀ-ÿ]|$)/g, '$1a las')
    .replace(
      /\b(janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/g,
      (m) => MONTHS_ES[m] || m
    );
}

function interpolate(text, vars, lang) {
  if (!vars) return text;
  return String(text).replace(/\{(\w+)\}/g, (m, key) => {
    if (!Object.prototype.hasOwnProperty.call(vars, key)) return m;
    const value = String(vars[key]);
    return lang === 'es' ? localizeDateLabel('es', value) : value;
  });
}

function matchServerPattern(text) {
  for (const [re, replacement] of SERVER_PATTERNS) {
    if (re.test(text)) return text.replace(re, replacement);
  }
  return null;
}

export function translate(lang, key, vars) {
  if (key === null || key === undefined) return '';
  const source = String(key);
  let out = source;
  if (lang === 'es') {
    if (Object.prototype.hasOwnProperty.call(ES, source)) {
      out = ES[source];
    } else {
      const localized = localizeDateLabel('es', source);
      const byPattern = matchServerPattern(localized);
      if (byPattern !== null) out = byPattern;
      else if (Object.prototype.hasOwnProperty.call(ES, localized)) out = ES[localized];
    }
  }
  return interpolate(out, vars, lang);
}

/* Traduz mensagens vindas da API para o idioma informado. */
export function translateServerMessage(lang, message) {
  return translate(lang, message);
}
