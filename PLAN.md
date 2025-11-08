# 🗺️ Roadmap de Implementação - Chatwoot MCP Server

**Última atualização:** 2025-11-08
**Status atual:** 55/103 ferramentas (53% de cobertura)
**Fases completas:** 3/5 (60% do roadmap)

---

## 📊 Status Atual

### ✅ Ferramentas Implementadas (55)

#### **Setup & Configuração (1)**
- `chatwoot_setup` - Configurar credenciais

#### **Account & Profile (4)**
- `chatwoot_get_account` - Informações da conta
- `chatwoot_get_profile` - Perfil do agente
- `chatwoot_update_profile` - Atualizar perfil
- `chatwoot_set_availability` - Definir disponibilidade (online/offline/busy)

#### **Inboxes & Conversations (2)**
- `chatwoot_list_inboxes` - Listar caixas de entrada
- `chatwoot_list_conversations` - Listar conversas com filtros

#### **Messages & Conversation Management (11)**
- `chatwoot_send_message` - Enviar mensagem
- `chatwoot_update_conversation` - Atualizar status
- `chatwoot_list_messages` - Listar mensagens
- `chatwoot_get_conversation` - Detalhes completos
- `chatwoot_assign_conversation` - Atribuir a agente/equipe
- `chatwoot_add_conversation_labels` - Adicionar etiquetas
- `chatwoot_remove_conversation_labels` - Remover etiquetas
- `chatwoot_set_conversation_priority` - Definir prioridade
- `chatwoot_send_private_note` - Enviar nota privada
- `chatwoot_toggle_conversation_status` - Alternar status
- `chatwoot_delete_message` - Deletar mensagem

#### **Contacts (7)** ✅ CRUD Completo
- `chatwoot_list_contacts` - Listar contatos
- `chatwoot_get_contact` - Obter detalhes
- `chatwoot_create_contact` - Criar contato
- `chatwoot_update_contact` - Atualizar contato
- `chatwoot_search_contacts` - Buscar contatos
- `chatwoot_delete_contact` - Deletar contato
- `chatwoot_get_contact_conversations` - Histórico de conversas

#### **Labels (4)** ✅ CRUD Completo
- `chatwoot_list_labels` - Listar etiquetas
- `chatwoot_create_label` - Criar etiqueta
- `chatwoot_update_label` - Atualizar etiqueta
- `chatwoot_delete_label` - Deletar etiqueta

#### **Teams (7)** ✅ CRUD Completo
- `chatwoot_list_teams` - Listar equipes
- `chatwoot_create_team` - Criar equipe
- `chatwoot_update_team` - Atualizar equipe
- `chatwoot_delete_team` - Deletar equipe
- `chatwoot_list_team_members` - Listar membros
- `chatwoot_add_team_member` - Adicionar membro
- `chatwoot_remove_team_member` - Remover membro

#### **Agents (4)** ✅ CRUD Completo
- `chatwoot_list_agents` - Listar agentes
- `chatwoot_create_agent` - Criar agente
- `chatwoot_update_agent` - Atualizar agente
- `chatwoot_remove_agent` - Remover agente

#### **Canned Responses (4)** ✅ CRUD Completo
- `chatwoot_list_canned_responses` - Listar respostas prontas
- `chatwoot_create_canned_response` - Criar resposta pronta
- `chatwoot_update_canned_response` - Atualizar resposta
- `chatwoot_delete_canned_response` - Deletar resposta

#### **Reports & Analytics (6)** ✅ Completo
- `chatwoot_get_conversation_metrics` - Métricas de conversas
- `chatwoot_get_agent_metrics` - Performance dos agentes
- `chatwoot_get_team_metrics` - Performance das equipes
- `chatwoot_get_inbox_metrics` - Métricas por inbox
- `chatwoot_get_label_metrics` - Métricas por label
- `chatwoot_get_account_summary` - Resumo geral da conta

