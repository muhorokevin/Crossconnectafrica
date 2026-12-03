import React from 'react';
import LegalPage, { Section, Bullets, FillLine, CheckLine } from '../components/LegalPage';

// Consent form for participants under 18 (school clubs, youth groups, church groups, hikes)
const ParentalConsent: React.FC = () => (
  <LegalPage
    eyebrow="Documents"
    title="Parent or Guardian Consent Form"
    updated="3 December 2026"
    pdfHref="/docs/Cross_Connect_Africa_Parental_Consent_Form.pdf"
    sendNote="For every participant under 18. The parent or guardian fills it in and signs it. Schools and groups can collect the forms and send clear photos to us on WhatsApp at 0710 974 670, or hand them to our team on the day."
    intro="This form lets a parent or guardian give permission for a child to take part in a Cross Connect Africa activity, and tells our team what they need to know to keep the child safe."
  >
    <Section n={1} title="The activity">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
        <FillLine label="Activity (e.g. team-building day, first aid training, hike)" wide />
        <FillLine label="Date" />
        <FillLine label="Place" />
        <FillLine label="School, church or group" wide />
      </div>
    </Section>

    <Section n={2} title="The child">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
        <FillLine label="Child's full name" />
        <FillLine label="Date of birth" />
        <FillLine label="Class or form (if from a school)" />
        <FillLine label="Gender" />
      </div>
    </Section>

    <Section n={3} title="Health and medical information">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
        <FillLine label="Medical conditions (e.g. asthma, diabetes, epilepsy, sickle cell), or none" wide />
        <FillLine label="Allergies (food, medicine, insect stings), or none" />
        <FillLine label="Medication the child carries, and how it is used" />
        <FillLine label="Dietary needs" />
        <FillLine label="Anything else our team should know (e.g. fears, mobility, behaviour support)" />
      </div>
    </Section>

    <Section n={4} title="Emergency contacts">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
        <FillLine label="Parent or guardian name" />
        <FillLine label="Phone" />
        <FillLine label="Second emergency contact name" />
        <FillLine label="Phone" />
      </div>
    </Section>

    <Section n={5} title="Consent">
      <p>As the parent or guardian of the child named above, I confirm that:</p>
      <Bullets items={[
        'I give permission for my child to take part in the activity above, and I understand it may involve physical games, training exercises, outdoor walking or hiking, and travel by road.',
        'I have read the Cross Connect Africa liability waiver and accept it on behalf of my child.',
        'The health information above is complete and correct, and I will tell the team if anything changes before the activity.',
        'In an emergency, I authorise Cross Connect Africa staff to give first aid and to arrange medical treatment for my child if I cannot be reached in time, and I agree to pay the costs.',
        'My child will follow the instructions of the facilitators, guides and teachers in charge.'
      ]} />
      <CheckLine>Tick this box if you do NOT want your child to appear in photos or videos we publish.</CheckLine>
    </Section>

    <Section title="Signature">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
        <FillLine label="Parent or guardian signature" />
        <FillLine label="Date" />
        <FillLine label="Relationship to the child" />
        <FillLine label="ID number" />
      </div>
    </Section>
  </LegalPage>
);

export default ParentalConsent;
