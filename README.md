# Crônicas do Exílio

Um portal gratuito e leve para guardar e jogar RPG. Reúne os livros de cada sistema, as fichas de personagem e uma mesa digital para jogar à distância, sem depender de grandes empresas, sites pagos ou aplicativos pesados.

Feito por jogadores, para jogadores. Cada sistema mantém a sua identidade e as suas regras, e a plataforma só organiza tudo e oferece as ferramentas.

- **Site no ar:** https://cronica-do-exilio.vercel.app
- **Comunidade:** link do Discord na página Comunidade do site

---

## O que existe

### Biblioteca de sistemas
- Cada RPG é um módulo independente, com capa, imagem de fundo, subtítulo e descrição próprios.
- **Modo livro** com sumário que funciona (cada item abre a sua página) e **modo consulta** com busca.
- Lista dos sistemas em **blocos** ou em **lista** (a escolha fica salva no navegador).
- Tudo editável pelo Modo Deus, inclusive os títulos do sumário, a etiqueta ao lado do título e o aviso no fim da página.

### Texto formatado nos livros e nas fichas
Nas seções dos livros e nos blocos de texto das fichas dá para usar:

| Escreva | Resultado |
|---|---|
| `# Título` | título grande |
| `## Título` | título médio |
| `### Título` | título pequeno |
| `- item` | item de lista com bolinha |
| `**texto**` | negrito |
| linha em branco | novo parágrafo |

### Fichas
- **Modelos** criados pelo proprietário, administradores e mestres, com várias páginas (como um PDF).
- Elementos do construtor: título, texto, campo, tabela, imagem, caixa de marcar, contador e barra (por exemplo, 20/20).
- Cada pessoa logada cria a **sua cópia** de um modelo, edita e guarda na própria conta (aba **Fichas**).
- Proprietário, administradores e mestres têm a seção **Todas as fichas**, somente leitura, com busca.

### Mesa digital
- **Salas** com código e link de convite (`/#mesa=CODIGO`). Jogadores entram só com o nome, sem conta. Criar sala exige estar logado.
- **Tempo real** para mapa, imagens, tokens, desenhos, grade, ordem de turnos, dados e fichas.
- **Mapa** com zoom, arrastar, grade configurável, camadas (frente e trás), travar, girar, duplicar e blocos de cor do tamanho da grade.
- **Tokens** com encaixe na grade, dono definido pelo mestre e lista de turnos com iniciativa.
- **Dados** de d2 a d100, valor personalizado e fórmulas como `1d4+1d8+2`. Rolagens secretas do mestre. Animação de dado e tela de **CRÍTICO** quando sai o número máximo natural.
- **Ferramentas** de lápis (várias cores), borracha, calculadora e pinça no celular.
- **Seleção em grupo** (botão ⬚, ou Shift e arrastar) e envio de vários arquivos de uma vez.
- **Permissões**: o mestre libera ou não que jogadores desenhem e coloquem tokens, imagens e fichas. Fichas podem ser públicas ou privadas.
- Se o mestre sair, a sala espera cerca de 1 minuto e depois fecha. Quem recarrega a página volta para a mesma sala.

#### Atalhos da mesa
| Tecla | O que faz |
|---|---|
| `Delete` ou `Backspace` | apaga a seleção |
| `Ctrl+C`, `Ctrl+V`, `Ctrl+X` | copia, cola e recorta |
| `Ctrl+Z` | desfaz |
| `Ctrl+A` | seleciona tudo |
| `Esc` | limpa a seleção |
| `Shift` ou `Ctrl` + clique | soma ou tira uma peça da seleção |

Os atalhos de copiar, colar e desfazer valem para o mestre. O jogador apaga só as próprias peças.

### Contas e cargos
| Cargo | O que pode |
|---|---|
| Padrão | usa o site, cria fichas e entra em salas |
| Mestre | Modo Deus só com Editor de páginas, Sistemas e Editor de fichas |
| Administrador | todo o Modo Deus, menos Configurações |
| Proprietário | tudo, inclusive trocar o cargo das contas |

- Login por e-mail e senha, com **esqueci a senha** e botão para ver a senha.
- **Modo privado** opcional (Modo Deus → Configurações): quem não tem conta vê só a página inicial.
- **Log de acessos** dos últimos logins.

### Modo Deus
Painel de administração com abas de Visão geral, Aparência, Editor de páginas, Sistemas, Conteúdo e FAQ, Comunidade, Editor de fichas, Mídia e Configurações.

- **Aparência:** nome do site, título e texto principais, cor de destaque, imagem do bloco principal, logo, cartões da página inicial e frase do rodapé.
- **Mídia:** lista as imagens guardadas, com pasta, tamanho e data. Dá para copiar o link e excluir.
- **Publicar para todos:** o que você edita fica no seu navegador até clicar em **Publicar para todos**. Aí todo mundo passa a ver a versão nova. Se outra pessoa publicou antes de você, o site avisa antes de substituir.

---

## Tecnologias
- React 18, TypeScript e Vite
- CSS puro e ícones lucide-react
- Supabase para login, banco de dados, tempo real (Realtime) e armazenamento de imagens
- Vercel para publicar

---

## Rodar no seu computador

```bash
git clone https://github.com/Ian184/Cr-nica-do-ex-lio.git
cd Cr-nica-do-ex-lio
npm install
npm run dev
```

