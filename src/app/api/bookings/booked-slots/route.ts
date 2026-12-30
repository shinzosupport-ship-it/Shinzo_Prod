import { apiError, apiSuccess } from "@/lib/api-response";
import { getBookedSlots } from "@/services/booking.service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const excludeRequestId = searchParams.get("excludeRequestId") || undefined;
    const bookedSlots = await getBookedSlots(excludeRequestId);
    return apiSuccess({ bookedSlots });
  } catch (err) {
    return apiError(err, 500);
  }
}
