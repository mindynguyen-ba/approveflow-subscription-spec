// The preview has no authenticated support provider. Fail closed and leave
// the request body unread until an authorized service is available.
export function POST() {
  return Response.json(
    { error: "AP Support is currently unavailable. Please try again later." },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}
