import { AgentState } from "../agent.types";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { AgentLlm } from "../agent.llm";
import { SYSTEM_PROMPT } from "../prompts/system.prompt";

export type UnknownNodeDeps = {
  llm: AgentLlm;
};

export const createUnknownNode = (deps: UnknownNodeDeps) => {
  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const hasAssistantHistory = Boolean(
      (state.history ?? []).some((m) => m.role === "assistant" && String(m.content ?? "").trim()),
    );

    const llmResult = await deps.llm.invoke([
      new SystemMessage(
        [
          SYSTEM_PROMPT,
          "Tu tarea aca es destrabar el motivo del mensaje con naturalidad.",
          hasAssistantHistory
            ? "No hace falta que te vuelvas a presentar."
            : 'Primera linea obligatoria: "Hola, somos AI Phones Demo" (una sola vez).',
          'No preguntes "ventas o soporte" de forma directa ni como menu.',
          "Hace UNA sola pregunta corta y abierta para entender que necesita.",
          "Si sirve, menciona soporte por compra previa como opcion secundaria (sin sonar a formulario).",
          "Responde en espanol rioplatense, calido y breve.",
        ].join("\n"),
      ),
      new HumanMessage(`Mensaje del usuario: ${state.userMessage ?? ""}`),
    ]);

    const content =
      typeof llmResult?.content === "string" ? llmResult.content : String(llmResult?.content ?? "").trim();

    return {
      finalResponse: content,
    };
  };
};
