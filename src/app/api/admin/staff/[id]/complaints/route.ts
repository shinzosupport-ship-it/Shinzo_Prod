import { apiError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth/session";
import {
  staffComplaintCreateSchema,
  staffComplaintUpdateSchema,
} from "@/lib/validation";
import {
  createStaffComplaint,
  updateStaffComplaint,
} from "@/services/admin.service";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireRole(["admin"]);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = staffComplaintCreateSchema.parse({ ...body, staffId: id });
    const complaint = await createStaffComplaint(admin.id, parsed);
    return apiSuccess({ complaint }, 201);
  } catch (err) {
    return apiError(err, 400);
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireRole(["admin"]);
    const body = await req.json();
    const parsed = staffComplaintUpdateSchema.parse(body);
    await updateStaffComplaint(admin.id, parsed);
    return apiSuccess({ updated: true });
  } catch (err) {
    return apiError(err, 400);
  }
}
