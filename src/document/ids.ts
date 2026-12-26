export function createNodeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}
