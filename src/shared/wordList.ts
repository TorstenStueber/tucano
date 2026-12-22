import { Lemma } from './dictionary/lemma';

export const WORD_LIST_PAGE_SIZE = 100;

export interface WordListPage {
  items: Lemma[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
}
