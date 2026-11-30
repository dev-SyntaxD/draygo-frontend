import Link from "next/link";
import type { LegalDoc } from "@/components/marketing/LegalPage";
import { List, Note } from "@/content/legal/blocks";

// Terms of Service. Written to match what the platform does today (see content/platform.ts):
// features still in development are covered by section 14, not promised here.
// Have counsel review before publishing changes, and update EFFECTIVE when the text changes.

const EFFECTIVE = "November 18, 2026";

export const TERMS: LegalDoc = {
  title: "Terms of Service",
  crumb: "Terms",
  effective: EFFECTIVE,
  intro: (
    <p>
      These terms govern your use of Draygo: the draygo.net website, the Draygo dashboard at draygo.io, the Draygo
      mobile apps and the related services. Please read them carefully. They explain what Draygo does, what it
      doesn&apos;t do, and what we expect from everyone who uses it.
    </p>
  ),
  jump: ["platform", "credits", "acceptable-use", "contact"],
  other: { label: "Read the Privacy Policy", href: "/privacy" },
  sections: [
    {
      id: "acceptance",
      title: "Acceptance of Terms",
      body: (
        <>
          <p>
            These Terms of Service (&ldquo;Terms&rdquo;) are an agreement between you and <strong>Draygo LLC</strong>{" "}
            (&ldquo;Draygo,&rdquo; &ldquo;we,&rdquo; &ldquo;us&rdquo; or &ldquo;our&rdquo;). By creating an account,
            browsing the site, requesting a quote, posting or bidding on a load, buying credits or otherwise using the
            Draygo website, dashboard, mobile apps or APIs (together, the &ldquo;Platform&rdquo;), you agree to these
            Terms and to our <Link href="/privacy">Privacy Policy</Link>.
          </p>
          <p>If you do not agree, do not use the Platform.</p>
        </>
      ),
    },
    {
      id: "platform",
      title: "What Draygo Is",
      body: (
        <>
          <p>
            Draygo is a technology platform for drayage, intermodal and port-to-port container moves in North America.
            It lets shippers, brokers, carriers, dispatchers and drivers price moves, post and find loads, bid on and
            book jobs, track containers and keep job documents in one place.
          </p>
          <Note important>
            <strong>Draygo is not a motor carrier, freight broker or freight forwarder.</strong> We do not transport
            freight, take possession of cargo, or arrange transportation on anyone&apos;s behalf. When a shipper or broker
            books a carrier through Draygo, the agreement for that move is between them. Draygo is not a party to it and
            is not responsible for how the move is performed.
          </Note>
        </>
      ),
    },
    {
      id: "eligibility",
      title: "Eligibility and Business Use",
      body: (
        <>
          <p>To use the Platform you must:</p>
          <List items={[
            "Be at least 18 years old and able to enter into a binding contract.",
            "Use the Platform for business purposes, not personal or household ones.",
            "Have authority to bind the company you register for, if you sign up on its behalf. These Terms then apply to that company too.",
            "Not be barred from using the Platform under U.S. law or a previous suspension by Draygo.",
          ]} />
        </>
      ),
    },
    {
      id: "accounts",
      title: "Accounts and Security",
      body: (
        <>
          <p>
            You sign up with a mobile number, which we verify with a one-time code, and you choose a role: shipper,
            broker or carrier. Carriers can add dispatchers and drivers to their account. You are responsible for:
          </p>
          <List items={[
            "Giving accurate, current and complete information, and keeping it up to date.",
            "Keeping your password and sign-in codes private.",
            "Everything that happens under your account, including by users you add to it.",
            "Telling us right away at support@draygo.net if you think someone has accessed your account without permission.",
          ]} />
          <p>You can see your signed-in devices and sign any of them out from My Account in the dashboard.</p>
        </>
      ),
    },
    {
      id: "verification",
      title: "Verification of Carriers and Brokers",
      body: (
        <>
          <p>
            Carriers and brokers provide their MC and DOT numbers at sign-up. Draygo can check them against public FMCSA
            data, and companies can complete business (KYB) verification.
          </p>
          <p>
            These checks are a convenience, not a guarantee. They show what public records and the information you gave us
            said at the time of the check. You remain responsible for your own due diligence, including confirming a
            carrier&apos;s operating authority, insurance, UIIA status and safety record before you tender a container.
          </p>
          <p>Carriers must hold and keep current all authority, insurance, licenses and permits required for the moves they accept.</p>
        </>
      ),
    },
    {
      id: "quotes",
      title: "Quotes and Estimates",
      body: (
        <>
          <p>
            Draygo&apos;s instant quotes are estimates. They are calculated from route mileage, state fuel prices, fuel
            surcharge, terminal drayage rates, tolls, chassis days, layover and other inputs available when you run the
            quote. A quote is not an offer to haul and does not bind any carrier.
          </p>
          <p>The price of an actual move is what the shipper or broker and the carrier agree. It can differ from the quote because of, for example:</p>
          <List items={[
            "Waiting time, detention, demurrage or per diem",
            "Terminal congestion, appointment changes or rejected appointments",
            "Chassis, overweight, hazmat or other accessorial charges",
            "Route changes, tolls or fuel prices that differ from the inputs",
            "Terminal, port or government fees",
          ]} />
        </>
      ),
    },
    {
      id: "loads",
      title: "Loads, Bids and Bookings",
      body: (
        <>
          <p>When you post a load, you confirm that you are entitled to tender it and that its details (container, pickup and delivery locations, dates, weight, hazmat status and requirements) are accurate.</p>
          <p>When a carrier bids, the carrier offers to move the container on the stated terms. When you accept a bid, you and the carrier agree to those terms. Both of you must then:</p>
          <List items={[
            "Perform the move as agreed, or cancel promptly and in good faith.",
            "Settle rates, accessorials and payment directly with each other, unless a Draygo payment feature is used for that move.",
            "Handle cargo claims, damage and delays between yourselves. Draygo's claims tool helps you record and follow a claim but does not decide or pay it.",
          ]} />
          <p>Loads on the public load board show limited details. Contact details, references and full delivery addresses are shown only to the parties to a booking.</p>
        </>
      ),
    },
    {
      id: "credits",
      title: "Credits, Plans and Payment",
      body: (
        <>
          <p>Signing up and browsing are free. Some actions are paid:</p>
          <List items={[
            <><strong>Credits.</strong> Paid actions, such as a detailed quote, a branded PDF quote, posting a load, booking a driver, unlocking contact details or a container search, cost credits. The number of credits each action costs is shown on the <Link href="/pricing">Pricing</Link> page and in the dashboard before you confirm it.</>,
            <><strong>DrayChain.</strong> Credits are sold through DrayChain at $1 per credit as a one-time purchase. Your purchase is completed on DrayChain&apos;s checkout and paid through its payment processor (Stripe), under DrayChain&apos;s terms.</>,
            <><strong>Subscription plans.</strong> Plans, where offered, cover some paid actions instead of credits. A plan&apos;s price, billing cycle and what it covers are shown in the dashboard under My Account → Subscription before you subscribe.</>,
            <><strong>Taxes.</strong> Prices do not include taxes unless stated. You are responsible for any applicable taxes.</>,
          ]} />
          <p>The rate a carrier charges for a move is separate from credits and plans, and is settled between the parties to the move.</p>
        </>
      ),
    },
    {
      id: "refunds",
      title: "Refunds",
      body: (
        <>
          <p>Credits are spent when the action they pay for is completed, and spent credits are not refundable.</p>
          <p>
            If a paid action fails because of a fault on our side, we will restore the credits it used. Requests to
            refund unused credits are handled case by case under DrayChain&apos;s refund terms and applicable law. Contact{" "}
            <a href="mailto:support@draygo.net">support@draygo.net</a> with your account email and the purchase details.
          </p>
          <p>Credits have no cash value, cannot be transferred to another account, and are not a bank deposit or stored-value product.</p>
        </>
      ),
    },
    {
      id: "tracking",
      title: "Tracking and the Driver App",
      body: (
        <>
          <p>
            Drivers share their location from the Draygo app while they are on a job. Draygo uses it to show the truck on
            the map, estimate arrival times, log arrivals and departures at stops and run the detention clock. Carriers
            are responsible for telling their drivers about location sharing and getting any consent the law requires.
          </p>
          <p>
            Tracking depends on the driver&apos;s phone, signal and settings. Positions, ETAs, stop events and detention
            times are records to help you run the move. They may be delayed or incomplete and should be checked against
            gate tickets and other records before they are used to bill or dispute charges.
          </p>
        </>
      ),
    },
    {
      id: "content",
      title: "Your Data and Documents",
      body: (
        <>
          <p>
            You keep ownership of the information and documents you add to the Platform, such as job details, PODs, gate
            tickets, photos and records (&ldquo;Your Content&rdquo;). You give Draygo a non-exclusive license to host,
            process, display and share Your Content as needed to run the Platform for you and the other parties to your
            jobs, and to keep the records the law requires.
          </p>
          <p>You confirm that you have the right to upload Your Content and that it is accurate. We may use data that does not identify you or your company to operate and improve the Platform, for example to improve quote accuracy.</p>
        </>
      ),
    },
    {
      id: "acceptable-use",
      title: "Acceptable Use",
      body: (
        <>
          <p>You must not:</p>
          <List items={[
            "Post fake or misleading loads, bids, documents, MC/DOT numbers or company details.",
            "Use another person's account or identity, or share sign-in codes.",
            "Use contact details you unlocked on Draygo for spam or for anything other than the move they relate to.",
            "Scrape, copy or resell Platform data, or access the Platform with bots or automated tools except through APIs we provide for that purpose.",
            "Try to get around credits or payment, for example by bad-faith chargebacks.",
            "Interfere with the Platform's security, upload malware, or probe or overload our systems.",
            "Use the Platform for anything unlawful, including moving prohibited goods or violating transportation, customs or sanctions laws.",
          ]} />
        </>
      ),
    },
    {
      id: "third-party",
      title: "Third-Party Services",
      body: (
        <p>
          The Platform relies on and links to services run by others, including DrayChain for credits, payment processors,
          mapping and routing providers, SMS and email providers, and public data such as FMCSA records and terminal
          information. Those services have their own terms. We are not responsible for them, and their data may be
          incomplete or out of date.
        </p>
      ),
    },
    {
      id: "beta",
      title: "Features in Development",
      body: (
        <p>
          Features marked &ldquo;Coming soon,&rdquo; &ldquo;beta&rdquo; or similar are not yet generally available. We
          describe them so you know what is planned, but we may change, delay or cancel them. If we let you try one early,
          it is provided as is and may change or stop working.
        </p>
      ),
    },
    {
      id: "ip",
      title: "Intellectual Property",
      body: (
        <p>
          The Platform, including its software, design, text, graphics, logos, and the Draygo, DrayRate, DrayRoute,
          DrayToll, DrayGPS and DrayChain names, belongs to Draygo or its licensors. We give you a limited, revocable,
          non-transferable right to use the Platform under these Terms. You may not copy, modify, reverse engineer or
          build a competing product from the Platform. If you send us feedback, we may use it without any obligation to you.
        </p>
      ),
    },
    {
      id: "warranties",
      title: "Disclaimer of Warranties",
      body: (
        <Note>
          <p className="legal-caps">
            The Platform is provided &ldquo;as is&rdquo; and &ldquo;as available.&rdquo; To the fullest extent the law
            allows, Draygo disclaims all warranties, express or implied, including merchantability, fitness for a
            particular purpose, title and non-infringement. We do not promise that the Platform will be uninterrupted or
            error-free, that quotes, tracking or verification results will be accurate or complete, or that any user will
            perform as agreed.
          </p>
        </Note>
      ),
    },
    {
      id: "liability",
      title: "Limitation of Liability",
      body: (
        <>
          <Note>
            <p className="legal-caps">
              To the fullest extent the law allows, Draygo will not be liable for any indirect, incidental, special,
              consequential or punitive damages, or for lost profits, revenue, data or business, arising from or related
              to the Platform. Draygo is not liable for loss of or damage to cargo, for delays, demurrage, detention or
              per diem, or for the acts or omissions of shippers, brokers, carriers, drivers, terminals or other third
              parties.
            </p>
          </Note>
          <p>
            Our total liability for all claims relating to the Platform is limited to the greater of the amount you paid
            Draygo in the 12 months before the claim arose and $100. Some jurisdictions do not allow these limits, so
            they apply to you only as far as the law permits.
          </p>
        </>
      ),
    },
    {
      id: "indemnification",
      title: "Indemnification",
      body: (
        <p>
          You will defend, indemnify and hold harmless Draygo and its officers, employees and contractors from any claims,
          losses, damages, fines and costs (including reasonable legal fees) arising from your use of the Platform, Your
          Content, the moves you post, accept or perform, or your breach of these Terms or the law.
        </p>
      ),
    },
    {
      id: "termination",
      title: "Suspension, Termination and Account Deletion",
      body: (
        <>
          <p>
            We may suspend or close an account, remove content or limit access if we reasonably believe it is needed to
            protect the Platform or its users, for example for a breach of these Terms, suspected fraud, an inactive or
            invalid operating authority, or unpaid amounts. Where we can, we will tell you why.
          </p>
          <p>
            You can delete your account at any time from My Account in the dashboard. Deletion takes effect after a
            30-day grace period, during which you can cancel it from the sign-in page. Job, bid and payment records are
            kept in anonymized form after deletion, as described in the <Link href="/privacy#retention">Privacy Policy</Link>.
          </p>
          <p>Unused credits, amounts owed and the sections of these Terms that by their nature should survive (including payment, intellectual property, disclaimers, limitation of liability and indemnification) continue after your account ends.</p>
        </>
      ),
    },
    {
      id: "governing-law",
      title: "Governing Law and Disputes",
      body: (
        <>
          <p>
            These Terms are governed by the laws of the United States and of the state in which Draygo LLC is organized,
            without regard to conflict-of-law rules. Courts located in that state have exclusive jurisdiction over any
            dispute arising from these Terms or the Platform, and you consent to their jurisdiction.
          </p>
          <p>Before filing a claim, please contact us at <a href="mailto:legal@draygo.net">legal@draygo.net</a> so we can try to resolve it informally within 30 days.</p>
        </>
      ),
    },
    {
      id: "changes",
      title: "Changes to These Terms",
      body: (
        <p>
          We may update these Terms as the Platform changes. We will post the new version here with a new effective date
          and, for material changes, tell you by email or in the dashboard before they take effect. If you keep using the
          Platform after the new Terms take effect, you accept them. If you do not agree, stop using the Platform and you
          may delete your account.
        </p>
      ),
    },
    {
      id: "general",
      title: "General",
      body: (
        <List items={[
          "These Terms and the Privacy Policy are the whole agreement between you and Draygo about the Platform.",
          "If any part of these Terms is found unenforceable, the rest stays in effect.",
          "If we do not enforce a right, we have not waived it.",
          "You may not transfer your account or these Terms without our written consent. We may transfer them as part of a merger, acquisition or sale of assets.",
          "Neither of us is responsible for delays caused by events outside reasonable control, such as port closures, outages or natural disasters.",
        ]} />
      ),
    },
    {
      id: "contact",
      title: "Contact Information",
      body: (
        <>
          <p>Questions about these Terms:</p>
          <Note>
            <p><strong>Draygo LLC</strong></p>
            <p>Legal: <a href="mailto:legal@draygo.net">legal@draygo.net</a></p>
            <p>Support: <a href="mailto:support@draygo.net">support@draygo.net</a> · <Link href="/support">Support form</Link></p>
            <p>Website: <a href="https://draygo.net">draygo.net</a></p>
          </Note>
        </>
      ),
    },
  ],
};
