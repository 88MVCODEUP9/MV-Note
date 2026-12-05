# MV Note Mobile

Contêiner Expo para o MV Note com foco em desenho no celular e tablet.

## Recursos

- WebView com cache e armazenamento local habilitados para preservar as notas do site.
- Barra de carregamento e tela de recuperação quando a conexão falha.
- Botão físico de voltar integrado ao histórico da WebView.
- Links externos abertos no navegador do aparelho.
- Ajustes para área segura, toque, campos de formulário e botões maiores.
- Ferramentas rápidas flutuantes que acionam os controles existentes do editor:
  desfazer, refazer e zoom.
- URL configurável para desenvolvimento local ou publicação própria.

## Uso

```bash
npm install
npx expo start
```

Para testar o site local em um aparelho real, use o IP da máquina na rede:

```bash
EXPO_PUBLIC_MV_NOTE_URL=http://192.168.0.10:8000 npx expo start
```

O endereço deve estar acessível pelo celular. `localhost` aponta para o próprio
aparelho e normalmente não funciona nesse cenário.
