/** Names OpenTelemetry has replaced, with what each became. */
const REPLACED: Record<string, string> = {
  'http.method': 'http.request.method',
  'http.status_code': 'http.response.status_code',
  'http.url': 'url.full',
  'http.target': 'url.path and url.query',
  'http.scheme': 'url.scheme',
  'http.user_agent': 'user_agent.original',
  'http.client_ip': 'client.address',
  'net.peer.name': 'server.address',
  'net.peer.port': 'server.port',
  'db.system': 'db.system.name',
  'db.statement': 'db.query.text',
  'db.operation': 'db.operation.name',
};

/** A replaced name as a text of its own. */
export const REPLACED_NAME = new RegExp(
  `(['"\`])(?:${Object.keys(REPLACED)
    .map((name) => name.replaceAll('.', '\\.'))
    .join('|')})\\1`,
);
