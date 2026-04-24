export default function AboutPage() {
  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "60px 24px 100px" }}>
      <h1
        style={{
          fontFamily: "DM Serif Display, serif",
          fontSize: "clamp(28px, 4vw, 40px)",
          fontWeight: 400,
          color: "var(--ink-900)",
          margin: "0 0 12px",
          letterSpacing: "-0.4px",
          lineHeight: 1.2,
        }}
      >
        About KnowYourRep
      </h1>
      <p style={{ fontSize: 16, color: "var(--ink-500)", marginBottom: 48, lineHeight: 1.7 }}>
        A civic accountability platform for Ghana's citizens.
      </p>

      <Section title="What is KnowYourRep?">
        KnowYourRep is an independent, non-partisan platform that makes Ghana's public office holders
        visible, searchable, and accountable. We start with Metropolitan, Municipal, and District
        Chief Executives — the 261 officials of the Mahama administration responsible for local
        development across all 16 regions of Ghana.
      </Section>

      <Section title="Why does this exist?">
        Many Ghanaian citizens do not know who their DCE or MCE is, what assembly they belong to,
        or how to find them. This information gap weakens civic participation and makes accountability
        harder. KnowYourRep puts a name, face, and public record in front of every citizen — and
        gives them a voice through ratings.
      </Section>

      <Section title="How do ratings work?">
        Ratings are submitted anonymously by citizens accessing the platform from within Ghana.
        We use IP geolocation to verify location — no account or personal information is required.
        Each person can submit one rating per official. Ratings reflect personal opinions on four
        dimensions: overall performance, development, visibility, and responsiveness.
      </Section>

      <Section title="Is this official?">
        No. KnowYourRep is an independent civic initiative. It is not affiliated with, endorsed by,
        or operated by the Government of Ghana, any political party, or any district assembly.
        All ratings are citizen opinions, not official evaluations.
      </Section>

      <Section title="Data sources">
        Official profiles are compiled from publicly available records including the Ghana Districts
        portal (ghanadistricts.com) and announcements from the Ministry of Local Government,
        Chieftaincy and Religious Affairs. If you notice an error, please use the flag button
        on any profile page.
      </Section>

      <div style={{ marginTop: 48, paddingTop: 28, borderTop: "1px solid var(--ink-200)" }}>
        <p style={{ fontSize: 13, color: "var(--ink-400)" }}>
          Questions or corrections?{" "}
          <a href="mailto:hello@knowyourrep.com.gh" style={{ color: "var(--ink-700)" }}>
            hello@knowyourrep.com.gh
          </a>
        </p>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 36 }}>
      <h2
        style={{
          fontFamily: "DM Serif Display, serif",
          fontSize: 20,
          fontWeight: 400,
          color: "var(--ink-800)",
          margin: "0 0 10px",
        }}
      >
        {title}
      </h2>
      <p style={{ fontSize: 15, color: "var(--ink-600)", lineHeight: 1.75, margin: 0 }}>
        {children}
      </p>
    </div>
  );
}
