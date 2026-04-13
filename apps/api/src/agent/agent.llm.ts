export type AgentLlm = {
  invoke: (input: any) => Promise<any>;
  withStructuredOutput: (schema: any) => {
    invoke: (input: any) => Promise<any>;
  };
};
