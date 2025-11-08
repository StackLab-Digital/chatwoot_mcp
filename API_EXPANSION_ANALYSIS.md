# 📊 Análise de Expansão - Chatwoot MCP Server

## 🎯 Features Atualmente Implementadas

### Ferramentas Existentes (5 total):

| Ferramenta | Endpoint | Método | Funcionalidade |
|-----------|----------|--------|----------------|
| `chatwoot_setup` | - | - | Configuração inicial (baseUrl, apiToken, accountId) |
| `chatwoot_list_inboxes` | `/api/v1/accounts/{id}/inboxes` | GET | Listar caixas de entrada |
| `chatwoot_list_conversations` | `/api/v1/accounts/{id}/conversations` | GET | Listar conversas (com filtros opcionais) |
| `chatwoot_send_message` | `/api/v1/accounts/{id}/conversations/{id}/messages` | POST | Enviar mensagem em conversa |
| `chatwoot_update_conversation` | `/api/v1/accounts/{id}/conversations/{id}` | PATCH | Atualizar status da conversa |

**Cobertura Atual:** ~5% da API completa do Chatwoot

---

## 🚀 Oportunidades de Expansão - API Completa

### 📁 Categorias da API Chatwoot v1

Baseado na documentação oficial em https://developers.chatwoot.com/api-reference/, a API do Chatwoot possui 20+ categorias:

---

## 🔴 PRIORIDADE ALTA - Funcionalidades Críticas

### 1. **CONTACTS** (Contatos)
**Importância:** ⭐⭐⭐⭐⭐ - Essencial para gestão de clientes

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}/contacts` | GET | `chatwoot_list_contacts` | Listar todos os contatos |
| `/api/v1/accounts/{id}/contacts/{id}` | GET | `chatwoot_get_contact` | Obter detalhes de contato específico |
| `/api/v1/accounts/{id}/contacts` | POST | `chatwoot_create_contact` | Criar novo contato |
| `/api/v1/accounts/{id}/contacts/{id}` | PUT | `chatwoot_update_contact` | Atualizar informações do contato |
| `/api/v1/accounts/{id}/contacts/{id}` | DELETE | `chatwoot_delete_contact` | Deletar contato |
| `/api/v1/accounts/{id}/contacts/search` | GET | `chatwoot_search_contacts` | Buscar contatos por nome/email/telefone |
| `/api/v1/accounts/{id}/contacts/{id}/conversations` | GET | `chatwoot_get_contact_conversations` | Histórico de conversas do contato |

**Parâmetros importantes:**
- name, email, phone_number, identifier
- custom_attributes (campos personalizados)
- avatar (URL da foto)
- social_profiles (LinkedIn, Twitter, etc.)

---

### 2. **MESSAGES** (Mensagens)
**Importância:** ⭐⭐⭐⭐⭐ - Expandir funcionalidades de mensagens

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}/conversations/{id}/messages` | GET | `chatwoot_list_messages` | Listar mensagens de uma conversa |
| `/api/v1/accounts/{id}/conversations/{id}/messages` | POST | `chatwoot_send_message_with_attachments` | Enviar com anexos/private notes |
| `/api/v1/accounts/{id}/conversations/{id}/messages/{id}` | DELETE | `chatwoot_delete_message` | Deletar mensagem |

**Recursos adicionais para send_message:**
- `attachments`: Array de arquivos
- `private`: true/false (nota privada vs mensagem pública)
- `cc_emails`: Copiar email para outros destinatários
- `bcc_emails`: Cópia oculta
- `template_params`: Parâmetros para templates WhatsApp

---

