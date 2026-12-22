# Design system

Aprovado em 21/12/2026. Vale para o app e para a web.

## A ideia: a cor é a hora do treino

A base é neutra. Cor só aparece para dizer **quando** a turma se encontra, nunca como enfeite.

| Luz | Horário | Escuro | Claro |
| --- | --- | --- | --- |
| Amanhecer | 5h às 8h | `#FFB59A` | `#CF6480` |
| Dia | 8h às 16h | `#F4DE7C` | `#A68400` |
| Entardecer | 16h às 19h | `#FF7A57` | `#EA5226` |
| Noite | 19h às 5h | `#8DB4F5` | `#4C82DC` |

Use a luz em: botão de presença confirmada ("Você vai"), blocos da semana, gráfico de horas e a marca ao lado do horário. A cor nunca é a única pista: a hora está sempre escrita. É uma hipótese a validar em teste com usuários.

## Onde ficam os tokens

- `packages/shared/src/design.ts`: cores dos dois temas e a regra `luzDaHora`.
- `packages/shared/src/icons.ts`: ícones (Phosphor, licença MIT), ícone de cada esporte e o contorno da marca.
- App: `apps/mobile/src/theme.tsx` (`useColors`, `useTheme`) e `src/components/ui.tsx`.
- Web: `apps/web/src/lib/tema.ts` gera as variáveis CSS; as classes estão em `globals.css`.

Nunca escreva uma cor direto na tela. A exceção é o degradê sobre foto, sempre na cor do fundo escuro.

## Temas

Escuro é o padrão. A pessoa troca para claro ou automático em Ajustes (app) ou no rodapé (web), e a escolha fica salva no aparelho. Textos sobre foto ficam no escuro em qualquer tema: use `<SobreFoto>` no app e a classe `sobre-foto` na web.

## Letra

Mona Sans (licença OFL), uma família só. Frases com inicial maiúscula, nunca tudo em maiúsculas.

| Uso | Tamanho |
| --- | --- |
| Hora em destaque | 104 |
| Nome, abertura | 40 a 46 |
| Título de tela | 34 |
| Frase de destaque | 28 |
| Seção | 22 |
| Texto | 16 a 17 |
| Apoio | 14 a 15 |

Os arquivos em `apps/mobile/assets/fonts` são os originais. A licença reserva o nome "Mona": não os modifique.

## Regras

- Nenhum emoji na interface. A coluna `sports.emoji` continua no banco, mas nada a lê.
- Conteúdo fica direto sobre o fundo. Caixa só para o que se edita ou se decide.
- Um botão principal por tela. Áreas de toque com pelo menos 44 de altura.
- Texto com contraste de 4,5:1; contornos e gráficos, 3:1.
- Sem etiquetas acima de títulos, brilhos, sombras ou pontos no meio como separador: use vírgula.
- Números vêm do banco. Se não há dado, a tela diz o que fazer, sem inventar.

## Fotos

Grupo sem capa e perfil sem foto usam a foto da luz em que mais treinam. As cinco fotos padrão são do Unsplash e provisórias: trocar por turmas brasileiras, com autorização de imagem, antes do lançamento.