Crie um arquivo `.env` na raiz, na mesma pasta do `package.json`:

```
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-publishable
```

Use somente a chave **publishable** (ou anon). Ela é pública por natureza. **Nunca** coloque a chave `service_role`, senhas ou qualquer chave "secret" nesse arquivo.

Sem o `.env`, o site abre, mas sem login, mesa multiplayer, mídia e publicação.

### Scripts
| Comando | Para que serve |
|---|---|
| `npm run dev` | liga o site para teste |
| `npm run build` | gera a versão final (pasta `dist`) |
| `npm run typecheck` | confere os tipos do TypeScript |
| `npm run preview` | abre a versão gerada |

---

## Configurar o Supabase

### 1. Banco de dados
No **SQL Editor** do Supabase, rode estes arquivos da pasta `supabase/`, nesta ordem. Todos podem ser rodados mais de uma vez.

1. `schema.sql`, com perfis, trava de cargo e regras básicas
2. `migration_v1_6.sql`, com modo privado e log de acessos
3. `migration_v1_7.sql`, com o bucket de imagens `mesa`
4. `migration_v1_8.sql`, com o conteúdo publicado
5. `migration_v1_9.sql`, com exclusão de imagens
6. `migration_v2_1.sql`, com as fichas pessoais
7. `migration_v2_3.sql`, com cargos e "Todas as fichas"

### 2. Autenticação
Em **Authentication**:
- **Providers → Email:** desligue "Confirm email" para os amigos entrarem logo após criar a conta.
- **URL Configuration:** coloque o endereço do site em **Site URL** e adicione `https://SEU-SITE/**` em **Redirect URLs**. Sem isso o link do "esqueci a senha" não volta para o site.

### 3. Realtime
Em **Project Settings → Realtime**, deixe **Allow public access** ligado. A mesa multiplayer usa canais públicos (`sala:CODIGO`).

### 4. Virar proprietário
Crie a sua conta pelo botão **Entrar** do site e depois rode no SQL Editor, trocando o e-mail:

```sql
update public.profiles p
set role = 'owner'
from auth.users u
where p.id = u.id and lower(u.email) = lower('SEU_EMAIL_AQUI');
```

Os outros cargos (Mestre e Administrador) você define no próprio site, em **Modo Deus → Configurações → Contas e cargos**.

---

## Publicar (Vercel)

1. Envie o projeto para o GitHub, sem o `.env`.
2. Na Vercel, **Add New → Project** e escolha o repositório.
3. Em **Environment Variables**, cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. **Deploy.** A cada push na `main` a Vercel publica sozinha.

Para atualizar o site: altere os arquivos, rode `npm run typecheck`, depois `git add -A`, `git commit -m "mensagem"` e `git push`.

---

## Estrutura do projeto

```
src/
  App.tsx            páginas, Modo Deus e editor de fichas
  MesaDigital.tsx    mesa multiplayer (mapa, tokens, turnos, dados)
  auth.tsx           login, cargos, contas e barra de publicar
  fichas.tsx         página Fichas e "Todas as fichas"
  sheetview.tsx      como as fichas são desenhadas e preenchidas
  sheets-db.ts       fichas pessoais no banco
  rich.tsx           texto formatado (# - **)
  room.ts            salas em tempo real
  media.ts           envio de imagens
  media-admin.tsx    biblioteca de mídia do Modo Deus
  content.ts         publicar e carregar o conteúdo do site
  supabase.ts        conexão com o Supabase
  styles.css         estilos do site
  mesa.css           estilos da mesa
supabase/            SQL do banco (schema e migrações)
docs/                decisões e regras do projeto
CHANGELOG.md         histórico de versões
```

---

## Avisos importantes

- **Privacidade:** o modo privado e as fichas privadas escondem as coisas na tela, mas não são segredo absoluto. Quem soubesse mexer nas ferramentas do navegador conseguiria ver. Serve bem para amigos, não para dados sensíveis.
- **Mesa grande:** a sala sincroniza o mapa em uma mensagem só, e o Supabase gratuito aceita até 256 KB por mensagem. Passando de mais de mil peças, aparece um aviso. Para chãos muito grandes, o ideal é juntar tudo em uma imagem.
- **Imagens:** qualquer pessoa com o site consegue enviar imagem (até 3 MB cada). Para um grupo de amigos serve, mas fique de olho no espaço usado na aba Mídia.
- **Supabase gratuito** pausa o projeto depois de cerca de 1 semana sem uso. Se o site parar, reative o projeto no painel.
- **Duas pessoas editando:** se dois mestres editarem e publicarem ao mesmo tempo, quem publicar por último vence (o site avisa antes).

---

## Ideias para o futuro
- Exportar e importar fichas, inclusive em PDF
- Backup do conteúdo em um clique
- Aprovar contas novas antes de liberar o acesso
- Barra de vida em cima dos tokens
- Ferramenta de pintar direto na grade, para chãos de lego
- Escolher que cargos podem criar sala

---

## Segurança
- Nunca envie `service_role`, senhas ou chaves secretas para o repositório.
- As regras de quem pode ler, escrever, publicar e trocar cargos ficam no banco (RLS e funções), não só na tela.

## Histórico
Veja o [CHANGELOG.md](CHANGELOG.md).
