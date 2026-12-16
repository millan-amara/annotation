/**
 * Vocabulary for the contributor profile: the languages, skills and
 * equipment people pick from, and how they're shown. Stored values are the
 * plain names and keys below, so the admin search and CSV export read the same
 * words the contributor chose.
 *
 * Languages are suggestions, not a closed list: the field accepts anything
 * typed, so a contributor with a language missing here can still add it.
 */

export const LANGUAGES = [
  'Afrikaans', 'Albanian', 'Amharic', 'Arabic', 'Armenian', 'Azerbaijani',
  'Basque', 'Belarusian', 'Bengali', 'Bosnian', 'Bulgarian', 'Burmese',
  'Cantonese', 'Catalan', 'Croatian', 'Czech', 'Danish', 'Dutch', 'English',
  'Estonian', 'Filipino (Tagalog)', 'Finnish', 'French', 'Galician', 'Georgian',
  'German', 'Greek', 'Gujarati', 'Hausa', 'Hebrew', 'Hindi', 'Hungarian',
  'Icelandic', 'Igbo', 'Indonesian', 'Irish', 'Italian', 'Japanese', 'Javanese',
  'Kalenjin', 'Kamba', 'Kannada', 'Kazakh', 'Khmer', 'Kikuyu', 'Kinyarwanda',
  'Korean', 'Kurdish', 'Kyrgyz', 'Lao', 'Latvian', 'Lingala', 'Lithuanian',
  'Luganda', 'Luhya', 'Luo (Dholuo)', 'Macedonian', 'Malagasy', 'Malay',
  'Malayalam', 'Maltese', 'Mandarin Chinese', 'Marathi', 'Mongolian', 'Nepali',
  'Norwegian', 'Oromo', 'Pashto', 'Persian (Farsi)', 'Polish', 'Portuguese',
  'Punjabi', 'Romanian', 'Russian', 'Serbian', 'Shona', 'Sindhi', 'Sinhala',
  'Slovak', 'Slovenian', 'Somali', 'Spanish', 'Swahili', 'Swedish', 'Tamil',
  'Telugu', 'Thai', 'Tigrinya', 'Turkish', 'Turkmen', 'Twi (Akan)', 'Ukrainian',
  'Urdu', 'Uzbek', 'Vietnamese', 'Welsh', 'Wolof', 'Xhosa', 'Yoruba', 'Zulu',
];

/**
 * Proficiency, in the terms data projects recruit by: most speech and
 * localisation work asks for native speakers of a specific regional variety.
 */
export const LEVELS = [
  { id: 'native', label: 'Native', short: 'Native' },
  { id: 'fluent', label: 'Fluent (near-native)', short: 'Fluent' },
  { id: 'working', label: 'Working knowledge', short: 'Working' },
];

export const levelLabel = (id) => LEVELS.find((l) => l.id === id)?.label || id;

/** `short` is the chip text in onboarding; `label` is used everywhere else. */
export const SKILLS = [
  { id: 'audio_recording', label: 'Voice and speech recording', short: 'Voice recording' },
  { id: 'transcription', label: 'Audio transcription', short: 'Transcription' },
  { id: 'translation', label: 'Translation', short: 'Translation' },
  { id: 'subtitling', label: 'Subtitling and captioning', short: 'Subtitling' },
  { id: 'linguistics', label: 'Linguistic or phonetic work (e.g. IPA)', short: 'Linguistics / IPA' },
  { id: 'text_annotation', label: 'Text annotation and labelling', short: 'Text labelling' },
  { id: 'image_annotation', label: 'Image and video annotation', short: 'Image and video labelling' },
  { id: 'ai_evaluation', label: 'Rating and evaluating AI responses', short: 'Rating AI answers' },
  { id: 'prompt_writing', label: 'Writing prompts and responses', short: 'Writing prompts' },
  { id: 'search_relevance', label: 'Search and relevance rating', short: 'Search rating' },
  { id: 'content_moderation', label: 'Content moderation', short: 'Moderation' },
  { id: 'media_collection', label: 'Photo and video collection', short: 'Photo and video collection' },
  { id: 'quality_review', label: 'Quality review or team lead', short: 'QA or team lead' },
];

export const EQUIPMENT = [
  { id: 'computer', label: 'Laptop or desktop computer', short: 'Laptop or PC' },
  { id: 'iphone', label: 'iPhone', short: 'iPhone' },
  { id: 'android', label: 'Android phone', short: 'Android phone' },
  { id: 'headset', label: 'Headset or external microphone', short: 'Headset or mic' },
  { id: 'quiet_room', label: 'A quiet room for recording', short: 'Quiet room' },
  { id: 'broadband', label: 'Stable home internet (not only mobile data)', short: 'Home broadband' },
  { id: 'camera', label: 'A camera other than a phone', short: 'Separate camera' },
];

export const AVAILABILITY = [
  { id: 'under_10', label: 'Under 10 hours a week', short: 'Under 10' },
  { id: '10_20', label: '10 to 20 hours a week', short: '10–20' },
  { id: '20_30', label: '20 to 30 hours a week', short: '20–30' },
  { id: '30_plus', label: 'More than 30 hours a week', short: '30+' },
];

