import { describe, expect, it } from 'vitest';
import { fromOtherDialects as read, looksLikeMarkdown } from '@/domain/work/markdownDialects';

describe('fromOtherDialects', () => {
  it("reads Notion's exported callout, its emoji as the icon", () => {
    expect(read('<aside>\n💡 مهم جدا\n\n</aside>')).toBe('<aside data-icon="💡">\n\nمهم جدا\n\n</aside>');
  });

  it("reads Notion's own callout and colours", () => {
    expect(read('<callout icon="🎯" color="gray_bg">\n\tالهدف\n</callout>')).toBe('<aside data-icon="🎯">\n\nالهدف\n\n</aside>');
    expect(read('- سطر {color="yellow_bg"}')).toBe('- <mark data-color="orange">سطر</mark>');
    expect(read('<span color="blue">أزرق</span>')).toBe('<span data-text-color="blue">أزرق</span>');
  });

  it('reads nested toggles however they are spaced, and heading toggles', () => {
    expect(read('<details><summary>برا</summary>\n\t- حاجة\n\t<details>\n\t<summary>جوا</summary>\n\t</details>\n</details>'))
      .toBe('<details>\n<summary>برا</summary>\n\n- حاجة\n\n<details>\n<summary>جوا</summary>\n</details>\n\n</details>');
    expect(read('## السياق {toggle="true"}\n\tتحتها\nبرا')).toBe('<details data-level="2">\n<summary>السياق</summary>\n\nتحتها\n\n</details>\n\nبرا');
  });

  it("reads GitHub's and Obsidian's callouts, a folded one as a toggle", () => {
    expect(read('> [!warning] خلي بالك\n> من ده')).toBe('<aside data-icon="⚠️">\n\n**خلي بالك**\n\nمن ده\n\n</aside>');
    expect(read('> [!note]- التفاصيل\n> هنا')).toBe('<details>\n<summary>التفاصيل</summary>\n\nهنا\n\n</details>');
  });

  it('turns highlights, HTML tables, pictures and links to files into ours', () => {
    expect(read('==مهم== و <b>تقيل</b>')).toBe('<mark data-color="purple">مهم</mark> و **تقيل**');
    expect(read('<table header-row="true">\n<tr>\n<td>أ</td>\n<td>ب</td>\n</tr>\n<tr>\n<td>1</td>\n<td>2</td>\n</tr>\n</table>'))
      .toBe('| أ | ب |\n| --- | --- |\n| 1 | 2 |');
    expect(read('![شكل](img%20a.png)\n[صفحة](Other%20abc.md) [[Notes|ملاحظة]] [موقع](https://a.example)'))
      .toBe('(🖼 شكل)\nصفحة ملاحظة [موقع](https://a.example)');
  });

  it("drops a file's settings block, and leaves code and our own forms as they are", () => {
    expect(read('---\r\ntitle: x\r\n---\r\nكلام')).toBe('كلام');
    const code = '```md\n==not== <aside>\n```\n\n`==x==`';
    expect(read(code)).toBe(code);
    const ours = '<details data-level="3">\n<summary>السياق</summary>\n\n- تاجر\n\n</details>\n\n<aside data-icon="ph:star">\n\nالمهم\n\n</aside>';
    expect(read(ours)).toBe(ours);
  });
});

describe('looksLikeMarkdown', () => {
  it('knows Markdown from plain writing', () => {
    for (const md of ['# عنوان', 'كلام\n- حاجة', 'ده **مهم** جدا', '| a | b |\n|---|---|', '<aside>\nx\n</aside>', '[هنا](https://a.example)']) {
      expect(looksLikeMarkdown(md), md).toBe(true);
    }
    for (const plain of ['كلام عادي', 'https://a.example/a_b', '2 * 3 = 6', 'سطر\nوسطر تاني', 'a == b']) {
      expect(looksLikeMarkdown(plain), plain).toBe(false);
    }
  });
});
