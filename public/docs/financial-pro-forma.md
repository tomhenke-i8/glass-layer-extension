# Glass AI — Financial Pro Forma & Forecasts

## Assumptions

### Revenue Streams
| Stream | Description | Price |
|--------|------------|-------|
| Starter Tier | 1 agent, 50 tasks/mo | $29/mo |
| Pro Tier | 3 agents, unlimited tasks | $59/mo |
| Power Tier | Unlimited agents, team seats | $99/mo |
| Email Infrastructure Add-on | 3 mailboxes, unlimited contacts | $79/mo |
| API Access Add-on | Programmatic agent execution | $49/mo |
| Creator Pro Add-on | Marketplace publishing tools | $19/mo |
| Marketplace Commission | 25% of paid template revenue | Variable |
| One-Time Reports | Agent-generated audit reports sold by users | Platform takes 10% |

### Cost Assumptions
| Item | Monthly Cost | Notes |
|------|-------------|-------|
| Supabase (Cloud) | $25–$599 | Scales with users; Pro plan at ~5K users |
| AI Model Costs | ~$0.01–$0.08/task | Gemini Flash Lite for free, GPT-5 for premium |
| Domain Provisioning (Porkbun) | ~$8/domain/year | Passed through + markup |
| InfraMail Hosting | ~$3/mailbox/mo | Passed through in Email add-on |
| Stripe Fees | 2.9% + $0.30/txn | Standard processing |
| Infrastructure (CDN, etc.) | $50–$500/mo | Scales with traffic |
| Founder Salary | $0 (Year 1) | Reinvesting |
| Contract Dev Support | $2,000–$5,000/mo | As needed for scaling |

### Growth Assumptions
- **Viral coefficient:** 1.3 (each user brings 1.3 new users over their lifetime)
- **Conversion rate (free → paid):** 4% Month 1 → 8% by Month 12
- **Monthly churn:** 6% Month 1 → 3.5% by Month 12 (improves with product maturity)
- **ARPU paid users:** $45 Month 1 → $72 Month 12 (add-on adoption)
- **Influencer conversion:** Each influencer mention → ~200 sign-ups average

---

## Year 1 — Monthly P&L

### Revenue

| Month | Free Users | Paid Users | MRR | Add-on Rev | Marketplace | Total Rev |
|-------|-----------|-----------|-----|-----------|-------------|-----------|
| M1 | 300 | 12 | $540 | $0 | $0 | $540 |
| M2 | 800 | 40 | $1,800 | $120 | $0 | $1,920 |
| M3 | 2,000 | 120 | $5,400 | $480 | $50 | $5,930 |
| M4 | 4,500 | 300 | $13,500 | $1,500 | $200 | $15,200 |
| M5 | 8,000 | 560 | $25,200 | $3,360 | $500 | $29,060 |
| M6 | 13,000 | 910 | $40,950 | $6,370 | $1,200 | $48,520 |
| M7 | 18,000 | 1,260 | $56,700 | $10,080 | $2,500 | $69,280 |
| M8 | 24,000 | 1,680 | $75,600 | $15,120 | $4,000 | $94,720 |
| M9 | 31,000 | 2,170 | $97,650 | $21,700 | $6,500 | $125,850 |
| M10 | 38,000 | 2,660 | $119,700 | $29,260 | $10,000 | $158,960 |
| M11 | 46,000 | 3,220 | $144,900 | $38,640 | $14,000 | $197,540 |
| M12 | 55,000 | 3,850 | $173,250 | $50,050 | $19,250 | $242,550 |

**Year 1 Total Revenue: ~$990,070**

### Expenses (Monthly)

