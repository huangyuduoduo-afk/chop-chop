// @vitest-environment jsdom
/*
 * `#` 标签联想 in the composer — lost in the 6.0 rewrite, restored here.
 * Rules follow legacy updateTagSuggest / handleTagSuggest (legacy/index.html L:4839, L:4917).
 * Synthetic data only.
 */
import 'fake-indexeddb/auto';
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { commit, initState, snapshot } from '../src/app/state';
import { ensureTagPath } from '../src/domain/shared';
import { Composer } from '../src/pages/record/Composer';
import { applyTagChoice, tagChoices, tagQueryAt, TAG_SUGGEST_MAX } from '../src/pages/record/tagSuggest';

describe('tagQueryAt', () => {
  it('opens after # at the start, after a space or after punctuation', () => {
    expect(tagQueryAt('#', 1)).toEqual({ query: '', from: 0 });
    expect(tagQueryAt('今天 #学', 5)).toEqual({ query: '学', from: 3 });
    expect(tagQueryAt('看完了，#学习/高', 9)).toEqual({ query: '学习/高', from: 4 });
  });
  it('stays closed for # inside a word, after a space, or with the caret elsewhere', () => {
    expect(tagQueryAt('abc#学', 5)).toBeNull();
    expect(tagQueryAt('#学习 好', 6)).toBeNull();
    expect(tagQueryAt('#学习 好', 3)).toEqual({ query: '学习', from: 0 });
    expect(tagQueryAt('没有标签', 4)).toBeNull();
  });
});

describe('tagChoices', () => {
  const paths = ['学习', '学习/高数', '日常', '运动/跑步'];
  it('lists every tag for a bare #, without a create row', () => {
    expect(tagChoices(paths, '').map((c) => c.label)).toEqual(['#学习', '#学习/高数', '#日常', '#运动/跑步']);
  });
  it('filters by substring and offers 创建 when nothing matches exactly', () => {
    expect(tagChoices(paths, '学').map((c) => c.label)).toEqual(['#学习', '#学习/高数', '创建 #学']);
    expect(tagChoices(paths, '跑步').map((c) => c.label)).toEqual(['#运动/跑步', '创建 #跑步']);
    expect(tagChoices(paths, '学习').map((c) => c.label)).toEqual(['#学习', '#学习/高数']);
    expect(tagChoices(paths, '旅行')).toEqual([{ path: '旅行', label: '创建 #旅行', create: true }]);
  });
  it('caps the list at 20 tags', () => {
    const many = Array.from({ length: 30 }, (_, i) => '合成' + i);
    expect(tagChoices(many, '合成').filter((c) => !c.create)).toHaveLength(TAG_SUGGEST_MAX);
  });
});

describe('applyTagChoice', () => {
  it('replaces the typed #query with the full tag and a space, keeping the rest', () => {
    expect(applyTagChoice('今天 #学 很开心', 5, 3, '学习/高数')).toEqual({ text: '今天 #学习/高数 很开心', caret: 10 });
    expect(applyTagChoice('#', 1, 0, '日常')).toEqual({ text: '#日常 ', caret: 4 });
  });
});

describe('Composer shows tag suggestions while typing #', () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  };
  let host: HTMLElement;
  beforeAll(() => {
    initState(mem() as any);
    commit((s, c) => { ensureTagPath(s, '学习/高数', c); ensureTagPath(s, '日常', c); });
  });
  beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); });
  afterEach(() => { act(() => render(null, host)); host.remove(); });

  const type = (ta: HTMLTextAreaElement, value: string) => act(() => {
    ta.value = value;
    ta.setSelectionRange(value.length, value.length);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const options = () => [...host.querySelectorAll('.tag-suggest button')].map((b) => b.textContent);

  it('filters existing tags as the user types and inserts the picked one', () => {
    act(() => render(h(Composer, { mode: 'note', context: 'tag-suggest-test' }), host));
    const ta = host.querySelector('textarea')!;
    expect(host.querySelector('.tag-suggest')).toBeNull();

    type(ta, '今天 #');
    expect(options()).toEqual(['#日常', '#学习', '#学习/高数', '打开标签库 →']); // zh-CN (pinyin) order

    type(ta, '今天 #高');
    expect(options()).toEqual(['#学习/高数', '创建 #高', '打开标签库 →']);

    act(() => (host.querySelector('.tag-suggest button') as HTMLButtonElement).click());
    expect(ta.value).toBe('今天 #学习/高数 ');
    expect(host.querySelector('.tag-suggest')).toBeNull();

    type(ta, '今天 #学习/高数 好');
    expect(host.querySelector('.tag-suggest')).toBeNull();
    expect(snapshot.value.qyx_tags!.length).toBe(3);
  });
});
