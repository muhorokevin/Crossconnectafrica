import React from 'react';
import LegalPage, { Section, Bullets } from '../components/LegalPage';

// Carried over from the previous privacy page, updated for eTIMS details, consent forms
// for under-18s, and the right to complain to the Data Protection Commissioner.
const PrivacyPolicy: React.FC = () => (
  <LegalPage
    eyebrow="Documents"
    title="Privacy Policy"
    updated="11 December 2026"
    pdfHref="/docs/Cross_Connect_Africa_Privacy_Policy.pdf"
    intro="How Cross Connect Africa collects, uses and protects your personal information, in line with Article 31 of the Constitution of Kenya, 2010 and the Data Protection Act, 2019."
  >
    <Section n={1} title="Who we are">
      <p>Cross Connect Africa Ltd ("we", "us") of Valley View Office Park, B1 Office 1, Nairobi, is responsible for the personal information described here.</p>
    </Section>

    <Section n={2} title="What we collect">
      <Bullets items={[
        <><strong>Identity:</strong> full names, gender, date of birth, and ID or passport numbers where needed for park entry or insurance.</>,
        <><strong>Contact:</strong> phone numbers (including for WhatsApp), email and postal addresses.</>,
        <><strong>Invoicing:</strong> your organisation's registered name and KRA PIN, if you ask for an eTIMS tax invoice.</>,
        <><strong>Health:</strong> allergies, medical conditions and dietary needs. This is sensitive personal data under the Data Protection Act, and we collect it only for safety and emergency response.</>,
        <><strong>Emergency contacts:</strong> next of kin or parent and guardian details.</>,
        <><strong>Children:</strong> for participants under 18, we collect information only through a consent form signed by a parent or guardian.</>,
        <><strong>Photos and videos:</strong> taken during our activities.</>,
        <><strong>Shop orders:</strong> your name, phone number, delivery address and what you bought. Card and M-Pesa payments are handled by Paystack; we never see your card number or PIN.</>
      ]} />
    </Section>

    <Section n={3} title="Why we use it">
      <Bullets items={[
        <><strong>Delivering your booking:</strong> quotes, invoices, venue, transport, accommodation and park entry.</>,
        <><strong>Safety:</strong> so our facilitators, guides and medics can respond properly to a health emergency.</>,
        <><strong>Communication:</strong> sending quotes, itineraries and updates by WhatsApp or email.</>,
        <><strong>Showing our work:</strong> sharing photos and videos on our website and social media, unless you or your parent or guardian have opted out.</>
      ]} />
    </Section>

    <Section n={4} title="WhatsApp and other services">
      <p>Our website sends quotes and enquiries through WhatsApp. When you tap a WhatsApp button, the details you entered are passed to WhatsApp, which has its own privacy policy. Please do not send payment card numbers or PINs by chat.</p>
    </Section>

    <Section n={5} title="How long we keep it, and how we protect it">
      <p>We keep personal information only for as long as we need it for the purposes above, including legal, tax and accounting requirements. We use reasonable physical and digital safeguards to protect it from unauthorised access, change or disclosure.</p>
    </Section>

    <Section n={6} title="Your rights">
      <p>Under the Data Protection Act, 2019, you have the right to:</p>
      <Bullets items={[
        'be told how your personal information will be used;',
        'see the personal information we hold about you;',
        'object to all or part of its use;',
        'have false or misleading information corrected or deleted;',
        'complain to the Office of the Data Protection Commissioner if you are unhappy with how we handle your information.'
      ]} />
    </Section>

    <Section n={7} title="Contact us">
      <p>For questions about this policy, or to use your rights, contact us at crossconnectmissions@protonmail.com, call +254 710 974 670, or visit Valley View Office Park, B1 Office 1, Nairobi.</p>
    </Section>
  </LegalPage>
);

export default PrivacyPolicy;
