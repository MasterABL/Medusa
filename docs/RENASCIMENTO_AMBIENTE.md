# Desenvolvimento híbrido do Medusa

O PR #46 em `d2af0ed` é a base cumulativa da pilha #39 a #46. O trabalho 2.0 parte de `renascimento/laboratorio-v2`. Cada sessão começa conferindo `git status -sb`, `git rev-parse HEAD` e o PR correspondente. Preserve trabalho local e a pilha até a revisão.

| Ambiente | Responsabilidade | Evidência atual |
|---|---|---|
| Codex Cloud | Backend, verificações e previews | Checkout Linux, Git 2.56.1, gh 2.46.0, Node 22.22.0 disponível, npm, TypeScript, Python 3.12, JDK 21, Chromium 156 e Playwright 1.62 |
| Codex Local Windows | Figma Desktop, responsividade, motion, SDK e USB | Sem acesso ao Windows ou ao USB nesta sessão |
| Antigravity | Diagnóstico, automações e continuidade | Handoff por GitHub. Acesso operacional ao IA-Hub não validado |

## Retomar no Windows ou em outra sessão

Com Git e Node 22 disponíveis, execute a partir do checkout. O comando funciona em PowerShell e Bash. Para uma segunda frente simultânea, use outro nome de branch e diretório. Registre arquivos sob responsabilidade da frente no PR antes de sobrepor áreas.

```sh
git fetch origin refs/heads/renascimento/laboratorio-v2
git worktree add -b renascimento/design-local ../Medusa-design FETCH_HEAD
cd ../Medusa-design
npm ci
npm run dev
```

Configure acessos em ambiente de teste pela interface de cada serviço. No Figma, valide leitura de arquivo de teste e permissão de escrita antes de criar um design system separado. A integração Figma não foi anunciada nesta sessão. Isso não permite concluir nada sobre a conta ou o plano. Para Android, confira `adb devices -l` e obtenha o consentimento do dispositivo antes de comandos adicionais. Preserve o app instalado se a assinatura divergir.

## Verificação

Use `npm run typecheck`, `npm run build` e testes dirigidos ao diff. O Sentinel aceita `MEDUSA_E2E_URL` e `CHROME_PATH`. Aponte explicitamente para um servidor de teste, com banco isolado ou RPC sintética. Em Linux, execute `MEDUSA_E2E_URL=http://127.0.0.1:3000 CHROME_PATH=/usr/bin/chromium npm run test:e2e`. Em PowerShell, atribua ambas as variáveis com `$env:MEDUSA_E2E_URL` e `$env:CHROME_PATH` antes de rodar o comando.

Os 503 anteriores do Sentinel aconteceram quando `get_status` não tinha a configuração de autenticação. A consulta pública ao dicionário é uma verificação independente da disponibilidade do app. A revisão visual usa `/dev/identidade`. Teste alternar os três estilos por teclado, expandir o plano e repetir com movimento reduzido.

Registre no PR o commit, verificações, ambiente, pendências e evidências antes de encerrar. A ordem da pilha anterior é #39 → #46. Resolva a dependência antes de mudar bases. O fluxo de preview usa a integração GitHub/Vercel existente. Mantenha produção e credenciais fora dos ensaios. A entrega nativa no Xiaomi ainda depende de validação com APK assinado e ambiente de teste.
