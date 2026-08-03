export interface BlockEmailDTO {
  email: string;
  reason?: string;
  /** When the address belongs to an existing account, also deactivate it so
   * the block takes effect immediately rather than only at next signup. */
  deactivateExistingUser?: boolean;
}

export interface BlockedEmailResponseDTO {
  id: string;
  email: string;
  reason?: string;
  blockedBy: string;
  createdAt: Date;
}

export interface BlockedEmailListResponseDTO {
  blocked: BlockedEmailResponseDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
