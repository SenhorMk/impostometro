# T49 · Receber o aviso de abertura sem criar conta

| Campo | Valor |
|---|---|
| Status | ⏳ Planejado |
| Marco e prioridade | A · P0 para captação |
| Depende de | T21, T37 e T40. Prazo de guarda decidido (6 meses). Alinhar o texto e o canal com o proprietário antes de captar |
| Responsável | Agente de integração e privacidade. Mateus decide finalidade, prazo e envio |
| GitHub | Planejado localmente, sem issue criada |

Como visitante, quero deixar somente meu e-mail para receber o aviso de abertura e poder desistir. Hoje o CTA da home abre `/entrar`. Cadastro no Supabase e consentimento para contato são operações distintas.

**Entrega e fronteira.** Componente público reutilizável, rota proposta `POST /api/lista-espera`, migração isolada, teste e documentação de dados. A ligação ao card da home pertence ao T51. Reusar o componente de CAPTCHA e as convenções de erro, o banco e o canal de privacidade existentes. O segredo de login configurado no Supabase não é uma API de verificação do novo formulário. Confirmar no painel um segredo Turnstile utilizável pela rota, isolado no servidor, e o domínio permitido. A falta dessa configuração torna o formulário indisponível.

- [ ] Campo e-mail com rótulo, finalidade de aviso único, aceite afirmativo sem pré-seleção e link para a política. Validar formato, tamanho, normalização e versão do texto no servidor. Documentar se houve comprovação da posse do endereço. Se for enviado link de confirmação, limitar tentativas e só contar confirmado após a confirmação.
- [ ] Verificar token Turnstile no Siteverify no servidor, incluindo resultado e hostname esperado, antes de persistir. Token inválido, expirado, já usado ou provedor indisponível não grava. Token, corpo e endereço nunca entram em logs.
- [ ] Limitar abuso antes da gravação por mecanismo compartilhado, com janela, expiração e atualização atômica entre instâncias. Orçar a solução no plano existente. Se usar chave técnica derivada do IP, definir finalidade, chave rotativa e expiração curta. Memória do processo sozinha não atende.
- [ ] Persistir e-mail normalizado com unicidade, momento e versão do aceite. Em duas requisições concorrentes para o mesmo endereço, uma inscrição, mesma mensagem neutra e no máximo uma contagem de adesão. Operação no servidor com privilégio mínimo. RLS, grants e RPC impedem leitura, listagem e escrita direta tanto de visitante quanto de outra conta.
- [ ] Documentar prazo e dono. **Prazo decidido pelo Mateus em 02/12/2026: 6 meses desde a inscrição** (o envio do aviso não encurta o prazo; a desinscrição apaga antes). Expirar pendências e chaves temporárias. Exercitar a limpeza agendada com relógio controlado, incluindo dias de fronteira e reexecução.
- [ ] Desinscrição sem login por prova de posse, com token opaco de uso restrito ou canal do titular que confira o endereço. Usar confirmação explícita para que a pré-visualização do link pelo cliente de e-mail não remova a inscrição. Impedir novo aviso após retirada. Documentar consulta, correção e exclusão inclusive para quem nunca criou conta.
- [ ] Resposta acessível de sucesso, e-mail inválido, limite, indisponibilidade e nova tentativa. Testar por teclado e leitor de tela. Falha no formulário não interrompe a calculadora.
- [ ] Atualizar `site/src/lib/privacidade.ts`, `VERSAO_TERMOS`, política e `docs/lgpd.md`. Usar um evento agregado de adesão sob o contrato do T53, sem e-mail ou identificador. O envio da campanha é operação posterior do proprietário, dentro da finalidade, com cotas e lista vigente.

**Prova e reversão.** Em banco isolado, verificar grants, duas instâncias, duplicidade, retenção, descadastro e logs higienizados com endereços fictícios. Em integração consentida, comprovar o domínio do CAPTCHA e a entrega se houver confirmação por e-mail. Registrar apenas estados e contagens. Em falha, ocultar o formulário e manter os meios de descadastro e o expurgo das inscrições existentes. Migração e comunicação reais dependem de aprovação. [Siteverify da Cloudflare](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
