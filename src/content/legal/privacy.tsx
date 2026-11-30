import Link from "next/link";
import type { LegalDoc } from "@/components/marketing/LegalPage";
import { List, Note } from "@/content/legal/blocks";

// Privacy Policy. Describes what the platform actually collects and does today (draygo-mono-repo
// API: phone OTP sign-up, account deletion with a 30-day grace period, redacted public load board;
// this site: Web3Forms contact forms, consent-gated analytics/marketing cookies).
// Have counsel review before publishing changes, and update EFFECTIVE when the text changes.

const EFFECTIVE = "November 18, 2026";

export const PRIVACY: LegalDoc = {
  title: "Privacy Policy",
  crumb: "Privacy",
  effective: EFFECTIVE,
  intro: (
    <p>
      This policy explains what information Draygo collects when you use draygo.net, the Draygo dashboard and the
      Draygo mobile apps, how we use and share it, how long we keep it, and the choices you have.{" "}
      <strong>We do not sell your personal information.</strong>
    </p>
  ),
  jump: ["collect", "location", "sharing", "rights"],
  other: { label: "Read the Terms of Service", href: "/terms" },
  sections: [
    {
      id: "scope",
      title: "Who We Are and What This Covers",
      body: (
        <>
          <p>
            Draygo LLC (&ldquo;Draygo,&rdquo; &ldquo;we,&rdquo; &ldquo;us&rdquo;) runs the Draygo platform for drayage
            and intermodal container moves. This policy covers the website at draygo.net, the dashboard at draygo.io, the
            Draygo mobile apps and our support channels (together, the &ldquo;Platform&rdquo;).
          </p>
          <p>
            Draygo is built for businesses: shippers, brokers, carriers, dispatchers and drivers. When a company uses Draygo,
            it decides who it adds to its account, and we process its team&apos;s information to provide the Platform to
            that company.
          </p>
        </>
      ),
    },
    {
      id: "collect",
      title: "Information You Give Us",
      body: (
        <>
          <h3>Account and company</h3>
          <List items={[
            "Name, email address, mobile number and password (stored as a secure hash, never in plain text)",
            "Your role (shipper, broker, carrier, dispatcher or driver) and company name, address and location",
            "MC and DOT numbers, and business verification (KYB) details when you complete it",
          ]} />
          <h3>Fleet records (carriers)</h3>
          <List items={[
            "Drivers, dispatchers and sub-carriers you add",
            "Truck and chassis records: registration, insurance and inspection documents",
            "IFTA sticker records and drivers' 1099 forms, including amounts, EIN and scans you upload",
          ]} />
          <h3>Jobs</h3>
          <List items={[
            "Quotes you run, and loads you post or bid on: container numbers, terminals, addresses, dates, weights and rates",
            "Documents and photos on a job: PODs, gate tickets, seal photos and cargo claims",
          ]} />
          <h3>When you contact us</h3>
          <p>
            Messages you send through our contact, support, demo or chat forms, including your name, email, company,
            role and what you write. These forms are delivered to our inbox through Web3Forms.
          </p>
        </>
      ),
    },
    {
      id: "automatic",
      title: "Information Collected Automatically",
      body: (
        <>
          <List items={[
            "Device and browser type, operating system and app version",
            "IP address and approximate location derived from it",
            "Sign-in sessions and devices, so you can see and sign them out from My Account",
            "Pages and features used, and crash and error reports",
            "Cookies and similar technologies, described in section 07",
          ]} />
        </>
      ),
    },
    {
      id: "location",
      title: "Location Data from the Driver App",
      body: (
        <>
          <p>
            The Draygo driver app shares the driver&apos;s location <strong>only while the driver is on a job</strong>, and
            only with the driver&apos;s permission on their phone. Locations are sent in small batches rather than as a
            constant stream.
          </p>
          <p>We use them to:</p>
          <List items={[
            "Show the truck on the map and estimate arrival times",
            "Log arrival and departure at pickup, delivery and empty return automatically",
            "Run the detention clock from the arrival event",
            "Keep the route history on the job for the parties to that job",
          ]} />
          <p>Drivers can turn location access off in their phone settings at any time. Tracking and automatic stop events then stop working for their jobs.</p>
        </>
      ),
    },
    {
      id: "use",
      title: "How We Use Information",
      body: (
        <List items={[
          "Create and secure your account, including verifying your phone number with a one-time code",
          "Run quotes, post and match loads, handle bids and bookings, and track jobs",
          "Check MC and DOT numbers against public FMCSA data and verify businesses",
          "Show your job details, documents and tracking to the other parties to that job",
          "Process credit purchases and subscriptions, and keep billing records",
          "Send sign-in codes, job notifications and service messages",
          "Answer support requests and demo bookings",
          "Detect and prevent fraud, abuse and security incidents, and keep audit logs of admin and security actions",
          "Improve the Platform, for example the accuracy of our quotes, using data that does not identify you where we can",
          "Meet legal, tax and accounting obligations",
        ]} />
      ),
    },
    {
      id: "messages",
      title: "Texts and Emails",
      body: (
        <>
          <p>
            We send a one-time code by SMS to verify your mobile number at sign-up and when you sign in or confirm
            sensitive actions. We also send service emails and in-app notifications about your account and jobs. These
            are part of the service and you cannot opt out of them while your account is open.
          </p>
          <p>If we send marketing emails, each one will include a link to unsubscribe. Message and data rates may apply to texts.</p>
        </>
      ),
    },
    {
      id: "cookies",
      title: "Cookies and Your Choices",
      body: (
        <>
          <p>We use three kinds of cookies on draygo.net:</p>
          <List items={[
            <><strong>Strictly necessary:</strong> sign-in, security, and remembering your cookie choice. Always on.</>,
            <><strong>Analytics:</strong> anonymous traffic statistics that help us improve the site. Only with your consent.</>,
            <><strong>Marketing:</strong> measuring campaigns and showing relevant Draygo ads on other sites. Only with your consent.</>,
          ]} />
          <p>
            You choose in the cookie banner when you first visit. Your choice is saved for 180 days, and you can change it
            any time with <strong>Cookie Settings</strong> in the footer of every page, or block cookies in your browser.
          </p>
        </>
      ),
    },
    {
      id: "sharing",
      title: "How We Share Information",
      body: (
        <>
          <Note important><strong>We do not sell your personal information or share it for cross-context behavioral advertising without your consent.</strong></Note>
          <p>We share information only as needed to run the Platform:</p>
          <List items={[
            <><strong>Other parties to your jobs.</strong> When a load is booked, the shipper or broker and the carrier see each other&apos;s contact details, the job&apos;s documents and its tracking. Contact details are also shown when a user unlocks them on a bid.</>,
            <><strong>The public load board.</strong> Open loads appear on draygo.net with limited details: lane, container type, weight, pickup date and similar. Contact details, references and full delivery street addresses are not shown publicly.</>,
            <><strong>Your company.</strong> Carriers can see the dispatchers and drivers on their account and the jobs they handle.</>,
            <><strong>Service providers</strong> that work for us under contract: cloud hosting, SMS and email delivery, maps and routing, error monitoring, form delivery (Web3Forms) and customer support tools.</>,
            <><strong>DrayChain and payment processors.</strong> Credit purchases are completed on DrayChain and paid through Stripe. We share what they need to apply credits to your account; we do not receive or store full card numbers.</>,
            <><strong>Legal and safety.</strong> When required by law or legal process, or to protect the rights, property or safety of Draygo, our users or others.</>,
            <><strong>Business transfers.</strong> If Draygo is involved in a merger, acquisition or sale of assets, information may transfer as part of it, under this policy.</>,
          ]} />
        </>
      ),
    },
    {
      id: "security",
      title: "How We Protect Information",
      body: (
        <>
          <List items={[
            "Encryption in transit (HTTPS) for the website, dashboard, apps and API",
            "Passwords stored as secure hashes, and phone verification at sign-up",
            "Role-based access, so each user sees only what their role allows",
            "Session and device control: see every signed-in device and sign it out",
            "An append-only audit log of security and admin actions",
          ]} />
          <p>No system is perfectly secure. If we learn of a breach that affects your personal information, we will notify you and the authorities as the law requires.</p>
        </>
      ),
    },
    {
      id: "retention",
      title: "How Long We Keep Information",
      body: (
        <>
          <p>We keep information while your account is open and as long as needed to provide the Platform, resolve disputes and meet legal, tax and accounting obligations.</p>
          <p>
            When you delete your account from My Account, deletion is scheduled for <strong>30 days</strong> later. During
            that time you are signed out everywhere and can cancel from the sign-in page. After 30 days we erase your
            personal information and anonymize your user record.
          </p>
          <p>
            Business records you were part of, such as jobs, bids, invoices and payments, are kept so the other parties&apos;
            records stay complete, but they no longer identify you. Messages sent through our website forms are kept in our
            inbox for as long as needed to handle them.
          </p>
        </>
      ),
    },
    {
      id: "rights",
      title: "Your Rights and Choices",
      body: (
        <>
          <p>Depending on where you live, you may have the right to:</p>
          <List items={[
            "Know what personal information we hold about you and get a copy",
            "Correct information that is wrong",
            "Delete your information (you can delete your account yourself from My Account)",
            "Object to or restrict some processing, and withdraw consent where we rely on it",
            "Opt out of marketing and of non-essential cookies",
            "Not be treated differently for using these rights",
          ]} />
          <p>
            To make a request, email <a href="mailto:privacy@draygo.net">privacy@draygo.net</a> from the address on your
            account. We will verify your request and reply within the time the law requires, usually 30 to 45 days. If you
            work for a company that uses Draygo, you can also ask your company&apos;s account owner.
          </p>
          <h3>California residents</h3>
          <p>
            Under the CCPA, you have the rights above. In the last 12 months we have collected the categories of
            information described in sections 02 to 04 for the purposes in section 05, and shared them only as described in
            section 08. We have not sold personal information or shared it for cross-context behavioral advertising
            without consent.
          </p>
        </>
      ),
    },
    {
      id: "children",
      title: "Children's Privacy",
      body: <p>The Platform is for businesses and is not directed to anyone under 18. We do not knowingly collect information from children. If you believe a child has given us information, contact us and we will delete it.</p>,
    },
    {
      id: "international",
      title: "Where We Process Information",
      body: <p>Draygo operates in the United States, and information is stored and processed there and wherever our service providers operate. If you use the Platform from outside the United States, you understand that your information will be transferred to the United States, where privacy laws may differ from those where you live.</p>,
    },
    {
      id: "links",
      title: "Links and Third-Party Services",
      body: <p>The Platform links to sites and services we do not run, such as DrayChain, app stores and mapping providers. Their own privacy policies apply to what you share with them.</p>,
    },
    {
      id: "changes",
      title: "Changes to This Policy",
      body: <p>We will post any changes here with a new effective date. For material changes, we will also tell you by email or in the dashboard before they take effect.</p>,
    },
    {
      id: "contact",
      title: "Contact Us",
      body: (
        <>
          <p>Questions or requests about your privacy:</p>
          <Note>
            <p><strong>Draygo LLC</strong></p>
            <p>Privacy: <a href="mailto:privacy@draygo.net">privacy@draygo.net</a></p>
            <p>Support: <a href="mailto:support@draygo.net">support@draygo.net</a> · <Link href="/support">Support form</Link></p>
            <p>Website: <a href="https://draygo.net">draygo.net</a></p>
          </Note>
        </>
      ),
    },
  ],
};
