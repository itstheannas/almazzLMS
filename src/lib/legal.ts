export const PARENT_COMPANY = "Noetivum";
export const PRODUCT_NAME = "Almazz LMS";
export const ACADEMY_NAME = "Almazz English Academy";

export const LEGAL_CONTACT_EMAIL = "";

export const LEGAL_UPDATED = "1 August 2026";

const at = LEGAL_CONTACT_EMAIL ? ` at ${LEGAL_CONTACT_EMAIL},` : "";

export type LegalSlug = "terms" | "privacy";

export interface LegalSection {
  heading: string;
  paragraphs: string[];
}

export interface LegalDocument {
  slug: LegalSlug;
  title: string;
  intro: string;
  sections: LegalSection[];
}

const attribution = `${PRODUCT_NAME} is the learning platform of ${ACADEMY_NAME}, operated by ${PARENT_COMPANY}. References to "we", "us", or "our" mean ${PARENT_COMPANY}, the company behind ${PRODUCT_NAME}.`;

export const TERMS: LegalDocument = {
  slug: "terms",
  title: "Terms of Service",
  intro: `${attribution} By signing in to this platform or using any lesson, homework, test or feedback within it, you agree to these Terms of Service. Please read them carefully.`,
  sections: [
    {
      heading: "1. Who we are",
      paragraphs: [
        `${PRODUCT_NAME} is the online learning environment of ${ACADEMY_NAME}, an IELTS preparation academy in Uzbekistan, operated by ${PARENT_COMPANY}. It carries recorded lessons, live class schedules, homework, computer-delivered practice tests, and examiner-style writing and speaking feedback for enrolled students.`,
      ],
    },
    {
      heading: "2. Accounts are issued, not opened",
      paragraphs: [
        "There is no public sign-up. Accounts are created by academy staff for enrolled students and for teachers, and are handed over with a one-time temporary password that you are expected to change when you first sign in.",
        "You are responsible for keeping your password confidential and for everything done under your account. Tell the academy immediately if you believe someone else has access to it. If you are under the age of majority in your country, you confirm that a parent or guardian is aware of, and consents to, your use of the platform.",
      ],
    },
    {
      heading: "3. Your account is yours alone",
      paragraphs: [
        "Accounts may not be shared, sold, lent, or transferred. Each account is tied to one person so that progress, submissions and band scores mean something. An account may be deactivated by the academy when a student leaves, when a course ends, or where these terms are breached.",
      ],
    },
    {
      heading: "4. Course materials",
      paragraphs: [
        "Lessons, passages, mock papers, answer keys, model answers, recordings and written feedback are provided for your own preparation. You may not copy, record, redistribute, resell, publish, or share them with anyone outside your cohort without our written permission.",
        "Some lesson content is hosted on third-party platforms — video on YouTube or Google Drive, live classes on Google Meet, Zoom or Telegram. Those services are governed by their own terms, and their availability is outside our control.",
      ],
    },
    {
      heading: "5. Tests, homework and academic honesty",
      paragraphs: [
        "Timed tests are meant to be sat as they would be in an examination hall: on your own, once, within the time shown. Work you submit — essays, answers, spoken responses — must be your own.",
        "Submitting work that is not yours, attempting to obtain answer keys, or interfering with the timing or marking of a test is a breach of these terms and may result in work being annulled or an account being deactivated.",
      ],
    },
    {
      heading: "6. Bookings for speaking sessions",
      paragraphs: [
        "Speaking slots are limited and are allocated first-come, first-served. A booked seat may be released by cancelling it in the platform up to two hours before the session starts; after that the seat is held. Repeated failure to attend booked sessions may result in booking being suspended.",
      ],
    },
    {
      heading: "7. Acceptable use",
      paragraphs: [
        "You agree not to misuse the platform: no attempts to disrupt it or gain access to data that is not yours, no automated scraping, no impersonation of another student or member of staff, and no use of the platform for any unlawful purpose.",
      ],
    },
    {
      heading: "8. Intellectual property",
      paragraphs: [
        `The platform and its contents — including the software, the site design, and the examination and teaching materials within it — are owned by ${PARENT_COMPANY} or its licensors and are protected by applicable intellectual-property laws. The ${ACADEMY_NAME} name, logo and brand assets belong to the academy. None of these marks may be used without permission.`,
      ],
    },
    {
      heading: "9. Nature of the service",
      paragraphs: [
        "Practice tests, mock papers and band scores produced here are preparation tools. They are not official IELTS tests, they produce no official certificate, and they are not endorsed by or affiliated with the IELTS partners. Band scores and feedback are our teachers' professional estimate against the published band descriptors, and do not guarantee any particular result in an official examination.",
      ],
    },
    {
      heading: "10. Availability",
      paragraphs: [
        "We aim to keep the platform available throughout your course, but access may be interrupted for maintenance, for updates, or by failures in services we depend on. Course content may be revised, replaced or withdrawn as teaching materials are improved.",
      ],
    },
    {
      heading: "11. Disclaimers and limitation of liability",
      paragraphs: [
        'The platform is provided "as is" and "as available". To the fullest extent permitted by law, we exclude implied warranties and are not liable for indirect or consequential loss. Nothing in these terms limits any liability that cannot lawfully be limited.',
      ],
    },
    {
      heading: "12. Changes to these terms",
      paragraphs: [
        "We may update these terms from time to time. The current version is always available on this page, with the effective date shown above. Continued use of the platform after an update means you accept the revised terms.",
      ],
    },
    {
      heading: "13. Governing law",
      paragraphs: [
        "These terms are governed by the laws of the Republic of Uzbekistan, and any disputes are subject to the courts of that jurisdiction, unless mandatory local law provides otherwise.",
      ],
    },
    {
      heading: "14. Contact",
      paragraphs: [
        `Questions about these terms can be sent to ${PARENT_COMPANY}${at} through ${ACADEMY_NAME}, using the contact details the academy has given you.`,
      ],
    },
  ],
};

