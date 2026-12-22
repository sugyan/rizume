# Japanese glossary

A draft of 2026-12-21, for the owner to review. Every term here is Proposed
until the owner picks it (docs/design.md, section 3, "Languages"). The
Japanese dictionaries follow this list, in this repository and in the
sugyan/skyscrapers player, and a term that changes here changes in both.

## How to use these terms

- One thing, one word. A term means the same in the player, the site's
  pages, the hints and the share texts.
- Ids don't translate. Genre, tier, difficulty and technique ids stay as they
  are in URLs, data and code; only what a page shows is in Japanese.
- ヒント means the Hint button and what it shows, and nothing else. The
  numbers outside the grid are 外の数字 (below), so that 「ヒントを使う」
  can't be misread.
- 問題 is one puzzle (今日の問題, 過去の問題). パズル is a kind of puzzle,
  as in the genre's name.
- Sentences are in です・ます. Buttons and labels are short and plain:
  「元に戻す」, not 「元に戻します」.
- Digits and Latin letters are half-width, with no space beside Japanese
  text: 「3日連続」, 「2行3列」. Times look as they do on the clock: 0:14.
- Where Japanese has no one word for something English names in one word,
  say what it is. The hints and checks of docs/design.md, 6.5 are
  「ヒントや答え合わせ」, not a word such as ヘルプ.

## Names

| English     | Japanese           | Other candidates   | Notes |
| ----------- | ------------------ | ------------------ | ----- |
| Rizume      | Rizume             | 理詰め             | The site's name stays in Latin letters in both languages. The Japanese top page can say what it means. |
| Skyscrapers | ビルディングパズル | スカイスクレイパー | The title of the puzzle's Japanese Wikipedia article, which says it first appeared in 世界文化社's magazine パズラー. スカイスクレイパー matches the English name and the genre id, but few Japanese players know the puzzle by it. The genre id stays `skyscrapers` either way. |

## The puzzle

| English                               | Japanese                                   | Other candidates   | Notes |
| ------------------------------------- | ------------------------------------------ | ------------------ | ----- |
| clue                                  | 外の数字                                   | 盤外の数字         | Never ヒント (above). The Japanese Wikipedia says 盤外の数字; 外の数字 is shorter and plainer. |
| top, bottom, left and right clue      | 3列目の上の数字, 下の数字, 2行目の左の数字, 右の数字 |    | A hint names a clue by its place. |
| building                              | ビル                                       |                    | |
| cell                                  | マス                                       |                    | |
| row                                   | 行                                         | ヨコの列           | 行 runs across and 列 runs down, as in 行列; How to Play says so once. Japanese puzzle rules often write タテ and ヨコ instead. |
| column                                | 列                                         | タテの列           | |
| row 2, column 3 (in a sentence)       | 2行目, 3列目                               |                    | |
| R2C3 (a cell)                         | 2行3列                                     | R2C3               | The hint panel lists cells by these labels. R2C3 is shorter, and it is what sudoku solvers print, but 2行3列 needs no explaining. |
| candidate                             | 候補                                       |                    | What a cell can still hold. Hints use it. |
| memo mark                             | メモ                                       |                    | The marks a player writes. Buttons use it, as the English player says memo. |
| visible, hidden                       | 見える, 隠れる                             |                    | 「2は4に隠れて見えません」 |

## Tiers and difficulty

| English      | Japanese | Other candidates | Notes |
| ------------ | -------- | ---------------- | ----- |
| beginner     | 初級     |                  | From the project brief, as are the two below. |
| intermediate | 中級     |                  | |
| advanced     | 上級     |                  | |
| Easy         | Easy     | イージー         | The solver's difficulty, as a day's page shows it (4×4 · Easy). Japanese games often keep difficulty names in English letters (EASY, HARD, EXPERT, MASTER), and English keeps them apart from 初級, 中級 and 上級. Plain Japanese (やさしい, ふつう, むずかしい) runs out before Master. |
| Medium       | Medium   | ミディアム       | |
| Hard         | Hard     | ハード           | |
| Expert       | Expert   | エキスパート     | |
| Master       | Master   | マスター         | |

## Techniques

