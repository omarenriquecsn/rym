export interface PersistedErrorLogInput {
  message: string;
  stack: string | null;
  path: string | undefined;
  method: string | undefined;
  statusCode: number;
  userId: string | null;
}
