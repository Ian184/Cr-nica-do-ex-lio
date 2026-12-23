# Changelog — Crônicas do Exílio

## v1.2 — CMS comunitário e módulos
- Catálogo inicial preparado com os seis sistemas identificados no projeto.
- Gerenciador local para criar, renomear e remover módulos sem inventar conteúdo de RPG.
- Seleção do sistema aberto na navegação pública; módulos ainda vazios exibem aviso de conteúdo não cadastrado.
- FAQ dinâmico: criar e remover perguntas e respostas pelo Modo Deus.
- Créditos dinâmicos: cadastrar e remover colaboradores e suas contribuições.
- Comunidade: configurar link externo, editar apresentação e publicar/remover comunicados no mural.
- Persistência local do novo conteúdo no navegador.
- Mantidos o construtor de fichas, grid 3×3, editor de imagens, fundo atmosférico e fade-out.

## v1.1
- Grid visual 3×3 para posicionar elementos do editor de fichas.
- Imagem de capa e imagem de fundo separadas por sistema.
- Fundo atmosférico desfocado e translúcido com fade-out durante a rolagem.

## v1.0
- Primeira estrutura navegável da plataforma e do Modo Deus.

## 1.3 — preparação de backend e publicação
- Adicionado `.env.example` com placeholders seguros para configuração futura do Supabase.
- Adicionado `supabase/schema.sql` com perfis, unicidade de username case-insensitive, RLS, trigger de perfil e proteção contra autoelevação de papel.
- Adicionado `DEPLOYMENT.md` com fluxo de OAuth Google, promoção manual de uma única conta proprietária e publicação em hospedagem.
- Nenhuma senha, email real, chave ou segredo foi embutido no projeto.
- A integração real do frontend e a migração do conteúdo local para nuvem permanecem pendentes; esta revisão não afirma que login ou Modo Deus já estejam protegidos.

## 1.4 — Mesa Digital (protótipo local)
- Nova aba "Mesa Digital" no menu: `src/MesaDigital.tsx` + `src/mesa.css`. Nenhuma dependência nova; resto do site intacto (só 5 linhas em `App.tsx`).
- Mapa: imagens (travar, frente/trás, tamanho, giro), zoom e arrastar, grade configurável, lápis com cores, borracha.
- Tokens com imagem, encaixe na grade e entrada automática na lista de turnos.
- Lista de turnos com mestre embaixo, iniciativa editável, pular turno, menu de botão direito / toque longo.
- Dados d2–d100 + valor personalizado, histórico, rolagem secreta do mestre e tela de CRÍTICO no resultado natural máximo.
- LIMITAÇÃO: tudo local (localStorage). Multiplayer, salas e ficha completa ainda NÃO existem. Build (`npm run build`) ainda não foi testado.

## 1.5 — Biblioteca de fichas, páginas por RPG, mesa fixa
- Mesa Digital: layout fixo na tela (não rola mais a página; zoom com a roda não move o site).
- Biblioteca de fichas: "Salvar ficha", "Nova ficha", seletor e "Excluir" no Editor de fichas (salvo em localStorage).
- Mesa: "Entrar na ficha completa" mostra a ficha vinculada; sem ficha, deixa escolher uma da biblioteca (ou ir criar no Modo Deus).
- Modo Deus > Editor de páginas: seletor "Qual RPG você quer editar?" (subtítulo, descrição, capa e fundo por sistema, salvos na hora).
- Modo Deus > Comunidade: painel "Relatar um problema" editável (texto e contato/link).
- NÃO feito ainda: senha do site, contas e log de acessos (exigem servidor — Supabase).

## 1.6 — Contas (Supabase), modo privado e log de acessos
- Login/cadastro por e-mail e senha (Supabase Auth); perfil com usuário, gênero e termos.
- Modo privado (Configurações): sem conta, só a página inicial como prévia.
- Log dos últimos acessos, visível só ao proprietário. Modo Deus só para role=owner.
- Novo: `src/supabase.ts`, `src/auth.tsx`, `supabase/migration_v1_6.sql`, dependência `@supabase/supabase-js`, `.env` (somente URL + chave publishable).
- Pendente: o conteúdo do site (fichas, páginas, mesa) ainda é local; sincronizar entre aparelhos e o multiplayer vêm depois. Não testado com o Supabase real.

## 1.6.1 — Correção
- Corrigido erro "Identifier 'setPage' has already been declared" (função auxiliar da edição de páginas por RPG renomeada para `setSysPage`).

## 1.7 — Mesa multiplayer + imagens no Supabase Storage
- Salas com código e link de convite (`#mesa=CODIGO`), via Supabase Realtime (Broadcast + Presence). Mestre é a fonte do estado; jogadores entram sem conta, só com nome (criar sala exige login).
- Sincronizados: mapa/imagens, tokens (movimento ao vivo), desenhos (borracha inalterada), turnos, grade, dados (públicos) e fichas vinculadas (somente leitura).
- Permissões: jogador só move tokens dos quais é "dono" (mestre define no painel do token) e desenha se o mestre permitir.
- Mestre sai: jogadores têm 60s de tolerância e depois a sala fecha; "Encerrar" fecha na hora. Reentrada automática ao recarregar.
- Imagens: redimensionadas e enviadas ao bucket público `mesa` (`supabase/migration_v1_7.sql`); sem limite de 1,5 MB/400 KB.
- A Mesa permanece montada ao trocar de aba (a sala não cai).
- Pendente: sincronizar conteúdo do Modo Deus entre aparelhos, ficha editável na mesa.