The solver's 14 techniques, as the hint panel names them, by tier. Easy and
Medium ones get plain Japanese that says what happens, since beginners meet
them most. Harder ones keep the names Japanese sudoku players already use,
where there is one: 予約, X-Wing, XYチェーン, ALS-XZ and 背理法. Techniques
that only Skyscrapers has get plain names about a line's order of
buildings, 並び.

| Tier   | English                 | Japanese               | Other candidates                | Notes |
| ------ | ----------------------- | ---------------------- | ------------------------------- | ----- |
| Easy   | Naked Single            | 候補が1つ              | 単一候補, ネイキッドシングル    | |
| Easy   | Hidden Single           | 入る場所が1つ          | 単一マス, ヒドゥンシングル      | |
| Medium | Clue Pruning            | 外の数字による絞り込み |                                 | Runs once, at the start, from the clues alone. |
| Medium | Visibility Analysis     | 見え方の分析           | 見えるビルの分析                | |
| Hard   | Naked Set               | 予約                   | 双子法, ネイキッドペア          | Japanese sudoku players say 予約 when two cells hold two values between them, or three cells three. The solver's sets can be larger, which 予約 covers too. |
| Hard   | X-Wing                  | X-Wing                 | 井桁                            | Some Japanese sources call it 井桁理論. |
| Hard   | XY-Chain                | XYチェーン             |                                 | |
| Hard   | Prefix Permutation      | 手前までの並び         |                                 | |
| Hard   | Simple Permutation      | 並びが1通り            |                                 | |
| Expert | ALS-XZ                  | ALS-XZ                 |                                 | |
| Expert | Permutation Enumeration | 並びの書き出し         | 並びの総当たり                  | Writing out every order a clue allows on its line, as a player would on paper. |
| Expert | Dual-Clue Permutation   | 両側からの書き出し     | 両側の数字の並び                | The same, with the clues at both ends of the line. |
| Master | Simple Forcing Chain    | 背理法                 | 仮定                            | Assuming a value quickly leads to a contradiction. |
| Master | Full Forcing Chain      | 背理法（深読み）       | 長い背理法, フォーシングチェーン | The same, followed many steps ahead. |

## Controls

| English             | Japanese                 | Other candidates | Notes |
| ------------------- | ------------------------ | ---------------- | ----- |
| Undo                | 元に戻す                 | 戻す             | |
| Check               | 答え合わせ               | チェック         | Says what it does: it compares the board with the answer, which is why it counts as help (docs/design.md, 6.5). |
| Hint                | ヒント                   |                  | |
| Fill memo           | メモを埋める             | 全部メモ         | |
| Reset               | リセット                 | 最初から         | Its dialog: 「リセットしますか？」 「入力した数字とメモがすべて消えます。元に戻せません。」 |
| Highlight           | ハイライト               |                  | |
| Apply (a hint)      | 反映                     | 適用             | |
| How to Play         | 遊び方                   | ルール           | |
| New puzzle          | 新しい問題               |                  | |
| Generate            | 問題を作る               | 生成             | Free play's form. |
| Completed!          | クリア！                 | 完成！           | |
| Hide Check and Hint | 答え合わせとヒントを隠す |                  | The switch in docs/design.md, 6.5. |

## Pages and results

