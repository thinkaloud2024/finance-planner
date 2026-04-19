import { NextResponse } from "next/server";
import { defaults } from "../../../../lib/defaults";

export async function GET() {
  return NextResponse.json(defaults);
}
