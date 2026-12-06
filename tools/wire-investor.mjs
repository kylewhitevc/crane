// One-shot wiring for the investor room. Every anchor must match exactly once or
// the script fails before writing, so a rename cannot half-apply the change.
import fs from 'node:fs';

const file = 'investor/index.html';
let s = fs.readFileSync(file, 'utf8');

function rep(find, replace, label) {
  const n = s.split(find).length - 1;
  if (n !== 1) {
    console.error('ANCHOR ' + label + ' matched ' + n + ' times');
    process.exit(1);
  }
  s = s.replace(find, replace);
}

rep(
  '<link rel="stylesheet" href="../assets/site.css">',
  '<link rel="stylesheet" href="../assets/site.css">\n<link rel="stylesheet" href="../assets/site-extra.css">',
  'stylesheet'
);

rep(
  `      <a href="#roadmap">09 Roadmap</a>
      <a href="#team">10 Team</a>
      <a href="#risks">11 Risks</a>
      <a href="#ask">12 Ask</a>
      <a href="#dataroom">13 Data room</a>`,
  `      <a href="#whynow">09 Why now</a>
      <a href="#moat">10 Moat</a>
      <a href="#plan">11 Plan</a>
      <a href="#evidence">12 Evidence</a>
      <a href="#partners">13 Partners</a>
      <a href="#roadmap">14 Roadmap</a>
      <a href="#team">15 Team</a>
      <a href="#risks">16 Risks</a>
      <a href="#ask">17 Ask</a>
      <a href="#diligence">18 Diligence</a>
      <a href="#investorfaq">19 Questions</a>
      <a href="#dataroom">20 Data room</a>`,
  'nav'
);

rep(
  `  <div class="irm">`,
  `  <div class="fig-wide" style="margin:26px 0 40px">
    <figure class="figure">
      <img src="../assets/img/rig.jpg" alt="Concept render of the rig 0 cabinet with its gantry, cameras and prize pile." width="1184" height="880" loading="lazy">
      <figcaption><span>Rig 0 · 1.2 × 0.9 m · three-axis gantry · jaw load cell</span><b>Concept render · 0 built</b></figcaption>
    </figure>
  </div>

  <div class="irm">`,
  'figure'
);

