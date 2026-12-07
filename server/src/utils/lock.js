const queues = new Map();

/**
 * Serializes async work per key (e.g. one listing) inside this Node process.
 * This guards against double-accept races on standalone MongoDB, which does
 * not support multi-document transactions.
 */
export function withLock(key, task) {
  const previous = queues.get(key) || Promise.resolve();
  const run = previous.then(task, task);
  const settled = run.catch(() => {});
  queues.set(key, settled);
  settled.finally(() => {
    if (queues.get(key) === settled) queues.delete(key);
  });
  return run;
}
