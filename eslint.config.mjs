import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // A luta precisa ser determinística: nada de sorteio ou relógio nas regras.
    files: ['src/game/**/*.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Use o gerador com seed.' },
        { object: 'Date', property: 'now', message: 'As regras não podem ler o relógio.' },
        // Estas funções podem arredondar diferente em cada navegador.
        ...['pow', 'exp', 'log', 'sin', 'cos', 'tan', 'atan2', 'hypot'].map((property) => ({
          object: 'Math',
          property,
          message: 'O resultado varia entre navegadores e quebra o determinismo.',
        })),
      ],
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
])
