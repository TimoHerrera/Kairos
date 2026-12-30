# Eval de lectura de notas

Notas inventadas, como las diría un agente, con la ficha que esperamos de cada una. Sirve para saber si un cambio en las instrucciones ([lib/ai/extract/prompt.ts](../../lib/ai/extract/prompt.ts)) o en el modelo mejora o empeora la lectura.

```bash
npm run eval:notas:reglas            # lector por reglas, gratis
npm run eval:notas                   # Claude real, 3 vueltas por nota. Es pago
VUELTAS=1 SOLO=niv- npm run eval:notas   # una vuelta, solo los casos cuyo id contiene "niv-"
```

Para Claude hace falta `ANTHROPIC_API_KEY` en `.env.local`, que no se sube al repo. Usa el modelo de `ANTHROPIC_MODEL`. Al terminar informa los tokens y el costo estimado, y guarda todo en `resultados/`, que tampoco se sube.

## Cómo puntúa

- Pasa cada nota por `extraerNota`, el mismo camino que usa la app, y compara campo por campo.
- Lo que el caso no espera tiene que volver vacío. Si no, es un dato inventado. Se toleran dos deducciones: que "busca" es compra y que ambientes o dormitorios es departamento.
- **Must de más** es el peor error: un imprescindible que nadie pidió esconde propiedades.
- Si la API falla o tarda demasiado, cuenta como "sin respuesta", aparte de los errores de lectura.

## Criterios

- "Busca con", "quiere", "pidió" son should. "Sí o sí", "excluyente" y parecidas son must.
- Una cantidad sin aclaración ("quiere 3 dormitorios") es un mínimo.
- En una compra, un monto sin moneda son dólares.

## Sumar un caso

Agregalo en [casos.ts](casos.ts). Nunca con notas ni datos de clientes reales. `npm test` revisa que la respuesta esperada sea válida.
