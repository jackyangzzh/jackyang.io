---
weight: 1
title: 'FakeHaul'
seo_title: 'FakeHaul — $0.00 AI-Generated Store Case Study'
highlight:
  text: Featured on NBC’s TODAY and covered by CNN, The New York Times, and the BBC
  target: press-coverage
card_summary: >
  NBC’s *TODAY* featured me and my $0.00 store. It reached 50K monthly users in December 2026.
description: >
  I built a store where every checkout ends at $0.00. While I sleep, an AI agent shops there and sends me screenshots of what went wrong.
date: '2026-07-01'
category: personal
demo:
  path: /assets/video/fakehaul/checkout
  label: Logos from The New York Times, the BBC, Fast Company and Digital Trends appear over the store. A shopper wins 50% off, orders headphones for $21.29, pays $0.00 and opens the virtual package.
image:
  # `path` is the link-preview card (JPEG: not every preview crawler reads WebP);
  # `src` is the project thumbnail.
  width: 1200
  height: 630
  path: /assets/img/projects/fakehaul-card.jpg
  src: /assets/img/projects/fakehaul.webp
  srcset:
    - [480, /assets/img/projects/fakehaul-480.webp]
    - [720, /assets/img/projects/fakehaul-720.webp]
    - [960, /assets/img/projects/fakehaul-960.webp]
    - [1200, /assets/img/projects/fakehaul.webp]
  alt: FakeHaul’s orange storefront with a receipt showing $0.00 due
links:
  - title: Live site
    url: https://fakehaul.com/
  - title: Product Hunt launch
    url: https://www.producthunt.com/products/fakehaul
  - title: Origin story on Medium
    url: https://jackyangzzh.medium.com/i-built-a-fake-shopping-app-nothing-ships-it-might-be-the-most-useful-thing-ive-made-220919e6b6ce

---
- **What:** 2,000+ fictional products from 84 sellers. Nothing ships and nobody pays.
- **My role:** I designed, built, and launched FakeHaul on my own.
- **Stack:** Next.js, React, TypeScript, Zustand, Sharp, FLUX.2-pro, DeepSeek, Railway, Cloudflare
- **Results:** Grew 60× in five months, from 828 monthly users in July 2026 to 50K in December. December was up 67% month over month.
- **Cost:** $205 over the first two months ($120 for subscriptions including Vercel, $70 for images, and $15 for the domain); now $5–$10/month on Railway.
{:.note title="At a glance"}

I built a live delivery map for a store that doesn't deliver anything. I deleted it an hour later.

{% include project-video.html id="BnSd8iSkFLQ" title="TODAY: New Simulated Shopping Sites Offer Thrill Without the Bill" external=true start=62 caption="Watch my feature on NBC’s TODAY at 1:02" %}

## Why a $0.00 store

