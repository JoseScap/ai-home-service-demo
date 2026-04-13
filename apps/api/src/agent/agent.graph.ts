import { Annotation, StateGraph } from '@langchain/langgraph';
import { AgentState } from './agent.types';
import { createRouterNode } from './nodes/router.node';
import { createSalesDecideNode } from './nodes/sales/sales-decide.node';
import { createSalesShowCatalogNode } from './nodes/sales/sales-show-catalog.node';
import { createSalesBuyNode } from './nodes/sales/sales-buy.node';
import { createSalesAskClarificationNode } from './nodes/sales/sales-ask-clarification.node';
import { createSalesHandoffNode } from './nodes/sales/sales-handoff.node';
import { createSalesMicroCloseNode } from './nodes/sales/sales-micro-close.node';
import { createSupportDecideNode } from './nodes/support/support-decide.node';
import { createSupportTrackingNode } from './nodes/support/support-tracking.node';
import { createSupportClaimNode } from './nodes/support/support-claim.node';
import { createHumanNode } from './nodes/human.node';
import { createUnknownNode } from './nodes/unknown.node';
import { createChatLeadStatusNode } from './nodes/chat-lead-status.node';
import { ProductService } from '../product/product.service';
import { SalesService } from '../sales/sales.service';
import { AgentLlm } from './agent.llm';
import { SupportService } from '../support/support.service';

// Este archivo define el grafo ejecutable.
// Empezamos con un grafo mínimo (un solo nodo) para que puedas construirlo desde cero.
//
// Siguiente paso sugerido:
// - agregá más campos al `AgentState` (agent.types.ts)
// - agregá nodos en /nodes
// - agregá edges condicionales (router -> intent)

const GraphState = Annotation.Root({
  sessionId: Annotation<string>(),
  userMessage: Annotation<string>(),
  history: Annotation<AgentState['history'] | undefined>(),
  finalResponse: Annotation<string>(),
  intent: Annotation<AgentState['intent']>(),
  needsHuman: Annotation<boolean>(),
  leadStatus: Annotation<AgentState['leadStatus']>(),
  supportStatus: Annotation<AgentState['supportStatus']>(),
  queueStatus: Annotation<AgentState['queueStatus']>(),
  chatMongoId: Annotation<string | undefined>(),
  orderNumber: Annotation<string | undefined>(),
  supportCaseNumber: Annotation<string | undefined>(),
  handoffReason: Annotation<string | undefined>(),
  entities: Annotation<AgentState['entities'] | undefined>(),
  supportAction: Annotation<AgentState['supportAction'] | undefined>(),
  salesAction: Annotation<AgentState['salesAction'] | undefined>(),
  selectedSku: Annotation<string | undefined>(),
  awaitingSalesConfirmation: Annotation<boolean | undefined>(),
});

export type GraphStateType = typeof GraphState.State;

export type AgentGraphDeps = {
  llm: AgentLlm;
  productService: ProductService;
  salesService: SalesService;
  supportService: SupportService;
};

export const createAgentGraph = (deps: AgentGraphDeps) => {

  const router = createRouterNode({
    llm: deps.llm,
  });

  const salesDecide = createSalesDecideNode({
    llm: deps.llm,
    productService: deps.productService,
  });

  const salesShowCatalog = createSalesShowCatalogNode({
    llm: deps.llm,
    productService: deps.productService,
  });

  const salesBuy = createSalesBuyNode({
    llm: deps.llm,
    productService: deps.productService,
  });

  const salesMicroClose = createSalesMicroCloseNode({
    llm: deps.llm,
    productService: deps.productService,
    salesService: deps.salesService,
  });

  const salesAskClarification = createSalesAskClarificationNode({
    llm: deps.llm,
    productService: deps.productService,
  });

  const salesHandoff = createSalesHandoffNode({
    llm: deps.llm,
  });

  const supportDecide = createSupportDecideNode({
    llm: deps.llm,
  });
  const supportTracking = createSupportTrackingNode({
    llm: deps.llm,
    salesService: deps.salesService,
  });
  const supportClaim = createSupportClaimNode({
    llm: deps.llm,
    salesService: deps.salesService,
    supportService: deps.supportService,
  });
  const human = createHumanNode({
    llm: deps.llm,
  });

  const unknown = createUnknownNode({
    llm: deps.llm,
  });
  const chatLeadStatus = createChatLeadStatusNode();

  const graph = new StateGraph(GraphState)
    .addNode('router', router)
    .addEdge('__start__', 'router')
    .addNode('sales_decide', salesDecide)
    .addNode('sales_show_catalog', salesShowCatalog)
    .addNode('sales_buy', salesBuy)
    .addNode('sales_micro_close', salesMicroClose)
    .addNode('sales_ask_clarification', salesAskClarification)
    .addNode('sales_handoff', salesHandoff)
    .addNode('support_decide', supportDecide)
    .addNode('support_tracking', supportTracking)
    .addNode('support_claim', supportClaim)
    .addNode('human', human)
    .addNode('unknown', unknown)
    .addNode('chat_lead_status', chatLeadStatus)

    .addConditionalEdges('router', (state: AgentState) => {
      return state.intent;
    }, {
      sales: 'sales_decide',
      support: 'support_decide',
      human: 'human',
      unknown: 'unknown',
    })

    .addConditionalEdges('sales_decide', (state: AgentState) => {
      return state.salesAction ?? 'ask_clarification';
    }, {
      show_catalog: 'sales_show_catalog',
      buy: 'sales_buy',
      micro_close: 'sales_micro_close',
      ask_clarification: 'sales_ask_clarification',
      handoff_human: 'sales_handoff',
    })
    .addConditionalEdges('sales_show_catalog', (state: AgentState) => {
      return 'lead_status';
    }, {
      lead_status: 'chat_lead_status',
    })
    .addConditionalEdges('sales_buy', (state: AgentState) => {
      return 'lead_status';
    }, {
      lead_status: 'chat_lead_status',
    })
    .addConditionalEdges('sales_micro_close', (state: AgentState) => {
      if (state.salesAction === 'handoff_human') return 'handoff';
      if (state.salesAction === 'buy') return 'buy';
      return 'lead_status';
    }, {
      handoff: 'sales_handoff',
      buy: 'sales_buy',
      lead_status: 'chat_lead_status',
    })
    .addConditionalEdges('sales_ask_clarification', (state: AgentState) => {
      return 'lead_status';
    }, {
      lead_status: 'chat_lead_status',
    })
    .addEdge('sales_handoff', 'chat_lead_status')
    .addConditionalEdges('support_decide', (state: AgentState) => {
      return state.supportAction ?? 'question';
    }, {
      tracking: 'support_tracking',
      claim: 'support_claim',
      question: 'support_tracking',
    })
    .addConditionalEdges('support_tracking', (state: AgentState) => {
      return 'lead_status';
    }, {
      lead_status: 'chat_lead_status',
    })
    .addEdge('support_claim', 'chat_lead_status')
    .addConditionalEdges('unknown', (state: AgentState) => {
      return state.needsHuman ? 'human' : 'lead_status';
    }, {
      human: 'human',
      lead_status: 'chat_lead_status',
    })
    .addEdge('human', 'chat_lead_status')
    .addEdge('chat_lead_status', '__end__');

  return graph.compile();
};
