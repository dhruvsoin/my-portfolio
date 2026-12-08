import { NextResponse } from "next/server";

const TO_EMAIL = process.env.CONTACT_TO_EMAIL ?? "info.dhruvsoin@gmail.com";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Simple in-memory rate limit (per server instance): 5 requests / 10 min / IP
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
    const now = Date.now();
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60 * 1000);
    recent.push(now);
    hits.set(ip, recent);
    return recent.length > 5;
}

function escapeHtml(s: string) {
    return s
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export async function POST(req: Request) {
    try {
        const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
        if (rateLimited(ip)) {
            return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
        }

        const body = await req.json();

        // Honeypot: bots fill hidden fields. Pretend success.
        if (typeof body.website === "string" && body.website.length > 0) {
            return NextResponse.json({ success: true });
        }

        const name = String(body.name ?? "").trim();
        const email = String(body.email ?? "").trim();
        const message = String(body.message ?? "").trim();

        if (!name || !email || !message) {
            return NextResponse.json({ error: "Missing fields" }, { status: 400 });
        }
        if (!EMAIL_RE.test(email) || email.length > 200) {
            return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
        }
        if (name.length > 100 || message.length > 5000) {
            return NextResponse.json({ error: "Message or name too long" }, { status: 400 });
        }

        const apiKey = process.env.RESEND_API_KEY;
        if (!apiKey) {
            console.error("[Contact] RESEND_API_KEY is not set — message not delivered");
            return NextResponse.json(
                { error: "Contact form is temporarily unavailable. Please email me directly." },
                { status: 503 }
            );
        }

        const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                from: "Portfolio Contact <onboarding@resend.dev>",
                to: [TO_EMAIL],
                subject: `New message from ${name.replace(/[\r\n]/g, " ")} — Portfolio`,
                html: `
                    <div style="font-family: monospace; max-width: 600px;">
                        <h2>New Contact Form Submission</h2>
                        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
                        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
                        <hr/>
                        <p><strong>Message:</strong></p>
                        <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
                    </div>
                `,
                reply_to: email,
            }),
        });

        if (!res.ok) {
            console.error("[Contact] Resend error:", await res.text());
            return NextResponse.json({ error: "Email failed" }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (err) {
        console.error("[Contact API]", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
