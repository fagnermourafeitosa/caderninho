// The board symbol library (spec 018). Data only: the popover, search, build and insertion all read this list.
// To add a symbol, add one entry: `brand` names a simple-icons slug, `glyph` names an entry of glyphs.js.
const CATEGORIES = [
  { id: 'clients', label: 'Pessoas e clientes' },
  { id: 'services', label: 'Serviços' },
  { id: 'data', label: 'Dados' },
  { id: 'messaging', label: 'Mensageria' },
  { id: 'identity', label: 'Identidade' },
  { id: 'ai', label: 'IA' },
  { id: 'languages', label: 'Linguagens' },
  { id: 'infra', label: 'Infraestrutura' },
];

const SYMBOLS = [
  { id: 'user', label: 'Usuário', category: 'clients', glyph: 'user', keywords: ['pessoa', 'ator', 'person', 'actor'] },
  { id: 'browser', label: 'Navegador', category: 'clients', glyph: 'browser', keywords: ['web', 'frontend', 'site'] },
  { id: 'mobile', label: 'Celular', category: 'clients', glyph: 'mobile', keywords: ['app', 'ios', 'android', 'telefone'] },

  { id: 'component', label: 'Componente', category: 'services', glyph: 'component', keywords: ['módulo', 'module', 'uml'] },
  { id: 'service', label: 'Serviço', category: 'services', glyph: 'service', keywords: ['servidor', 'server', 'api', 'backend', 'microsserviço'] },
  { id: 'api-gateway', label: 'API gateway', category: 'services', glyph: 'gateway', keywords: ['gateway', 'proxy', 'borda', 'edge'] },
  { id: 'load-balancer', label: 'Balanceador', category: 'services', glyph: 'balancer', keywords: ['load balancer', 'lb', 'balanceamento'] },
  { id: 'grpc', label: 'gRPC', category: 'services', glyph: 'rpc', keywords: ['rpc', 'protobuf'] },
  { id: 'scheduler', label: 'Agendador', category: 'services', glyph: 'scheduler', keywords: ['cron', 'job', 'scheduler', 'agenda'] },

  { id: 'database', label: 'Banco de dados', category: 'data', glyph: 'database', keywords: ['db', 'sql', 'database', 'tabela'] },
  { id: 'cache', label: 'Cache', category: 'data', glyph: 'cache', keywords: ['memória', 'memory'] },
  { id: 'object-storage', label: 'Armazenamento de objetos', category: 'data', glyph: 'bucket', keywords: ['s3', 'bucket', 'blob', 'arquivos', 'storage'] },
  { id: 'redis', label: 'Redis', category: 'data', brand: 'redis', keywords: ['cache'] },
  { id: 'postgresql', label: 'PostgreSQL', category: 'data', brand: 'postgresql', keywords: ['postgres', 'sql', 'db'] },
  { id: 'mongodb', label: 'MongoDB', category: 'data', brand: 'mongodb', keywords: ['mongo', 'nosql', 'db'] },

  { id: 'queue', label: 'Fila', category: 'messaging', glyph: 'queue', keywords: ['queue', 'fifo', 'mensagem'] },
  { id: 'topic', label: 'Tópico', category: 'messaging', glyph: 'topic', keywords: ['topic', 'pub/sub', 'pubsub', 'evento', 'event'] },
  { id: 'kafka', label: 'Kafka', category: 'messaging', brand: 'apachekafka', keywords: ['apache', 'stream', 'evento'] },

  { id: 'idp', label: 'Provedor de identidade', category: 'identity', glyph: 'idp', keywords: ['idp', 'auth', 'login', 'sso', 'oauth', 'oidc'] },
  { id: 'keycloak', label: 'Keycloak', category: 'identity', brand: 'keycloak', keywords: ['idp', 'auth', 'sso'] },

  { id: 'agent', label: 'Agente', category: 'ai', glyph: 'agent', keywords: ['agent', 'bot', 'robô', 'ia', 'ai'] },
  { id: 'openai', label: 'OpenAI', category: 'ai', glyph: 'llm', keywords: ['chatgpt', 'gpt', 'llm', 'modelo'] },
  { id: 'anthropic', label: 'Anthropic', category: 'ai', brand: 'anthropic', keywords: ['llm', 'modelo'] },
  { id: 'claude', label: 'Claude', category: 'ai', brand: 'claude', keywords: ['anthropic', 'llm', 'modelo'] },
  { id: 'gemini', label: 'Gemini', category: 'ai', brand: 'googlegemini', keywords: ['google', 'llm', 'modelo'] },
  { id: 'mcp', label: 'MCP', category: 'ai', brand: 'modelcontextprotocol', keywords: ['model context protocol', 'ferramenta', 'tool'] },

  { id: 'go', label: 'Go', category: 'languages', brand: 'go', keywords: ['golang'] },
  { id: 'python', label: 'Python', category: 'languages', brand: 'python', keywords: ['py'] },
  { id: 'typescript', label: 'TypeScript', category: 'languages', brand: 'typescript', keywords: ['ts', 'javascript'] },
  { id: 'java', label: 'Java', category: 'languages', brand: 'openjdk', keywords: ['jvm', 'openjdk'] },
  { id: 'rust', label: 'Rust', category: 'languages', brand: 'rust', keywords: ['rs'] },
  { id: 'nodejs', label: 'Node.js', category: 'languages', brand: 'nodedotjs', keywords: ['node', 'javascript', 'js'] },
  { id: 'react', label: 'React', category: 'languages', brand: 'react', keywords: ['frontend', 'jsx'] },

  { id: 'cloud', label: 'Nuvem', category: 'infra', glyph: 'cloud', keywords: ['cloud', 'internet'] },
  { id: 'aws', label: 'AWS', category: 'infra', glyph: 'cloud', keywords: ['amazon', 'cloud', 'nuvem'] },
  { id: 'google-cloud', label: 'Google Cloud', category: 'infra', brand: 'googlecloud', keywords: ['gcp', 'cloud', 'nuvem'] },
  { id: 'docker', label: 'Docker', category: 'infra', brand: 'docker', keywords: ['container', 'contêiner'] },
  { id: 'kubernetes', label: 'Kubernetes', category: 'infra', brand: 'kubernetes', keywords: ['k8s', 'cluster', 'container'] },
];

module.exports = { CATEGORIES, SYMBOLS };
