# Diagnóstico do pisca-pisca — ALE CLUBE

**Branch analisada:** `melhorias/ale-clube-completo`  
**Arquivo analisado:** `index.html`  
**Blob SHA lido:** `f702b7bac630b2fddaa1925fae376f1ef97ae5e3`  
**Escopo:** análise estática; nenhuma alteração no código do aplicativo, Firebase ou publicação.

## Resultado da varredura

- O arquivo contém aproximadamente 2,74 milhões de caracteres.
- Foram encontradas 26 ocorrências de `setInterval(` na varredura textual anterior.
- A busca específica por observadores de mutação associados a `subtree: true` encontrou 60 blocos candidatos.
- Há rotinas periódicas em intervalos curtos, incluindo 1,2 s, 1,5 s, 2 s, 2,5 s, 3 s, 4 s e 4,5 s.

Esses números são contagens estáticas de ocorrências, não significam que todos os ciclos executem ao mesmo tempo nem provam, isoladamente, a causa do pisca-pisca.

## Candidatos prioritários para revisão

1. **Patch/Rodada 86:** rotina de reconciliação a cada 1,2 s que pode chamar atualização de interface e renderização do Clube.
2. **Rodada 117:** sincronização da configuração dos banners a cada 1,5 s.
3. **Rodada 122:** atualização de painéis a cada 2 s e 3 s, além de observador de mutações.
4. **Rodadas 103 e 104:** funções que observam alterações na árvore DOM e também executam verificações periódicas a cada 4 s.
5. **Rodada 116:** atualização de banner/carrossel e observador de mutações, com ciclo de 4,5 s.

## Plano seguro de correção

- Rastrear cada função chamada pelos ciclos e verificar se ela altera `innerHTML`, classes, estilos ou nós DOM sem comparar o estado anterior.
- Distinguir observadores necessários de observadores que reagem às próprias alterações que acabaram de produzir.
- Consolidar chamadas repetidas somente depois de verificar dependências e ordem de inicialização.
- Evitar substituir intervalos por tempos maiores como solução genérica: isso pode apenas esconder o sintoma e deixar a interface desatualizada.
- Fazer alterações pequenas, uma família de rotinas por vez, sempre nesta branch.
- Validar no navegador: tela inicial, navegação entre telas, Clube, vitrine, agenda e painel administrativo.

## Estado

**Diagnóstico estático concluído; causa raiz ainda não confirmada.**  
Nenhum ciclo foi removido ou alterado nesta etapa porque a análise estática, sozinha, não comprova quais rotinas causam o redesenho visível.

**Restrições respeitadas:** sem gravação no Firebase, sem deploy/publicação e sem alteração da branch `main`.


## Investigação aprofundada — Etapa 4

Nova leitura estática do `index.html` confirmou uma cadeia de renderizações redundantes:

1. A Rodada 86 substitui `window.atualizarInterfaceEstado` e, quando a tela `#tela-clube` está ativa, chama `renderizarClubeEVitrine()` novamente. A mesma rotina também é chamada por vários fluxos de navegação, cadastro e atualização de produtos.
2. A Rodada 44 envolve `atualizarInterfaceEstado` e chama novamente `renderizarClubeEVitrine()` e `renderizarServicosClinica()`. Isso cria uma segunda camada de renderização sobre a Rodada 86.
3. Foram encontradas 97 referências a `renderizarClubeEVitrine` no arquivo. Esse número inclui definições, wrappers e chamadas; não significa 97 execuções, mas mostra que há muitos pontos acoplados à mesma renderização.
4. As Rodadas 103 e 104 observam alterações de filhos em toda a árvore de `#app-container` (ou `document.body`) e também executam verificações periódicas. Seus blocos são parcialmente idempotentes (só inserem o painel se ele ainda não existir), portanto não há evidência suficiente para removê-los como causa principal.
5. A Rodada 117 sincroniza a configuração de banners a cada 1,5 segundo. A rotina aparenta ser mais localizada, mas ainda precisa de teste para confirmar se altera nós visíveis repetidamente.

### Decisão técnica

A cadeia mais suspeita neste momento é a duplicação de renderização do Clube entre as Rodadas 86 e 44, somada aos wrappers posteriores. Não vou simplesmente aumentar os intervalos nem apagar observadores: isso já foi tentado anteriormente e pode esconder o sintoma sem corrigir a origem.

**Nenhuma alteração funcional foi aplicada nesta investigação.** O próximo ajuste deve ser isolado e validado no navegador, comparando a tela antes/depois e conferindo navegação, Clube, Loja e Home. Não há ferramenta de navegador/automação disponível nesta sessão para executar essa validação real; por isso, não seria correto declarar o pisca-pisca corrigido.

Restrições preservadas: somente esta branch; sem alterações na `main`, sem publicação e sem gravações no Firebase.


## Ajuste isolado — Etapa 4

Foi aplicada uma correção pontual em `index.html`, na Rodada 44: removida a chamada redundante a `renderizarClubeEVitrine()` dentro do wrapper de `atualizarInterfaceEstado`.

Motivo: a Rodada 44 primeiro chamava a função anterior (que já passa pelo wrapper da Rodada 86 e atualiza o Clube quando a tela está ativa) e, em seguida, chamava a renderização do Clube novamente. Isso duplicava a renderização em cada atualização de interface. A atualização de serviços da Clínica e as demais rotinas da Rodada 44 foram preservadas.

### Verificação após a alteração

- Arquivo relido na branch `melhorias/ale-clube-completo`.
- O trecho antigo foi encontrado ausente e o novo trecho foi confirmado presente.
- A mudança ficou restrita a uma chamada redundante; não houve alteração em Firebase, `main` ou publicação.
- **Validação visual ainda pendente:** não há navegador de teste disponível nesta sessão. Portanto, esta é uma correção estática confirmada no código, não uma confirmação de que o pisca-pisca desapareceu na tela. É necessário abrir a versão de teste e verificar Home, Clube, Loja e navegação antes de marcar a etapa como totalmente validada.

Commit da correção: `21074965218704d796ef6506e4f6c6bf980b2a93`.
