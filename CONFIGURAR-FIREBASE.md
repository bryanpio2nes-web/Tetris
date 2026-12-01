# Firebase do JPPD

O projeto Firebase **JPPD** (`jppd-21838`) já tem o app Web **JPPPD - Jogos** registrado. O site fica na raiz. A pasta `firebase/` guarda as regras, os índices e as funções do servidor. `firebase.json` e `.firebaserc` ficam na raiz para o CLI localizar o projeto. A configuração pública do app Web está em `firebase-config.js`.

## Organização do site

- `index.html` é a página inicial; os jogos ficam em `tetris/tetris.html`, `jogo-da-memoria/memoria.html` e `sequencia/sequencia.html`.
- Cada pasta de jogo guarda o HTML e o JavaScript próprios: `tetris.js`, `memoria.js` e `sequencia.js`.
- Estilos, conta, sons, tema e conexão Firebase ficam na raiz e são compartilhados entre os jogos.

## Arquivos de configuração

Os arquivos de código têm comentários curtos antes dos principais blocos. Os arquivos JSON e `.firebaserc` não recebem comentários dentro deles porque precisam continuar em formato JSON válido; suas funções estão descritas aqui:

- `firebase.json` define a hospedagem, os cabeçalhos, as exclusões e os caminhos para os arquivos de regras, índices e funções. A hospedagem publica o conteúdo da raiz do projeto.
- `firebase/firestore.rules` controla as permissões de leitura e gravação no Firestore.
- `firebase/firestore.indexes.json` descreve os índices usados pelas consultas do ranking.
- `.firebaserc` indica o projeto Firebase padrão para os comandos do CLI.
- `firebase/functions/package.json` define a versão do Node.js e as dependências das funções; `firebase/functions/package-lock.json` registra versões instaladas.
- `firebase-client.js` conecta o site aos serviços e `firebase-config.js` contém os identificadores públicos do app Web.

## Falta configurar no Console

1. Em **Authentication → Sign-in method**, habilite **E-mail/senha**.
2. Crie o banco do **Cloud Firestore** na região `southamerica-east1`, em modo de produção.

## Autenticar e publicar

Abra o terminal na raiz do projeto. Execute `firebase login --no-localhost`, abra o link mostrado e conclua a autorização indicada pelo CLI. Os comandos abaixo também devem ser executados na raiz, onde ficam `firebase.json` e `.firebaserc`. Para abrir o site localmente, use a própria raiz como pasta pública.

Depois que o Firestore existir, publique a hospedagem, as regras e os índices:

```powershell
firebase deploy --only hosting,firestore:rules,firestore:indexes
```

A hospedagem do site é estática e pode ser publicada no plano Spark.

## Ranking e funções

O envio de nomes e pontuações usa Cloud Functions. O deploy delas exige plano Blaze com uma conta de faturamento vinculada e pode gerar cobranças. O plano não foi alterado. Para publicar essas funções, revise primeiro faturamento, alertas e limites de orçamento; depois execute:

```powershell
firebase deploy --only functions
```

As regras do Firestore bloqueiam gravações diretas e permitem a leitura pública dos placares. As funções exigem e-mail verificado, validam nomes e limites de pontuação e limitam a frequência de envio. As pontuações são calculadas no navegador; o servidor valida os valores recebidos, mas não reconstitui a partida para detectar toda forma de trapaça.
