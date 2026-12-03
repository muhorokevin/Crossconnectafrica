import React from 'react';
import LegalPage, { Section, Bullets, FillLine, CheckLine } from '../components/LegalPage';

// Participant waiver, assumption of risk and medical declaration. Wording of the release,
// indemnity and acknowledgment is carried over from the previous waiver page; the list of
// activities now covers training and team building as well as hikes and camps.
const LiabilityWaiver: React.FC = () => (
  <LegalPage
    eyebrow="Documents"
    title="Liability Waiver and Medical Declaration"
    updated="3 December 2026"
    pdfHref="/docs/Cross_Connect_Africa_Liability_Waiver.pdf"
    sendNote="Every participant signs this before the activity. Print it (or download the PDF), fill it in and sign, then send a clear photo to us on WhatsApp at 0710 974 670, or hand it to our team on the day. Anyone under 18 also needs a parental consent form."
    intro="Please read this carefully. It is a legal document that affects your rights if you are injured."
  >
    <Section n={1} title="Voluntary participation and assumption of risk">
      <p>I am taking part voluntarily in an activity organised by Cross Connect Africa, which may include team-building games, first aid and fire safety training (including live fire extinguisher practice), drills, hikes, camps and outdoor activities. I understand these activities carry risks, including:</p>
      <Bullets items={[
        'Physical exertion I may not be prepared for, including running, lifting, climbing and carrying.',
        'Slips, trips, falls, strains and collisions during games and exercises.',
        'Heat, smoke, fire and pressurised extinguishers during fire safety practice.',
        'Weather, including heat, rain, lightning and high altitude.',
        'Wild animals, insects and plants.',
        'Illness or injury in places far from medical facilities.'
      ]} />
      <p>I accept these risks, including the possibility of injury, death, or damage to or loss of property.</p>
    </Section>

    <Section n={2} title="Release of liability">
      <p>To the fullest extent permitted by the laws of Kenya, I release Cross Connect Africa Ltd, its directors, employees, agents and contractors from all claims arising from any loss, damage or injury, including death, that I may suffer while taking part, except where the law does not allow such a release.</p>
    </Section>

    <Section n={3} title="Medical declaration and emergency treatment">
      <p>I confirm that I have told Cross Connect Africa about any medical or physical condition that could affect my safety, and that I accept any risk it creates.</p>
      <p>I authorise Cross Connect Africa staff to give or arrange first aid and emergency medical treatment for me if I am injured or ill, and I agree to pay the costs of any treatment and evacuation.</p>
    </Section>

    <Section n={4} title="Indemnity">
      <p>I agree to cover any loss, liability, damage or costs, including legal costs, that Cross Connect Africa may incur because of my actions while taking part.</p>
    </Section>

    <Section n={5} title="Photos and videos">
      <p>Cross Connect Africa may photograph and film activities to use on its website and social media.</p>
      <CheckLine>Tick this box if you do NOT want to appear in photos or videos we publish.</CheckLine>
    </Section>

    <Section n={6} title="Acknowledgment">
      <p>I have read this waiver, I understand it, and I sign it freely.</p>
    </Section>

    <Section title="Participant details">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
        <FillLine label="Full name" />
        <FillLine label="Phone number" />
        <FillLine label="ID or passport number (needed for park entry on hikes)" />
        <FillLine label="Organisation or group" />
        <FillLine label="Event and date" wide />
      </div>
    </Section>

    <Section title="Medical information">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
        <FillLine label="Medical conditions (e.g. asthma, diabetes, epilepsy, heart condition), or none" wide />
        <FillLine label="Allergies (food, medicine, insect stings), or none" />
        <FillLine label="Medication I carry" />
        <FillLine label="Emergency contact name and relationship" />
        <FillLine label="Emergency contact phone" />
      </div>
    </Section>

    <Section title="Signature">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
        <FillLine label="Participant signature" />
        <FillLine label="Date" />
        <FillLine label="Parent or guardian signature (if the participant is under 18)" />
        <FillLine label="Parent or guardian name and phone" />
      </div>
    </Section>
  </LegalPage>
);

export default LiabilityWaiver;
