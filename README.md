# SKJ HUB PREMIUM — Memórias que ficam

Aplicação web responsiva, em português de Portugal, para apoiar a gestão de um atelier de produtos personalizados. Não requer instalação, conta, serviços pagos ou dependências de build.

## Utilização

Abre `index.html` num navegador moderno ou publica os ficheiros num alojamento estático. Os registos são guardados no armazenamento local do navegador. Usa **Cópia de segurança** para exportar os dados como JSON; **Restaurar cópia** importa um ficheiro exportado anteriormente.

Inclui gestão local de encomendas, clientes, stock, fornecedores, preçário indicativo EUR/AOA, orçamentos, pagamentos, despesas, relatórios mensais e planeamento de publicações; editor de moldes para cinco medidas, pré-visualização de mockups, exportação SVG/PNG, impressão A4/PDF pelo navegador, biblioteca local de imagens e moldes para Canva.

## Privacidade e integrações

Esta versão é uma aplicação estática gratuita e **não oferece autenticação privada real, cópia de segurança automática na nuvem, sincronização entre dispositivos, encriptação de dados no servidor ou controlo de acessos**. Os dados ficam no navegador do dispositivo e podem ser apagados se os dados do site forem limpos. Não guardes dados pessoais sensíveis de clientes nesta versão. A sincronização segura e a autenticação requerem um backend, como Supabase, com configuração e políticas de acesso próprias.

O Estúdio de IA prepara um briefing para copiar, mas não gera imagens: isso requer uma integração externa, possivelmente paga. O Canva abre um serviço externo; os moldes SVG são gerados localmente. A conversão EUR/AOA usa uma taxa indicativa editável e não consulta taxas em tempo real. O PDF usa a opção «Guardar como PDF» da caixa de impressão do navegador.

## Publicação gratuita

O site é publicado pelo GitHub Pages através do workflow `.github/workflows/pages.yml`, quando configurado como origem de publicação «GitHub Actions» nas definições do repositório. Um domínio `lovable.app` depende do serviço e do projecto Lovable e não pode ser atribuído por este repositório.
