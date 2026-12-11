# CRÔNICAS DO EXÍLIO — DOCUMENTO MESTRE DO PROJETO

**Versão do documento:** 1.2  
**Base de código:** `cronicas_do_exilio_v1`  
**Objetivo:** preservar a visão completa do produto, as decisões aprovadas, o estado real do código e as instruções para continuar em outra conversa sem reduzir o projeto a um resumo genérico.

---

## 1. Visão central — o que estamos construindo

Crônicas do Exílio é uma **plataforma comunitária e biblioteca digital para hospedar vários sistemas independentes de RPG**. Não é um RPG universal, não é apenas um catálogo e não deve ser desenvolvido preenchendo primeiro todas as regras dos RPGs.

A prioridade é construir a plataforma inteira: estrutura do site, páginas, navegação, áreas dos sistemas, ferramentas, comunidade, contas, administração e o **Modo Deus**. Os sistemas podem começar como módulos vazios, com seus espaços, categorias e ferramentas preparados. O proprietário preencherá e editará os conteúdos depois pelo Modo Deus, sem precisar editar o código para cada alteração comum.

A interface atual da versão 1.0 foi aprovada pelo usuário. Evoluir a interface existente; não substituir por outro protótipo, não redesenhar sem pedido e não remover partes que já funcionam.

## 2. Princípios inegociáveis

1. Cada RPG é um módulo independente, com regras, fichas, capítulos, itens, criaturas, habilidades, glossário, versões e identidade próprios.
2. Serviços compartilhados (contas, arquivos, comunidade, busca e permissões) podem ser comuns, mas não unificam as regras dos RPGs.
3. Não inventar conteúdo de RPG para preencher lacunas.
4. Documentos originais são a fonte de verdade de cada sistema.
5. Não corrigir, resumir, reequilibrar, reinterpretar ou reescrever regras silenciosamente.
6. Mudanças em regras exigem análise e aprovação explícita do autor e registro em changelog.
7. Distinguir regras estáveis, experimentais e antigas/legadas quando o sistema-fonte fizer essa distinção.
8. O Modo Deus deve permitir que o proprietário edite a plataforma visualmente, sem depender de alteração manual de código para tarefas editoriais.
9. Privilégios administrativos devem ser conferidos no backend. Esconder o botão ou confiar em uma flag do navegador não é segurança.
10. Não executar JavaScript arbitrário enviado pelo navegador ou pelo painel. Recursos de scripts devem ser configurações ou extensões controladas e seguras.
11. A plataforma deve priorizar gratuidade, mas não prometer gratuidade eterna ou ilimitada de fornecedores externos.
12. Manter backups e documentação atualizados antes de mudanças grandes.

## 3. Estrutura pública do site

Menu principal aprovado:
- Crônicas do Exílio (marca; clique retorna ao início)
- Sistemas
- Comunidade
- Sobre
- FAQ
- Login/conta no canto superior direito

Páginas e áreas:

### Início
- Apresentação editável da plataforma.
- Destaques, sistemas em destaque, chamadas para explorar e conhecer o projeto.
- Seções, textos, imagens e ordem editáveis pelo Modo Deus.

### Sistemas
- Catálogo de todos os RPGs cadastrados.
- Cada cartão pode ter imagem de capa, título, sinopse, classificação etária, descrição, versão e status de publicação.
- Prévia pública para visitantes.
- Conteúdo integral e downloads exigem conta gratuita, conforme permissões definidas.
- Pesquisa e filtros devem ser preparados para crescer.

### Área interna de cada sistema
Cada sistema deve ter uma área própria, configurável, com:
- Apresentação e metadados.
- Capa do sistema.
- Imagem de fundo atmosférica (detalhes na seção 7).
- Modo Livro: leitura editorial com margens, hierarquia, quebras de página, numeração e sumário.
- Modo Consulta: índice/categorias, busca e acesso rápido.
- Fichas específicas daquele RPG.
- Compêndio próprio: categorias configuráveis para itens, habilidades, criaturas, glossário etc.
- Campanhas e materiais relacionados, se habilitados.
- Downloads e histórico de versões.
- Ferramentas habilitadas/desabilitadas pelo proprietário.

O proprietário poderá criar novos sistemas pelo Modo Deus. A criação de um módulo não deve inventar regras: cria a estrutura vazia e os campos administrativos para posterior preenchimento.

