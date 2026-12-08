import { createCity, listCities } from "@/community/service";
import { fail, ok, readActor, readJson } from "@/lib/api";

export async function GET() {
  try {
    return ok({ cities: await listCities() });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await readActor();
    const body = await readJson<{ name: string }>(request);
    return ok({ city: await createCity(actor, body.name) }, 201);
  } catch (error) {
    return fail(error);
  }
}
