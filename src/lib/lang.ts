// The visitor's language, kept in a cookie by the switcher. Server-only.
import { cookies } from "next/headers";
import { asLang, LANG_COOKIE, type Lang } from "./types";

export async function getLang(): Promise<Lang> {
  return asLang((await cookies()).get(LANG_COOKIE)?.value);
}
