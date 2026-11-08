/** Base class for business-rule violations; `code` is stable and safe to map to UI messages. */
export class DomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
