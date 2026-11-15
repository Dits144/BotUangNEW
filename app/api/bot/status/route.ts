import { BOT_API_URL } from "@/app/lib/constants";
import { getServerBotApiUrls, getServerBotToken } from "@/app/lib/bot-server-config";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const groupId = url.searchParams.get("group_id") ?? "";
  const queryApiUrl = url.searchParams.get("api_url") ?? "";
  const baseUrls = getServerBotApiUrls(queryApiUrl || BOT_API_URL);
  const authToken = getServerBotToken();

  if (!baseUrls.length || !authToken) {
    return Response.json(
      {
        ok: false,
        status: "configuration_error",
        message: "Status Bot Tidak Tersedia",
      },
      { status: 200 },
    );
  }

  try {
    const path = "/api/status";

    for (const baseUrl of baseUrls) {
        try {
          const response = await fetch(
            `${baseUrl}${path}?group_id=${encodeURIComponent(groupId)}`,
            {
              cache: "no-store",
              signal: AbortSignal.timeout(5000),
              headers: {
                Authorization: `Bearer ${authToken}`,
                "X-Group-Id": groupId,
              },
            },
          );
          const data = await response.json().catch(() => ({}));
          const endpointMissing =
            response.status === 404 ||
            String((data as { error?: string }).error ?? "")
              .toLowerCase()
              .includes("not found");

          if (endpointMissing) continue;
          if (!response.ok) {
            return Response.json(
              { ok: false, status: "api_error", message: "Status Bot Tidak Tersedia" },
              { status: 200 },
            );
          }
          // Only the authenticated status endpoint can attest WhatsApp connectivity.
          if (!["connected", "disconnected"].includes((data as { status?: string }).status ?? "")) {
            continue;
          }
          const connected = (data as { status: string }).status === "connected";
          return Response.json(
            {
              ...data,
              ok: connected,
              status: connected ? "connected" : "disconnected",
              message: connected ? "Bot Terhubung" : "Bot Tidak Terhubung",
              source: path,
              apiUrl: baseUrl,
            },
            { status: 200 },
          );
        } catch {
          continue;
        }
    }

    return Response.json(
      {
        ok: false,
        status: "api_unreachable",
        message: "Server Bot Tidak Dapat Dijangkau",
      },
      { status: 200 },
    );
  } catch {
    return Response.json(
      {
        ok: false,
        status: "configuration_error",
        message: "Status Bot Tidak Tersedia",
      },
      { status: 200 },
    );
  }
}
