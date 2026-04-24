export default function TermsPage() {
  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "60px 24px 100px" }}>
      <p style={{ fontSize: 12, color: "var(--ink-400)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
        Legal
      </p>
      <h1
        style={{
          fontFamily: "DM Serif Display, serif",
          fontSize: "clamp(26px, 3.5vw, 38px)",
          fontWeight: 400,
          color: "var(--ink-900)",
          margin: "0 0 6px",
          letterSpacing: "-0.3px",
        }}
      >
        Terms and Conditions
      </h1>
      <p style={{ fontSize: 13, color: "var(--ink-400)", marginBottom: 48 }}>
        Effective date: April 2026 · Version 1.0
      </p>

      <Clause title="1. About KnowYourRep">
        KnowYourRep is an independent, non-partisan civic accountability platform that provides
        publicly available information about Metropolitan, Municipal, and District Chief Executives
        (MMDCEs) and other public officeholders in Ghana. Our mission is to bridge the information
        gap between citizens and their locally elected and appointed representatives. KnowYourRep is
        not affiliated with, endorsed by, or operated by the Government of Ghana, any political party,
        or any assembly or institution mentioned on this platform.
      </Clause>

      <Clause title="2. Nature of information on this platform">
        The profiles and information published on KnowYourRep are sourced from publicly available
        government records, official government communications, media reports, and community-submitted
        data. KnowYourRep makes reasonable efforts to ensure accuracy and completeness but does not
        guarantee that all information is current, accurate, or free from error. If you believe any
        information is inaccurate or outdated, you may use the reporting mechanism on each profile page.
      </Clause>

      <Clause title="3. Citizen ratings — important disclaimers">
        Ratings are citizen opinions, not factual assessments. The scores and ratings submitted through
        KnowYourRep reflect the personal opinions of individual citizens about the performance of public
        officials in their official capacities. They are not objective measurements, official evaluations,
        or statements of fact. KnowYourRep does not endorse, verify, or adopt any individual rating as
        its own position. Aggregate scores are mathematical averages and should be interpreted as a
        general reflection of community sentiment only.
      </Clause>

      <Clause title="4. Eligibility to rate">
        The citizen rating feature is available to users accessing the platform from within Ghana. We
        use IP-based geolocation to determine approximate location at the time of rating. By submitting
        a rating, you confirm that you are a Ghanaian citizen or resident and that your rating reflects
        your genuine opinion. You must not submit ratings using automated tools, VPN services to
        circumvent the location restriction, or on behalf of another person.
      </Clause>

      <Clause title="5. Prohibited conduct">
        When using KnowYourRep, you must not: (a) submit false, misleading, or fabricated ratings
        or information; (b) post content that is defamatory, threatening, harassing, abusive, or
        discriminatory; (c) attempt to manipulate ratings through coordinated campaigns or bulk
        submissions; (d) publish private personal information beyond what is relevant to an
        official's public office; or (e) attempt to gain unauthorised access to the platform or
        its data.
      </Clause>

      <Clause title="6. Anonymous ratings and privacy">
        Ratings submitted on KnowYourRep are anonymous. We do not collect personal identifying
        information in connection with ratings. We collect and temporarily process IP addresses
        for geolocation verification and rate limiting only. IP addresses are hashed (SHA-256)
        before any storage — the raw IP is never persisted. For full details, see our Privacy Policy.
      </Clause>

      <Clause title="7. Content moderation">
        KnowYourRep reserves the right to review, moderate, and remove any user-submitted content
        that violates these Terms or that we determine to be harmful or inconsistent with the civic
        purpose of this platform.
      </Clause>

      <Clause title="8. Limitation of liability">
        To the maximum extent permitted by applicable law, KnowYourRep, its operators, contributors,
        and affiliates shall not be liable for any direct, indirect, incidental, or consequential
        loss or damage arising from your use of, or inability to use, this platform or any
        information contained on it. This platform is provided on an as-is basis without
        warranties of any kind.
      </Clause>

      <Clause title="9. Governing law">
        These Terms are governed by and construed in accordance with the laws of the Republic of
        Ghana. Any disputes arising from or in connection with these Terms shall be subject to the
        jurisdiction of the courts of Ghana.
      </Clause>

      <Clause title="10. Changes to these terms">
        KnowYourRep may update these Terms from time to time. The effective date at the top of this
        document reflects the date of the latest revision. Continued use of the platform after any
        changes constitutes your acceptance of the updated Terms.
      </Clause>

      <div style={{ marginTop: 40, paddingTop: 24, borderTop: "1px solid var(--ink-200)" }}>
        <p style={{ fontSize: 13, color: "var(--ink-400)" }}>
          Questions about these terms?{" "}
          <a href="mailto:hello@knowyourrep.com.gh" style={{ color: "var(--ink-700)" }}>
            hello@knowyourrep.com.gh
          </a>
        </p>
      </div>
    </div>
  );
}

function Clause({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 32 }}>
      <h2 style={{ fontFamily: "DM Serif Display, serif", fontSize: 17, fontWeight: 400, color: "var(--ink-800)", margin: "0 0 8px" }}>
        {title}
      </h2>
      <p style={{ fontSize: 14, color: "var(--ink-600)", lineHeight: 1.8, margin: 0 }}>
        {children}
      </p>
    </div>
  );
}
