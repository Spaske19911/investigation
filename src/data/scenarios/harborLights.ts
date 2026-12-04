import type { Scenario } from '../../types/scenario'

/**
 * Episode 1 — The Harbor Lights Affair
 *
 * Solution: Elena Hale killed Victor to stop him cancelling a £2M life
 * policy that named her as beneficiary. Her 22:45 "still in Ashford" text
 * is contradicted by her car crossing the Harbor Bridge toll at 23:10.
 * Marcus Doyle's bar tab (closed 23:52) clears him.
 */
export const harborLights: Scenario = {
  id: 'harbor-lights',
  episode: 1,
  difficulty: 2,
  title: 'The Harbor Lights Affair',
  tagline: 'A gallery owner dead above his own collection. Four keys. One lie.',
  setting: 'Port Calder · night of 13 March',
  briefing: [
    'At 08:15 on 14 March, Nora Finch unlocked the Hale Maritime Gallery on Harbor Street and found her employer, Victor Hale, dead on the floor of his first-floor office.',
    'There was no break-in. Whoever killed him either had a key or was let in. Read the case file, pin what matters to the board, and tie together the facts that refuse to agree.',
  ],
  victim: {
    name: 'Victor Hale',
    description: '58. Owner of the Hale Maritime Gallery. Collector, dealer and, by most accounts, a hard man to love.',
  },
  suspects: [
    {
      id: 'elena',
      name: 'Elena Hale',
      role: "Victim's wife",
      description: "Married to Victor for eleven years. Says she spent the whole night at her sister's house in Ashford.",
    },
    {
      id: 'marcus',
      name: 'Marcus Doyle',
      role: 'Business partner',
      description: 'Co-owner of the gallery. Owes Victor money and argued with him days before the murder.',
    },
    {
      id: 'nora',
      name: 'Nora Finch',
      role: 'Gallery assistant',
      description: 'Six years at the gallery. Holds a key. Found the body the next morning.',
    },
  ],

  /* ---------------------------------------------------------------- */
  documents: [
    {
      id: 'doc-police',
      kind: 'police-report',
      title: 'Incident Report — Suspicious Death',
      tabLabel: 'Police Report',
      issuer: 'Port Calder Police Department · CID',
      reference: 'PCPD-0314-H',
      date: '14 March, 09:40',
      classification: 'Confidential',
      blocks: [
        {
          type: 'fields',
          fields: [
            { label: 'Victim', value: 'Victor Hale, 58' },
            { label: 'Location', value: 'Hale Maritime Gallery, 12 Harbor Street — first-floor office' },
            { label: 'Reported by', value: 'Nora Finch (gallery assistant), 08:15' },
            { label: 'Officer', value: 'Det. Insp. Ada Calloway' },
          ],
        },
        { type: 'heading', text: 'Scene findings' },
        {
          type: 'paragraph',
          text: 'The victim was found face-down beside his desk. Cause of death is blunt force trauma to the back of the head. The weapon, a bronze lighthouse statuette from the office shelf, was recovered beneath the desk, wiped clean of prints.',
        },
        {
          type: 'paragraph',
          text: 'Based on body temperature and lividity, the medical examiner places the time of death between 23:00 and 23:45 on the night of 13 March.',
        },
        {
          type: 'paragraph',
          text: "No sign of forced entry: the street door was found locked from the outside with a key. Four keys to the building exist, held by the victim, his wife Elena Hale, his business partner Marcus Doyle, and his assistant Nora Finch. The victim's own key was in his coat pocket.",
        },
        { type: 'heading', text: 'Additional observations' },
        {
          type: 'paragraph',
          text: 'The wall safe stood open; the assistant reports nothing of value missing. A desk folder labelled MERIDIAN LIFE was found empty. Two whisky glasses on the side table, one bearing a trace of red lipstick.',
        },
        { type: 'paragraph', text: "The victim's mobile phone was recovered from the desk. Carrier records have been requested." },
        { type: 'note', text: 'Who empties an insurance folder and leaves the safe? — A.C.' },
        { type: 'stamp', text: 'Homicide — Open', tone: 'red' },
        { type: 'signature', name: 'A. Calloway', role: 'Detective Inspector, Port Calder CID' },
      ],
    },
    {
      id: 'doc-transcript',
      kind: 'transcript',
      title: 'Witness Interviews',
      tabLabel: 'Witness Transcript',
      issuer: 'Port Calder CID · Interview Room 2',
      reference: 'PCPD-0314-H / INT-01–03',
      date: '14 March',
      blocks: [
        { type: 'heading', text: 'Interview 1 — Elena Hale (wife) · 11:20' },
        {
          type: 'dialogue',
          lines: [
            { speaker: 'Calloway', text: 'Mrs Hale, where were you last night?' },
            {
              speaker: 'E. Hale',
              text: "In Ashford. I was at my sister Miriam's house the whole night. I drove up after lunch and didn't leave until your officer rang this morning.",
            },
            { speaker: 'Calloway', text: 'When did you last speak to your husband?' },
            { speaker: 'E. Hale', text: 'I texted him before bed. Quarter to eleven, perhaps. He never replied. He often didn’t.' },
            { speaker: 'Calloway', text: 'Were you aware of any recent changes to his affairs? His will, his insurance?' },
            { speaker: 'E. Hale', text: "Victor didn't discuss money with me, Inspector. He discussed it with his accountant." },
          ],
        },
        { type: 'divider' },
        { type: 'heading', text: 'Interview 2 — Marcus Doyle (business partner) · 13:05' },
        {
          type: 'dialogue',
          lines: [
            { speaker: 'Calloway', text: 'Staff say you and Mr Hale argued on Tuesday.' },
            {
              speaker: 'M. Doyle',
              text: "We argued every week. He wanted to sell the gallery and I couldn't buy him out. That's business, not murder.",
            },
            { speaker: 'Calloway', text: 'Where were you between ten and midnight?' },
            {
              speaker: 'M. Doyle',
              text: "At the Blue Anchor on Wharf Lane until Sal threw me out at closing. I was in no state to hit anyone. Check my tab.",
            },
          ],
        },
        { type: 'divider' },
        { type: 'heading', text: 'Interview 3 — Nora Finch (assistant) · 15:30' },
        {
          type: 'dialogue',
          lines: [
            { speaker: 'Calloway', text: 'Walk me through yesterday evening.' },
            {
              speaker: 'N. Finch',
              text: "I locked up the gallery floor at six. Mr Hale stayed upstairs. He said he was expecting someone later. 'Family business,' he called it.",
            },
            { speaker: 'Calloway', text: 'And this morning?' },
            {
              speaker: 'N. Finch',
              text: 'The street door was locked as usual. I let myself in and went up with his post. That’s when I saw him.',
            },
          ],
        },
      ],
    },
    {
      id: 'doc-phone',
      kind: 'phone-log',
      title: 'Subscriber Activity Report',
      tabLabel: 'Phone Logs',
      issuer: 'Calder Mobile Ltd. · Lawful Disclosure Unit',
      reference: 'Subscriber: V. HALE · 07700 913 442',
      date: 'Period: 13 March, 00:00–23:59',
      blocks: [
        { type: 'paragraph', text: 'Released to Port Calder CID under warrant 4471. Times are network times.' },
        {
          type: 'table',
          columns: ['Time', 'Type', 'Dir.', 'Party', 'Detail'],
          rows: [
            ['09:12', 'CALL', 'OUT', 'Hale Gallery (landline)', '2 min 10 s'],
            ['14:31', 'SMS', 'IN', 'Marcus Doyle', '"We need to talk about the sale before you do anything stupid."'],
            ['18:40', 'CALL', 'OUT', 'Meridian Life Assurance', '6 min 02 s'],
            ['21:02', 'CALL', 'IN', 'Marcus Doyle', 'Missed'],
            [
              '22:45',
              'SMS',
              'IN',
              'Elena Hale',
              '"Still at Miriam\'s in Ashford. Won\'t be back till tomorrow. x"',
            ],
            ['22:47', 'SMS', 'OUT', 'Elena Hale', '"Fine. We\'ll finish this tomorrow, then."'],
          ],
        },
        { type: 'note', text: 'She said he never replied. He did, at 22:47. — A.C.' },
      ],
    },
    {
      id: 'doc-receipts',
      kind: 'receipt',
      title: 'Receipts & Statements',
      tabLabel: 'Receipts',
      issuer: 'Evidence Locker · Items Collected',
      reference: 'PCPD-0314-H / EXH-07, EXH-09',
      date: 'Collected 14–15 March',
      blocks: [
        {
          type: 'section',
          title: 'The Blue Anchor · Wharf Lane',
          variant: 'slip',
          blocks: [
            {
              type: 'fields',
              fields: [
                { label: 'Tab', value: '#44 — "Marcus D."' },
                { label: 'Opened', value: '13 Mar 20:14' },
              ],
            },
            {
              type: 'table',
              columns: ['Qty', 'Item', '£'],
              rows: [
                ['6', 'Pint, Harbor Bitter', '27.00'],
                ['3', 'Whisky, double', '24.00'],
                ['1', 'Fish & chips', '11.50'],
                ['', 'TOTAL', '62.50'],
              ],
            },
            { type: 'paragraph', text: 'Tab closed 23:52 — signed "M. Doyle"' },
            { type: 'paragraph', text: 'Served by: Sal. Mind the steps!' },
          ],
        },
        {
          type: 'section',
          title: 'Northern Motorway Authority · Toll Statement',
          variant: 'slip',
          blocks: [
            {
              type: 'fields',
              fields: [
                { label: 'Account', value: 'E. HALE — Tag 55-0921' },
                { label: 'Vehicle', value: 'Silver estate, KX09 HLE' },
              ],
            },
            {
              type: 'table',
              columns: ['Date', 'Time', 'Plaza', 'Dir.', '£'],
              rows: [
                ['13 Mar', '13:52', 'Harbor Bridge', 'OUT', '3.40'],
                ['13 Mar', '23:10', 'Harbor Bridge', 'IN', '3.40'],
                ['14 Mar', '00:06', 'Harbor Bridge', 'OUT', '3.40'],
              ],
            },
            {
              type: 'paragraph',
              text: 'Camera log: Harbor Bridge camera captured KX09 HLE entering Port Calder at 23:10 on 13 March.',
            },
          ],
        },
        { type: 'note', text: 'Harbor Bridge to Harbor St. ≈ 10 min. Ashford to Harbor Bridge ≈ 90 min! — A.C.' },
      ],
    },
    {
      id: 'doc-insurance',
      kind: 'letter',
      title: 'Re: Policy MLX-2231',
      tabLabel: 'Meridian Life Letter',
      issuer: 'Meridian Life Assurance Ltd. · 40 Kingsway, Port Calder',
      reference: 'Policy MLX-2231',
      date: '10 March',
      envelopeId: 'env-part2',
      blocks: [
        { type: 'paragraph', text: 'Dear Mr Hale,' },
        {
          type: 'paragraph',
          text: 'Further to your visit of 9 March, we write to confirm your instruction regarding the above policy (sum assured £2,000,000; sole beneficiary: Mrs Elena Hale).',
        },
        {
          type: 'paragraph',
          text: 'As requested, the policy will be cancelled and the benefit to Mrs Hale withdrawn upon your signature at our office on 15 March. Until that date the policy remains in full force.',
        },
        {
          type: 'paragraph',
          text: 'We note your wish that this matter not be discussed with the beneficiary. Please be aware, however, that the statutory notice of change was posted to your home address on 11 March.',
        },
        { type: 'paragraph', text: 'Yours sincerely,' },
        { type: 'signature', name: 'G. Pryce', role: 'Senior Policy Officer' },
        { type: 'stamp', text: 'Exhibit 12', tone: 'blue' },
        {
          type: 'note',
          text: "Recovered from the glovebox of KX09 HLE under search warrant, 15 March. That's what was in the empty folder. — A.C.",
        },
      ],
    },
  ],

  /* ---------------------------------------------------------------- */
  clues: [
    {
      id: 'c_tod',
      label: 'Time of death: 23:00–23:45',
      detail: "Medical examiner's estimate for the night of 13 March.",
      category: 'time',
      sourceDocumentId: 'doc-police',
      matchPhrases: ['time of death between 23:00 and 23:45'],
    },
    {
      id: 'c_noforce',
      label: 'No forced entry',
      detail: 'Street door locked from outside with a key. Only four keys exist.',
      category: 'evidence',
      sourceDocumentId: 'doc-police',
      matchPhrases: ['No sign of forced entry: the street door was found locked from the outside with a key'],
      suspectIds: ['elena', 'marcus', 'nora'],
    },
    {
      id: 'c_elena_alibi',
      label: 'Elena: "At Miriam\'s all night"',
      detail: "Claims she never left her sister's house in Ashford.",
      category: 'alibi',
      sourceDocumentId: 'doc-transcript',
      matchPhrases: ["at my sister Miriam's house the whole night"],
      suspectIds: ['elena'],
    },
    {
      id: 'c_marcus_alibi',
      label: 'Marcus: "At the Blue Anchor"',
      detail: 'Claims he drank at the Blue Anchor until closing.',
      category: 'alibi',
      sourceDocumentId: 'doc-transcript',
      matchPhrases: ['At the Blue Anchor on Wharf Lane until Sal threw me out at closing'],
      suspectIds: ['marcus'],
    },
    {
      id: 'c_elena_text',
      label: 'Text at 22:45: "Still in Ashford"',
      detail: 'Elena to Victor: won\'t be back till tomorrow.',
      category: 'statement',
      sourceDocumentId: 'doc-phone',
      matchPhrases: ['"Still at Miriam\'s in Ashford. Won\'t be back till tomorrow. x"'],
      suspectIds: ['elena'],
    },
    {
      id: 'c_bar',
      label: 'Bar tab closed 23:52',
      detail: 'Blue Anchor tab #44, signed "M. Doyle".',
      category: 'evidence',
      sourceDocumentId: 'doc-receipts',
      matchPhrases: ['Tab closed 23:52 — signed "M. Doyle"'],
      suspectIds: ['marcus'],
    },
    {
      id: 'c_toll',
      label: 'Toll camera, 23:10: Harbor Bridge',
      detail: "Elena's car entering Port Calder, ten minutes from the gallery.",
      category: 'location',
      sourceDocumentId: 'doc-receipts',
      matchPhrases: ['Harbor Bridge camera captured KX09 HLE entering Port Calder at 23:10'],
      suspectIds: ['elena'],
    },
    {
      id: 'c_motive',
      label: '£2M policy to be cancelled 15 March',
      detail: 'Victor was cutting Elena out of his life insurance.',
      category: 'motive',
      sourceDocumentId: 'doc-insurance',
      matchPhrases: ['the policy will be cancelled and the benefit to Mrs Hale withdrawn upon your signature at our office on 15 March'],
      suspectIds: ['elena'],
    },
  ],

  /* ---------------------------------------------------------------- */
  envelopes: [
    {
      id: 'env-part2',
      title: 'Sealed Envelope',
      label: 'Part 2',
      sealedText: 'Sealed by D.I. Calloway. Opened only when a statement in this file is proven false.',
      hint: 'Someone\'s evening did not happen the way they told it. Check the clock against the places.',
      revealText: 'The wax gives way. Inside is correspondence recovered from Elena Hale’s car under a search warrant.',
    },
  ],

  rules: [
    {
      id: 'r-elena-lie',
      title: "Elena's alibi is a lie",
      message:
        'She claims to be in Ashford, yet her car crosses the Harbor Bridge into Port Calder at 23:10. Ashford is ninety minutes away. She was already on the road, and lying about it.',
      when: { anyOf: [['c_elena_text', 'c_toll'], ['c_elena_alibi', 'c_toll']] },
      effects: { unlockEnvelopeIds: ['env-part2'] },
    },
    {
      id: 'r-marcus-alibi',
      title: "Marcus Doyle's alibi holds",
      message: 'His Blue Anchor tab was closed and signed at 23:52, after the latest possible time of death.',
      when: { anyOf: [['c_marcus_alibi', 'c_bar'], ['c_bar', 'c_tod']] },
      effects: {},
    },
  ],

  /* ---------------------------------------------------------------- */
  deduction: {
    intro: 'Complete the closing report. Every blank must be answered with someone you suspect or something you have pinned to the board.',
    template:
      '{{killer}} murdered Victor Hale in his office on the night of 13 March. The motive: {{motive}}. The alibi collapsed because of {{evidence}}. Meanwhile, {{cleared}} could not have been the killer.',
    questions: [
      { id: 'killer', label: 'Killer', source: 'suspect', correctAnswerIds: ['elena'], placeholder: 'the killer' },
      { id: 'motive', label: 'Motive', source: 'clue', correctAnswerIds: ['c_motive'], placeholder: 'motive' },
      { id: 'evidence', label: 'Key Evidence', source: 'clue', correctAnswerIds: ['c_toll'], placeholder: 'key evidence' },
      { id: 'cleared', label: 'Cleared Suspect', source: 'suspect', correctAnswerIds: ['marcus'], placeholder: 'cleared suspect' },
    ],
  },

  solution: {
    headline: 'Elena Hale killed her husband to keep a two-million-pound policy alive.',
    summary: [
      "The insurer's notice reached the Hale home on 11 March. Elena learned that Victor would cancel her £2M life policy on the 15th. She had two days.",
      "On the 13th she drove to her sister's in Ashford to build an alibi, then turned straight back. At 22:45, already on the road, she texted Victor that she was \"still at Miriam's\". At 23:10 the Harbor Bridge camera caught her car entering Port Calder.",
      "Victor let his wife in. 'Family business,' he had told Nora. They shared a whisky, and she struck him with the bronze lighthouse. She emptied the Meridian Life folder, locked the street door with her own key, and crossed back over the bridge at 00:06.",
      "Marcus Doyle had motive but no opportunity: his tab at the Blue Anchor was signed at 23:52. Nora Finch was simply the one who found him.",
    ],
  },
}
