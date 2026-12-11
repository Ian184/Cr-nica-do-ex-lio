# PROJECT_STATE — Crônicas do Exílio

Versão de trabalho: **1.3 — preparação segura de backend e publicação**.

## Base aprovada
A interface 1.2 permanece preservada. Leia `MASTER_SPEC.md`, `README.md`, `CHANGELOG.md` e `DEPLOYMENT.md`.

## O que existe
- Menu público: Início, Sistemas, Comunidade, Sobre e FAQ.
- Catálogo inicial dos seis sistemas independentes.
- Página interna de sistema com modos Livro/Consulta e fundo atmosférico configurável.
- Modo Deus demonstrativo com aparência, editor de páginas, sistemas, FAQ/créditos, comunidade/mural, editor de fichas, mídia e configurações.
- Grid 3×3 de posicionamento no editor de fichas, com ajuste X/Y.
- Salvamento local no navegador.
- Preparação SQL para perfis Supabase, RLS e papel owner.
- Guia de configuração OAuth Google e publicação.

- (1.4) Aba Mesa Digital local: mapa, desenho, tokens, turnos e dados. Sem multiplayer.

- (1.5) Biblioteca de fichas local, vínculo token→ficha, páginas editáveis por RPG, painel 'Relatar um problema' editável.

## O que ainda NÃO está conectado
- Multiplayer/salas da Mesa Digital (Supabase Realtime) e ligação token → ficha.
- Login Google real no frontend.
- Sessão Supabase no frontend.
- Verificação de papel owner no frontend e backend.
- Conteúdo sincronizado em banco; o conteúdo editorial continua local.
- Biblioteca de mídia em nuvem.
- Feed multiusuário, comentários, denúncias e moderação real.
- Hospedagem pública e domínio.

## Segurança administrativa desejada
Uma única conta Google será promovida manualmente a `owner` no banco. A senha nunca entra no código. O site usa OAuth do Google. RLS e políticas do servidor são obrigatórias; esconder o botão não é segurança.

## Próxima sequência obrigatória
1. Usuário cria projeto Supabase e configura Google Provider.
2. Integramos Supabase Auth ao frontend e bloqueamos o Modo Deus para `role = owner`.
3. Migramos conteúdo editorial do localStorage para banco e mídia para Storage com políticas.
4. Testamos conta comum versus proprietária e tentativas de acesso direto.
5. Só então publicamos o site e configuramos URL/callbacks finais.

Não preencher conteúdo de RPG agora. Não alterar a interface aprovada sem pedido. Não inventar regras. Não colocar secrets no frontend. Testar `npm run build` após cada alteração.

- Senha do site, contas e log de acessos: dependem do Supabase (dados em localStorage não chegam aos outros navegadores).
