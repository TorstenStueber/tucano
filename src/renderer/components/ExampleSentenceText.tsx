import type { ExampleSentence } from '../../shared/dictionary/lemma';
import { splitExampleSentence } from '../../shared/exampleSentences';

export default function ExampleSentenceText({
  example,
  showAnswer,
}: {
  example: ExampleSentence;
  showAnswer: boolean;
}) {
  if (!showAnswer) {
    return example.sentence;
  }

  const { before, answer, after } = splitExampleSentence(example);

  return (
    <>
      {before}
      {answer.length > 0 && (
        <span className="font-semibold text-slate-900">{answer}</span>
      )}
      {after}
    </>
  );
}
