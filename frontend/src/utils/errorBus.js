// Lets the Axios interceptor (outside React) push error messages into the
// Snackbar context without prop-drilling or circular imports.
const listeners = new Set();

export function subscribeErrors(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emitError(message) {
  listeners.forEach((fn) => fn(message));
}