const newSections = `      <!-- 09 WHY NOW -->
      <section id="whynow">
        <p class="kicker mono">09 / Why now</p>
        <h2>Visual data is solved. Contact is the last cheap thing left to collect.</h2>
        <p>No third-party market figure is quoted in this room. The argument is structural, and every line of it can be checked by reading the field rather than a report.</p>
        <div class="moat">
          <div class="moat-row"><b>Models hit a wall</b><p>Vision-language models have absorbed most of the images and text the web can offer. The failure that remains is physical: a grasp that looks right and slips. That failure is only fixed by contact records, and contact records are the one thing the web never produced.</p></div>
          <div class="moat-row"><b>Teleop does not scale down</b><p>A lab rig with an operator costs tens to hundreds of dollars an hour. That is rational for a factory cell and irrational for a million grasps of an unmodelled plush toy. The cost curve does not bend with volume, because the operator is the volume.</p></div>
          <div class="moat-row"><b>Live selling normalised the format</b><p>Watching a stranger open a box or pull a card is now a mainstream way to spend money. A remote claw with a host is the same behaviour with a robot in it, which means the consumer side needs no new habit invented for it.</p></div>
          <div class="moat-row"><b>The hardware got boring</b><p>Steppers, belts, extrusion, a load cell and two cameras are commodity parts. A claw cabinet is a known machine with a known failure list. The scarce input is not the mechanism; it is the route, the prizes and the labeled outcomes.</p></div>
        </div>
        <div class="banner"><b>What would make this late.</b> If a well-funded lab builds its own consumer route first, the data exhaust stops being proprietary. The window is not a market forecast. It is the time it takes a competitor to decide that an arcade machine is worth building.</div>
      </section>

      <!-- 10 MOAT -->
      <section id="moat">
        <p class="kicker mono">10 / Moat</p>
        <h2>What compounds, and what does not.</h2>
        <p>The model is not the moat. A cabinet design is not the moat. The things that compound are the ones a competitor cannot copy by reading this repository.</p>
        <div class="moat">
          <div class="moat-row"><b>The route</b><p>Locations with power, traffic and a queue take time to sign, and a signed room is exclusive in practice. Twelve rooms in one region is a distribution asset that a better model cannot buy overnight. Today: zero rooms.</p></div>
          <div class="moat-row"><b>The prize supply chain</b><p>Prize cost is the largest variable cost in the unit model. Serialized collectables, direct factory relationships and a restock calendar that doubles as a curriculum are operational assets. Today: a plan and a $2.40 average assumption.</p></div>
          <div class="moat-row"><b>The episode corpus</b><p>Every paid play adds a record with provenance: rig, build, calibration, restock batch, force trace, mechanical outcome. A buyer who trains on it carries switching cost, and the corpus gets more valuable per record as the object mix widens. Today: zero records.</p></div>
          <div class="moat-row"><b>The creator graph</b><p>Attribution codes, audience overlap and which host converts which pile is a proprietary map of demand. It also lowers the cost of the next room. Today: zero attributed plays.</p></div>
          <div class="moat-row"><b>The regulatory position</b><p>A written Ohio skill-vs-chance opinion, prize caps and a state launch list are slow, unglamorous and expensive to replicate. A competitor can copy a claw in a month and a compliant paid-play structure in a year. Today: not started.</p></div>
        </div>
        <p style="margin-top:20px">Intellectual property was screened rather than assumed. The broad claims are dead on prior art, including a prize-machine patent that already stores grip force at the drop, and most of CRANE's own detail is already disclosed on the public site. One narrow control arrangement remains unpublished and is the candidate for a provisional. The posture and the disclosure problem are stated in <a href="../docs/IP.md">docs/IP.md</a>; the claim sketches stay in the private patent lab.</p>
        <div class="banner"><b>Not a moat.</b> The policy architecture, the cabinet, the website and the brand. All four are copyable, and saying otherwise would be the first dishonest line in this room.</div>
      </section>

      <!-- 11 PLAN -->
      <section id="plan">
        <p class="kicker mono">11 / Plan</p>
        <h2>A plan with the assumptions exposed.</h2>
        <p>This is not a forecast. It is the arithmetic of the unit model extended over three years, with the data price kept deliberately below the $0.35 used in the model and set to zero in year one, because no buyer exists.</p>
        <table class="plan">
          <tr><th>Plan</th><th class="num">Year 1</th><th class="num">Year 2</th><th class="num">Year 3</th></tr>
          <tr><td>Rigs at year end</td><td class="num">12</td><td class="num">50</td><td class="num">120</td></tr>
          <tr><td>Average rigs operating</td><td class="num">3</td><td class="num">30</td><td class="num">85</td></tr>
          <tr><td>Rig-months</td><td class="num">36</td><td class="num">360</td><td class="num">1,020</td></tr>
          <tr><td>Coin-op revenue</td><td class="num">$259,200</td><td class="num">$2,592,000</td><td class="num">$7,344,000</td></tr>
          <tr><td>Data licence revenue</td><td class="num">$0</td><td class="num">$583,200</td><td class="num">$2,754,000</td></tr>
          <tr><td>Total revenue</td><td class="num">$259,200</td><td class="num">$3,175,200</td><td class="num">$10,098,000</td></tr>
          <tr><td>Gross profit</td><td class="num">$207,360</td><td class="num">$2,656,800</td><td class="num">$8,629,200</td></tr>
          <tr><td>Operating cost</td><td class="num">$900,000</td><td class="num">$2,400,000</td><td class="num">$4,800,000</td></tr>
          <tr class="total"><td>EBITDA</td><td class="num neg">-$692,640</td><td class="num pos">$256,800</td><td class="num pos">$3,829,200</td></tr>
          <tr><td>Rig capex</td><td class="num">$264,000</td><td class="num">$836,000</td><td class="num">$1,540,000</td></tr>
        </table>
        <p class="plan-note">Inputs: $2.00 per play, 120 plays a rig day, 30-day months, $1.60 gross profit per play, three episodes per play. Data price $0.00 in year one, $0.15 in year two, $0.25 in year three, all below the $0.35 in the model. Rig capex $22,000, falling only if a batch of ten is ordered. Operating cost is a team, a room, legal and support; it is a founder estimate, not a quote.</p>
        <div class="banner"><b>Funding arithmetic.</b> Year one consumes $956,640 of cash (operating cost plus rig capex, less gross profit). The $1.5M round covers that with a buffer. Year two needs a $2.0M seed to fund 38 more rigs; this round does not fund it, and the plan says so rather than pretending one round reaches 120 machines.</div>
        <h3>What has to be true</h3>
        <ul>
          <li>A rig holds 120 paid plays a day in a real room, measured over 30 days, not modelled.</li>
          <li>Prize cost stays at or below $2.40 per win at a 9% win rate as the mix moves to collectables.</li>
          <li>One lab pays something for an episode. The plan does not require $0.35; it requires a price that covers the creator share.</li>
          <li>Uptime stays above 95%, because a machine that is down is a negative-cost data source with no data.</li>
        </ul>
      </section>

      <!-- 12 EVIDENCE -->
      <section id="evidence">
        <p class="kicker mono">12 / Evidence</p>
        <h2>What exists, and what it actually proves.</h2>
        <div class="two">
          <div class="card">
            <h4 class="amber mono" style="font-size:10px">Built and inspectable</h4>
            <ul style="color:var(--bone-dim);font-size:14px;padding-left:16px">
              <li>A browser rig with grip scoring, slip probability and an assist policy</li>
              <li>A collectables drop room with serials, rarity, a vault and a shoutout layer</li>
              <li>A rig plan whose bill of materials totals $22,000 exactly</li>
              <li>An editable unit model, an episode schema, a risk memo and an IP screen</li>
              <li>A partner program with published terms and a working application</li>
            </ul>
          </div>
          <div class="card">
            <h4 class="mono" style="font-size:10px;color:var(--rust)">Not built, and named</h4>
            <ul style="color:var(--bone-dim);font-size:14px;padding-left:16px">
              <li>Rig 0, or any machine at all</li>
              <li>A paid play, a venue agreement or a foot-traffic number</li>
              <li>A single dollar of revenue or a data licence</li>
              <li>An Ohio legal opinion on skill-vs-chance</li>
              <li>A robotics engineer on the team</li>
            </ul>
          </div>
        </div>
        <table class="spec" style="margin-top:34px">
          <tr><th>Claim</th><th>Status</th></tr>
          <tr><td>The loop can be shown to a player</td><td>Proven in a browser demo, not with a machine</td></tr>
          <tr><td>The unit model is profitable on coin-op alone</td><td>Arithmetic on assumptions; no measured play</td></tr>
          <tr><td>A rig can be built for $22,000</td><td>Costed bill of materials; no quotes</td></tr>
          <tr><td>A lab will pay for an episode</td><td>Unproven. The first paid pilot is the test</td></tr>
          <tr><td>Creators will send players</td><td>Unproven. Zero attributed plays</td></tr>
        </table>
        <div class="banner"><b>What would change our mind.</b> A paid pilot priced below $0.10 an episode kills the data thesis, and the company becomes a coin-op operator with a sensor. That is a real business and a much smaller one, and the round is sized to find out cheaply.</div>
      </section>

      <!-- 13 PARTNERS -->
      <section id="partners">
        <p class="kicker mono">13 / Partners</p>
        <h2>Brands and venues rent the machine, not the odds.</h2>
        <p>The partner program is public at <a href="../partners/">/partners/</a> with a two-minute application and the terms on one screen. It exists because a machine needs a room and a host before it needs a data buyer, and because a brand will pay for a drop that its audience already understands.</p>
        <table class="spec">
          <tr><th>Partner</th><th>What they get</th><th>What they cannot do</th></tr>
          <tr><td>Creator or affiliate</td><td>15% of gross profit on attributed plays for 30 days; the item on a personal win</td><td>Set odds, take cash for a win, or exceed the 20% payout ceiling</td></tr>
          <tr><td>Venue</td><td>20–30% of net coin-op on a revenue-share install, no capex</td><td>Change prize mix beyond the fixed menu, or the payout math</td></tr>
          <tr><td>Brand</td><td>A sponsored pile or branded drop room with serialized prizes</td><td>Control win rate, claw strength or grip force; require a guaranteed revenue number</td></tr>
        </table>
        <p style="margin-top:20px">A brand sponsorship is priced as a campaign, with the payout math fixed before the first play. That is deliberate: the moment a sponsor can negotiate the odds, the outcome label stops being mechanical and the dataset loses the property that makes it worth buying.</p>
        <div class="banner"><b>Guardrail.</b> Creator and partner payouts are capped at 20% of a rig's monthly gross profit. If the channel costs more than that, the program pauses rather than the machine running at a loss to feed a stream.</div>
      </section>

      <!-- 14 ROADMAP -->`;

