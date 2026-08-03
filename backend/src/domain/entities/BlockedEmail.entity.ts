export interface BlockedEmailProps {
  id?: string;
  /** Always stored normalized (trimmed + lowercased) so lookups are exact. */
  email: string;
  reason?: string;
  /** Admin who created the block. */
  blockedBy: string;
  createdAt: Date;
}

/** Normalizes an address to the canonical form used for storage and lookup.
 * Registration checks compare against this, so both sides must agree. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export class BlockedEmail {
  private props: BlockedEmailProps;

  private constructor(props: BlockedEmailProps) {
    this.props = props;
  }

  static create(props: Omit<BlockedEmailProps, 'id' | 'createdAt'>): BlockedEmail {
    return new BlockedEmail({
      ...props,
      email: normalizeEmail(props.email),
      createdAt: new Date(),
    });
  }

  static fromPersistence(props: BlockedEmailProps): BlockedEmail {
    return new BlockedEmail(props);
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  get reason(): string | undefined {
    return this.props.reason;
  }

  get blockedBy(): string {
    return this.props.blockedBy;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }
}
