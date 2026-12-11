# Crônicas do Exílio — versão 1.2

Plataforma web comunitária para organizar e publicar sistemas independentes de RPG. A prioridade é construir a estrutura completa do site e do Modo Deus antes de preencher os livros e regras de cada RPG.

## Começar
1. Importe o ZIP como um projeto novo no StackBlitz.
2. Abra o terminal na pasta que contém `package.json`.
3. Execute `npm install`.
4. Execute `npm run dev`.
5. Abra o Preview.

Mantenha somente um servidor Vite ativo no projeto. Se a porta 5173 já estiver ocupada, volte ao Preview existente em vez de iniciar outro servidor.

## Build
```bash
npm run build
```

## O que existe nesta versão
- Página inicial, catálogo, área interna de sistema, comunidade, sobre e FAQ.
- Seis módulos iniciais identificados: Jornada de Sangue, O Rei de Amarelo, The Boys, Cavalo, China e Império, Runeterra e Sense Life.
- Modo Deus com identidade visual, conteúdo das páginas, gerenciamento de sistemas, FAQ, créditos, comunidade/mural, editor de fichas, mídia e configurações.
- FAQ, créditos e comunicados podem ser criados e removidos no Modo Deus.
- Módulos podem ser criados, renomeados e removidos no catálogo local.
- Editor de fichas com elementos móveis e posicionamento-base 3×3.
- Imagem de capa separada de imagem de fundo atmosférica; o fundo desfoca e desaparece durante a rolagem.

## Limitações importantes
Esta versão continua sendo um protótipo frontend. O conteúdo é salvo apenas no navegador atual via `localStorage`. Não existe ainda login Google real, banco compartilhado, sincronização, controle de acesso real, publicação remota, uploads em nuvem, moderação multiusuário ou histórico de versões no servidor. O botão Modo Deus ainda não é protegido por autenticação real. Não publique com dados reais antes da implementação de backend e segurança.

Os módulos de RPG que ainda não receberam material-fonte são espaços vazios. Nenhuma regra, criatura, habilidade, item ou capítulo foi inventado.

Leia `MASTER_SPEC.md`, `PROJECT_STATE.md` e `docs/DECISOES_E_REGRAS.md` antes de continuar o desenvolvimento.

## Backend e publicação

Consulte `DEPLOYMENT.md` para preparar Supabase, login Google, conta proprietária e hospedagem.
O arquivo `supabase/schema.sql` cria a base inicial de perfis com RLS e proteção de papel administrativo. Esta versão ainda não conecta o frontend ao Supabase; a integração deve ser implementada e testada antes de publicar o Modo Deus.
