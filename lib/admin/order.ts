export function reorderSteps<T extends { id: string }>(steps: readonly T[], source: string, target: string) {
  const from = steps.findIndex((step) => step.id === source);
  const to = steps.findIndex((step) => step.id === target);
  if (from < 0 || to < 0 || from === to) return steps;
  const result = [...steps];
  const [item] = result.splice(from, 1);
  result.splice(to, 0, item);
  return result;
}
