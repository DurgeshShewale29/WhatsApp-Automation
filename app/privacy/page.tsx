export default function PrivacyPolicy() {
  return (
    <div className="container" style={{ maxWidth: "720px", padding: "2.5rem 1rem" }}>
      <h1 style={{ fontSize: "1.75rem", fontWeight: 700, marginBottom: "1rem" }}>
        Privacy Policy for Life Admin Autopilot
      </h1>
      <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
        Last updated: November 19, 2026
      </p>

      <section style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ fontSize: "1.2rem", fontWeight: 600, marginBottom: "0.5rem" }}>
          1. Information We Collect
        </h2>
        <p style={{ lineHeight: 1.6 }}>
          Life Admin Autopilot collects only the minimal information required to provide deadline and bill tracking services:
          item names, categories, due dates, optional amounts, and WhatsApp phone numbers used to send reminder notifications.
        </p>
      </section>

      <section style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ fontSize: "1.2rem", fontWeight: 600, marginBottom: "0.5rem" }}>
          2. How We Use Information
        </h2>
        <p style={{ lineHeight: 1.6 }}>
          We use your information solely to calculate renewal dates, display your personal deadline dashboard, and send automated reminder notifications via WhatsApp. We never sell, share, or monetize your personal data.
        </p>
      </section>

      <section style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ fontSize: "1.2rem", fontWeight: 600, marginBottom: "0.5rem" }}>
          3. Data Security & Storage
        </h2>
        <p style={{ lineHeight: 1.6 }}>
          Your data is stored securely in encrypted databases. We do not store sensitive identity documents or government IDs.
        </p>
      </section>

      <section style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ fontSize: "1.2rem", fontWeight: 600, marginBottom: "0.5rem" }}>
          4. Contact
        </h2>
        <p style={{ lineHeight: 1.6 }}>
          For inquiries or data deletion requests, contact us at support@lifeadminautopilot.local.
        </p>
      </section>
    </div>
  );
}
