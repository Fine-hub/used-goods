export class AppError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
  ) {
    super(message);
  }
}

export function jsonError(error: unknown): { body: object; status: number } {
  if (error instanceof AppError) {
    return { body: { error: error.message, code: error.code }, status: error.status };
  }
  console.error(error);
  return { body: { error: "服务器错误", code: "internal" }, status: 500 };
}
