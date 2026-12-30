import { apiError, apiSuccess } from "@/lib/api-response";
import { requireSessionUser } from "@/lib/auth/session";
import { scheduledSlotsUpdateSchema } from "@/lib/validation";
import { updateServiceBookingSlots } from "@/services/booking.service";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSessionUser();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = scheduledSlotsUpdateSchema.parse(body);
    const booking = await updateServiceBookingSlots(
      user.id,
      id,
      parsed.scheduledSlots
    );
    return apiSuccess({ booking });
  } catch (err) {
    return apiError(err, 400);
  }
}
