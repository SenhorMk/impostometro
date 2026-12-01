# T20 · Publicar o domínio oficial com indexação verificável

| Campo | Valor |
|---|---|
| Status | ✅ No ar e conferido em produção (01/12/2026) |
| Marco | A |
| Prioridade | P0 gratuito |
| Pontos | A estimar após revisar o código existente |
| Depende de | T05 |
| GitHub | https://github.com/SenhorMk/impostometro/issues/11 |

## História

Como visitante, quero encontrar o site pelo Google e abrir o endereço correto, para usar uma ferramenta identificável e consistente.

## Estado existente

O domínio calculareforma.mkautobots.site responde por HTTPS. SITE_URL foi salva na Vercel, mas a última verificação de robots.txt ainda retornou Disallow: /. O redeploy exigiu verificação de identidade. Código de sitemap e canônicas já existe; completar e verificar, sem reimplementar.

## Escopo

- Concluir o deploy no projeto correto e conferir SITE_URL somente em Production.
- Conferir canônicas, sitemap, robots, metadados e URLs compartilhadas no domínio autorizado.
- Verificar a propriedade no Search Console quando o acesso do dono estiver disponível e registrar a submissão do sitemap.

## Critérios de aceite

- [x] Registrar URL, commit, deploy e resposta HTTPS do domínio oficial. (https://calculareforma.mkautobots.site, deploy dpl_AxCnbzHgrdtLQuuE4ZLYCR1fgexZ, commit 7bc7097, HTTPS com HSTS)
- [x] Na produção, robots permite rastrear as páginas públicas e mantém as rotas privadas/API fora do sitemap. (01/12: /robots.txt libera / e bloqueia /api/; /importar e a conta com noindex)
- [x] Sitemap contém somente URLs públicas canônicas do domínio escolhido, com resposta válida. (01/12: 68 endereços, todos no domínio, todos respondem 200)
- [x] HTML da página inicial e de um guia não contém noindex indevido e usa a canônica correta. (01/12: as 68 páginas do sitemap com canônica igual ao próprio endereço e sem noindex)
- [x] Prévia e desenvolvimento continuam fora da indexação. (só indexa com SITE_URL https e VERCEL_ENV=production (src/lib/seo.ts); local e prévia devolvem sitemap vazio)
- [x] Registrar a verificação do Search Console ou o impedimento de acesso específico; não confundir sitemap enviado com indexação garantida. (01/12: meta google-site-verification no ar via GOOGLE_SITE_VERIFICATION; propriedade verificada e sitemap enviado pelo Mateus. Sitemap enviado não garante indexação)

## Já feito (registro anterior à revisão dos critérios)

- [x] Título e descrição por página e dados estruturados de FAQ.
- [x] Sitemap e robots.
- [x] Páginas por setor ("imposto 2027 + atividade"), dados estruturados de aplicação, artigo e trilha de navegação, imagem de compartilhamento e ícone (PR de design e SEO, 26/11).
- [x] Site cadastrado no Google Search Console. (01/12)
- [x] Plausible ou Google Analytics contando visitas e cálculos grátis. (sem Plausible/GA: Vercel Web Analytics (sem cookie) e o funil diário no banco, que já contou 71 visitas e 2 cálculos grátis)

## Verificação

Inspecionar HTTP e HTML do deploy real; conferir inicial, guia, entrar, robots e sitemap. Não testar só localhost.

## Fora do escopo

Prometer posição no Google, contratar ferramenta SEO ou produzir novas páginas; o conteúdo fica em T30.

## Referências e implementação

Origem: [relatório e ajuste orgânico](../estrategia-assinatura.md). Ordem e critérios dos marcos: [plano de implementação](../plano-implementacao.md).

Relacionados: [T05](T05-colocar-no-ar-vercel-e-supabase.md), [T06](T06-repositorio-ci-e-deploy-automatico.md), [T30](T30-conteudo-util-e-divulgacao-organica.md).

Arquivos ou destinos previstos: `site/src/lib/seo.ts`, `site/src/app/robots.ts`, `site/src/app/sitemap.ts`, `docs/deploy.md`.

Skills: `vercel:env-vars`, `vercel:deployments-cicd` e `vercel:verification`.

Os critérios desta revisão medem a entrega no ambiente indicado. Código em PR, teste simulado e configuração salva não significam validação em produção. Em tickets usados por dois marcos, registrar separadamente quais critérios de cada marco foram verificados.

Não contratar recursos pagos nem enviar mensagens a terceiros sem autorização. Não alterar o motor para atender a requisitos de interface ou relatório. Registrar evidências, limitações e próximo passo no diário.

Em 26/11 (design e SEO, [diário](../diario/2026-11-26-design-e-seo.md)): 52 páginas `/imposto-2027/[atividade]` com exemplo calculado pelo porte no build, índice `/imposto-2027`, schema `WebApplication`/`WebSite` na inicial, `Article` e `BreadcrumbList` nos guias, `FAQPage` e `BreadcrumbList` nos setores, `opengraph-image` gerada por código, `icon.svg`, `lastModified` dos guias no sitemap.

---
[← Todos os tickets](README.md) · [Plano de implementação](../plano-implementacao.md)