I [started FakeHaul](https://jackyangzzh.medium.com/i-built-a-fake-shopping-app-nothing-ships-it-might-be-the-most-useful-thing-ive-made-220919e6b6ce) on weekends for someone close to me who struggled with **impulse buying**. My first attempt, Cart Blanche, had 135 bags and shoes from 14 fashion houses. I wasn't comfortable publishing other people's photos, so I made up everything down to the person who gave a bag three stars.

I wanted them to enjoy finding a deal and placing the order. Showing how much they'd saved in the cart spoiled the whole thing, so I gave the cart discounts and a shipping charge and **saved the $0.00 for checkout**.

<figure>
  <img src="/assets/img/projects/fakehaul/app-experience.webp" srcset="/assets/img/projects/fakehaul/app-experience-720.webp 720w, /assets/img/projects/fakehaul/app-experience-1040.webp 1040w, /assets/img/projects/fakehaul/app-experience.webp 1370w" sizes="(min-width: 86em) 59rem, (min-width: 54em) 46rem, (min-width: 42em) 40rem, calc(100vw - 2.75rem)" alt="Browsing, a product page, and the zero-charge result." width="1370" height="1090" loading="lazy" decoding="async">
  <figcaption>Live-site captures from October 22, 2026.</figcaption>
</figure>

## What survives a fresh chat? {#three-feedback-loops}

I used to spend Saturday getting an agent to write one good listing. On Sunday I'd open a new chat and have to explain it all over again. Eventually I asked the agent to build a listing generator instead.

That's how my **software factory** started. Whenever I caught myself repeating an instruction, I'd see if I could turn it into code. If I already knew which brands I didn't want in a review, why pay a model to look for them every time?

{% include diagram.html
  src="/assets/img/projects/fakehaul/08-software-factory.svg"
  title="The five layers of my software factory"
  height="720"
  alt="Code generates listings, lint rejects real brands, and CI tests check receipt totals. Saved examples guide photo reviews. An agent shops overnight and reports bugs."
  caption="I use the first option that works. Further down, I spend more time and tokens on less predictable results."
%}

## Teaching the tools what I missed

My receipts used catalog prices for sale items but the discounted subtotal from checkout. Even the imaginary money didn't add up. I switched to the order prices and added a **regression test** that checks whether two discounted keyboards and a pair of earbuds add up to the subtotal.

I asked for a denim chore coat and got a neatly folded polo. For a pet nail trim kit, I got a bowl. My retry code mistook a rate limit for a content filter rejection and stripped the product name from the prompt. My test only checked whether the image loaded.

The bowl loaded just fine.

I saved both examples and my reasoning in `lessons.md`. Now an agent **compares each photo with the listing** and flags mismatches for me to review.

I gave DeepSeek the night shift. While I sleep, it **shops on FakeHaul all the way through checkout**. Since the home page got about twice the traffic of the Categories page, I had it start there twice as often. I matched the device mix, too: 55% desktop, 43% mobile, and 2% tablet. In the morning I use its screenshots and steps to reproduce the bugs myself.

## Trying an idea before I get attached

I thought watching a driver on a map would make delivery feel real. After a few orders, it looked like every seller lived down the street from me.

I **deleted all 306 lines** 63 minutes after I checked them in. If I'd spent a week on that map, I'd probably have spent another week trying to save it.

I kept the tracking history. Your driver might stop to pet a dog or reroute around a suspicious pigeon.

With checkout and receipts covered by tests, I spent a ridiculous amount of time opening the same box. I tried at least ten variations, down to how soon the confetti came out after the flaps opened.

<figure>
  <img src="/assets/img/projects/fakehaul/unboxing.webp" alt="A hand-drawn gift with a red bow, a smiling pixel art shopping bag, and a cardboard box with a slider to rip the tape." width="1428" height="720" loading="lazy" decoding="async">
  <figcaption>Pull the ribbon, shake the bag, or rip the tape. I went with the tape.</figcaption>
</figure>

An agent suggested dropping the low-stock warnings. I kept them for the parody, though I'm still torn. I made up the inventory, but the pressure someone feels could be real.

## The AI runs before anyone visits

I generate the catalog and all **21,018 fictional reviews offline**. For the original photos I used FLUX.2-pro to make one hero shot, then edited it for the other angles. It cost less and kept the product from changing every time I turned it around.

{% include diagram.html
  src="/assets/img/projects/fakehaul/13-product-factory.svg"
  title="The product factory"
  height="1170"
  alt="The full product-content factory: models, builders, stored artifacts, and runtime templates."
  caption="I spot-check each batch before publishing."
%}

Carts and orders stay in your browser's `localStorage`. They don't sync across devices, but I don't need a database of what you bought. There are **no accounts or ads**.

{% include diagram.html
  src="/assets/img/projects/fakehaul/01-runtime-architecture.svg"
  title="Offline generation, server rendering, and local state"
  height="905"
  alt="Offline generation, server rendering, and browser-owned shopping state."
  caption="Loading a listing never calls a model."
%}

## How I found out it was in the news

The [Product Hunt](https://www.producthunt.com/products/fakehaul) launch was quiet. Two weeks later, Vercel emailed to say I'd outgrown my plan. That's how I found out [Fast Company](https://www.fastcompany.com/91577117/fake-temu-dopamine-site-gives-shoppers-a-boost-without-buying-anything-online-shopping-addiction) had covered FakeHaul.

<figure class="traffic">
  <dl class="visits">
    <div style="--v: 828"><dt>Jul</dt><dd>828</dd></div>
    <div style="--v: 5505"><dt>Aug</dt><dd>5,505</dd></div>
    <div style="--v: 14375"><dt>Sep</dt><dd>14,375</dd></div>
    <div class="estimate" style="--v: 22180"><dt>Oct (est.)</dt><dd>22,180</dd></div>
    <div style="--v: 29984"><dt>Nov</dt><dd>29,984</dd></div>
    <div style="--v: 50000"><dt>Dec</dt><dd>50,000</dd></div>
  </dl>
  <figcaption>Monthly users are estimated from visitor counts. October (dotted) is the midpoint estimate between September and November. The move from Vercel to Railway left a gap in tracking. December is a 30-day count of 48,570, scaled to 31 days and rounded.</figcaption>
</figure>

I was the only person spending money on FakeHaul. Moving from Vercel to Railway **cut my monthly bill from about $40 to between $5 and $10**. I kept the same domain so nobody lost their cart.
{:#moving-to-railway-to-keep-it-free}

## What a caregiver asked me to build

Analytics told me how often people visited FakeHaul. I had to go to Reddit to find out why.

I [asked a caregiver on r/dementia](https://www.reddit.com/r/dementia/comments/1wg6ez9/comment/pa3tfcv/?context=3) what would make FakeHaul easier to use. They wanted bigger buttons and a vintage section with things someone might recognize.

I used the listing generator to stock the vintage section and added a setting for larger buttons and text. I **shipped both in under two hours** and wrote back that day.

<figure>
  <img style="display:block;width:100%;max-width:600px;height:auto" src="/assets/img/projects/fakehaul/community-feedback.webp" srcset="/assets/img/projects/fakehaul/community-feedback-720.webp 720w, /assets/img/projects/fakehaul/community-feedback.webp 1050w" sizes="(min-width: 40em) 600px, calc(100vw - 2.75rem)" alt="The shipped Vintage section and accessibility control." width="1050" height="1080" loading="lazy" decoding="async">
  <figcaption>Vintage &amp; Collectibles and an accessibility mode with larger buttons, text, and spacing.</figcaption>
</figure>

FakeHaul isn't a care tool. I haven't tested it with people living with dementia, and I don't know whether a fake checkout helps an urge pass or keeps the habit going. If people tell me it's making things worse, I'll take it down.
{:.note title="What I don't know yet"}

I could've added a thousand more products and still missed the bigger buttons.

*Of the 2,000+ products on [FakeHaul](https://fakehaul.com/), I prompted exactly one myself. Search for "love" and you'll meet my dogs, the only two reviewers I can personally vouch for.*

## Press coverage

<div class="press-quotes-grid">
  <a href="https://www.cnn.com/2027/01/01/health/dopamine-shopping-fadcheck-wellness" class="press-quote-card" target="_blank" rel="noopener noreferrer">
    <span class="press-source">CNN {% include icon.html name="arrow-ur" %}</span>
    <span class="press-quote">Interviewed me on whether fake checkouts curb impulse buying or feed the habit.</span>
  </a>
  <a href="https://www.nytimes.com/2026/09/11/world/asia/dopamine-sites-popularity.html" class="press-quote-card" target="_blank" rel="noopener noreferrer">
    <span class="press-source">The New York Times {% include icon.html name="arrow-ur" %}</span>
    <span class="press-quote">Traced FakeHaul back to the friend I built it for.</span>
  </a>
  <a href="https://www.bbc.com/news/articles/cwn741v5rdpxo" class="press-quote-card" target="_blank" rel="noopener noreferrer">
    <span class="press-source">BBC {% include icon.html name="arrow-ur" %}</span>
    <span class="press-quote">Explored the difference between anticipating a purchase and owning it.</span>
  </a>
  <a href="https://www.today.com/life/fake-shopping-dopamine-sites-science-explained-rcna604753" class="press-quote-card" target="_blank" rel="noopener noreferrer">
    <span class="press-source">NBC’s TODAY {% include icon.html name="arrow-ur" %}</span>
    <span class="press-quote">Featured me and FakeHaul in a segment on the appeal of shopping without spending.</span>
  </a>
  <a href="https://www.fastcompany.com/91577117/fake-temu-dopamine-site-gives-shoppers-a-boost-without-buying-anything-online-shopping-addiction" class="press-quote-card" target="_blank" rel="noopener noreferrer">
    <span class="press-source">Fast Company {% include icon.html name="arrow-ur" %}</span>
    <span class="press-quote">Questioned whether keeping habit-forming mechanics could undermine the idea.</span>
  </a>
  <a href="https://www.npr.org/sections/planet-money/2026/09/25/nx-s1-5980393/why-this-pokemon-set-is-dropping-in-value" class="press-quote-card" target="_blank" rel="noopener noreferrer">
    <span class="press-source">NPR {% include icon.html name="arrow-ur" %}</span>
    <span class="press-quote">Mentioned FakeHaul in <em>The Indicator from Planet Money</em> newsletter.</span>
  </a>
</div>

Also covered by [Digital Trends](https://www.digitaltrends.com/computing/i-tried-the-internets-weirdest-shopping-trend-and-my-brain-fell-for-it-more-than-i-expected/),
[Cybernews](https://cybernews.com/tech/digital-diy-ai-projects/),
[MarketWatch](https://www.marketwatch.com/story/fake-shopping-sprees-and-happiness-insurance-the-latest-fintech-apps-reveal-our-financial-anxieties-77770a46),
[Vice](https://www.vice.com/en/article/the-internet-has-invented-fake-online-shopping-and-theres-a-wild-reason-why-people-love-it/),
[CBC Radio's The Current](https://www.cbc.ca/radio/thecurrent/fake-shopping-website-app-dopamine-9.7313588),
[Futurism](https://futurism.com/future-society/bizarre-websites-dopamine-brain),
[Money Talks News](https://www.moneytalksnews.com/the-free-fake-shopping-sites-designed-to-cure-your-spending-and-the-catch-nobody-mentions/),
[Newser](https://www.newser.com/story/393338/site-lets-you-gleefully-shop-without-spending-money.html),
[t3n](https://t3n.de/news/fake-shop-bestellung-dopamin-1749518/),
[The Cool Down](https://www.thecooldown.com/green-tech/dopamine-sites-south-korea-shopping-trend/),
[Gizbot](https://www.gizbot.com/features/dopamine-sites-fake-food-delivery-foodnevercomes-128777.html), and
[Oti Simveni](https://otisimveni.gr/2026/07/27/fakehaul-ti-einai-to-pseftiko-temu-opou-psonizeis-choris-na-agorazeis-tipota/).
