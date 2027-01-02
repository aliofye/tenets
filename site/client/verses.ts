/** A verse of the chant: the second it starts at, its first words, and what it says. */
interface Verse {
  from: number;
  latin: string;
  english: string;
}

/** The verses in the part of the Dies irae the page plays. Their starts are taken from the pauses in the recording. */
const VERSES: Verse[] = [
  { from: 0, latin: 'Dies irae, dies illa', english: 'Day of wrath, that day, shall turn the world to ashes' },
  { from: 18.6, latin: 'Quantus tremor est futurus', english: 'How all shall tremble when the judge comes to examine everything' },
  { from: 36.1, latin: 'Tuba mirum spargens sonum', english: 'A trumpet shall summon everyone before the throne' },
  { from: 57.7, latin: 'Mors stupebit et natura', english: 'Death and nature shall be stunned as creation rises to answer' },
  { from: 80.5, latin: 'Liber scriptus proferetur', english: 'The written book shall be brought forth, by which all is judged' },
  { from: 105.9, latin: 'Judex ergo cum sedebit', english: 'Whatever is hidden shall appear, and nothing go unpunished' },
  { from: 130.5, latin: 'Quid sum miser tunc dicturus', english: 'What shall I say then, when even the righteous are barely safe?' },
];

/** The verse being sung at this second. */
export const verseAt = (second: number): Verse | undefined => VERSES.findLast(({ from }) => from <= second);
