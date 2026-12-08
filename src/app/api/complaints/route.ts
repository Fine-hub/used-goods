import { createComplaint, listComplaints } from "@/community/complaints";
import { fail, ok, readActor, readJson } from "@/lib/api";

export async function GET() {
  try {
    return ok({ complaints: await listComplaints(await readActor()) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await readJson<{ communityId: string; body: string; listingId?: string; orderId?: string }>(request);
    return ok({ complaint: await createComplaint(await readActor(), body) }, 201);
  } catch (error) {
    return fail(error);
  }
}