const labelFrom = (list) => (id) => list.find((x) => x.id === id)?.label || id;
export const skillLabel = labelFrom(SKILLS);
export const equipmentLabel = labelFrom(EQUIPMENT);
export const availabilityLabel = labelFrom(AVAILABILITY);

/** "Spanish (Spain) · Native" */
export function describeLanguage(entry) {
  const variety = [entry.region, entry.dialect].filter(Boolean).join(', ');
  return `${entry.language}${variety ? ` (${variety})` : ''} · ${levelLabel(entry.level)}`;
}

/** "Polish → English" */
export const describePair = (pair) => `${pair.from} → ${pair.to}`;

/**
 * Where each language's main varieties are spoken, so the "Variety" field
 * suggests only places that fit the chosen language. Suggestions only: the
 * field still takes anything typed. Languages missing here fall back to the
 * full country list.
 */
export const LANGUAGE_REGIONS = {
  Arabic: ['Egypt', 'Saudi Arabia', 'United Arab Emirates', 'Morocco', 'Algeria', 'Tunisia', 'Iraq', 'Jordan', 'Lebanon', 'Syria', 'Palestine', 'Kuwait', 'Qatar', 'Oman', 'Yemen', 'Sudan', 'Libya', 'Modern Standard Arabic'],
  Bengali: ['Bangladesh', 'India'],
  Cantonese: ['Hong Kong', 'Guangdong', 'Macau', 'Malaysia'],
  Catalan: ['Spain', 'Andorra'],
  Dutch: ['Netherlands', 'Belgium (Flemish)', 'Suriname'],
  English: ['United States', 'United Kingdom', 'Canada', 'Australia', 'India', 'Ireland', 'New Zealand', 'South Africa', 'Nigeria', 'Kenya', 'Singapore', 'Philippines', 'Scotland', 'Ghana'],
  'Filipino (Tagalog)': ['Philippines'],
  French: ['France', 'Canada (Quebec)', 'Belgium', 'Switzerland', 'Senegal', "Côte d'Ivoire", 'Cameroon', 'DR Congo', 'Morocco', 'Algeria', 'Tunisia', 'Haiti'],
  German: ['Germany', 'Austria', 'Switzerland'],
  Greek: ['Greece', 'Cyprus'],
  Hausa: ['Nigeria', 'Niger', 'Ghana'],
  Hindi: ['India'],
  Indonesian: ['Indonesia'],
  Italian: ['Italy', 'Switzerland'],
  Japanese: ['Japan'],
  Korean: ['South Korea'],
  Kurdish: ['Iraq (Sorani)', 'Turkey (Kurmanji)', 'Iran', 'Syria'],
  Malay: ['Malaysia', 'Brunei', 'Singapore'],
  'Mandarin Chinese': ['Mainland China', 'Taiwan', 'Singapore', 'Malaysia'],
  Norwegian: ['Norway (Bokmål)', 'Norway (Nynorsk)'],
  Oromo: ['Ethiopia', 'Kenya'],
  Pashto: ['Afghanistan', 'Pakistan'],
  'Persian (Farsi)': ['Iran', 'Afghanistan (Dari)', 'Tajikistan (Tajik)'],
  Polish: ['Poland'],
  Portuguese: ['Brazil', 'Portugal', 'Angola', 'Mozambique'],
  Punjabi: ['Pakistan (Shahmukhi)', 'India (Gurmukhi)'],
  Romanian: ['Romania', 'Moldova'],
  Russian: ['Russia', 'Ukraine', 'Kazakhstan', 'Belarus'],
  Serbian: ['Serbia', 'Bosnia and Herzegovina', 'Montenegro'],
  Somali: ['Somalia', 'Kenya', 'Ethiopia', 'Djibouti'],
  Spanish: ['Spain', 'Mexico', 'Argentina', 'Colombia', 'Chile', 'Peru', 'Venezuela', 'United States', 'Cuba', 'Ecuador', 'Guatemala', 'Dominican Republic', 'Puerto Rico', 'Uruguay', 'Bolivia', 'Costa Rica'],
  Swahili: ['Kenya', 'Tanzania', 'Uganda', 'DR Congo'],
  Swedish: ['Sweden', 'Finland'],
  Tamil: ['India', 'Sri Lanka', 'Singapore', 'Malaysia'],
  Thai: ['Thailand'],
  Turkish: ['Turkey', 'Cyprus'],
  Ukrainian: ['Ukraine'],
  Urdu: ['Pakistan', 'India'],
  Vietnamese: ['Vietnam (Northern)', 'Vietnam (Southern)'],
  Yoruba: ['Nigeria', 'Benin'],
  Zulu: ['South Africa'],
};

/** CV upload limits, matched by the storage bucket in migration 005. */
export const CV_MAX_BYTES = 5 * 1024 * 1024;
export const CV_TYPES = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};