### Comunidade
- Informações do Discord/servidor de RPG.
- Contatos oficiais configuráveis por finalidade.
- Mural/feed público organizado.
- Publicações, comentários e avisos.
- Canal de denúncias de regras quebradas, bugs, exploits, itens/habilidades e balanceamento.
- Fluxo de moderação e estado de cada relato.

### Sobre
- Créditos: autores, colaboradores, inspirações, ideias, playtesters e demais contribuições.
- Conteúdo editável pelo Modo Deus.

### FAQ
- Perguntas e respostas editáveis, com categorias e ordenação.

## 4. Contas, perfis e acesso

- Login Google desejado.
- Após autenticação, criar perfil próprio da plataforma se ainda não existir.
- Perfil com nome de usuário único (case-insensitive), gênero com opções Masculino / Feminino / Prefiro não identificar e aceite dos termos.
- Nome de usuário: 3–20 caracteres; letras ASCII, números e pontuação limitada `@ # % _ . -`; sem emojis ou Unicode exótico.
- Login não concede privilégios administrativos automaticamente.
- Visitantes podem visualizar prévias públicas; conteúdo integral/downloads podem exigir conta gratuita.
- Permissões devem ser baseadas em papéis no backend: visitante, usuário, moderador, administrador e proprietário, com escopos configuráveis.
- A conta proprietária do usuário é a única autorizada a administrar o Modo Deus inicialmente. A identificação exata dessa conta deve ser configurada de modo seguro no backend, nunca codificada como senha/chave no frontend.

## 5. MODO DEUS — CMS da plataforma

O Modo Deus é o centro administrativo do projeto. Deve ser uma área privada e completa, vinculada à conta de proprietário.

### Capacidades editoriais
- Editor visual de páginas e seções.
- Criar, renomear, reorganizar, ocultar, publicar e arquivar páginas/seções.
- Editar textos, títulos, imagens, capas, cores, menus, botões, links e metadados.
- Arrastar e posicionar elementos.
- Configurar largura, altura, margens, espaçamento, alinhamento, camadas e responsividade.
- Criar rascunhos, pré-visualizar e publicar.
- Histórico de alterações e opção de restaurar versões anteriores.
- Biblioteca central de mídia.
- Gerenciar sistemas, conteúdo, fichas, categorias, usuários, comunidade, denúncias e versões.
- Configurações e integrações seguras.

### Grid de posicionamento 3×3 (novo requisito aprovado)
Para posicionar botões, textos, imagens e outros elementos, disponibilizar seletor visual com nove posições:

| Superior esquerdo | Superior | Superior direito |
| Esquerda | Centro | Direita |
| Inferior esquerdo | Inferior | Inferior direito |

O grid é um posicionamento-base rápido. Depois de escolher um ponto, o editor deve permitir ajuste fino por X/Y, largura, altura, margens e arraste livre. Não limitar todos os elementos a posições fixas. O grid deve poder ser usado em elementos compatíveis e em diferentes áreas do editor.

### Segurança do Modo Deus
- Verificação de sessão e papel no servidor em toda operação administrativa.
- RLS/políticas de banco ou autorização equivalente.
- Não confiar em `localStorage`, estado React ou botão oculto como controle de acesso.
- Registro de auditoria para publicações, alterações de permissões e exclusões relevantes.
- Confirmação para exclusões e ações irreversíveis.
- Rascunho separado do conteúdo publicado.

## 6. Editor visual de fichas

Experiência de composição visual semelhante a um editor de design:
- Blocos de texto, títulos, imagens, tabelas, campos, caixas, separadores e componentes próprios.
- Arrastar, redimensionar, alinhar, ordenar camadas e configurar propriedades.
- Grid de 9 posições mais coordenadas livres.
- Campos configuráveis (texto, número, seleção, checkbox etc.) quando implementados.
- Modelos reutilizáveis por sistema.
- Pré-visualização, salvamento, duplicação e exportação/impressão em etapas futuras.
- Cada RPG pode ter seus próprios modelos e regras de validação de ficha.

## 7. Imagens dos sistemas (novo requisito aprovado)

Cada sistema deve suportar duas imagens distintas:

### Imagem de capa
- Usada na apresentação do sistema e nos cartões do catálogo/destaques.
- Não substitui a imagem de fundo interna.