#### **Custom Attributes (5)** ✅ CRUD Completo
- `chatwoot_list_custom_attributes` - Listar campos personalizados
- `chatwoot_get_custom_attribute` - Obter campo específico
- `chatwoot_create_custom_attribute` - Criar campo personalizado
- `chatwoot_update_custom_attribute` - Atualizar campo
- `chatwoot_delete_custom_attribute` - Deletar campo

---

## 🎯 Opções de Implementação

### **OPÇÃO A - Completar CRUD das Entidades Existentes** ⭐⭐⭐⭐⭐

**Prioridade:** CRÍTICA
**Objetivo:** Finalizar operações completas em Labels, Teams, Agents e Canned Responses
**Ferramentas novas:** 17
**Cobertura final:** 44/103 (43%)

#### **Labels (2 ferramentas)**
1. `chatwoot_update_label` - Atualizar etiqueta (título, descrição, cor)
2. `chatwoot_delete_label` - Deletar etiqueta

#### **Teams (6 ferramentas)**
1. `chatwoot_create_team` - Criar equipe
2. `chatwoot_update_team` - Atualizar equipe (nome, descrição, auto-assign)
3. `chatwoot_delete_team` - Deletar equipe
4. `chatwoot_list_team_members` - Membros da equipe
5. `chatwoot_add_team_member` - Adicionar membro à equipe
6. `chatwoot_remove_team_member` - Remover membro da equipe

#### **Agents (3 ferramentas)**
1. `chatwoot_create_agent` - Criar agente (nome, email, role)
2. `chatwoot_update_agent` - Atualizar agente
3. `chatwoot_remove_agent` - Remover agente da conta

#### **Canned Responses (3 ferramentas)**
1. `chatwoot_create_canned_response` - Criar resposta pronta
2. `chatwoot_update_canned_response` - Atualizar resposta
3. `chatwoot_delete_canned_response` - Deletar resposta

#### **Contacts (2 ferramentas)**
1. `chatwoot_delete_contact` - Deletar contato
2. `chatwoot_get_contact_conversations` - Histórico de conversas do contato

#### **Messages (1 ferramenta)**
1. `chatwoot_delete_message` - Deletar mensagem

**Vantagens:**
- ✅ Completa funcionalidades já iniciadas
- ✅ Melhor experiência do usuário (CRUD completo)
- ✅ Base sólida para features avançadas
- ✅ Consistência na API

**Endpoints necessários:**
```
PUT    /api/v1/accounts/{id}/labels/{id}
DELETE /api/v1/accounts/{id}/labels/{id}
POST   /api/v1/accounts/{id}/teams
PUT    /api/v1/accounts/{id}/teams/{id}
DELETE /api/v1/accounts/{id}/teams/{id}
GET    /api/v1/accounts/{id}/teams/{id}/team_members
POST   /api/v1/accounts/{id}/teams/{id}/team_members
DELETE /api/v1/accounts/{id}/teams/{id}/team_members/{id}
POST   /api/v1/accounts/{id}/agents
PUT    /api/v1/accounts/{id}/agents/{id}
DELETE /api/v1/accounts/{id}/agents/{id}
POST   /api/v1/accounts/{id}/canned_responses
PUT    /api/v1/accounts/{id}/canned_responses/{id}
DELETE /api/v1/accounts/{id}/canned_responses/{id}
DELETE /api/v1/accounts/{id}/contacts/{id}
GET    /api/v1/accounts/{id}/contacts/{id}/conversations
DELETE /api/v1/accounts/{id}/conversations/{id}/messages/{id}
```

---

### **OPÇÃO B - Custom Attributes & Flexibilidade** ⭐⭐⭐⭐

**Prioridade:** ALTA
**Objetivo:** Adicionar campos personalizados para extensibilidade
**Ferramentas novas:** 5
**Cobertura final:** 32/103 (31%)

