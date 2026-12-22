import { InflectionType } from '../../shared/dictionary';

export function describeInflectionType(
  inflectionType: InflectionType | undefined,
): string | undefined {
  if (inflectionType === undefined) return undefined;

  switch (inflectionType) {
    case 'maleSingular':
      return 'Male singular';
    case 'femaleSingular':
      return 'Female singular';
    case 'malePlural':
      return 'Male plural';
    case 'femalePlural':
      return 'Female plural';
    case 'simple':
      return undefined;
    case 'infinitivo':
      return 'Infinitive';
    case 'gerundio':
      return 'Gerund';
    default: {
      switch (inflectionType.type) {
        case 'participio':
          switch (inflectionType.subType) {
            case 'maleSingular':
              return 'Male singular of participle';
            case 'femaleSingular':
              return 'Female singular of participle';
            case 'malePlural':
              return 'Male plural of participle';
            case 'femalePlural':
              return 'Female plural of participle';
          }
          break;

        case 'indicativoPresente':
        case 'indicativoPreteritoImperfeito':
        case 'indicativoPreteritoPerfeito':
        case 'indicativoPreteritoMaisQuePerfeito':
        case 'futuroDePresente':
        case 'futuroDePreterito':
        case 'subjunctivoPresente':
        case 'subjunctivoPreteritoImperfeito':
        case 'subjunctivoFuturo':
        case 'infinitivoPessoal':
          {
            let tense;
            switch (inflectionType.type) {
              case 'indicativoPresente':
                tense = 'present indicative';
                break;
              case 'indicativoPreteritoImperfeito':
                tense = 'past imperfect indicative';
                break;
              case 'indicativoPreteritoPerfeito':
                tense = 'past perfect indicative';
                break;
              case 'indicativoPreteritoMaisQuePerfeito':
                tense = 'past pluperfect indicative';
                break;
              case 'futuroDePresente':
                tense = 'future indicative';
                break;
              case 'futuroDePreterito':
                tense = 'conditional indicative';
                break;
              case 'subjunctivoPresente':
                tense = 'present subjunctive';
                break;
              case 'subjunctivoPreteritoImperfeito':
                tense = 'past imperfect subjunctive';
                break;
              case 'subjunctivoFuturo':
                tense = 'future subjunctive';
                break;
              case 'infinitivoPessoal':
                tense = 'personal infinitive';
                break;
            }

            switch (inflectionType.subType) {
              case 'eu':
                return `First person singular of ${tense}`;
              case 'ele':
                return `Third person singular of ${tense}`;
              case 'nós':
                return `First person plural of ${tense}`;
              case 'eles':
                return `Third person plural of ${tense}`;
            }
          }
          break;

        case 'imperativoAfirmativo':
        case 'imperativoNegativo':
          {
            let tense;
            switch (inflectionType.type) {
              case 'imperativoAfirmativo':
                tense = 'affirmative imperative';
                break;
              case 'imperativoNegativo':
                tense = 'negative imperative';
                break;
            }

            switch (inflectionType.subType) {
              case 'ele':
                return `Third person singular of ${tense}`;
              case 'nós':
                return `First person plural of ${tense}`;
              case 'eles':
                return `Third person plural of ${tense}`;
            }
          }
          break;
      }
    }
  }

  throw new Error('Unreachable');
}