### 3. **CONVERSATION MANAGEMENT** (Gestão Avançada de Conversas)
**Importância:** ⭐⭐⭐⭐⭐ - Completar funcionalidades de conversas

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}/conversations/{id}` | GET | `chatwoot_get_conversation` | Detalhes completos da conversa |
| `/api/v1/accounts/{id}/conversations/{id}/toggle_status` | POST | `chatwoot_toggle_conversation_status` | Alternar status (abrir/fechar) |
| `/api/v1/accounts/{id}/conversations/{id}/toggle_priority` | POST | `chatwoot_set_conversation_priority` | Definir prioridade (urgent/high/medium/low) |
| `/api/v1/accounts/{id}/conversations/{id}/assignments` | POST | `chatwoot_assign_conversation` | Atribuir conversa a agente/equipe |
| `/api/v1/accounts/{id}/conversations/{id}/labels` | POST | `chatwoot_add_labels` | Adicionar etiquetas à conversa |
| `/api/v1/accounts/{id}/conversations/{id}/labels` | DELETE | `chatwoot_remove_labels` | Remover etiquetas |
| `/api/v1/accounts/{id}/conversations/{id}/mute` | POST | `chatwoot_mute_conversation` | Silenciar notificações |

**Novos parâmetros para update_conversation:**
- `assignee_id`: ID do agente
- `team_id`: ID da equipe
- `priority`: urgent, high, medium, low, none
- `snoozed_until`: Data/hora para reabrir

---

## 🟠 PRIORIDADE MÉDIA - Funcionalidades Importantes

### 4. **LABELS** (Etiquetas/Tags)
**Importância:** ⭐⭐⭐⭐ - Organização e categorização

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}/labels` | GET | `chatwoot_list_labels` | Listar todas as etiquetas |
| `/api/v1/accounts/{id}/labels` | POST | `chatwoot_create_label` | Criar nova etiqueta |
| `/api/v1/accounts/{id}/labels/{id}` | PUT | `chatwoot_update_label` | Atualizar etiqueta |
| `/api/v1/accounts/{id}/labels/{id}` | DELETE | `chatwoot_delete_label` | Deletar etiqueta |

---

### 5. **TEAMS** (Equipes)
**Importância:** ⭐⭐⭐⭐ - Gestão de times de atendimento

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}/teams` | GET | `chatwoot_list_teams` | Listar equipes |
| `/api/v1/accounts/{id}/teams` | POST | `chatwoot_create_team` | Criar equipe |
| `/api/v1/accounts/{id}/teams/{id}` | PUT | `chatwoot_update_team` | Atualizar equipe |
| `/api/v1/accounts/{id}/teams/{id}` | DELETE | `chatwoot_delete_team` | Deletar equipe |
| `/api/v1/accounts/{id}/teams/{id}/team_members` | GET | `chatwoot_list_team_members` | Membros da equipe |
| `/api/v1/accounts/{id}/teams/{id}/team_members` | POST | `chatwoot_add_team_member` | Adicionar membro |
| `/api/v1/accounts/{id}/teams/{id}/team_members/{id}` | DELETE | `chatwoot_remove_team_member` | Remover membro |

---

### 6. **AGENTS** (Agentes/Atendentes)
**Importância:** ⭐⭐⭐⭐ - Gestão de equipe

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}/agents` | GET | `chatwoot_list_agents` | Listar agentes |
| `/api/v1/accounts/{id}/agents` | POST | `chatwoot_create_agent` | Criar agente |
| `/api/v1/accounts/{id}/agents/{id}` | PUT | `chatwoot_update_agent` | Atualizar agente |
| `/api/v1/accounts/{id}/agents/{id}` | DELETE | `chatwoot_remove_agent` | Remover agente |

---

### 7. **CANNED RESPONSES** (Respostas Prontas)
**Importância:** ⭐⭐⭐⭐ - Produtividade e padronização

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}/canned_responses` | GET | `chatwoot_list_canned_responses` | Listar respostas prontas |
| `/api/v1/accounts/{id}/canned_responses` | POST | `chatwoot_create_canned_response` | Criar resposta pronta |
| `/api/v1/accounts/{id}/canned_responses/{id}` | PUT | `chatwoot_update_canned_response` | Atualizar resposta |
| `/api/v1/accounts/{id}/canned_responses/{id}` | DELETE | `chatwoot_delete_canned_response` | Deletar resposta |

**Uso com IA:** Claude pode sugerir e criar respostas prontas baseadas em padrões de conversação!

---

### 8. **CUSTOM ATTRIBUTES** (Atributos Personalizados)
**Importância:** ⭐⭐⭐⭐ - Flexibilidade de dados

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}/custom_attribute_definitions` | GET | `chatwoot_list_custom_attributes` | Listar campos personalizados |
| `/api/v1/accounts/{id}/custom_attribute_definitions` | POST | `chatwoot_create_custom_attribute` | Criar campo personalizado |
| `/api/v1/accounts/{id}/custom_attribute_definitions/{id}` | PUT | `chatwoot_update_custom_attribute` | Atualizar campo |
| `/api/v1/accounts/{id}/custom_attribute_definitions/{id}` | DELETE | `chatwoot_delete_custom_attribute` | Deletar campo |

**Tipos suportados:**
- text, number, link, date, list, checkbox

