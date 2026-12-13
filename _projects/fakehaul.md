---
weight: 1
title: 'FakeHaul'
seo_title: 'FakeHaul — $0.00 AI-Generated Store Case Study'
highlight:
  text: Covered by The New York Times, the BBC, and Fast Company
  target: press-coverage
card_summary: >
  *The New York Times* featured my $0.00 store. Monthly visitors grew 17.4× in two months.
description: >
  I built a store where every checkout ends at $0.00. Coding agents made it cheap enough to try an idea before I'd decided whether I liked it.
date: '2026-07-01'
category: personal
demo:
  path: /assets/video/fakehaul/checkout
  label: The New York Times, BBC, Fast Company, and Digital Trends covered FakeHaul. A shopper spins the wheel, wins 50% off, orders headphones for $21.29 and pays $0.00 before opening the virtual package.
image:
  # `path` is the link-preview card (JPEG: not every preview crawler reads WebP);
  # `src` is the project thumbnail.
  path: /assets/img/projects/fakehaul-card.jpg
  src: /assets/img/projects/fakehaul.webp
  srcset:
    - [480, /assets/img/projects/fakehaul-480.webp]
    - [720, /assets/img/projects/fakehaul-720.webp]
    - [960, /assets/img/projects/fakehaul-960.webp]
    - [1200, /assets/img/projects/fakehaul.webp]
  alt: FakeHaul checkout graphic showing a $1,248.50 cart reduced to $0.00
  position: left
links:
  - title: Live site
    url: https://fakehaul.com/
  - title: Product Hunt launch
    url: https://www.producthunt.com/products/fakehaul
  - title: Origin story on Medium
    url: https://jackyangzzh.medium.com/i-built-a-fake-shopping-app-nothing-ships-it-might-be-the-most-useful-thing-ive-made-220919e6b6ce

---
- **What:** 2,026 fictional products from 84 sellers. Nothing ships and nobody pays.
- **My role:** solo builder, from product and design to engineering and launch
- **Stack:** Next.js, React, Zustand, Sharp, FLUX.2-pro, Railway, Cloudflare
- **Results:** monthly visitors grew from 828 in July 2026 to 14,375 in September (17.4×), with coverage from The New York Times, BBC, Fast Company, and TODAY
- **Cost:** about $200 over the first two months ($100 for tools, $70 for images, $30 for hosting). Hosting now costs $5–10 a month.
{:.note title="At a glance"}

I built a live delivery map for a store that doesn't deliver anything. I deleted it an hour later.

{% include project-video.html id="BnSd8iSkFLQ" title="TODAY: New Simulated Shopping Sites Offer Thrill Without the Bill" start=62 caption="FakeHaul appears at 1:02. Playback starts there." %}

## Why a $0.00 store