#### **Custom Attributes (5 ferramentas)**
1. `chatwoot_list_custom_attributes` - Listar campos personalizados
2. `chatwoot_get_custom_attribute` - Obter campo específico
3. `chatwoot_create_custom_attribute` - Criar campo (text/number/link/date/list/checkbox)
4. `chatwoot_update_custom_attribute` - Atualizar campo
5. `chatwoot_delete_custom_attribute` - Deletar campo

**Vantagens:**
- ✅ Máxima flexibilidade para casos específicos
- ✅ Permite customização por cliente
- ✅ Suporta 6 tipos de dados diferentes
- ✅ Aplica-se a contatos e conversas

**Tipos de custom attributes:**
- `text` - Texto livre
- `number` - Números
- `link` - URLs
- `date` - Datas
- `list` - Lista de opções predefinidas
- `checkbox` - Booleano (true/false)

**Endpoints necessários:**
```
GET    /api/v1/accounts/{id}/custom_attribute_definitions
GET    /api/v1/accounts/{id}/custom_attribute_definitions/{id}
POST   /api/v1/accounts/{id}/custom_attribute_definitions
PUT    /api/v1/accounts/{id}/custom_attribute_definitions/{id}
DELETE /api/v1/accounts/{id}/custom_attribute_definitions/{id}
```

---

### **OPÇÃO C - Reports & Analytics** ⭐⭐⭐⭐

**Prioridade:** ALTA
**Objetivo:** Métricas e insights de performance
**Ferramentas novas:** 6
**Cobertura final:** 33/103 (32%)

#### **Reports (6 ferramentas)**
1. `chatwoot_get_conversation_metrics` - Métricas de conversas (total, tempo resposta, resolução)
2. `chatwoot_get_agent_metrics` - Performance dos agentes (conversas, tempo médio)
3. `chatwoot_get_team_metrics` - Performance das equipes
4. `chatwoot_get_inbox_metrics` - Métricas por inbox
5. `chatwoot_get_label_metrics` - Métricas por label
6. `chatwoot_get_account_summary` - Resumo geral da conta

**Métricas disponíveis:**
- Total de conversas (abertas/resolvidas/pendentes)
- Tempo médio de primeira resposta
- Tempo médio de resolução
- Taxa de resolução na primeira resposta (FRT)
- Conversas por agente/equipe/inbox
- CSAT (Customer Satisfaction Score)
- Volume de mensagens
- Taxa de resposta

**Vantagens:**
- ✅ Dados para tomada de decisão
- ✅ Identificação de gargalos
- ✅ Avaliação de performance
- ✅ Insights estratégicos

**Parâmetros comuns:**
- `since` - Data inicial (ISO 8601)
- `until` - Data final (ISO 8601)
- `type` - Tipo de métrica (account/agent/team/inbox)

**Endpoints necessários:**
```
GET /api/v1/accounts/{id}/reports/conversations
GET /api/v1/accounts/{id}/reports/agents
GET /api/v1/accounts/{id}/reports/teams
GET /api/v1/accounts/{id}/reports/inboxes
GET /api/v1/accounts/{id}/reports/labels
GET /api/v1/accounts/{id}/reports/summary
```

---

### **OPÇÃO D - Message Operations Avançadas** ⭐⭐⭐

**Prioridade:** MÉDIA
**Objetivo:** Operações completas com mensagens
**Ferramentas novas:** 3
**Cobertura final:** 30/103 (29%)

#### **Messages (3 ferramentas)**
1. `chatwoot_delete_message` - Deletar mensagem (já incluída na Opção A)
2. `chatwoot_send_attachment` - Enviar arquivo/imagem/documento
3. `chatwoot_send_email_message` - Enviar mensagem com cc/bcc emails

**Recursos de attachments:**
- Imagens (JPG, PNG, GIF)
- Documentos (PDF, DOC, XLS)
- Áudio e vídeo
- Tamanho máximo: 40MB por arquivo

