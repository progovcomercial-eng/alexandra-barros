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