### Imagem de fundo
- Imagem atmosférica atrás do conteúdo dentro do sistema, nos modos Livro e Consulta.
- Deve ficar visualmente suave/desfocada, com transparência ajustável, sem prejudicar a leitura.
- Deve desaparecer gradualmente conforme o usuário rola a página para baixo (fade-out por scroll).
- O Modo Deus deve permitir configurar imagem, desfoque, intensidade/opacidade, posição/ajuste e distância/duração do desaparecimento.
- Deve funcionar em telas menores e respeitar contraste/acessibilidade.
- A imagem deve permanecer atrás do conteúdo, sem bloquear cliques ou seleção de texto.
- No protótipo local, uploads devem ser pequenos e avisar sobre limites de armazenamento. Na versão de produção, imagens vão para armazenamento de arquivos no backend, não para `localStorage`.

## 8. Sistemas planejados

Sistemas iniciais identificados:
1. Jornada de Sangue — 18+.
2. O Rei de Amarelo — 18+.
3. The Boys — 16+.
4. Cavalo, China e Império — classificação pendente.
5. Runeterra — 18+.
6. Sense Life — 16+.

The Boys duplicado na lista original conta apenas uma vez.

Estado conhecido:
- Cavalo, China e Império: completo e jogável; pode receber manutenção para corrigir exploits/desequilíbrios, sem alterar regras sem aprovação.
- Jornada de Sangue: em desenvolvimento há aproximadamente quatro anos; distinguir regras estáveis, experimentais e antigas/legadas.
- Estado dos demais sistemas não deve ser presumido.

**Importante:** o objetivo imediato não é preencher esses RPGs. Primeiro montar a plataforma e os módulos administrativos vazios para que o proprietário cadastre tudo depois pelo Modo Deus.

## 9. Arquitetura técnica desejada

Base atual:
- React 18 + TypeScript + Vite 5.
- CSS próprio e componentes atuais.
- StackBlitz como IDE online, evitando exigir Node/npm instalado no computador do usuário.

Arquitetura alvo (decidir/configurar ao avançar):
- Frontend React + TypeScript.
- Backend/Auth/DB: Supabase é uma opção a avaliar (Auth, PostgreSQL, Storage, RLS).
- Hosting: avaliar Vercel ou alternativa compatível com o plano gratuito.
- Nunca colocar segredos, service-role keys ou credenciais privadas no frontend ou repositório público.
- Plataforma publicada deve funcionar em navegadores de computadores e celulares, incluindo Windows e Linux.

Estrutura modular sugerida:
- `SITE/`: páginas, navegação, componentes, conta, comunidade e Modo Deus.
- `SISTEMAS/`: um módulo isolado por RPG.
- `SERVICOS_COMPARTILHADOS/`: autenticação, banco, mídia, permissões, busca e notificações.
- `DOCUMENTACAO/`, `TESTES/`, `BACKUPS/`.

## 10. Estado real da versão de código 1.2

A base 1.0 continha:
- Interface principal responsiva.
- Páginas Início, Sistemas, Comunidade, Sobre e FAQ.
- Catálogo inicial com Cavalo, China e Império.
- Página de sistema com alternância Livro/Consulta demonstrativa.
- Modo Deus demonstrativo com edição de aparência e conteúdo.
- Editor de fichas com título, texto, campo, tabela e imagem; arraste e propriedades X/Y/largura/altura.
- Perfil local demonstrativo.
- Salvamento via `localStorage`.

Na revisão 1.1 foram adicionados no código:
- Campos de dados para capa, imagem de fundo e parâmetros de efeito.
- Controles de upload no Modo Deus > Editor de páginas.
- Capa exibida no cartão do sistema.
- Fundo atmosférico na área interna do sistema.
- Desfoque, intensidade e distância de fade configuráveis.
- Desaparecimento gradual conforme rolagem.
- Seletor visual 3×3 no painel de propriedades do editor de fichas, com ajuste X/Y livre mantido.
- Mesclagem dos novos campos com valores padrão para compatibilidade com dados locais antigos.

