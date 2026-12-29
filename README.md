# ANIZORD

Jogo de navegador em que cinco pilotos de anime viram as peças de um robô mecha, e os robôs lutam sozinhos.

Projeto de fã, gratuito e sem ligação com os donos das obras. Os dados dos personagens vêm do [AniList](https://anilist.co). As imagens dos personagens e das obras são carregadas direto do servidor do AniList e não ficam neste repositório.

**English:** a browser game where five anime pilots become the parts of a mecha, and the mechas fight on their own. Free fan project, not affiliated with the owners of the works. The game runs in Portuguese and English.

## Rodar

Precisa do Node 22 ou mais novo.

```bash
npm install
npm run dev
```

| Comando | O que faz |
|---|---|
| `npm test` | Roda os testes |
| `npm run lint` | Confere o código |
| `npm run typecheck` | Confere os tipos |
| `npm run build` | Gera o site estático em `out/` |
| `npm run dev:local` | Sobe o jogo com banco e login de mentira no próprio computador, com jogadores fictícios |
| `npm run pilots` | Atualiza `src/data/pilots.json` pela API do AniList |
| `npm run db:catalog` | Regrava `db/catalog.sql` com os pilotos, peças e preços de `src/data` |
| `npm run balance` | Simula milhares de lutas e mostra as vitórias por classe e por set |
| `npm run balance:campaign` | Mostra a dificuldade de cada fase da campanha |
| `npm run balance:economy` | Mostra o ritmo da coleção e da renda ao longo de 60 dias |
| `npm run db:audit -- arquivo` | Refaz as lutas exportadas com `db/lutas.sql` e aponta resultados que não batem |

## Banco

O banco fica na Neon. As regras de moedas, itens, trocas e leilões rodam nele, em funções que o navegador chama com o login da pessoa.
Para publicar uma mudança: aplique em ordem os arquivos novos de `db/migrations`, depois `db/catalog.sql`, e atualize o schema da Data API.
Mudar um preço em `src/data/economy.ts` só vale depois de rodar `npm run db:catalog` e aplicar o catálogo.

A luta é calculada no navegador, com oponente e seed sorteados pelo banco. O `db:audit` serve para achar quem mandou resultado falso.

## Pastas

- `src/game`: regras e simulação da luta, sem React e sem canvas. A mesma seed dá sempre a mesma luta.
- `src/data`: pilotos, classes, golpes e números de balanceamento.
- `src/i18n`: textos das telas e escolha do idioma (português e inglês).
- `src/app`: telas.
- `src/render` e `src/ui`: desenho dos robôs e da luta, e componentes das telas.
- `src/net` e `src/state`: login, chamadas ao banco e estado do jogador.
- `db`: migrações e catálogo do banco.
- `design`: desenhos dos robôs em vetor.
- `scripts`: servidor local, simulações e geração de dados.

Cada push na `main` testa o projeto e publica no GitHub Pages.