export const PRIVACY: LegalDocument = {
  slug: "privacy",
  title: "Privacy Policy",
  intro: `${attribution} This policy explains what personal information the platform holds about you, why it is held, and the choices you have.`,
  sections: [
    {
      heading: "1. Who is responsible for your data",
      paragraphs: [
        `${PARENT_COMPANY} is the controller of the personal information processed through ${PRODUCT_NAME}, and processes it on behalf of ${ACADEMY_NAME} for the purpose of teaching you. You can reach us using the contact details at the end of this policy.`,
      ],
    },
    {
      heading: "2. What we hold",
      paragraphs: [
        "Account details: your full name, the email address the academy registered for you, your role (student, teacher or admin), whether your account is active, and a securely hashed password. We never see or store your password in readable form.",
        "Coursework: the courses you are enrolled on, which lessons you have marked as watched, your homework submissions and test answers, your essays, the band scores and written feedback your teachers give you, and the speaking slots you book or cancel.",
        "Operational records: an append-only audit log of account actions and speaking bookings, kept so that a disputed change can be traced. Your chosen interface language is stored in a cookie on your own device.",
      ],
    },
    {
      heading: "3. What we do not collect",
      paragraphs: [
        "The platform takes no payments and holds no card or banking details. There is no advertising on it, no advertising or analytics trackers, and no profiling. Your work is not used to train any machine-learning model.",
      ],
    },
    {
      heading: "4. How it is used",
      paragraphs: [
        "To give you access to your courses, to deliver and mark your work, to let your teachers give you feedback and track your progress, to allocate speaking sessions, and to keep the platform secure and functioning.",
      ],
    },
    {
      heading: "5. Who can see your work",
      paragraphs: [
        "Your submissions, scores and feedback are visible to you, to the teachers assigned to your course, and to academy administrators. Other students cannot see them. This is enforced in the database itself through row-level security policies, not only in the interface.",
        "Answer keys and staff notes are visible to teachers and administrators only, and are withheld from students until a test has been marked.",
      ],
    },
    {
      heading: "6. Service providers",
      paragraphs: [
        "A small number of infrastructure providers make the platform run: Supabase (database, authentication and password-reset email) and Cloudflare (hosting and delivery). They process data on our instructions so that we can provide the service. We do not sell your personal information to anyone.",
        "Lesson video and live classes are hosted elsewhere — YouTube, Google Drive, Google Meet, Zoom or Telegram, depending on the lesson. Opening one of those links takes you to that provider, where its own privacy policy applies. We do not send your coursework or your account details to them.",
      ],
    },
    {
      heading: "7. Retention",
      paragraphs: [
        "Coursework and results are kept for as long as you are enrolled and for a reasonable period afterwards, so that your progress record stays intact across courses. The audit log is append-only by design and is retained for the life of the platform. You may ask for information we are not required to keep to be deleted.",
      ],
    },
    {
      heading: "8. Your rights",
      paragraphs: [
        "You may ask to access, correct, or delete the personal information held about you, subject to any legal or academic obligation to retain certain records. Ask the academy, or contact us using the details below, and we will respond within a reasonable time.",
      ],
    },
    {
      heading: "9. Security",
      paragraphs: [
        "Connections are encrypted, passwords are hashed by our authentication provider, every table is fenced by row-level security so that a request can only reach rows belonging to the person making it, and the platform sends a strict content-security policy with every response.",
        "No system is perfectly secure, but we take reasonable technical and organisational steps to protect your data, and we would tell you if a breach affected it.",
      ],
    },
    {
      heading: "10. Changes to this policy",
      paragraphs: [
        "We may update this policy from time to time. The current version is always available on this page, with the effective date shown above.",
      ],
    },
    {
      heading: "11. Contact",
      paragraphs: [
        `To exercise your rights or ask about this policy, contact ${PARENT_COMPANY}${at} through ${ACADEMY_NAME}, using the contact details the academy has given you.`,
      ],
    },
  ],
};

export const LEGAL_DOCS: Record<LegalSlug, LegalDocument> = {
  terms: TERMS,
  privacy: PRIVACY,
};
