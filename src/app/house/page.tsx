import { redirect } from "next/navigation";

/** The member's app moved to /dashboard; old links still arrive. */
export default function HousePage() {
  redirect("/dashboard");
}