## 1.8 — Conteúdo publicado para todos + ficha editável na mesa
- Modo Deus > Configurações > "Publicar para todos": envia páginas, sistemas, FAQ, créditos, comunidade, fichas e imagens (para o Storage) à tabela `site_content`; todos os visitantes carregam essa versão ao abrir o site. O proprietário não perde alterações locais não publicadas.
- Mesa: fichas editáveis (campos, textos e tabelas). Mestre edita todas; jogador edita a ficha do token do qual é dono; todos veem as mudanças.
- `npm run build` agora é só `vite build` (o checador de tipos ficou em `npm run typecheck`). Adicionado `.gitignore`.
- Rodar `supabase/migration_v1_8.sql`.

## 1.9 — Pedidos dos jogadores
- Pinça (dois dedos): com uma imagem selecionada (mestre) muda o tamanho dela; sem seleção, dá zoom no mapa.
- Calculadora na barra da mesa (+ − × ÷ e parênteses; sem usar eval).
- Dados: campo "fórmula" para rolar tipos diferentes juntos (ex.: 1d4+1d8+2, 2d6-1, 1d4,1d8). O CRÍTICO vale para o maior dado que deu o número máximo natural.
- Login/cadastro: botão para ver a senha enquanto digita.

## 2.0 — Acabamento: textos, livro, mídia, mesa
- Removidos os textos de exemplo/protótipo (Modo Deus, Configurações, Visão geral, Mídia, cards e blocos decorativos).
- Início: imagem no bloco principal e imagem no logo ("C"), pelo Modo Deus > Aparência. Sem imagem, o bloco some (sem arte de exemplo). Cards de sistema sem capa ficam só com texto.
- Sistemas: alternância Blocos / Lista (lembra a escolha no navegador).
- Livro: sumário e seções reais (cada item abre sua página), modo consulta com busca; títulos, etiqueta ("Conteúdo em preparação"), aviso e seções editáveis em Modo Deus > Editor de páginas > "Livro e sumário". Campos vazios somem.
- Biblioteca de mídia: lista as imagens do Storage (pasta, tamanho, data), copia link, exclui (proprietário). Rodar `supabase/migration_v1_9.sql`.
- Mesa: zoom do mapa de 0,02x a 20x; imagens de 1 a 40000 px (tokens continuam até 1200); "Encaixar na grade" por peça; duplicar peça; "bloco de cor" do tamanho da grade; aviso quando a mesa fica grande demais para sincronizar.

## 2.1 — Fichas (modelos e cópias), páginas, texto formatado, esqueci a senha
- Fichas com várias páginas (como um PDF) no construtor; novos elementos: Marcar (checkbox) e Contador (+/−).
- Modelos: o proprietário cria e publica; cada pessoa logada cria a sua cópia em "Fichas" (salva no Supabase, tabela `character_sheets`) e edita à vontade.
- Mesa: o dono do token pode "Usar uma das minhas fichas" e "Salvar na minha ficha"; o mestre vincula o modelo e vê/edita.
- Textos de RPG (seções do livro e blocos de texto das fichas): `# título`, `## médio`, `### pequeno`, `- lista`, `**negrito**`.
- "Esqueci a senha": e-mail com link; ao voltar ao site abre a tela de nova senha.
- Rodar `supabase/migration_v2_1.sql`.

## 2.2 — Pedidos da galera (mesa)
- Fichas: novo elemento "Barra" (valor atual/máximo, ex.: 20/20, com barra preenchida e botões −/+).
- Mesa: atalhos Delete/Backspace (apaga), Ctrl+C/V/X (copiar, colar, recortar), Ctrl+Z (desfaz), Ctrl+A (seleciona tudo), Esc (limpa seleção). Valem para o mestre; jogador apaga só as próprias peças.
- Mesa: seleção em grupo (botão ⬚ e arrastar uma caixa, ou Shift+arrastar; Shift/Ctrl+clique soma/tira); mover, travar, duplicar e apagar o grupo; envio de vários arquivos de uma vez.
- Mesa: o mestre pode liberar "Jogadores podem pôr tokens, imagens e fichas"; o que o jogador põe fica sendo dele (ele move e apaga).
- Mesa: ficha pública/privada por personagem e painel "Fichas da mesa" (mestre vê todas; jogadores veem as próprias e as públicas).
- Dados: animação de dado rolando para toda rolagem; CRÍTICO redesenhado (dado dourado, explosão e título), clique para fechar.

## 2.3 — Cargos e "Todas as fichas"
- Cargos: Padrão (member), Mestre (moderator), Administrador (admin), Proprietário (owner). Mestre acessa Editor de páginas, Sistemas e Editor de fichas; Administrador acessa todo o Modo Deus, menos Configurações; Proprietário tudo.
- Configurações > "Contas e cargos": lista as contas (nome, e-mail, último acesso) e troca o cargo de cada uma (só o proprietário).
- Botão "Publicar para todos" saiu das Configurações e virou uma barra no topo do Modo Deus (Mestre e Administrador também publicam). Aviso se outra pessoa publicou antes de você.
- Fichas > "Todas as fichas": proprietário, administradores e mestres veem as fichas salvas por qualquer pessoa (somente leitura), com busca.
- Segurança no banco (RLS/funções): publicar conteúdo = proprietário/administrador/mestre; excluir mídia = proprietário/administrador; trocar cargo = só proprietário.
- Rodar `supabase/migration_v2_3.sql` (ajusta também a trava de cargo para permitir a troca pela função segura).

## 2.3.1 — Cartões da página inicial editáveis
- Modo Deus > Aparência: título e texto dos 3 cartões da página inicial e a frase do rodapé (cartão com título e texto vazios some). Os textos atuais são o padrão.