**Recursos de email:**
- `cc_emails` - Array de emails para cópia
- `bcc_emails` - Array de emails para cópia oculta
- `template_params` - Parâmetros para templates WhatsApp Business

**Endpoints necessários:**
```
DELETE /api/v1/accounts/{id}/conversations/{id}/messages/{id}
POST   /api/v1/accounts/{id}/conversations/{id}/messages (com multipart/form-data)
```

---

### **OPÇÃO E - Automation & Webhooks** ⭐⭐⭐

**Prioridade:** MÉDIA
**Objetivo:** Automação e integrações
**Ferramentas novas:** 10
**Cobertura final:** 37/103 (36%)

#### **Automation Rules (5 ferramentas)**
1. `chatwoot_list_automation_rules` - Listar regras de automação
2. `chatwoot_get_automation_rule` - Obter regra específica
3. `chatwoot_create_automation_rule` - Criar regra (condições + ações)
4. `chatwoot_update_automation_rule` - Atualizar regra
5. `chatwoot_delete_automation_rule` - Deletar regra

**Exemplos de automação:**
- Auto-atribuir conversas por inbox
- Adicionar labels baseado em palavras-chave
- Enviar respostas automáticas
- Mover conversas para equipes específicas
- Definir prioridade automaticamente

#### **Webhooks (5 ferramentas)**
1. `chatwoot_list_webhooks` - Listar webhooks configurados
2. `chatwoot_get_webhook` - Obter webhook específico
3. `chatwoot_create_webhook` - Criar webhook (URL + eventos)
4. `chatwoot_update_webhook` - Atualizar webhook
5. `chatwoot_delete_webhook` - Deletar webhook

**Eventos disponíveis para webhooks:**
- `conversation_created` - Nova conversa
- `conversation_status_changed` - Status alterado
- `message_created` - Nova mensagem
- `contact_created` - Novo contato
- `assignee_changed` - Atribuição alterada

**Endpoints necessários:**
```
GET    /api/v1/accounts/{id}/automation_rules
GET    /api/v1/accounts/{id}/automation_rules/{id}
POST   /api/v1/accounts/{id}/automation_rules
PUT    /api/v1/accounts/{id}/automation_rules/{id}
DELETE /api/v1/accounts/{id}/automation_rules/{id}
GET    /api/v1/accounts/{id}/webhooks
GET    /api/v1/accounts/{id}/webhooks/{id}
POST   /api/v1/accounts/{id}/webhooks
PUT    /api/v1/accounts/{id}/webhooks/{id}
DELETE /api/v1/accounts/{id}/webhooks/{id}
```

---

## 🚀 Roadmap Recomendado

### **Sequência de Implementação**

```
┌─────────────────────────────────────────────────────┐
│  ATUAL: 27 ferramentas (26%)                        │
└─────────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────────┐
│  FASE 1: OPÇÃO A - CRUD Completo                    │
│  Adiciona: 17 ferramentas                           │
│  Total: 44 ferramentas (43%)                        │
│  Tempo estimado: 1-2 semanas                        │
└─────────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────────┐
│  FASE 2: OPÇÃO C - Analytics                        │
│  Adiciona: 6 ferramentas                            │
│  Total: 50 ferramentas (49%)                        │
│  Tempo estimado: 3-5 dias                           │
└─────────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────────┐
│  FASE 3: OPÇÃO B - Custom Attributes                │
│  Adiciona: 5 ferramentas                            │
│  Total: 55 ferramentas (53%)                        │
│  Tempo estimado: 2-3 dias                           │
└─────────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────────┐
│  FASE 4: OPÇÃO D - Messages Avançadas               │
│  Adiciona: 2 ferramentas (delete já em A)           │
│  Total: 57 ferramentas (55%)                        │
│  Tempo estimado: 2-3 dias                           │
└─────────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────────┐
│  FASE 5: OPÇÃO E - Automation & Webhooks            │
│  Adiciona: 10 ferramentas                           │
│  Total: 67 ferramentas (65%)                        │
│  Tempo estimado: 5-7 dias                           │
└─────────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────────┐
│  META: 65%+ da API Chatwoot coberta                 │
│  Funcionalidades core completas                     │
└─────────────────────────────────────────────────────┘
```

