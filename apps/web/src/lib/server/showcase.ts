export function isPublicShowcase() {
  const { VERCEL, VERCEL_ENV, APPROVEFLOW_PUBLIC_SHOWCASE } = process.env;
  if (VERCEL_ENV === "preview") return false;
  return VERCEL_ENV === "production" || VERCEL === "1" || APPROVEFLOW_PUBLIC_SHOWCASE === "1";
}
