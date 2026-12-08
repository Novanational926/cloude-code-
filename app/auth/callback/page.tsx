import { redirect } from "next/navigation";
export default function AuthCallbackPage(){redirect("/admin/login?auth_error=1")}