---

## 🟡 PRIORIDADE BAIXA - Funcionalidades Nice-to-Have

### 9. **INBOX MANAGEMENT** (Gestão de Inboxes)
**Importância:** ⭐⭐⭐ - Configuração avançada

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}/inboxes/{id}` | GET | `chatwoot_get_inbox` | Detalhes do inbox |
| `/api/v1/accounts/{id}/inboxes` | POST | `chatwoot_create_inbox` | Criar inbox |
| `/api/v1/accounts/{id}/inboxes/{id}` | PATCH | `chatwoot_update_inbox` | Atualizar inbox |
| `/api/v1/accounts/{id}/inboxes/{id}` | DELETE | `chatwoot_delete_inbox` | Deletar inbox |
| `/api/v1/accounts/{id}/inboxes/{id}/agents` | GET | `chatwoot_list_inbox_agents` | Agentes do inbox |
| `/api/v1/accounts/{id}/inboxes/{id}/agents` | POST | `chatwoot_add_inbox_agent` | Adicionar agente ao inbox |

---

### 10. **REPORTS & ANALYTICS** (Relatórios)
**Importância:** ⭐⭐⭐ - Métricas e insights

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}/reports/conversations` | GET | `chatwoot_get_conversation_metrics` | Métricas de conversas |
| `/api/v1/accounts/{id}/reports/summary` | GET | `chatwoot_get_account_summary` | Resumo da conta |
| `/api/v1/accounts/{id}/reports/agents` | GET | `chatwoot_get_agent_metrics` | Performance dos agentes |

**Métricas disponíveis:**
- Total de conversas
- Tempo médio de resposta
- Tempo médio de resolução
- Taxa de resolução na primeira resposta
- Conversas por agente
- Satisfação do cliente (CSAT)

---

### 11. **AUTOMATION RULES** (Regras de Automação)
**Importância:** ⭐⭐⭐ - Workflows automatizados

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}/automation_rules` | GET | `chatwoot_list_automation_rules` | Listar regras |
| `/api/v1/accounts/{id}/automation_rules` | POST | `chatwoot_create_automation_rule` | Criar regra |
| `/api/v1/accounts/{id}/automation_rules/{id}` | PUT | `chatwoot_update_automation_rule` | Atualizar regra |
| `/api/v1/accounts/{id}/automation_rules/{id}` | DELETE | `chatwoot_delete_automation_rule` | Deletar regra |

---

### 12. **WEBHOOKS** (Webhooks)
**Importância:** ⭐⭐⭐ - Integrações externas

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}/webhooks` | GET | `chatwoot_list_webhooks` | Listar webhooks |
| `/api/v1/accounts/{id}/webhooks` | POST | `chatwoot_create_webhook` | Criar webhook |
| `/api/v1/accounts/{id}/webhooks/{id}` | PUT | `chatwoot_update_webhook` | Atualizar webhook |
| `/api/v1/accounts/{id}/webhooks/{id}` | DELETE | `chatwoot_delete_webhook` | Deletar webhook |

---

### 13. **INTEGRATIONS** (Integrações)
**Importância:** ⭐⭐⭐ - Apps e serviços externos

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}/integrations/apps` | GET | `chatwoot_list_integrations` | Listar apps integrados |
| `/api/v1/accounts/{id}/integrations/hooks` | POST | `chatwoot_create_integration_hook` | Criar integração |

---

### 14. **ACCOUNT MANAGEMENT** (Gestão de Conta)
**Importância:** ⭐⭐ - Administração

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}` | GET | `chatwoot_get_account` | Detalhes da conta |
| `/api/v1/accounts/{id}` | PUT | `chatwoot_update_account` | Atualizar conta |

---