rep('      <!-- 09 ROADMAP -->', newSections, 'insert sections');

rep('<p class="kicker mono">09 / Roadmap</p>', '<p class="kicker mono">14 / Roadmap</p>', 'roadmap kicker');
rep('<p class="kicker mono">10 / Team</p>', '<p class="kicker mono">15 / Team</p>', 'team kicker');
rep('<p class="kicker mono">11 / Risks</p>', '<p class="kicker mono">16 / Risks</p>', 'risks kicker');
rep('<p class="kicker mono">12 / Ask</p>', '<p class="kicker mono">17 / Ask</p>', 'ask kicker');

const beforeData = `      <!-- 18 DILIGENCE -->
      <section id="diligence">
        <p class="kicker mono">18 / Diligence</p>
        <h2>Ask for these before you believe anything.</h2>
        <p>Everything available is a file in the repository. Everything unavailable is named as unavailable, which is more useful than a placeholder.</p>
        <table class="spec">
          <tr><th>Item</th><th>Status</th><th>Where</th></tr>
          <tr><td>Source code, simulation and site</td><td>Available, MIT code</td><td><a href="https://github.com/kylewhitevc/crane">GitHub</a></td></tr>
          <tr><td>Unit economics with every input</td><td>Available</td><td><a href="../docs/MODEL.md">MODEL.md</a></td></tr>
          <tr><td>Rig 0 build book and bill of materials</td><td>Available, $22,000 total</td><td><a href="../docs/BUILD.md">BUILD.md</a></td></tr>
          <tr><td>Episode schema, consent and retention</td><td>Available</td><td><a href="../docs/DATA.md">DATA.md</a></td></tr>
          <tr><td>Risk and regulatory memo</td><td>Draft for counsel</td><td><a href="../docs/RISK.md">RISK.md</a></td></tr>
          <tr><td>IP posture and prior-art spot check</td><td>Available; claim sketches private</td><td><a href="../docs/IP.md">IP.md</a></td></tr>
          <tr><td>Partner terms</td><td>Available</td><td><a href="../docs/PARTNERS.md">PARTNERS.md</a></td></tr>
          <tr><td>Cap table</td><td>On request, under NDA</td><td>Email</td></tr>
          <tr><td>Ohio legal opinion</td><td>Does not exist</td><td>Budgeted in the round</td></tr>
          <tr><td>Financial statements</td><td>None, no revenue</td><td>Not applicable</td></tr>
          <tr><td>Venue LOIs, data LOIs, references</td><td>None signed; references on request</td><td>Email</td></tr>
        </table>
      </section>

      <!-- 19 INVESTOR FAQ -->
      <section id="investorfaq">
        <p class="kicker mono">19 / Questions</p>
        <h2>The ones a real diligence call asks.</h2>
        <div class="qa">
          <details open>
            <summary>Why not just sell claw machines?</summary>
            <p>Because the machine is the cheap part and the episodes are the asset. Selling cabinets is a hardware business with a support tail and no compounding. Running the route keeps the prize supply, the queue and the outcome records, which is where the value is.</p>
          </details>
          <details>
            <summary>Why won't a lab just build this?</summary>
            <p>It might. A lab can build a rig; it cannot easily build a room, a prize supply chain and a consumer habit, and it will not want to. The bet is that licensing contact data is cheaper for a lab than operating arcades. If that bet is wrong, the coin-op business still stands on its own.</p>
          </details>
          <details>
            <summary>What if the data is worth nothing?</summary>
            <p>Then CRANE is a coin-op operator with a sensor, at $1.60 of gross profit per $2 play. That is a smaller company and a worse venture case. The round is explicitly sized to test the data price before a fleet is built, and the month-nine kill criterion says so.</p>
          </details>
          <details>
            <summary>Why hardware at all?</summary>
            <p>Because the label comes from gravity. A simulation can generate a million grasps and still be wrong about the plush bear. The physical chute is the only annotator that cannot drift, and it only exists if a machine exists.</p>
          </details>
          <details>
            <summary>Do creators become the business?</summary>
            <p>No. Creator payouts are 15% of gross profit, capped at 20% of a rig's monthly gross profit, and paid from margin rather than from a marketing budget. Venue distribution has to work without a creator attached before the program scales.</p>
          </details>
          <details>
            <summary>What does $1.5M actually prove?</summary>
            <p>One rig at 95% uptime in a real room, 10,000 paid plays, 30,000 labeled episodes, a measured latency, a signed venue or two, and one lab's answer on price. It does not prove a fleet. It answers whether a fleet is worth funding.</p>
          </details>
          <details>
            <summary>What is the most likely way this fails?</summary>
            <p>Not the model and not the data price. A gripper that jams on a Tuesday, a room with no traffic, and a founder spending a year on hardware instead of distribution. That is why the first hire is controls and the first gate is uptime.</p>
          </details>
        </div>
      </section>

      <!-- 20 DATA ROOM -->`;

