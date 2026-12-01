import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function waLink(phone: string, text?: string) {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Image hosts we know serve real photos; anything else falls back to the gradient placeholder. */
export function safeImage(url: string | null | undefined) {
  if (!url) return null;
  if (url.includes("placehold.co")) return null;
  return url;
}
