# MV Note

## Seu caderno digital para estudar, criar e organizar ideias

O **MV Note** transforma o celular em um caderno visual completo para escrever,
desenhar, revisar conteúdos e guardar ideias em um só lugar.

Com uma experiência pensada para toque e uso móvel, você pode criar folhas,
organizar notas em pastas, escolher o estilo do papel, ampliar detalhes e
desenhar livremente — tudo com uma interface limpa e confortável.

## Por que usar o MV Note?

- Escreva e desenhe diretamente na tela do celular.
- Use papel azul, liso ou quadriculado.
- Organize estudos, projetos e ideias em pastas.
- Amplie a folha com zoom de precisão.
- Use caneta, marca-texto, borracha, linhas e formas.
- Desfaça e refaça alterações com rapidez.
- Exporte suas folhas em PNG, JPG ou PDF.
- Ajuste espessura, opacidade, tinta e qualidade de exportação.
- Tenha uma experiência que funciona no navegador e pode ser instalada como app.

## Conheça a experiência

### Biblioteca organizada

Visualize suas notas, filtre por categorias, pesquise conteúdos e crie novas
folhas rapidamente.

![Biblioteca de notas do MV Note](docs/imagens/mv-note-biblioteca.png)

### Configurações para o seu jeito de trabalhar

Escolha o papel padrão, personalize o comportamento do desenho e defina a
qualidade e a resolução das exportações.

![Configurações do MV Note](docs/imagens/mv-note-configuracoes.png)

### Editor com zoom e desenho livre

Estude imagens e anotações com zoom de precisão, faça marcações e escreva
diretamente sobre o conteúdo.

![Editor de notas e desenho do MV Note](docs/imagens/mv-note-editor.png)

### Ferramentas auxiliares

Tenha acesso rápido a traço, espessura, opacidade, tintas, borracha, formas,
texto, desfazer, refazer e exportação.

![Painel de ferramentas de desenho do MV Note](docs/imagens/mv-note-ferramentas.png)

## Acesse agora

**Site:** [abrir o MV Note](https://pdariusxvii.github.io/mv-collection-exposicao/)

Você pode acessar pelo navegador do celular, computador ou tablet. No celular,
adicione o site à tela inicial para usar como um aplicativo.

## Para quem é o MV Note?

- Estudantes que precisam revisar e fazer anotações visuais.
- Pessoas que gostam de desenhar e organizar referências.
- Professores, pesquisadores e criadores de conteúdo.
- Quem quer substituir vários cadernos por um espaço digital simples.

## Comece agora

Abra o site, crie sua primeira folha e escolha o estilo de papel que combina
com o seu fluxo. Depois, organize o conteúdo em pastas e exporte suas criações
quando precisar compartilhar ou arquivar.

> **MV Note — suas ideias com espaço para ganhar forma.**


## Para abrir localmente:
# MV Note

Caderno digital para escrever, desenhar e organizar ideias em pastas, com papel
azul, liso ou quadriculado, zoom de precisão e exportação em PNG ou PDF.

Este repositório é o **site do MV Note** (site estático, PWA instalável).

## Estrutura do projeto

- `index.html`, `manifest.json`, `offline.html` e ícones: arquivos públicos da PWA.
- `assets/`: bundle compilado e dependências do site.
- `src/`: configurações e lógica editável do site (`config.js` e `precision.js`).
- `mobile/`: aplicativo Expo que envolve o site em WebView.
- `scripts/`: ferramentas de desenvolvimento, incluindo o servidor local.
- `docs/`: documentação e imagens do projeto.

---

## Rodar localmente

```bash
python3 servidor.py
```

Abra <http://localhost:8000>.

Porta ou endereço diferentes:

```bash
MV_NOTE_PORT=8100 python3 servidor.py
MV_HOST=0.0.0.0 python3 servidor.py   # acessar de outro aparelho na rede
```
