/**
 * A request the app turns down on purpose, with a reason worded for the person: bad input (400), something that is
 * not there (404), or a state that does not allow it (409). The HTTP layer answers with its status; any other error
 * is a fault and answers 500.
 */
export class Refusal extends Error {
  readonly status: 400 | 404 | 409;

  constructor(message: string, status: 400 | 404 | 409 = 400) {
    super(message);
    this.status = status;
    this.name = 'Refusal';
  }
}
