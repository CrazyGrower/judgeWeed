// Erreur de saisie côté client : 4xx avec un code lisible par le front.
export class HttpError extends Error {
  constructor(status, code, extra = {}) { super(code); this.status = status; this.code = code; this.extra = extra; }
}
