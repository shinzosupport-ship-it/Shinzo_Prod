export function getRequestOrigin(req: Request): string {
  const url = new URL(req.url);

  const rawForwardedHost = req.headers.get("x-forwarded-host");
  const rawHost = req.headers.get("host");
  const host = (rawForwardedHost ?? rawHost ?? "")
    .split(",")[0]
    ?.trim();

  const rawForwardedProto = req.headers.get("x-forwarded-proto");
  const protoHeader = rawForwardedProto?.split(",")[0]?.trim();

  if (host && !host.startsWith("0.0.0.0")) {
    const isLocal =
      host.startsWith("localhost") ||
      host.startsWith("127.0.0.1") ||
      host.startsWith("[::1]");
    const proto = protoHeader || (isLocal ? url.protocol.replace(":", "") : "https");
    return `${proto}://${host}`;
  }

  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }

  return url.origin;
}