rep('      <!-- 13 DATA ROOM -->', beforeData, 'diligence insert');
rep('<p class="kicker mono">13 / Data room</p>', '<p class="kicker mono">20 / Data room</p>', 'data room kicker');

rep(
  `          <div class="doc"><a href="../docs/PILOT.md">Rig 0 build plan &amp; BOM</a><span>Available</span></div>`,
  `          <div class="doc"><a href="../docs/BUILD.md">Rig 0 build book &amp; BOM</a><span>Available</span></div>
          <div class="doc"><a href="../docs/PILOT.md">Rig 0 pilot plan</a><span>Available</span></div>`,
  'build row'
);
rep(
  `          <div class="doc"><a href="../docs/RISK.md">Risk &amp; regulatory memo</a><span>Available</span></div>`,
  `          <div class="doc"><a href="../docs/RISK.md">Risk &amp; regulatory memo</a><span>Available</span></div>
          <div class="doc"><a href="../docs/IP.md">IP posture &amp; prior art</a><span>Available</span></div>
          <div class="doc"><a href="../docs/PARTNERS.md">Creator, venue &amp; brand terms</a><span>Available</span></div>
          <div class="doc"><a href="../docs/PLAN.md">Three-year plan</a><span>Available</span></div>`,
  'risk row'
);

fs.writeFileSync(file, s);
console.log('investor room wired: ' + s.length + ' bytes');
