export class EmailDeliveryError extends Error {
  constructor(
    kind: string,
    readonly responseCode?: number,
    readonly transportCode?: string,
  ) {
    super(
      `SMTP ${kind} delivery failed${responseCode ? ` (${responseCode})` : ''}${transportCode ? ` (${transportCode})` : ''}.`,
    );
    this.name = 'EmailDeliveryError';
  }
}
