const ZOHO_ACCOUNTS_BASE_URL = process.env.ZOHO_ACCOUNTS_BASE_URL ?? "https://accounts.zoho.com";
const ZOHO_API_BASE_URL = process.env.ZOHO_API_BASE_URL ?? "https://www.zohoapis.com";

export interface ZohoInventoryItem {
  item_id: string;
  name: string;
  sku: string;
  stock_on_hand?: number;
}

let cachedToken: { accessToken: string; expiresAt: number } | null = null;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `${name} is not configured. Set it in your environment before syncing to Zoho.`,
    );
  }
  return value;
}

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.accessToken;
  }

  const clientId = requireEnv("ZOHO_CLIENT_ID");
  const clientSecret = requireEnv("ZOHO_CLIENT_SECRET");
  const refreshToken = requireEnv("ZOHO_REFRESH_TOKEN");

  const params = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "refresh_token",
  });

  const res = await fetch(`${ZOHO_ACCOUNTS_BASE_URL}/oauth/v2/token?${params.toString()}`, {
    method: "POST",
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Zoho auth token refresh failed (${res.status}): ${body}`);
  }

  const data = (await res.json()) as { access_token?: string; expires_in?: number; error?: string };
  if (!data.access_token) {
    throw new Error(`Zoho auth token refresh failed: ${data.error ?? "unknown error"}`);
  }

  cachedToken = {
    accessToken: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
  return cachedToken.accessToken;
}

async function zohoFetch(path: string, init?: RequestInit) {
  const organizationId = requireEnv("ZOHO_ORGANIZATION_ID");
  const token = await getAccessToken();
  const separator = path.includes("?") ? "&" : "?";
  const url = `${ZOHO_API_BASE_URL}${path}${separator}organization_id=${organizationId}`;

  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Zoho-oauthtoken ${token}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message =
      typeof body === "object" && body && "message" in body
        ? String((body as { message: unknown }).message)
        : `Zoho API request failed (${res.status})`;
    throw new Error(message);
  }

  return body;
}

export async function searchZohoItems(query: string): Promise<ZohoInventoryItem[]> {
  const data = (await zohoFetch(
    `/inventory/v1/items?search_text=${encodeURIComponent(query)}`,
  )) as { items?: ZohoInventoryItem[] };
  return data.items ?? [];
}

export async function getZohoItem(zohoItemId: string): Promise<ZohoInventoryItem> {
  const data = (await zohoFetch(`/inventory/v1/items/${zohoItemId}`)) as {
    item: ZohoInventoryItem;
  };
  return data.item;
}

export async function createInventoryAdjustment(
  zohoItemId: string,
  quantityAdjusted: number,
  description: string,
) {
  return zohoFetch("/inventory/v1/inventoryadjustments", {
    method: "POST",
    body: JSON.stringify({
      date: new Date().toISOString().slice(0, 10),
      reason: "InvTrack sync",
      description,
      adjustment_type: "quantity",
      line_items: [
        {
          item_id: zohoItemId,
          quantity_adjusted: quantityAdjusted,
        },
      ],
    }),
  });
}
