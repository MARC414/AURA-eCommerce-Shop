# OPAR Botanical Editorial Cluster Blueprint

Standardized architecture for foundational herbs (**Turmeric**, **Neem**, and future core elements) so every new cluster ships clean, search-safe, compliant, and product-scope honest on the first build.

---

## 1. Cluster Architecture (Per Botanical Element)

Avoid overlapping thin essays. Each core botanical gets a focused, tightly linked cluster:

| Role | Desk | Reading Length | Required Elements |
|---|---|---|---|
| **1 Flagship Pillar Guide** | `plants-and-practice` | `10–16 min` | `showToc: true`, `editorialNotice`, `quickAnswer`, ≥ 2 comparison `tables[]`, structured `lists[]`, clickable `productBridge` links to all spokes, `faq[]`, tiered `sourceArchive[]`, `provenance` |
| **1–2 Focused Intent Spokes** | `plants-and-practice` | `5–7 min` | `showToc: true`, `editorialNotice`, `quickAnswer`, ≥ 1 `tables[]` or `lists[]`, `productBridge` / `links[]` back to pillar & sibling safety guide, `faq[]`, `sourceArchive[]`, `provenance` |
| **1 Balancing Companion Essay** | `mind-and-body` or `worldly-and-divine` | `4–6 min` | Ties daily ritual, sensory calm, or classical contemplative context to the botanical so OPAR's mental and spiritual pillars grow alongside herbal science |

> **Featured Flag Rule:** Keep at most **one** `featured: true` entry across the desk so `/journal/` and `/journal/plants-and-practice/` always spotlight a single unambiguous lead essay.

---

## 2. Automated Validator Rules Enforced at Build Time

`validateJournalEntry()` automatically fails the build if a new entry violates any of these rules:

1. **SEO `<title>` ceiling:** `entry.seo.title` (or fallback `entry.title`) must be **≤ 60 characters** (recommended **≤ 53 chars** because `seo-service.mjs` appends ` — OPAR`).
2. **SEO meta description window:** `seo.description` + template context is normalized to **120–160 characters** and must be unique across every route on the site.
3. **No raw inline bullet glyphs:** Paragraphs starting with `•`, `●`, or `▪` are rejected—use structured `lists[]` (`style: "bullets" | "steps" | "checklist"`).
4. **Required AEO & compliance header (`plants-and-practice`, 3+ sections):** Both `quickAnswer` and `editorialNotice` are mandatory.
5. **Prohibited claim filter:** No disease cure/treatment phrasing, no "clinically proven", no fabricated buyer/star-rating language.
6. **Honest `relatedProduct` state:**
   - **When NO verified product exists yet:** Omit `href` completely and use Editorial Sourcing Scope copy (`eyebrow: "Future Catalogue Scope · Educational First"`, `label: "<Herb> Sourcing Queued · Stage 2"`). Never link readers to `/shop/...` promising an item that is not in `data/pilot-products.json`.
   - **When a verified product preview or affiliate partner exists:** Link `href` directly to that product folio (e.g. `/shop/ashwagandha-with-black-pepper/` or `/discover/...`).

---

## 3. Ready-to-Use JSON Scaffold (Copy for Turmeric & Neem)

```json
{
  "id": "jrn-10-turmeric-complete-guide",
  "slug": "turmeric-curcumin-bioavailability-safety-guide",
  "desk": "plants-and-practice",
  "deskLabel": "Plants & practice",
  "deskHref": "/journal/plants-and-practice/",
  "title": "Turmeric & Curcumin: Whole Rhizome vs Extracts & Safety",
  "kicker": "Plants & practice · Complete Botanical & Safety Dossier",
  "deck": "1–2 sentence factual summary separating whole Curcuma longa rhizome, standardized curcuminoid extracts, bioavailability reality, and liver/gallbladder cautions.",
  "author": "OPAR Editorial Desk",
  "publishedDate": "YYYY-MM-DD",
  "updatedDate": "YYYY-MM-DD",
  "readingMinutes": 12,
  "provenanceBasis": "Research Synthesis · Regulatory Monographs & Peer-Reviewed Evidence",
  "featured": false,
  "showToc": true,
  "editorialNotice": {
    "eyebrow": "Editorial Scope · Educational Research Synthesis",
    "body": "State regulatory scope clearly and note whether OPAR holds batch laboratory testing for any linked item."
  },
  "quickAnswer": {
    "eyebrow": "At a Glance · AEO Direct Summary",
    "heading": "Direct question matching search intent?",
    "summary": "40–60 word neutral evidence answer.",
    "points": [
      { "label": "Botanical identity", "value": "Scientific name, family, plant part" },
      { "label": "Forms compared", "value": "Whole spice/powder vs standardized extract" },
      { "label": "Clinical tier", "value": "What human trials actually measure vs lab-only data" },
      { "label": "Hard safety limits", "value": "Contraindications, drug interactions, upper bounds" }
    ]
  },
  "relatedProduct": {
    "eyebrow": "Future Catalogue Scope · Educational First",
    "label": "Sourcing Queued · Stage 2",
    "note": "Honest status note while matching botanical inventory or COA review is pending. Omit href until SKU exists."
  },
  "sections": [
    {
      "id": "sec-identity",
      "tocLabel": "Short TOC label",
      "heading": "Section Heading",
      "paragraphs": ["Clean prose paragraph without bullet glyphs."],
      "lists": [
        {
          "title": "Key Comparison Points",
          "style": "bullets",
          "items": [
            { "label": "Item label", "result": "Measured value or distinction" }
          ]
        }
      ],
      "tables": [
        {
          "caption": "Accessible table caption",
          "headers": ["Column A", "Column B", "Column C"],
          "rows": [["Row 1", "Value", "Limit"]]
        }
      ],
      "callout": {
        "eyebrow": "Safety Boundary",
        "title": "Key caution title",
        "text": "Concise safety boundary."
      },
      "links": [
        { "label": "Companion Spoke Guide", "href": "/journal/plants-and-practice/<spoke-slug>/" }
      ],
      "productBridge": {
        "eyebrow": "Cluster Cross-Link",
        "title": "Next step inside this botanical cluster",
        "body": "Short description guiding the reader to the relevant spoke.",
        "primaryLink": { "label": "Read Spoke 1", "href": "/journal/plants-and-practice/<spoke-1>/" },
        "secondaryLink": { "label": "Read Companion Safety Guide", "href": "/journal/plants-and-practice/<spoke-2>/" }
      }
    }
  ],
  "faqHeading": "Frequently Asked Questions",
  "faq": [
    { "question": "Clear reader question?", "answer": "Direct evidence-bounded answer." }
  ],
  "provenance": {
    "verifiedFact": "Verified regulatory and peer-reviewed measurements.",
    "attributedTradition": "Historical Ayurvedic/traditional context explicitly labelled as tradition.",
    "withheldOutcome": "Claims explicitly withheld (disease cure, unverified human extrapolation)."
  },
  "sourceArchive": [
    {
      "tier": "Tier 1 — Regulatory & Monographs",
      "note": "Official assessments.",
      "items": [
        { "citation": "Monograph or agency citation.", "url": "https://..." }
      ]
    }
  ],
  "citations": ["Short citation line for footer summary."],
  "seo": {
    "title": "Keep Under 53 Chars Before Brand Suffix",
    "description": "120–160 char unique summary matching the exact page route.",
    "keywords": ["primary keyword", "secondary keyword", "safety keyword"]
  }
}
```
