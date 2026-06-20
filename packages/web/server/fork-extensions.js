/**
 * Fork extension hook — keeps upstream merge surface minimal.
 * @param {import('express').Express} app
 * @param {Record<string, unknown>} routeDependencies
 */
export const registerForkExtensions = async (app, routeDependencies) => {
  const { registerAgentBackendRoutes } = await import('./lib/agent-providers/routes.js');
  registerAgentBackendRoutes(app, routeDependencies);
};
