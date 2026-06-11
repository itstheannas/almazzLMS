"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a2347",
          color: "#ffffff",
          fontFamily:
            "Poppins, ui-sans-serif, system-ui, -apple-system, sans-serif",
          textAlign: "center",
          padding: "24px",
        }}
      >
        <div style={{ maxWidth: 420 }}>
          <div
            style={{
              width: 72,
              height: 72,
              margin: "0 auto",
              transform: "rotate(45deg)",
              borderRadius: 16,
              border: "2px solid rgba(244,149,5,0.8)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              style={{
                transform: "rotate(-45deg)",
                fontWeight: 600,
                color: "#fda620",
              }}
            >
              !
            </span>
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 600, margin: "28px 0 8px" }}>
            Almazz hit an unexpected error
          </h1>
          <p style={{ color: "#c3d8f6", lineHeight: 1.6, margin: 0 }}>
            Please try again. If the problem continues, contact the academy.
            {error.digest ? ` Reference: ${error.digest}` : ""}
          </p>
          <button
            onClick={reset}
            style={{
              marginTop: 24,
              height: 44,
              padding: "0 24px",
              borderRadius: 10,
              border: "none",
              background: "#f49505",
              color: "#ffffff",
              fontSize: 15,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
