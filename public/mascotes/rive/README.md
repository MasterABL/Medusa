# Mascotes Rive (.riv) — Contrato do Medusa

O Medusa já está integrado com `@rive-app/react-canvas` via `MascoteRiveCanvas.tsx`.
Por padrão, cada mascote renderiza sua ilustração 3D exclusiva (`/mascotes/*.jpg`) com rastreamento de cursor e reações animadas.

Se você exportar um personagem animado no Rive Editor com o nome abaixo e salvar nesta pasta, o Medusa detecta e ativa automaticamente o canvas Rive interativo:

- `gemini.riv` (Coruja)
- `gpt.riv` (Raposa)
- `qwen.riv` (Corvo)
- `claude.riv` (Polvo)
- `antigravity.riv` (Falcão)
- `zapia.riv` (Beija-flor)

## State Machine esperada (`State Machine 1`)
- Booleanos de estado: `alegre`, `pensativo`, `alerta`, `comemorando`, `falando`
- Números de olhar (`0` a `100`): `lookX`, `lookY`
