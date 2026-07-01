export type SyncOperation = "CREATE" | "UPDATE" | "DELETE";

export type SyncStatus = "pending" | "processing" | "synced" | "error";

export interface SyncQueueItem {
  id?: number;
  idempotency_key: string;
  source_table: string;
  operation: SyncOperation;
  record_uuid: string;
  payload: string;
  status: SyncStatus;
  attempts: number;
  last_error: string | null;
  created_at: string;
}

export interface SyncPushOperation {
  source_table: string;
  operation: SyncOperation;
  record_uuid: string;
  payload: Record<string, unknown>;
  client_version?: string;
}

export interface SyncPushResponse {
  accepted: number;
  rejected: number;
  conflicts: number;
  results: {
    record_uuid: string;
    source_table?: string;
    operation?: string;
    status: string;
    server_version?: number;
    queue_id?: number;
    message?: string;
    error?: string;
  }[];
}

export interface SyncPullResponse {
  count: number;
  results: {
    uuid: string;
    source_table: string;
    operation: string;
    record_uuid: string;
    payload: Record<string, unknown>;
    status: string;
    processed_at: string;
  }[];
}
