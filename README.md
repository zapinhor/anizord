# ANIZORD

Jogo de navegador em que cinco pilotos de anime viram as peças de um robô mecha, e os robôs lutam sozinhos.

Projeto de fã, gratuito e sem ligação com os donos das obras. Os dados dos personagens vêm do [AniList](https://anilist.co). O jogo não usa imagens dos personagens.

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
| `npm run pilots` | Atualiza `src/data/pilots.json` pela API do AniList |

## Pastas

- `src/game`: regras e simulação da luta, sem React e sem canvas. A mesma seed dá sempre a mesma luta.
- `src/data`: pilotos, classes, golpes e números de balanceamento.
- `src/i18n`: textos das telas e escolha do idioma (português e inglês).
- `src/app`: telas.
- `design`: desenhos dos robôs em vetor.
- `scripts`: busca dos pilotos.

Cada push na `main` testa o projeto e publica no GitHub Pages.