---

## 📋 Checklist de Implementação

### **✅ FASE 1: OPÇÃO A - CRUD Completo** (CONCLUÍDA)

**Labels:**
- [x] `chatwoot_update_label`
- [x] `chatwoot_delete_label`

**Teams:**
- [x] `chatwoot_create_team`
- [x] `chatwoot_update_team`
- [x] `chatwoot_delete_team`
- [x] `chatwoot_list_team_members`
- [x] `chatwoot_add_team_member`
- [x] `chatwoot_remove_team_member`

**Agents:**
- [x] `chatwoot_create_agent`
- [x] `chatwoot_update_agent`
- [x] `chatwoot_remove_agent`

**Canned Responses:**
- [x] `chatwoot_create_canned_response`
- [x] `chatwoot_update_canned_response`
- [x] `chatwoot_delete_canned_response`

**Contacts:**
- [x] `chatwoot_delete_contact`
- [x] `chatwoot_get_contact_conversations`

**Messages:**
- [x] `chatwoot_delete_message`

**Resultado:** 27 → 44 ferramentas (43% de cobertura)
**Commit:** `5af5dc6` - 17 ferramentas, +1,077 linhas

---

### **✅ FASE 2: OPÇÃO C - Analytics** (CONCLUÍDA)

**Reports:**
- [x] `chatwoot_get_conversation_metrics`
- [x] `chatwoot_get_agent_metrics`
- [x] `chatwoot_get_team_metrics`
- [x] `chatwoot_get_inbox_metrics`
- [x] `chatwoot_get_label_metrics`
- [x] `chatwoot_get_account_summary`

**Resultado:** 44 → 50 ferramentas (49% de cobertura)
**Commit:** `1e8bfe8` - 6 ferramentas, +447 linhas

---

### **✅ FASE 3: OPÇÃO B - Custom Attributes** (CONCLUÍDA)

**Custom Attributes:**
- [x] `chatwoot_list_custom_attributes`
- [x] `chatwoot_get_custom_attribute`
- [x] `chatwoot_create_custom_attribute`
- [x] `chatwoot_update_custom_attribute`
- [x] `chatwoot_delete_custom_attribute`

**Resultado:** 50 → 55 ferramentas (53% de cobertura)
**Commit:** `4741e20` - 5 ferramentas, +337 linhas

---

### **FASE 4: OPÇÃO D - Messages Avançadas**

**Messages:**
- [ ] `chatwoot_send_attachment`
- [ ] `chatwoot_send_email_message`

---

### **FASE 5: OPÇÃO E - Automation & Webhooks**

**Automation:**
- [ ] `chatwoot_list_automation_rules`
- [ ] `chatwoot_get_automation_rule`
- [ ] `chatwoot_create_automation_rule`
- [ ] `chatwoot_update_automation_rule`
- [ ] `chatwoot_delete_automation_rule`

**Webhooks:**
- [ ] `chatwoot_list_webhooks`
- [ ] `chatwoot_get_webhook`
- [ ] `chatwoot_create_webhook`
- [ ] `chatwoot_update_webhook`
- [ ] `chatwoot_delete_webhook`

---

## 🎨 Recursos Adicionais (Futuro)

### **Funcionalidades Avançadas Pendentes**

**Inbox Management (12 endpoints):**
- CRUD completo de inboxes
- Gestão de agentes por inbox
- Configurações de canais (WhatsApp, Email, etc.)

**Notifications (2 endpoints):**
- Configurações de notificação
- Preferências de alerta

**Integrations (4 endpoints):**
- Apps integrados (Slack, Dialogflow, etc.)
- Webhooks de integração

**SLA Policies:**
- Políticas de tempo de resposta
- Métricas de SLA