Limitações que continuam verdadeiras:
- Login Google real não implementado.
- Banco de dados e sincronização não implementados.
- Modo Deus ainda é demonstração local, sem proteção real.
- Salvamento ainda depende do navegador atual.
- Comunidade não é ao vivo e não tem backend.
- Livro e Consulta ainda são estruturas demonstrativas, não editores de conteúdo completos.
- Não há hospedagem pública/produção configurada.

## 11. Ordem de desenvolvimento recomendada

1. Preservar a interface atual e estabilizar a versão 1.1.
2. Construir o esqueleto completo de todas as páginas e áreas internas, inclusive estados vazios editáveis.
3. Expandir o Modo Deus para gerir páginas, seções, navegação, sistemas, módulos, categorias, mídia, rascunhos e publicação.
4. Expandir o editor visual com grid 3×3, posicionamento livre, camadas e responsividade.
5. Preparar estrutura configurável de Livro/Consulta e compêndios sem exigir conteúdo real dos RPGs.
6. Implementar contas, banco, armazenamento, papéis e segurança no servidor.
7. Implementar comunidade e moderação.
8. Preencher os RPGs quando o proprietário desejar e fornecer materiais-fonte.
9. Testar, publicar e documentar.

## 12. Instruções obrigatórias para qualquer IA que continuar este projeto

- Leia `MASTER_SPEC.md`, `PROJECT_STATE.md`, `docs/DECISOES_E_REGRAS.md`, `README.md` e `CHANGELOG.md` antes de propor alterações.
- Não reduza este documento a um resumo genérico; preserve as decisões e requisitos.
- Não peça os arquivos dos RPGs como pré-requisito para construir a plataforma. O usuário quer primeiro a plataforma completa e vai preencher o conteúdo depois pelo Modo Deus.
- Não comece pelo preenchimento de Cavalo, China e Império ou Jornada de Sangue, a menos que o usuário peça explicitamente.
- Não refaça o design atual. A aparência da versão 1.0 foi aprovada; faça melhorias incrementais.
- Não trate textos de teste do Modo Deus (por exemplo, `hello hello word` ou `coisas`) como bugs automaticamente; são conteúdo que o usuário pode ter inserido para testar a edição.
- Não invente que backend, login, segurança ou sincronização já existem.
- Antes de alterar código, confira a versão atual do arquivo e preserve as funções existentes.
- Depois de cada etapa: testar build, atualizar `PROJECT_STATE.md` e `CHANGELOG.md`, e gerar backup/ZIP versionado.
- Entregar instruções curtas e sequenciais para o usuário executar no StackBlitz. Ele prefere não instalar ferramentas localmente.
- O usuário tem um computador com 4 GB de RAM; evitar processos duplicados, dependências pesadas e múltiplos servidores Vite. Manter apenas um `npm run dev` ativo por projeto.
- Não sobrescrever o ZIP de backup original. Criar versões novas (`v1_1`, `v1_2` etc.).

## 13. Frase de retomada

“Continue o Crônicas do Exílio usando o MASTER_SPEC.md como especificação principal e o PROJECT_STATE.md como estado real do código. Preserve a interface aprovada, não comece preenchendo RPGs, construa a plataforma completa e o Modo Deus para que o proprietário possa editar tudo depois. Faça alterações incrementais, teste, documente e gere um ZIP versionado.”


### Implementações da revisão 1.2
- Catálogo inicial preparado com os seis sistemas identificados no projeto.
- Gerenciador local para criar, renomear e remover módulos pelo Modo Deus. A criação de módulo não gera regras ou conteúdo fictício.
- Navegação pública abre o módulo selecionado; módulos sem material cadastrado exibem um estado vazio explícito.
- FAQ administrável pelo Modo Deus: adicionar e remover perguntas e respostas.
- Créditos administráveis: adicionar e remover colaboradores e descrição de contribuição.
- Comunidade: configurar link externo, texto de apresentação e mural local de comunicados.
- Os novos dados são persistidos no `localStorage` do navegador atual.

Limitações adicionais da revisão 1.2:
- O gerenciador de módulos, FAQ, créditos e mural ainda é local e não sincroniza com outras contas/dispositivos.
- O gerenciamento de módulos ainda não é um editor completo de capítulos, categorias, itens, habilidades, criaturas, downloads ou versões.
- Link da comunidade é apenas um link externo configurado localmente; não existe integração Discord/API.
- Ainda não existe fluxo de publicação com rascunho, histórico e restauração no servidor.
