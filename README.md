# Central Dias

Central de gestão da Dias Centro Automotivo (central.diascentroautomotivo.com.br).
Site estático; banco e funções no Supabase (projeto dias-centro-automotivo).

Cada gravação na branch `main` publica o site automaticamente na HostGator (GitHub Actions, FTP).
Histórico e volta de versão: pelo próprio GitHub / painel de deploys.

| Arquivo | Tela |
|---|---|
| index.html | Central (menu, orçamentos, CRM, dashboards) |
| rh.html | Módulo RH (iframe) |
| check/ | Check Dias: pátio e checklist (iframe na Central e app instalado no celular). Gerado por `supabase/check-src/build.sh` a partir do código em `supabase/check-src/src/`; não editar check/index.html à mão |
| gerador_orcamento_dias.html | Novo orçamento / Editar itens (iframe) |
| gerador_revisao_dias.html | Revisão Preço Fixo (iframe) |
| gerador_icf_dias.html | Gerador ICF (iframe) |
| cotacao_pecas.html | Cotação de peças |
| autorizar.html | Página pública: cliente autoriza orçamento |
| termo-motor.html | Página pública: cliente assina o termo de desmontagem de motor (e aditivo de ampliação) |
| assinar-vale.html | Página pública: funcionário assina vale |
| manifest.webmanifest, apple-touch-icon.png, icon-*.png, favicon-32.png | Ícone do app ao salvar na tela inicial do celular |
| logo-mini.png | Logo pequena do menu recolhido |

Código das Edge Functions guardado em `supabase/functions/` (não é enviado para a HostGator; publicar pelo Supabase).
