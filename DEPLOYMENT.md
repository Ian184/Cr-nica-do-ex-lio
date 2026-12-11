# Publicar Crônicas do Exílio — guia de preparação

## Estado real desta versão

O frontend v1.2 funciona como protótipo e salva alterações no navegador (`localStorage`).
O menu público, páginas Início/Sistemas/Comunidade/Sobre/FAQ e o painel demonstrativo do Modo Deus já existem.
**Ainda não há login Google conectado, banco sincronizado, autorização administrativa ativa nem publicação pública.**
Não publique o painel demonstrativo como se estivesse protegido.

## 1. Criar o backend gratuito

1. Abra https://supabase.com/ e crie um projeto.
2. Guarde a senha do banco em um gerenciador de senhas; não a envie no chat nem coloque no código.
3. No painel do Supabase, abra SQL Editor e execute `supabase/schema.sql`.
4. Em Authentication → Providers, habilite Google.
5. Configure o OAuth Client no Google Cloud Console conforme a documentação oficial do Supabase para Google Provider.
6. Cadastre no Google/Supabase as URLs de callback indicadas pelo painel do Supabase.
7. Em Project Settings → API, copie Project URL e a chave anon/publishable.
8. Crie `.env.local` a partir de `.env.example` e preencha os dois valores.

**Nunca use a `service_role` key no frontend, no StackBlitz, no GitHub ou em `.env` com prefixo `VITE_`.** Ela ignora RLS e deve permanecer apenas em ambiente de servidor seguro.

## 2. Tornar uma única conta proprietária

1. Faça login uma vez no site com a conta Google que será a proprietária.
2. No Supabase SQL Editor, execute o UPDATE comentado no final de `supabase/schema.sql`, substituindo `SEU_EMAIL_GOOGLE` pelo email exato da sua conta.
3. Confirme que a consulta de verificação retorna `role = owner`.
4. Não compartilhe senha Google, códigos de recuperação ou códigos de autenticação com ninguém.

A senha é digitada somente na página oficial do Google. O site recebe a sessão OAuth, não a senha. A autorização do Modo Deus deve consultar o papel `owner` no backend; não confiar em email ou variável JavaScript no navegador.

## 3. Publicação do frontend

A hospedagem pode ser feita em Vercel ou Netlify:

1. Salve o projeto em um repositório Git privado.
2. Importe o repositório na hospedagem escolhida.
3. Configure as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` nas configurações de ambiente da hospedagem.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Configure a URL final também nas URLs permitidas de autenticação do Supabase e nos callbacks do Google.
7. Faça o deploy e teste login, logout e acesso em janela anônima.

## 4. Antes de abrir ao público

- Implementar e testar a integração Supabase no frontend.
- Fechar o acesso ao Modo Deus no frontend e, principalmente, em toda operação de backend.
- Migrar FAQ, sistemas, posts, mídia e conteúdo publicado do `localStorage` para tabelas/Storage com RLS.
- Implementar termos, política de privacidade, moderação e denúncias.
- Testar que uma conta comum não consegue ler/alterar dados administrativos nem promover a própria função.
- Não considerar o site pronto para produção enquanto os itens acima não forem concluídos.

## 5. Custos e limites

Os planos gratuitos são úteis para começar, mas possuem limites e podem mudar. Domínio próprio, armazenamento, tráfego e autenticação podem exigir ajustes ou custos conforme o crescimento. Não prometa disponibilidade ilimitada.

## Publicar de graça (Vercel ou Netlify)
1. Envie o projeto para um repositório no GitHub (NÃO envie o arquivo `.env`).
2. Em vercel.com (ou netlify.com): "Add new project" > escolha o repositório. Framework: Vite (build `npm run build`, pasta `dist`).
3. Em Environment Variables, cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (a chave publishable; nunca a service_role).
4. Deploy. O link gerado já serve para convidar jogadores: `https://seu-site/#mesa=CODIGO`.
5. No Supabase > Authentication > URL Configuration, coloque o endereço do site em "Site URL".