| Month | AI Costs | Infra | Email Ops | Stripe Fees | Dev Support | Marketing | G&A | Total Exp |
|-------|---------|-------|-----------|------------|------------|-----------|-----|-----------|
| M1 | $50 | $75 | $0 | $16 | $0 | $200 | $100 | $441 |
| M2 | $150 | $75 | $50 | $56 | $0 | $500 | $100 | $931 |
| M3 | $500 | $100 | $200 | $172 | $2,000 | $1,000 | $200 | $4,172 |
| M4 | $1,200 | $150 | $500 | $441 | $2,000 | $2,000 | $300 | $6,591 |
| M5 | $2,500 | $200 | $1,000 | $843 | $3,000 | $3,000 | $400 | $10,943 |
| M6 | $4,000 | $300 | $1,800 | $1,407 | $3,000 | $4,000 | $500 | $15,007 |
| M7 | $5,500 | $400 | $2,500 | $2,009 | $4,000 | $5,000 | $600 | $20,009 |
| M8 | $7,500 | $500 | $3,500 | $2,747 | $4,000 | $6,000 | $700 | $24,947 |
| M9 | $10,000 | $599 | $4,500 | $3,650 | $5,000 | $7,000 | $800 | $31,549 |
| M10 | $13,000 | $599 | $6,000 | $4,610 | $5,000 | $8,000 | $900 | $38,109 |
| M11 | $16,000 | $599 | $7,500 | $5,729 | $5,000 | $9,000 | $1,000 | $44,828 |
| M12 | $20,000 | $599 | $9,500 | $7,034 | $5,000 | $10,000 | $1,200 | $53,333 |

**Year 1 Total Expenses: ~$250,860**

### Year 1 Monthly Net Income

| Month | Revenue | Expenses | Net Income | Cumulative |
|-------|---------|----------|------------|------------|
| M1 | $540 | $441 | $99 | $99 |
| M2 | $1,920 | $931 | $989 | $1,088 |
| M3 | $5,930 | $4,172 | $1,758 | $2,846 |
| M4 | $15,200 | $6,591 | $8,609 | $11,455 |
| M5 | $29,060 | $10,943 | $18,117 | $29,572 |
| M6 | $48,520 | $15,007 | $33,513 | $63,085 |
| M7 | $69,280 | $20,009 | $49,271 | $112,356 |
| M8 | $94,720 | $24,947 | $69,773 | $182,129 |
| M9 | $125,850 | $31,549 | $94,301 | $276,430 |
| M10 | $158,960 | $38,109 | $120,851 | $397,281 |
| M11 | $197,540 | $44,828 | $152,712 | $549,993 |
| M12 | $242,550 | $53,333 | $189,217 | $739,210 |

**Year 1 Net Income: ~$739,210**
**Year 1 Gross Margin: ~75%**
**Year 1 Net Margin: ~74.6%** (no founder salary)

---

## 5-Year Summary (Annualized)

### Revenue

| Year | Free Users (EOY) | Paid Users (EOY) | Annual Revenue | YoY Growth |
|------|-----------------|-----------------|----------------|-----------|
| Y1 | 55,000 | 3,850 | $990K | — |
| Y2 | 250,000 | 22,500 | $8.1M | 718% |
| Y3 | 800,000 | 80,000 | $34.5M | 326% |
| Y4 | 1,800,000 | 198,000 | $89M | 158% |
| Y5 | 3,500,000 | 420,000 | $168M | 89% |

### P&L Summary

| Line Item | Y1 | Y2 | Y3 | Y4 | Y5 |
|-----------|-----|-----|-----|-----|-----|
| **Revenue** | $990K | $8.1M | $34.5M | $89M | $168M |
| AI/Model Costs | ($81K) | ($650K) | ($2.8M) | ($7.1M) | ($13.4M) |
| Infrastructure | ($4K) | ($72K) | ($350K) | ($890K) | ($1.7M) |
| Email Operations | ($37K) | ($480K) | ($2.1M) | ($5.3M) | ($10.1M) |
| Payment Processing | ($29K) | ($235K) | ($1.0M) | ($2.6M) | ($4.9M) |
| **Gross Profit** | **$839K** | **$6.66M** | **$28.3M** | **$73.1M** | **$137.9M** |
| **Gross Margin** | **84.7%** | **82.2%** | **81.9%** | **82.1%** | **82.1%** |
| Engineering | ($24K) | ($600K) | ($2.5M) | ($5M) | ($8M) |
| Marketing | ($56K) | ($800K) | ($3.5M) | ($7M) | ($12M) |
| G&A / Ops | ($6K) | ($300K) | ($1.5M) | ($4M) | ($8M) |
| Founder Salary | $0 | ($200K) | ($400K) | ($500K) | ($600K) |
| **Total OpEx** | **($86K)** | **($1.9M)** | **($7.9M)** | **($16.5M)** | **($28.6M)** |
| **Net Income** | **$753K** | **$4.76M** | **$20.4M** | **$56.6M** | **$109.3M** |
| **Net Margin** | **76%** | **58.8%** | **59.1%** | **63.6%** | **65.1%** |

