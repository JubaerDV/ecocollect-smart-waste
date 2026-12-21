"use client";

export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, background: "#fbfaf5" }}>
        <div style={{ textAlign: "center", padding: 24 }}>
          <p style={{ fontSize: 72, fontWeight: 700, color: "#136f4a", margin: 0 }}>500</p>
          <h1 style={{ margin: "8px 0" }}>Server error</h1>
          <p style={{ color: "#555" }}>The application crashed unexpectedly.</p>
          <button onClick={() => reset()} style={{ marginTop: 16, padding: "10px 20px", borderRadius: 10, border: 0, background: "#136f4a", color: "#fff", cursor: "pointer" }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
