import { connection } from "next/server";
import { answer } from "@/lib/api";
import { getCrm } from "@/lib/crm";
import { oneOf, parse } from "@/lib/crm/schema";
import { installMethods } from "@/lib/crm/types";

export async function GET(request: Request) {
  await connection();
  const method = new URL(request.url).searchParams.get("method");
  return answer(async () => ({ slots: await getCrm().getInstallationSlots(parse(oneOf(installMethods), method)) }));
}