**Macros:**
- Ações em lote pré-definidas
- Templates de resposta

---

## 💡 Justificativa da Recomendação

### **Por que começar com Opção A?**

1. **Completude:** Finaliza funcionalidades já iniciadas (melhor UX)
2. **Consistência:** CRUD completo em todas as entidades principais
3. **Fundação sólida:** Base para features mais avançadas
4. **Produtividade:** Operações de gestão essenciais para day-to-day
5. **Cobertura:** Atinge 43% da API em uma única fase

### **Por que seguir com Opção C?**

1. **Valor imediato:** Métricas para tomada de decisão
2. **Insights:** Identificação de problemas e oportunidades
3. **Performance:** Monitoramento de equipes e agentes
4. **ROI:** Justifica investimento no Chatwoot

### **Por que Opção B depois?**

1. **Flexibilidade:** Permite customização máxima
2. **Extensibilidade:** Adapta-se a casos específicos
3. **Escala:** Suporta crescimento e evolução

---

## 🔄 Padrões de Implementação

### **Todos os novos métodos devem seguir:**

✅ **Validação Zod** - Todos os parâmetros
✅ **Error Handling** - Try/catch com ChatwootError
✅ **Cache Strategy** - TTL apropriado por tipo de recurso
✅ **Cache Invalidation** - Automática em operações de escrita
✅ **Structured Logging** - Info/Error/Debug com metadata
✅ **Retry Logic** - Exponential backoff (3 tentativas)
✅ **Type Safety** - 100% TypeScript strict mode
✅ **Sanitization** - Validação de inputs (email, URL, phone)
✅ **Mensagens em PT-BR** - Todas as respostas e erros

### **Cache TTL Recommendations:**

| Recurso | TTL | Motivo |
|---------|-----|--------|
| Messages | 2 min | Mudança frequente |
| Conversations | 3 min | Mudança moderada |
| Contacts | 5 min | Mudança ocasional |
| Inboxes | 5 min | Mudança ocasional |
| Agents | 10 min | Mudança rara |
| Teams | 10 min | Mudança rara |
| Labels | 15 min | Mudança rara |
| Canned Responses | 15 min | Mudança rara |
| Account | 30 min | Mudança muito rara |
| Reports | 5 min | Dados agregados |
| Custom Attributes | 15 min | Mudança rara |

---

## 📊 Métricas de Progresso

### **Objetivos Quantitativos**

| Métrica | Inicial | Atual | Meta Final |
|---------|---------|-------|------------|
| **Ferramentas** | 27 | **55** | 67 |
| **Cobertura API** | 26% | **53%** | 65% |
| **Categorias completas** | 1/16 | **6/16** | 10/16 |
| **CRUD completos** | 1 | **6** | 8 |
| **Fases completas** | 0/5 | **3/5** | 5/5 |

### **Categorias Completas (CRUD 100%)**

✅ **Contacts** - 7/7 ferramentas (100%)
✅ **Labels** - 4/4 ferramentas (100%)
✅ **Teams** - 7/7 ferramentas (100%)
✅ **Agents** - 4/4 ferramentas (100%)
✅ **Canned Responses** - 4/4 ferramentas (100%)
✅ **Custom Attributes** - 5/5 ferramentas (100%)
✅ **Reports & Analytics** - 6/6 ferramentas (100%)

---

## 🚦 Status de Decisão

**Decisão pendente:** Qual opção implementar primeiro?

**Recomendação oficial:** **OPÇÃO A** → C → B → D → E

**Próximos passos:**
1. Confirmar opção escolhida
2. Iniciar implementação da Fase 1
3. Testar cada ferramenta individualmente
4. Commit e push incremental
5. Atualizar este documento com progresso

---

**Mantido por:** Claude Code
**Repositório:** cristianoaredes/chatwoot_mcp
**Branch:** claude/codebase-overview-011CUvsjDEMtiRGL9dnmthvC
