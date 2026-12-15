import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const orderSchema = z
	.object({
		symbol: z.string().regex(/^[A-Z0-9._-]{3,16}$/),
		side: z.enum(["Buy", "Sell"]),
		volume: z.number().min(0.01).max(100).multipleOf(0.01),
		requestId: z.string().uuid(),
	})
	.strict();

async function authorizeLiveUser() {
	const allowedUserIds = process.env.MT5_ALLOWED_USER_IDS?.split(",").map((id) => id.trim()).filter(Boolean) ?? [];
	if (!allowedUserIds.length || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY) {
		return false;
	}
	const supabase = await createClient();
	const { data, error } = await supabase.auth.getClaims();
	return !error && typeof data?.claims?.sub === "string" && allowedUserIds.includes(data.claims.sub);
}

function bridgeConfiguration() {
	const baseUrl = process.env.MT5_BRIDGE_URL;
	const token = process.env.MT5_BRIDGE_TOKEN;

	if (!baseUrl || !token) {
		return null;
	}

	const url = new URL(baseUrl);
	if (
		!["http:", "https:"].includes(url.protocol)
		|| url.username
		|| url.password
		|| (process.env.NODE_ENV === "production" && url.protocol !== "https:")
	) {
		throw new Error("MT5 bridge URL must use HTTPS in production and cannot include credentials.");
	}

	return { baseUrl: url.href.endsWith("/") ? url.href : `${url.href}/`, token };
}

async function bridgeRequest(path: string, init?: RequestInit) {
	let config: ReturnType<typeof bridgeConfiguration>;
	try {
		config = bridgeConfiguration();
	} catch (error) {
		console.error("Invalid MT5 bridge configuration.", error);
		return Response.json({ error: "The MT5 bridge configuration is invalid." }, { status: 503 });
	}
	if (!config) {
		return Response.json(
			{ error: "Live trading is not configured. Add the MT5 bridge settings on the server." },
			{ status: 503 },
		);
	}

	try {
		const response = await fetch(new URL(path, config.baseUrl), {
			...init,
			cache: "no-store",
			redirect: "error",
			signal: AbortSignal.timeout(10_000),
			headers: {
				Authorization: `Bearer ${config.token}`,
				Accept: "application/json",
				...(init?.body ? { "Content-Type": "application/json" } : {}),
				...init?.headers,
			},
		});

		if (!response.ok) {
			console.error(`MT5 bridge returned HTTP ${response.status} for ${path}.`);
			return Response.json({ error: "The MT5 bridge could not complete the request." }, { status: 502 });
		}

		if (response.status === 204) {
			return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
		}

		const responseBody = await response.text();
		return Response.json(responseBody ? JSON.parse(responseBody) : { ok: true }, {
			headers: { "Cache-Control": "no-store" },
		});
	} catch (error) {
		console.error("MT5 bridge request failed.", error);
		return Response.json({ error: "Unable to reach the MT5 bridge." }, { status: 502 });
	}
}

export async function GET(request: Request) {
	if (!(await authorizeLiveUser())) {
		return Response.json({ error: "Live trading is restricted to authenticated users on the MT5 allowlist." }, { status: 403 });
	}

	const url = new URL(request.url);
	const resource = url.searchParams.get("resource");
	if (resource === "account" || resource === "positions") {
		return bridgeRequest(resource);
	}

	if (resource === "quote") {
		const symbol = url.searchParams.get("symbol");
		if (!symbol || !/^[A-Z0-9._-]{3,16}$/.test(symbol)) {
			return Response.json({ error: "A valid MT5 symbol is required." }, { status: 400 });
		}
		return bridgeRequest(`quote?symbol=${encodeURIComponent(symbol)}`);
	}

	return Response.json({ error: "Unknown MT5 resource." }, { status: 400 });
}

export async function POST(request: Request) {
	if (!(await authorizeLiveUser())) {
		return Response.json({ error: "Live trading is restricted to authenticated users on the MT5 allowlist." }, { status: 403 });
	}

	if (request.headers.get("origin") !== new URL(request.url).origin) {
		return Response.json({ error: "Live orders must be submitted from this application." }, { status: 403 });
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
	}

	const parsed = orderSchema.safeParse(body);
	if (!parsed.success) {
		return Response.json({ error: "Provide a valid symbol, side, and volume (up to 100 lots)." }, { status: 400 });
	}

	return bridgeRequest("orders", {
		method: "POST",
		body: JSON.stringify({
			symbol: parsed.data.symbol,
			side: parsed.data.side,
			volume: parsed.data.volume,
		}),
		headers: { "Idempotency-Key": parsed.data.requestId },
	});
}

export async function DELETE(request: Request) {
	if (!(await authorizeLiveUser())) {
		return Response.json({ error: "Live trading is restricted to authenticated users on the MT5 allowlist." }, { status: 403 });
	}

	if (request.headers.get("origin") !== new URL(request.url).origin) {
		return Response.json({ error: "Live orders must be submitted from this application." }, { status: 403 });
	}

	const ticket = new URL(request.url).searchParams.get("ticket");
	if (!ticket || !/^\d{1,20}$/.test(ticket)) {
		return Response.json({ error: "A valid MT5 position ticket is required." }, { status: 400 });
	}

	return bridgeRequest(`positions/${ticket}`, {
		method: "DELETE",
		headers: { "Idempotency-Key": randomUUID() },
	});
}
