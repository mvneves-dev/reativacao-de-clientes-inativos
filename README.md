> **Aplicação online:** [https://mvneves-dev.github.io/reativacao-de-clientes-inativos/](https://mvneves-dev.github.io/reativacao-de-clientes-inativos/)

﻿# Reativação de Clientes Inativos

[![React](https://img.shields.io/badge/React-18.3-149eca?logo=react)](https://react.dev/) [![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6?logo=typescript)](https://www.typescriptlang.org/) [![Vite](https://img.shields.io/badge/Vite-5.4-646cff?logo=vite)](https://vite.dev/) [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-CDN-06b6d4?logo=tailwindcss)](https://tailwindcss.com/)

Aplicação local-first para analisar ciclos de recompra, segmentar clientes inativos e preparar campanhas de reativação com revisão humana. O canal implementado é WhatsApp um por um: a pessoa revisa a mensagem e confirma o envio no próprio WhatsApp.

## O Problema & A Solução

Negócios que dependem de recompra frequentemente perdem visibilidade de quem está fora do ciclo esperado. Essa aplicação importa vendas em CSV, consolida clientes, calcula intervalos entre compras, identifica faixas de tempo e valor e organiza rascunhos de reativação. A fila respeita pausas, status de saída e pedidos para não incomodar; nenhum envio é automático.

## Arquitetura & Decisões Técnicas

- **Local-first:** cadastros, compras, campanhas, mensagens, conversas e configurações ficam no `localStorage`, com identificador próprio do projeto. `StorageEvent` mantém abas da mesma origem sincronizadas.
- **Domínio separado da UI:** cálculos, segmentação, regras de campanha, importação e mensagens estão em `src/lib`; os fluxos visuais ficam em `src/telas` e componentes React em `src/components`.
- **Modelos de domínio tipados:** `Cliente`, `Compra`, `Campanha`, `Mensagem`, `Recebida` e `Config` explicitam as entidades centrais em TypeScript.
- **Adaptador de IA agnóstico:** reescrita opcional usa endpoint compatível com Chat Completions. URL base, chave e modelo podem ser definidos para OpenAI, Groq, OpenRouter ou endpoint local compatível.
- **CRM via webhook:** integração configurável permite testar o endpoint e enviar a base com confirmação humana. Um adaptador no servidor traduz o contrato para HubSpot ou outro CRM.
- **Controles de contato:** campanhas mantêm rascunhos para aprovação; respostas SAIR, status de saída, reclamações, pausas e limites operacionais fazem parte das regras existentes.

```mermaid
flowchart LR
  P[Equipe] --> UI[Telas React]
  UI --> DOM[Domínio em src/lib]
  DOM --> LS[(localStorage)]
  LS --> EV[StorageEvent entre abas]
  UI --> IA[API compatível com Chat Completions]
  UI --> WH[Webhook CRM após confirmação]
  WH --> CRM[Adaptador backend / CRM]
  UI --> WA[WhatsApp: abrir e enviar manualmente]
```

## Funcionalidades & Fluxos Principais

- **Mapa (`Mapa.tsx`):** matriz por tempo sem comprar e valor acumulado, KPIs da base, clientes elegíveis e sincronização confirmada ao webhook CRM.
- **Clientes (`Clientes.tsx`):** consulta da base e atualização do relacionamento.
- **Importar (`Importar.tsx`):** CSV por venda ou por cliente, mapeamento de colunas, prévia, validação de datas/contatos e deduplicação por telefone/e-mail.
- **Campanhas (`Campanhas.tsx`):** segmentação por faixa de tempo e valor, sequência de até três toques e intervalo configurável. Cria sugestões, sem dispará-las.
- **Aprovar (`Aprovar.tsx`, `CartaoAprovar.tsx`):** edição, reescrita opcional por IA, aprovação individual ou em sequência, pular abordagem e marcar não incomodar.
- **Hoje (`Hoje.tsx`):** fila operacional de mensagens aprovadas/ações do dia.
- **Conversas (`Conversas.tsx`):** registro de respostas e classificação local, com sugestão de retorno.
- **Resultados (`Resultados.tsx`):** métricas de mensagens, respostas, retorno e compras posteriores.
- **Configurações (`Config.tsx`):** empresa, ciclo padrão, ciclos por item, textos permitidos/proibidos, limite diário, configuração/teste de IA e endpoint/token CRM.
- **Ajuda (`Ajuda.tsx`):** regras de consentimento e operação descritas no próprio produto.

## Stack Tecnológica

| Tecnologia | Papel | Justificativa |
|---|---|---|
| React 18 | Componentes e estado da interface | Organiza fluxos por tela e ações locais |
| TypeScript 5.6 | Modelos e contratos das entidades | Dá nomes e formatos explícitos aos registros de negócio |
| Vite 5 | Desenvolvimento e build | Servidor local e empacotamento da aplicação |
| Tailwind CSS via CDN | Estilização | Utilitários já usados pelas telas, sem etapa própria de CSS |
| date-fns | Cálculos de calendário e formatação | Ciclos de recompra, prazos e datas |
| Recharts | Gráficos/indicadores | Dependência da camada de visualização do projeto |
| React Router, Lucide, clsx, tailwind-merge | Navegação, ícones e utilitários | Dependências disponíveis no `package.json`; navegação principal usa estado local |
| Web APIs (`localStorage`, `StorageEvent`, `FileReader`, `fetch`) | Persistência, importação e integração | Mantêm dados locais e permitem chamadas explícitas a endpoints configurados |

## Estrutura do Projeto

```text
src/
├── App.tsx                    # Navegação e composição dos fluxos
├── main.tsx                   # Ponto de entrada da aplicação
├── nucleo.ts                  # Persistência, API compatível e webhook CRM
├── vite-env.d.ts              # Tipos das variáveis de ambiente do Vite
├── components/
│   ├── CartaoAprovar.tsx      # Revisão e decisão sobre cada mensagem
│   └── Ui.tsx                 # Componentes visuais compartilhados
├── lib/
│   ├── acoes.ts               # Registro de eventos e status de contato
│   ├── campanha.ts            # Elegibilidade e criação das campanhas
│   ├── calculo.ts             # Ciclos, segmentos e cálculos da base
│   ├── csv.ts                 # Leitura e normalização de CSV
│   ├── dados.ts               # Coleções locais e hook de estado
│   ├── exemplo.ts             # Base demonstrativa e remoção dos exemplos
│   ├── ia.ts                  # Reescrita opcional com modelo compatível
│   ├── importar.ts            # Prévia, deduplicação e gravação das vendas
│   ├── mensagens.ts           # Regras e modelos de contato/conversa
│   └── tipos.ts               # Entidades e estados de domínio
└── telas/
    ├── Ajuda.tsx              # Regras de contato e instruções
    ├── Aprovar.tsx            # Aprovação e edição de rascunhos
    ├── Campanhas.tsx          # Segmentos e sequências
    ├── Clientes.tsx           # Consulta da base
    ├── Config.tsx             # Preferências e integrações
    ├── Conversas.tsx          # Registro de respostas recebidas
    ├── Hoje.tsx               # Ações operacionais
    ├── Importar.tsx           # Importação CSV com prévia
    ├── Mapa.tsx               # Matriz de recompra e KPIs
    └── Resultados.tsx         # Indicadores de campanha
```

## Como Executar Localmente

```bash
git clone <URL_DO_REPOSITORIO>
cd reativacao-de-clientes-inativos
npm install
```

`.env.example` contém opções para valores padrão de IA. Copie-o para `.env.local` se necessário; também é possível configurar e testar a integração na tela Configurações. Os dados são mantidos pelo navegador e não são sincronizados entre computadores.

```bash
npm run dev
npm run build
```

Sem API key, os modelos locais de mensagem e os demais fluxos continuam funcionando; somente a reescrita assistida é desabilitada. O teste de IA usa uma chamada Chat Completions simples. O webhook CRM recebe `GET ?action=health` e `POST` com `{ "action": "upsert_clients", "idempotencyKeys": ["<id local>"], "clientes": [...] }`. O endpoint deve aceitar CORS para a origem local. Em produção, use um backend/proxy para proteger tokens e validar permissões; credenciais `VITE_*` e valores no `localStorage` não são segredos de servidor.

## Roadmap de Evolução

1. Acrescentar exportação/importação de backup local versionado, com validação e recuperação de dados.
2. Implementar adaptadores backend para CRM, com mapeamento de campos, deduplicação remota e retries auditáveis.
3. Criar testes unitários para cálculo de ciclos, elegibilidade, opt-out e sequência de campanha.
4. Adicionar trilha de auditoria de alterações de regras e revisão de mensagens.

## Variáveis de IA

- `VITE_OPENAI_API_KEY`: chave para API compatível.
- `VITE_OPENAI_BASE_URL`: URL base, por padrão `https://api.openai.com/v1`.
- `VITE_OPENAI_MODEL`: modelo Chat Completions, por padrão `gpt-4o-mini`.

O frontend realiza chamadas diretas a partir do navegador, então provedor e proxy precisam permitir CORS. Builds públicos não devem conter chaves privadas.