### Key Metrics by Year

| Metric | Y1 | Y2 | Y3 | Y4 | Y5 |
|--------|-----|-----|-----|-----|-----|
| MRR (EOY) | $243K | $675K | $2.9M | $7.4M | $14M |
| ARR (EOY) | $2.9M | $8.1M | $34.5M | $89M | $168M |
| ARPU (monthly) | $52 | $58 | $65 | $70 | $72 |
| CAC | $2.50 | $4.00 | $6.00 | $8.00 | $10.00 |
| LTV | $312 | $464 | $585 | $700 | $756 |
| LTV:CAC | 125:1 | 116:1 | 98:1 | 88:1 | 76:1 |
| Monthly Churn | 6% → 3.5% | 3.5% → 2.5% | 2.5% → 2% | 2% → 1.8% | 1.8% → 1.5% |
| Employees | 1 | 6 | 18 | 35 | 55 |

---

## Balance Sheet (Simplified, EOY)

| Item | Y1 | Y2 | Y3 | Y4 | Y5 |
|------|-----|-----|-----|-----|-----|
| **Assets** | | | | | |
| Cash & Equivalents | $739K | $5.5M | $25.9M | $82.5M | $191.8M |
| Accounts Receivable | $15K | $120K | $500K | $1.3M | $2.5M |
| Prepaid/Deposits | $5K | $30K | $100K | $200K | $300K |
| **Total Assets** | **$759K** | **$5.65M** | **$26.5M** | **$84M** | **$194.6M** |
| | | | | | |
| **Liabilities** | | | | | |
| Deferred Revenue | $120K | $400K | $1.5M | $3.5M | $6M |
| Accounts Payable | $10K | $80K | $300K | $700K | $1.2M |
| Accrued Expenses | $5K | $50K | $200K | $500K | $900K |
| **Total Liabilities** | **$135K** | **$530K** | **$2M** | **$4.7M** | **$8.1M** |
| | | | | | |
| **Equity** | | | | | |
| Retained Earnings | $624K | $5.12M | $24.5M | $79.3M | $186.5M |
| **Total Equity** | **$624K** | **$5.12M** | **$24.5M** | **$79.3M** | **$186.5M** |

---

## Sensitivity Analysis

### Bear Case (50% of growth assumptions)
| Metric | Y1 | Y3 | Y5 |
|--------|-----|-----|-----|
| Paid Users | 1,925 | 40,000 | 210,000 |
| Revenue | $495K | $17.3M | $84M |
| Net Income | $370K | $10.2M | $54.7M |

### Bull Case (150% of growth assumptions)
| Metric | Y1 | Y3 | Y5 |
|--------|-----|-----|-----|
| Paid Users | 5,775 | 120,000 | 630,000 |
| Revenue | $1.49M | $51.8M | $252M |
| Net Income | $1.1M | $30.6M | $163.9M |

---

## Critical Risk Factors

1. **AI cost inflation** — If model costs rise instead of fall, margins compress. Mitigation: Multi-model routing, Gemini Flash Lite for bulk tasks.
2. **Competitor entry** — Major player (Google, Microsoft) ships similar consumer agent tool. Mitigation: Speed to market + brand moat + community templates.
3. **Regulatory** — AI/automation regulation increases compliance costs. Mitigation: Privacy-first architecture already built (PII masking, HIPAA mode).
4. **Churn** — If virality doesn't translate to retention, unit economics break. Mitigation: Co-Create Hub creates sticky use cases beyond one-time audits.
5. **Marketplace quality** — Low-quality community templates damage brand. Mitigation: Verification gate + rating system already architected.

---

## Valuation Implications

| Metric | Y3 | Y5 |
|--------|-----|-----|
| ARR | $34.5M | $168M |
| Revenue Multiple (SaaS, 10–15x) | $345M–$518M | $1.68B–$2.52B |
| Net Income Multiple (20–25x) | $408M–$510M | $2.19B–$2.73B |

At Year 5 targets, Glass AI is a **unicorn candidate** with $168M ARR and 65% net margins, driven primarily by viral acquisition (minimal paid marketing spend relative to revenue).
