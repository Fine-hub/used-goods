import { getPrisma } from "@/lib/prisma";

export async function writeAudit(input: {
  actorId?: string | null;
  action: string;
  targetType: string;
  targetId: string;
}): Promise<void> {
  await getPrisma().auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
    },
  });
}
