import React from 'react';
import LegalPage, { Section, Bullets } from '../components/LegalPage';
import { KRA_PIN } from '../lib/company';

// Booking terms. Payment, travel and pricing terms match Rate Card 2026 v8; cancellation,
// conduct, liability and dispute terms are carried over from the previous terms page.
const TermsOfService: React.FC = () => (
  <LegalPage
    eyebrow="Documents"
    title="Terms & Conditions"
    updated="3 December 2026"
    pdfHref="/docs/Cross_Connect_Africa_Terms_and_Conditions.pdf"
    intro="These terms apply when you book any Cross Connect Africa service: team building, first aid and fire safety training, drills, assessments, event medics, MC services, hikes, camps and safety equipment."
  >
    <Section n={1} title="Agreement">
      <p>These terms are an agreement between you (the client) and Cross Connect Africa Ltd (we, us), of Valley View Office Park, B1 Office 1, P.O. Box 18923-00100 Nairobi, KRA PIN {KRA_PIN}. By accepting a quote, paying a deposit or taking part in any activity, you agree to these terms. They are governed by the laws of Kenya, including the Law of Contract Act (Cap. 23) and the Consumer Protection Act, 2012.</p>
    </Section>

    <Section n={2} title="Quotes and prices">
      <Bullets items={[
        'Prices come from our current rate card and are in Kenya shillings.',
        'Prices exclude any taxes that apply.',
        'Quotes from our website or our team are valid for 30 days and depend on availability. We confirm the final price in writing on a proforma invoice.',
        'Our fee covers the service, the add-ons you choose, and our team and equipment.',
        'Venue hire, food and drink, transport for your group, and outside services such as an ambulance, fire engine or police liaison are not in our fee. Where we arrange them for you, they are billed at cost, as stated in your quote.'
      ]} />
    </Section>

    <Section n={3} title="Booking and payment">
      <Bullets items={[
        <><strong>Deposit:</strong> a 50% deposit confirms your date. It secures our team, equipment, transport and any bookings we make for you.</>,
        <><strong>Balance:</strong> the remaining balance is due on completion of the service, unless your proforma invoice says otherwise.</>,
        <><strong>How to pay:</strong> M-Pesa Paybill 303030, account 2043432128, or bank transfer to Absa Bank Kenya Plc, account 2043432128. Please avoid cash.</>,
        <><strong>eTIMS invoices:</strong> if you need an eTIMS tax invoice, give us your registered company name and KRA PIN when you book. We cannot reissue an invoice in a different name later.</>
      ]} />
    </Section>

    <Section n={4} title="Travel outside Nairobi">
      <Bullets items={[
        'Within 50 km of Nairobi, travel is included in our price.',
        'Further out, you pay fuel at KES 25 per km of the return trip for each vehicle, and rooms and meals for our crew when an overnight stay is needed (KES 5,000 per crew member per night).',
        'At the coast, in game parks and in peak holiday weeks, we quote the actual room price, agreed with you before booking.',
        'Fuel charges are reviewed if the pump price rises by more than 10% before your event.'
      ]} />
    </Section>

    <Section n={5} title="Cancellations and refunds">
      <p>Because a booking commits our team, equipment and any venue or transport in advance, this schedule applies when you cancel:</p>
      <Bullets items={[
        <><strong>More than 30 days before the event:</strong> half of the deposit is refunded. The other half covers planning and costs we cannot recover.</>,
        <><strong>15 to 30 days before:</strong> the deposit is not refundable.</>,
        <><strong>14 days or less before:</strong> the full price is payable.</>,
        <><strong>Things beyond anyone's control:</strong> if an event is cancelled because of severe weather, natural disaster, unrest or a government directive, we give you a credit note for a new date within 12 months instead of a cash refund.</>
      ]} />
    </Section>

    <Section n={6} title="Your responsibilities">
      <Bullets items={[
        <><strong>Health:</strong> tell us before the event about any medical conditions, injuries, pregnancies, allergies or dietary needs in your group.</>,
        <><strong>Participants:</strong> make sure everyone taking part has read and signed our liability waiver, and that anyone under 18 has a signed parental consent form.</>,
        <><strong>Conduct:</strong> follow the instructions of our facilitators, guides and medics. We may stop anyone whose behaviour is dangerous, illegal or disruptive from taking part, without a refund.</>,
        <><strong>Damage:</strong> you are responsible for damage to our equipment, or to a venue or vehicle, caused by carelessness or deliberate misuse.</>
      ]} />
    </Section>

    <Section n={7} title="Safety, risk and liability">
      <p>We plan every activity with safety first. Physical games, live fire extinguisher practice, hikes and camps still carry some risk, and by taking part you accept those risks, as set out in our liability waiver.</p>
      <p>Our liability to you is limited to the amount you paid us for the service concerned. We are not liable for indirect losses, such as lost earnings or missed travel. Nothing in these terms limits liability that cannot be limited under Kenyan law, including under the Consumer Protection Act, 2012.</p>
    </Section>

    <Section n={8} title="Photos and videos">
      <p>We may photograph or film activities to share on our website and social media. Anyone who does not want to appear can tell our team on the day, or opt out on the liability waiver, and we will leave them out. How we handle personal information is explained in our privacy policy.</p>
    </Section>

    <Section n={9} title="Disputes">
      <p>If something goes wrong, please tell us first so we can put it right. If a dispute cannot be settled between us, it will be referred to arbitration in Nairobi under the Arbitration Act, 1995.</p>
    </Section>

    <Section n={10} title="Contact">
      <p>Call or WhatsApp 0710 974 670, or email crossconnectmissions@protonmail.com.</p>
    </Section>
  </LegalPage>
);

export default TermsOfService;
