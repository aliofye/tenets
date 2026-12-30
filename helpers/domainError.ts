/**
 * Why the app turns a request down, by gRPC's names for it: bad input, something that is not there, or a state that does
 * not allow it. It says nothing of HTTP, so a job or a command can throw one too.
 */
export type DomainErrorCode = 'invalid_argument' | 'not_found' | 'failed_precondition';

/**
 * A request the app turns down on purpose, with a message worded for the person. The HTTP layer picks the status for its
 * code (400, 404 and 409); any other error is a fault and answers 500.
 */
export class DomainError extends Error {
  readonly code: DomainErrorCode;

  constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'DomainError';
  }
}
