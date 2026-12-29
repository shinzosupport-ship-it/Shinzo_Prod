import { apiError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth/session";
import { staffUpdateSchema } from "@/lib/validation";
import {
  getAdminStaffFullProfile,
  updateStaffDetails,
} from "@/services/admin.service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(["admin"]);
    const { id } = await context.params;
    const data = await getAdminStaffFullProfile(id);
    if (!data) {
      return apiError(new Error("Staff member not found"), 404);
    }
    return apiSuccess(data);
  } catch (err) {
    return apiError(err, 500);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireRole(["admin"]);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = staffUpdateSchema.parse(body);
    const staff = await updateStaffDetails(admin.id, id, parsed);
    return apiSuccess({ staff });
  } catch (err) {
    return apiError(err, 400);
  }
}