| English                     | Japanese                           | Other candidates | Notes |
| --------------------------- | ---------------------------------- | ---------------- | ----- |
| Today's puzzles             | 今日の問題                         |                  | |
| Free play                   | フリープレイ                       |                  | |
| Past puzzles (archive)      | 過去の問題                         |                  | |
| New puzzles in 9h 08m       | 次の問題まであと9時間08分          |                  | |
| Start                       | スタート                           |                  | |
| Play again                  | もう一度解く                       |                  | |
| Paused                      | 一時停止中                         |                  | |
| time                        | タイム                             |                  | |
| Solved in 0:14              | 0:14でクリア                       |                  | |
| streak                      | 連続日数                           |                  | Shown as 「3日連続」. Not 連続記録, which reads too close to 記録 below. |
| Records (`/me`)             | 記録                               |                  | |
| Log in, Log out             | ログイン, ログアウト               |                  | |
| Settings                    | 設定                               |                  | `/settings` (docs/design.md, section 3) |
| Appearance                  | 外観モード                         | 表示モード, テーマ | Light or dark pages, by the name the iPhone's settings use. テーマ is kept for sets of colors, which may come later (docs/design.md, 3.3). |
| System, Light, Dark         | 端末に合わせる, ライト, ダーク     | システム, 自動   | What Appearance offers. |
| Account                     | アカウント                         |                  | |
| How others see you          | ほかの人からの見え方               | 名前の公開, 公開設定 | The setting in docs/design.md, 6.7. Its two choices are the player's own icon and name, and 匿名. |
| How should others see you?  | ほかの人にどう見せますか？         | 名前とアイコンを公開しますか？ | The same choice, as a ranked result asks it once. |
| Others see you as …         | ほかの人には「…」と表示されます    |                  | Below a leaderboard, from then on. |
| icon                        | アイコン                           | プロフィール画像 | A player's picture on Bluesky, by the word people use there. |
| Anonymous                   | 匿名                               | 名無し, ゲスト   | What others see in place of a hidden name, and for players who haven't logged in. ゲスト would say the player hasn't logged in, which isn't always so. |
| a player's page             | 〜の記録                           | 成績ページ, プレイヤーページ | `/players/{id}` is `/me` as others see it, so it keeps 記録: 「@alice.bsky.social の記録」. |
| your page, as others see it | ほかの人に見えるあなたの記録       | あなたのページ   | From `/me`, and on the page itself. |
| Bluesky profile             | Bluesky のプロフィール             |                  | |
| You (one's own entry)       | あなた                             | 自分             | A leaderboard marks the player's own entry. |
| leaderboard                 | ランキング                         |                  | |
| Everyone's times            | みんなのタイム                     | ランキング       | The heading of a puzzle's leaderboard (docs/design.md, 6.3). It lists everyone, so with a few players it shouldn't sound like a contest. |
| Your usual time             | いつものタイム                     | ふだんのタイム, 平均タイム | The player's own row among the others'. Not 平均, since it is a median. |
| You're the first!           | 一番乗り！                         | 1位！            | For the first player who solved the puzzle, whatever their rank. |
| rank                        | 順位                               |                  | |
| replay                      | リプレイ                           |                  | |
| help levels 0, 1 and 2      | 自力, 答え合わせあり, ヒントあり   | なし, 答え合わせのみ, ヒントあり | docs/design.md, 6.5. 自力 says the player solved it on their own. |
| on its day, after its day   | 当日, 後日                         |                  | Whether a play is official. |

## In a hint

How the terms read together, in the sentences the player builds
(`utils/hint.ts` and `HintPanel.tsx` in sugyan/skyscrapers):

| Sentence                    | English, as built                                                    | Japanese |
| --------------------------- | -------------------------------------------------------------------- | -------- |
| Placing a value             | Place 3 at R2C3                                                      | 2行3列に3を入れる |
| Eliminating a candidate     | Eliminate 4 from R2C3                                                | 2行3列の候補から4を消す |
| `single-candidate`          | R2C3 has only one remaining candidate.                               | 2行3列は、候補が1つしか残っていません。 |
| `unique-in-line`            | 3 can only go in one cell of row 2.                                  | 2行目で3が入るマスは1つだけです。 |
| `initial-clue-constraint`   | The top clue of column 3 forces this elimination from the start.     | 3列目の上の数字から、この候補は最初から消せます。 |
| `forcing-chain-elimination` | Assuming 4 at R2C3 leads to a contradiction, so it can be eliminated. | 2行3列を4と仮定すると矛盾するので、4は入りません。 |

## References

- ビルディングパズル, Japanese Wikipedia:
  https://ja.wikipedia.org/wiki/%E3%83%93%E3%83%AB%E3%83%87%E3%82%A3%E3%83%B3%E3%82%B0%E3%83%91%E3%82%BA%E3%83%AB
- Japanese names of sudoku techniques (双子法 and 予約, 対角線法 and 井桁理論,
  among others), in a paper from Osaka Institute of Technology:
  https://www.oit.ac.jp/labs/is/system/shinkai/Papers/1105_sudoku.pdf
