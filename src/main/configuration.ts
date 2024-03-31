export interface IncludedVerbFormsInTraining {
  gerundio: boolean;
  participio: boolean;
  indicativoPresente: boolean;
  indicativoPreteritoImperfeito: boolean;
  indicativoPreteritoPerfeito: boolean;
  indicativoPreteritoMaisQuePerfeito: boolean;
  futuroDePresente: boolean;
  futuroDePreterito: boolean;
  subjunctivoPresente: boolean;
  subjunctivoPreteritoImperfeito: boolean;
  subjunctivoFuturo: boolean;
  imperativoAfirmativo: boolean;
  imperativoNegativo: boolean;
  infinitivoPessoal: boolean;
}

const DEFAULT_SETTING: IncludedVerbFormsInTraining = {
  gerundio: false,
  participio: false,
  indicativoPresente: true,
  indicativoPreteritoImperfeito: false,
  indicativoPreteritoPerfeito: false,
  indicativoPreteritoMaisQuePerfeito: false,
  futuroDePresente: false,
  futuroDePreterito: false,
  subjunctivoPresente: false,
  subjunctivoPreteritoImperfeito: false,
  subjunctivoFuturo: false,
  imperativoAfirmativo: false,
  imperativoNegativo: false,
  infinitivoPessoal: false,
};

export function getVerbConfiguration(): IncludedVerbFormsInTraining {
  return DEFAULT_SETTING;
}

export interface AlgorithmConfiguration {
  firstLevelPeriodInDays: number;
  growthBase: number;
}

const DEFAULT_ALGORITHM_CONFIGURATION: AlgorithmConfiguration = {
  firstLevelPeriodInDays: 0.6,
  growthBase: 1.7,
};

export function getAlgorithmConfiguration(): AlgorithmConfiguration {
  return DEFAULT_ALGORITHM_CONFIGURATION;
}