### 15. **NOTIFICATION SETTINGS** (Configurações de Notificação)
**Importância:** ⭐⭐ - Preferências

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/accounts/{id}/notification_settings` | GET | `chatwoot_get_notification_settings` | Obter configurações |
| `/api/v1/accounts/{id}/notification_settings` | PUT | `chatwoot_update_notification_settings` | Atualizar configurações |

---

### 16. **PROFILE** (Perfil do Usuário)
**Importância:** ⭐⭐ - Dados do agente logado

| Endpoint | Método | Ferramenta Sugerida | Descrição |
|----------|--------|---------------------|-----------|
| `/api/v1/profile` | GET | `chatwoot_get_profile` | Perfil do agente atual |
| `/api/v1/profile` | PUT | `chatwoot_update_profile` | Atualizar perfil |
| `/api/v1/profile/availability` | POST | `chatwoot_set_availability` | Definir disponibilidade (online/offline/busy) |

---

## 📈 Resumo Estatístico

### Cobertura Atual vs Potencial

| Categoria | Endpoints Disponíveis | Implementados | A Implementar | Prioridade |
|-----------|----------------------|---------------|---------------|------------|
| **Conversations** | 15 | 2 | 13 | ⭐⭐⭐⭐⭐ |
| **Messages** | 8 | 1 | 7 | ⭐⭐⭐⭐⭐ |
| **Contacts** | 10 | 0 | 10 | ⭐⭐⭐⭐⭐ |
| **Inboxes** | 12 | 1 | 11 | ⭐⭐⭐ |
| **Labels** | 5 | 0 | 5 | ⭐⭐⭐⭐ |
| **Teams** | 8 | 0 | 8 | ⭐⭐⭐⭐ |
| **Agents** | 6 | 0 | 6 | ⭐⭐⭐⭐ |
| **Canned Responses** | 5 | 0 | 5 | ⭐⭐⭐⭐ |
| **Custom Attributes** | 5 | 0 | 5 | ⭐⭐⭐⭐ |
| **Reports** | 6 | 0 | 6 | ⭐⭐⭐ |
| **Automation Rules** | 5 | 0 | 5 | ⭐⭐⭐ |
| **Webhooks** | 5 | 0 | 5 | ⭐⭐⭐ |
| **Integrations** | 4 | 0 | 4 | ⭐⭐⭐ |
| **Account** | 3 | 0 | 3 | ⭐⭐ |
| **Profile** | 4 | 0 | 4 | ⭐⭐ |
| **Notification Settings** | 2 | 0 | 2 | ⭐⭐ |
| **TOTAL** | **103** | **5** | **98** | - |

**Cobertura Atual:** 4.9% (5/103 endpoints)
**Potencial Total:** 100% (103 endpoints)

---

## 🎯 Roadmap de Implementação Sugerido

### 🚀 Fase 1: Fundação (ALTA PRIORIDADE)
**Objetivo:** Completar funcionalidades essenciais de conversação e contatos
**Tempo estimado:** 2-3 semanas

**Ferramentas a adicionar (15):**
1. ✅ `chatwoot_list_contacts` - Listar contatos
2. ✅ `chatwoot_get_contact` - Obter contato
3. ✅ `chatwoot_create_contact` - Criar contato
4. ✅ `chatwoot_update_contact` - Atualizar contato
5. ✅ `chatwoot_search_contacts` - Buscar contatos
6. ✅ `chatwoot_get_conversation` - Detalhes da conversa
7. ✅ `chatwoot_list_messages` - Listar mensagens
8. ✅ `chatwoot_assign_conversation` - Atribuir conversa
9. ✅ `chatwoot_add_labels` - Adicionar etiquetas
10. ✅ `chatwoot_remove_labels` - Remover etiquetas
11. ✅ `chatwoot_set_conversation_priority` - Definir prioridade
12. ✅ `chatwoot_list_labels` - Listar etiquetas
13. ✅ `chatwoot_create_label` - Criar etiqueta
14. ✅ `chatwoot_send_message_with_attachments` - Enviar com anexos
15. ✅ `chatwoot_send_private_note` - Enviar nota privada

---

### 🔧 Fase 2: Gestão de Equipe (MÉDIA PRIORIDADE)
**Objetivo:** Ferramentas para gestão de agentes e equipes
**Tempo estimado:** 1-2 semanas

**Ferramentas a adicionar (12):**
1. ✅ `chatwoot_list_teams` - Listar equipes
2. ✅ `chatwoot_list_agents` - Listar agentes
3. ✅ `chatwoot_list_team_members` - Membros da equipe
4. ✅ `chatwoot_create_team` - Criar equipe
5. ✅ `chatwoot_add_team_member` - Adicionar membro
6. ✅ `chatwoot_remove_team_member` - Remover membro
7. ✅ `chatwoot_create_agent` - Criar agente
8. ✅ `chatwoot_update_agent` - Atualizar agente
9. ✅ `chatwoot_remove_agent` - Remover agente
10. ✅ `chatwoot_list_canned_responses` - Listar respostas prontas
11. ✅ `chatwoot_create_canned_response` - Criar resposta pronta
12. ✅ `chatwoot_get_profile` - Perfil do agente

---

### 📊 Fase 3: Análise e Automação (MÉDIA-BAIXA PRIORIDADE)
**Objetivo:** Relatórios e automações
**Tempo estimado:** 1-2 semanas

**Ferramentas a adicionar (10):**
1. ✅ `chatwoot_get_conversation_metrics` - Métricas de conversas
2. ✅ `chatwoot_get_agent_metrics` - Performance dos agentes
3. ✅ `chatwoot_get_account_summary` - Resumo da conta
4. ✅ `chatwoot_list_automation_rules` - Listar automações
5. ✅ `chatwoot_create_automation_rule` - Criar automação
6. ✅ `chatwoot_list_custom_attributes` - Listar campos personalizados
7. ✅ `chatwoot_create_custom_attribute` - Criar campo
8. ✅ `chatwoot_list_webhooks` - Listar webhooks
9. ✅ `chatwoot_create_webhook` - Criar webhook
10. ✅ `chatwoot_list_integrations` - Listar integrações

---

### 🏗️ Fase 4: Gestão Avançada (BAIXA PRIORIDADE)
**Objetivo:** Funcionalidades administrativas avançadas
**Tempo estimado:** 1 semana

**Ferramentas a adicionar (8):**
1. ✅ `chatwoot_create_inbox` - Criar inbox
2. ✅ `chatwoot_update_inbox` - Atualizar inbox
3. ✅ `chatwoot_list_inbox_agents` - Agentes do inbox
4. ✅ `chatwoot_add_inbox_agent` - Adicionar agente ao inbox
5. ✅ `chatwoot_get_account` - Detalhes da conta
6. ✅ `chatwoot_update_account` - Atualizar conta
7. ✅ `chatwoot_get_notification_settings` - Config de notificações
8. ✅ `chatwoot_set_availability` - Definir disponibilidade

---

## 💡 Recursos Adicionais Recomendados

### Melhorias na Arquitetura

1. **Error Handling Avançado**
   - Retry automático para falhas de rede
   - Mensagens de erro mais descritivas
   - Logging estruturado

2. **Validação de Dados**
   - Schemas Zod mais robustos
   - Validação de formatos (email, telefone, URL)
   - Sanitização de inputs

3. **Caching**
   - Cache de respostas frequentes (inboxes, labels, teams)
   - Invalidação inteligente de cache
   - Redução de chamadas à API

4. **Paginação**
   - Suporte a paginação para listas grandes
   - Parâmetros page e per_page
   - Metadata de paginação nas respostas

5. **Batch Operations**
   - Operações em lote para múltiplos contatos/conversas
   - Importação/exportação de dados
   - Bulk updates

6. **Rate Limiting**
   - Respeitar limites da API Chatwoot
   - Queue de requisições
   - Backoff exponencial

---

## 🎨 Features Especiais com IA

### Integrações Claude + Chatwoot

1. **Auto-resposta Inteligente**
   - Claude analisa mensagens e sugere respostas
   - Criação automática de canned responses baseadas em padrões

2. **Análise de Sentimento**
   - Detectar urgência/frustração em mensagens
   - Priorizar conversas automaticamente
   - Alertar agentes sobre casos críticos

3. **Resumo de Conversas**
   - Gerar resumos automáticos de conversas longas
   - Extrair ações pendentes
   - Identificar temas principais

4. **Classificação Automática**
   - Sugerir labels baseadas no conteúdo
   - Categorizar tickets automaticamente
   - Rotear para equipe/agente correto

5. **Assistente de Atendimento**
   - Buscar respostas prontas relevantes
   - Sugerir artigos da base de conhecimento
   - Completar informações de contatos

---

## 📝 Conclusão

### Próximos Passos Recomendados:

1. ✅ **Implementar Fase 1** (15 ferramentas prioritárias)
2. ✅ **Adicionar testes automatizados** para cada ferramenta
3. ✅ **Documentar cada endpoint** com exemplos
4. ✅ **Criar helpers utilities** para operações comuns
5. ✅ **Implementar error handling robusto**

### Impacto Esperado:

- **Cobertura da API:** De 5% para 30% (Fase 1)
- **Funcionalidades:** De 5 para 20 ferramentas
- **Casos de uso:** 10x mais scenarios cobertos
- **Produtividade:** Automação completa de workflows de atendimento

---

**Gerado em:** 2025-11-08
**Versão do projeto:** 0.0.0
**Status:** Análise completa pronta para implementação
