// The AG-UI adapter: a conversation with an agent that speaks the AG-UI protocol, drawn with Drawing Book's parts. A
// separate entry, so only apps that use it load it. It needs nothing from @ag-ui/* at run time: pass it an agent from
// @ag-ui/client (HttpAgent or any AbstractAgent).
export { AgentChat, ToolCallStep, ToolCallView, type AgentChatProps } from './ag-ui/AgentChat'
export { defaultActivities, planActivity, searchActivity, type ActivityRenderer } from './ag-ui/activities'
export {
  askForm,
  askOptions,
  catalogTools,
  confirmAction,
  defaultCatalog,
  defineTool,
  showActions,
  showBars,
  showChecklist,
  showComparison,
  showEmpty,
  showFields,
  showGoals,
  showLinks,
  showList,
  showNotice,
  showPeople,
  showProgress,
  showStats,
  showTable,
  showTags,
  showTimeline,
  showTrend,
  suggestReplies,
  type CatalogEntry,
  type ToolRenderContext,
} from './ag-ui/catalog'
export { applyPatch, parsePartialJson, type PatchOperation } from './ag-ui/json'
export { agentReducer, contentText, emptyView, itemsFromMessages, type AgentEvent, type AgentItem, type AgentMessage, type AgentStep, type AgentView, type LocalAction, type ToolCallStatus } from './ag-ui/reducer'
export { checkSchema, type JsonSchema } from './ag-ui/schema'
export { useAgent, type AgentLike, type UseAgent, type UseAgentOptions } from './ag-ui/useAgent'