I started FakeHaul on weekends for someone close to me who struggled with impulse buying ([origin story](https://jackyangzzh.medium.com/i-built-a-fake-shopping-app-nothing-ships-it-might-be-the-most-useful-thing-ive-made-220919e6b6ce)). I wanted them to enjoy finding a deal and placing the order without having to pay for it. You still get shipping updates and a virtual unboxing.

<figure>
  <img src="/assets/img/projects/fakehaul/app-experience.webp" srcset="/assets/img/projects/fakehaul/app-experience-720.webp 720w, /assets/img/projects/fakehaul/app-experience-1040.webp 1040w, /assets/img/projects/fakehaul/app-experience.webp 1370w" sizes="(min-width: 86em) 59rem, (min-width: 54em) 46rem, (min-width: 42em) 40rem, calc(100vw - 2.75rem)" alt="Browsing, a product page, and the zero-charge result." width="1370" height="1090" loading="lazy" decoding="async">
  <figcaption>Live-site captures from October 22, 2026.</figcaption>
</figure>

My first cart told you how much you'd saved before you checked out. It spoiled the whole thing. I gave the cart discounts and a shipping charge and saved the $0.00 for the end.

## How I found out it was in the news

The [Product Hunt](https://www.producthunt.com/products/fakehaul) launch was quiet. Two weeks later, Vercel emailed to say FakeHaul had outgrown my plan. The usage dashboard showed traffic pouring in from news sites: first [Fast Company](https://www.fastcompany.com/91577117/fake-temu-dopamine-site-gives-shoppers-a-boost-without-buying-anything-online-shopping-addiction), then [Digital Trends](https://www.digitaltrends.com/computing/i-tried-the-internets-weirdest-shopping-trend-and-my-brain-fell-for-it-more-than-i-expected/), the [BBC](https://www.bbc.com/news/articles/cwn741v5rdpxo), and [TODAY](https://www.today.com/life/fake-shopping-dopamine-sites-science-explained-rcna604753).

<figure>
  <img style="display:block;width:100%;max-width:600px;height:auto;margin-inline:auto" src="/assets/img/projects/fakehaul/visitors-slideshow.webp" alt="Slideshow of the original Vercel screenshots: 828 Visitors in July, 5,505 in August, and 14,375 in September 2026." width="760" height="700" loading="lazy" decoding="async">
  <figcaption>Monthly visitors on Vercel, July to September 2026.</figcaption>
</figure>

<figure>
  <img style="display:block;width:100%;max-width:600px;height:auto;margin-inline:auto" src="/assets/img/projects/fakehaul/press-headlines.webp" srcset="/assets/img/projects/fakehaul/press-headlines-720.webp 720w, /assets/img/projects/fakehaul/press-headlines.webp 1000w" sizes="(min-width: 40em) 600px, calc(100vw - 2.75rem)" alt="Publisher logos, original headlines, and a TODAY excerpt." width="1000" height="1143" loading="lazy" decoding="async">
  <figcaption>Coverage from Fast Company, Digital Trends, BBC, and TODAY.</figcaption>
</figure>

## Three feedback loops

I used to spend Saturday getting an agent to write one good listing. On Sunday I'd open a new chat and have to explain it all over again. Eventually I asked the agent to build a listing generator instead. When I didn't like the result, I could change the generator and run it again.

That's how my software factory started. I ended up with three feedback loops: **try a change, teach the tools what I missed, and ask people what I should build next.**

{% include diagram.html
  src="/assets/img/projects/fakehaul/08-hermes-coordination.svg"
  title="Hermes coordinates across applications"
  height="670"
  alt="Hermes routes bounded work to VS Code, Claude and Codex, OpenChamber, and the browser and shell, then brings evidence back for my decision."
  caption="I give Hermes a specific task and review the diff, tests, or screenshots before I push."
%}

## Trying an idea before I get attached

I thought watching a driver on a map would make delivery feel real. Then I placed a few orders. Apparently, every seller in my store lived down the street from me.

I deleted all 306 lines 63 minutes after I checked them in. If I'd spent a week on that map, I'd probably have spent another week trying to save it.

{% include diagram.html
  src="/assets/img/projects/fakehaul/09-automation-human-gates.svg"
  title="Automate the execution, keep the decisions"
  height="570"
  alt="Execution loops and the decisions around them."
  caption="I can approve a prototype without approving a release."
%}

An agent also suggested dropping the fake urgency. I kept the low-stock warnings because they're part of the parody. I'm less sure about that decision. I made up the inventory, but the pressure someone feels could be real.

## Teaching the tools what I missed

A shopper could save an item, wait for the price to drop, and check out at the lower price. Download the receipt, though, and the price went right back up. The image pulled each item's price from the catalog and the subtotal from the order. Even the imaginary money didn't add up.

I changed the receipt to use the order price. Now the next agent to touch that code has a regression test: put two discounted keyboards and a pair of earbuds on the receipt and make sure the lines add up to the checkout subtotal.

I can't write a check like that for every mistake. In December I added 226 products. While looking through the photos, I found a guinea pig on a hamster wheel. I threw out the shot. Now when I sample a batch, I check that the photos, listing, and reviews all describe the same thing.

## The AI runs before anyone visits

I generate the catalog offline. Scripts check the listings, and I review samples before publishing. For the original photos I used FLUX.2-pro to make one hero shot, then edited it for the other angles. It cost less and kept the product from changing every time I turned it around.

{% include diagram.html
  src="/assets/img/projects/fakehaul/13-product-factory.svg"
  title="The product factory"
  height="1170"
  alt="The full product-content factory: models, builders, stored artifacts, and runtime templates."
  caption="The catalog, photos, and reviews come together before deploy."
%}

Six workers generate reviews with up to five attempts per product. A sanitizer clamps ratings and rejects real brand names. The store has 21,018 fictional reviews: 17,518 in 64 server-only shards and 3,500 in individual product profiles. For listings without their own Q&A, the product ID seeds a repeatable thread.

{% include diagram.html
  src="/assets/img/projects/fakehaul/07-reviews-qa.svg"
  title="Reviews and Q&A take different paths"
  height="745"
  alt="64 shards hold 17,518 reviews for 1,676 products. Another 350 profiles each store ten reviews and four Q&A entries. The browser assembles the remaining Q&A from seeded templates."
  caption="Reloading a listing never calls a model."
%}

Carts and orders stay in the browser's localStorage. They don't sync across devices, but I don't need a database of what people bought. I get cookieless visit counts. There are no accounts or ads.

{% include diagram.html
  src="/assets/img/projects/fakehaul/01-runtime-architecture.svg"
  title="Offline generation, server rendering, and local state"
  height="905"
  alt="Offline generation, server rendering, and browser-owned shopping state."
  caption="The server renders the page. Your browser keeps the cart."
%}

## Moving to Railway to keep it free

I was the only person spending money on FakeHaul. When Vercel reached about $40 a month, I had Codex set up a Railway preview. I wanted the same domain so carts would survive, Sharp and fonts bundled for receipts, and a way back to Vercel. I kept DNS and billing changes separate. Railway brought hosting down to $5–10 a month.

{% include diagram.html
  src="/assets/img/projects/fakehaul/05-production-routing.svg"
  title="Production routing on Railway and Cloudflare"
  height="815"
  alt="Production routing after the migration."
  caption="Production routing on Railway and Cloudflare."
%}

## What a caregiver asked me to build

An agent helps me keep up with Reddit and press coverage. In September I [asked a caregiver on r/dementia](https://www.reddit.com/r/dementia/comments/1wg6ez9/comment/pa3tfcv/?context=3) what would make FakeHaul easier to use. They wanted bigger buttons and a vintage section with things someone might recognize. That same day I got to write back and tell them both were ready to try.

<figure>
  <img style="display:block;width:100%;max-width:600px;height:auto;margin-inline:auto" src="/assets/img/projects/fakehaul/community-feedback.webp" srcset="/assets/img/projects/fakehaul/community-feedback-720.webp 720w, /assets/img/projects/fakehaul/community-feedback.webp 1050w" sizes="(min-width: 40em) 600px, calc(100vw - 2.75rem)" alt="The shipped Vintage section and accessibility control." width="1050" height="1080" loading="lazy" decoding="async">
  <figcaption>Vintage &amp; Collectibles and an accessibility mode with larger buttons, text, and spacing.</figcaption>
</figure>

FakeHaul isn't a care tool. I haven't tested it with people living with dementia, and I don't know whether a fake checkout helps an urge pass or keeps the habit going. If people tell me it's making things worse, I'll take it down.
{:.note title="What I don't know yet"}

I could've added a thousand more products and still missed the bigger buttons. My software factory let me ship them the same day. They weren't on my list until I asked.

*[Try FakeHaul](https://fakehaul.com/), and send your best fake product ideas to [@jackyang on X](https://x.com/jackyang).*

## Press coverage

Coverage started in July 2026, during a wider conversation about "dopamine sites" that simulate consumption without selling anything, and it continued into October.

<div class="press-quotes-grid">
  <a href="https://www.nytimes.com/2026/09/11/world/asia/dopamine-sites-popularity.html" class="press-quote-card" target="_blank" rel="noopener noreferrer">
    <span class="press-source">The New York Times</span>
    <span class="press-quote">Placed FakeHaul within the trend and traced the idea back to the friend I built it for.</span>
    <span class="press-link-label">Read article ↗</span>
  </a>
  <a href="https://www.bbc.com/news/articles/cwn741v5rdpxo" class="press-quote-card" target="_blank" rel="noopener noreferrer">
    <span class="press-source">BBC</span>
    <span class="press-quote">Cited FakeHaul among the sites carrying the trend internationally and examined the psychology of anticipation versus ownership.</span>
    <span class="press-link-label">Read article ↗</span>
  </a>
  <a href="https://www.fastcompany.com/91577117/fake-temu-dopamine-site-gives-shoppers-a-boost-without-buying-anything-online-shopping-addiction" class="press-quote-card" target="_blank" rel="noopener noreferrer">
    <span class="press-source">Fast Company</span>
    <span class="press-quote">Questioned whether keeping habit-forming mechanics could undermine the idea.</span>
    <span class="press-link-label">Read article ↗</span>
  </a>
</div>

Additional coverage and commentary:

- [MarketWatch](https://www.marketwatch.com/story/fake-shopping-sprees-and-happiness-insurance-the-latest-fintech-apps-reveal-our-financial-anxieties-77770a46) looked at simulated shopping sprees alongside new consumer finance apps shaped by spending fatigue and financial anxiety.
- [Digital Trends](https://www.digitaltrends.com/computing/i-tried-the-internets-weirdest-shopping-trend-and-my-brain-fell-for-it-more-than-i-expected/) described feeling urgency from a countdown on a product that didn't exist, and questioned the impulse loops behind it.
- [NPR's Planet Money](https://www.npr.org/sections/planet-money/2026/09/25/nx-s1-5980393/why-this-pokemon-set-is-dropping-in-value) included it in a newsletter roundup of sites that simulate online shopping, alongside FoodNeverComes and ImaginAir.
- [Vice](https://www.vice.com/en/article/the-internet-has-invented-fake-online-shopping-and-theres-a-wild-reason-why-people-love-it/) described it as a way to "experience the thrilling ritual of buying a thing that doesn't exist."
- [CBC Radio's The Current](https://www.cbc.ca/radio/thecurrent/fake-shopping-website-app-dopamine-9.7313588) covered it among the mock shopping sites spreading beyond South Korea.
- [Futurism](https://futurism.com/future-society/bizarre-websites-dopamine-brain) called it a dopamine site that "convincingly imitates shopping on Temu."
- [Money Talks News](https://www.moneytalksnews.com/the-free-fake-shopping-sites-designed-to-cure-your-spending-and-the-catch-nobody-mentions/) called it "the biggest U.S. entry" in the trend and focused on its guardrails, including my plan to shut it down if the evidence turns against it.
- [Newser](https://www.newser.com/story/393338/site-lets-you-gleefully-shop-without-spending-money.html) focused on how completely the catalog is invented.
- [t3n](https://t3n.de/news/fake-shop-bestellung-dopamin-1749518/) read it as a parody of online retail mechanics.
- [Cybernews](https://cybernews.com/tech/digital-diy-ai-projects/) explored what AI makes possible for personal projects. We also discussed my choice not to collect accounts, email addresses, or IP-based tracking data. That leaves me without retention data, a trade-off I'm comfortable with.
- [The Cool Down](https://www.thecooldown.com/green-tech/dopamine-sites-south-korea-shopping-trend/) looked at shopping without spending, with the caveat that redirecting a habit isn't the same as resolving it.
- [Gizbot](https://www.gizbot.com/features/dopamine-sites-fake-food-delivery-foodnevercomes-128777.html) in India and [Oti Simveni](https://otisimveni.gr/2026/07/27/fakehaul-ti-einai-to-pseftiko-temu-opou-psonizeis-choris-na-agorazeis-tipota/) in Greece wrote it up for readers abroad.
