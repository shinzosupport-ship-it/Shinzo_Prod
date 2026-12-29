import { apiError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth/session";
import { getAdminCustomerFullProfile } from "@/services/admin.service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(["admin"]);
    const { id } = await context.params;
    const data = await getAdminCustomerFullProfile(id);
    if (!data) {
      return apiError(new Error("Customer not found"), 404);
    }
    return apiSuccess(data);
  } catch (err) {
    return apiError(err, 500);
  }
}
