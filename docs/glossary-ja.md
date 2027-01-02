# Japanese glossary

The terms of the site's Japanese texts (docs/design.md, 3.5). The owner picked
the genres' names and the difficulties' (2026-12-23 and 24); the other terms
are Proposed. The Japanese texts in `web/src/i18n/ja/`, the players' included,
follow this list, and a term that changes here changes there. How the terms
read in a sentence is there, too.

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
  「ヒントやチェック」, not a word such as ヘルプ.

## Names

| English     | Japanese    | Other candidates                       | Notes |
| ----------- | ----------- | -------------------------------------- | ----- |
| Rizume      | Rizume      | 理詰め                                 | The site's name stays in Latin letters in both languages. The Japanese top page says what it means. |
| Daily puzzles, solved by pure logic. | (the same) | 理詰めで解く、毎日のパズル | The tagline stays in English, as the name does (Decided, owner, 2026-12-30). |
| Skyscrapers | Skyscrapers | ビルディングパズル, スカイスクレイパー | A genre's name stays in Latin letters, too (Decided, owner, 2026-12-23). ビルディングパズル is the title of the puzzle's Japanese Wikipedia article. |
| Zebra Loop  | Zebra Loop  |                                        | |
| Guchopa 2   | Guchopa 2   |                                        | From グー, チョキ and パー, with the number of hands in the game. |
| Guchopa 3   | Guchopa 3   |                                        | |

## Skyscrapers

| English                               | Japanese                                   | Other candidates   | Notes |
| ------------------------------------- | ------------------------------------------ | ------------------ | ----- |
| clue                                  | 外の数字                                   | 盤外の数字         | Never ヒント (above). The Japanese Wikipedia says 盤外の数字; 外の数字 is shorter and plainer. |
| top, bottom, left and right clue      | 3列目の上の数字, 下の数字, 2行目の左の数字, 右の数字 |    | A hint names a clue by its place. |
| building                              | ビル                                       |                    | |
| cell                                  | マス                                       |                    | |
| row                                   | 行                                         | ヨコの列           | 行 runs across and 列 runs down, as in 行列; How to play says so once. Japanese puzzle rules often write タテ and ヨコ instead. |
| column                                | 列                                         | タテの列           | |
| row 2, column 3 (in a sentence)       | 2行目, 3列目                               |                    | |
| R2C3 (a cell)                         | 2行3列                                     | R2C3               | The hint panel lists cells by these labels. R2C3 is shorter, and it is what sudoku solvers print, but 2行3列 needs no explaining. |
| candidate                             | 候補                                       |                    | What a cell can still hold. Hints use it. |
| note                                  | メモ                                       |                    | What a player writes into an empty cell. |
| visible, hidden                       | 見える, 隠れる                             |                    | 「2は4に隠れて見えません」 |

## Guchopa

| English                | Japanese         | Other candidates | Notes |
| ---------------------- | ---------------- | ---------------- | ----- |
| hand                   | 手               |                  | |
| rock, scissors, paper  | グー, チョキ, パー |                | In this order wherever the three stand side by side. English pages have them as rock, paper, scissors. |
| sign                   | 記号             | マーク           | What stands between two cells. |
| = sign, × sign         | =の記号, ×の記号 |                  | Two cells with the same hand (同じ手) or different ones (違う手). |
| rectangle, corner, side | 長方形, 角, 辺    |                  | Only in Guchopa 2's hints: four empty cells are the corners, and a side is two of them. Zebra Loop's 辺 is the side of a cell. |
| sign that tells who wins | 勝つ手のほうに開いた記号 | 不等号, >の記号 | Only in Guchopa 3, as are the terms below. A text says which cell it opens toward, since on the board it points in four directions. |
| note                   | メモ             |                  | As in Skyscrapers. What a cell can still hold is 候補 there, too. |
| group                  | 組               | グループ         | Empty cells of a line that signs join, so that one hand decides the others. |

## Zebra Loop

| English         | Japanese | Other candidates | Notes |
| --------------- | -------- | ---------------- | ----- |
| loop            | 輪       | ループ           | |
| line            | 線       |                  | A piece of the loop, as the player draws it. |
| cross           | ×        |                  | Marks an edge the loop doesn't cross. |
| wall            | 壁       |                  | |
| black cell      | 黒マス   |                  | |
| grid line       | 格子線   |                  | A number outside the grid (外の数字) belongs to one. |
| side (of a cell) | 辺      | 境目             | The loop crosses it or not. It is counted in 本, like the lines on it. |
| place (on a grid line) | 場所 |                | Where the loop could still cross, counted in か所. |

## Tiers and difficulty

| English      | Japanese | Other candidates | Notes |
| ------------ | -------- | ---------------- | ----- |
| beginner     | 初級     |                  | From the project brief, as are the two below. The owner kept them on 2026-12-24 (design.md, section 14). |
| intermediate | 中級     |                  | |
| advanced     | 上級     |                  | |
| Easy         | 簡単     | やさしい, Easy   | The solver's difficulty, as a day's page shows it beside the board's size (4×4 · 簡単). The words for the five difficulties are the owner's (Decided, 2026-12-24). |
| Medium       | 普通     | ふつう, Medium   | |
| Hard         | 難しい   | むずかしい, Hard | |
| Expert       | 激ムズ   | 至難, 超難, エキスパート | Not 超級: beside the tier, 上級 6×6 · 超級 has 級 twice. |
| Master       | 極限     | 規格外, 人外, マスター | Only free play has puzzles this hard: they need suppositions (仮定), and few people get through the hardest without a computer. Not 達人級, which says that an expert can. |

## Skyscrapers' techniques

The solver's 14 techniques, as the hint panel names them, by tier. Easy and
Medium ones get plain Japanese that says what happens, since beginners meet
them most. Harder ones keep the names Japanese sudoku players already use,
where there is one: 予約, X-Wing, XYチェーン and ALS-XZ. Techniques that only
Skyscrapers has get plain names about a line's order of buildings, 並び, and
assuming a value is 仮定, as in Zebra Loop's hints.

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
| Hard   | Simple Permutation      | 並びが数通り           |                                 | The clue allows a few orders at most, not always just one. |
| Expert | ALS-XZ                  | ALS-XZ                 |                                 | |
| Expert | Permutation Enumeration | 並びの書き出し         | 並びの総当たり                  | Writing out every order a clue allows on its line, as a player would on paper. |
| Expert | Dual-Clue Permutation   | 両側からの書き出し     | 両側の数字の並び                | The same, with the clues at both ends of the line. |
| Master | Simple Forcing Chain    | 仮定                   | 背理法                          | Assuming a value quickly leads to a contradiction. |
| Master | Full Forcing Chain      | 仮定（深読み）         | 背理法（深読み）, フォーシングチェーン | The same, followed many steps ahead. |

## Controls

| English             | Japanese                 | Other candidates | Notes |
| ------------------- | ------------------------ | ---------------- | ----- |
| Undo, Redo          | 元に戻す, やり直す       | 戻す             | |
| Check               | チェック                 | 答え合わせ       | It compares the board with the answer, which is why it counts as help (docs/design.md, 6.5). |
| Hint                | ヒント                   |                  | |
| Reset               | リセット                 | 最初から         | Its dialog: 「リセットしますか？」 「入力した数字とメモがすべて消えます。元に戻せません。」 |
| Auto                | 自動                     |                  | The switch beside the notes' buttons. Screen readers say 候補を自動で表示 (Auto candidates). |
| Highlight           | ハイライト               |                  | In How to play and for screen readers: the buttons show only bars. |
| Next (in a hint)    | 次へ                     |                  | From where to look on to why. |
| Apply (a hint)      | 反映                     | 適用             | Zebra Loop says 消す where a hint takes wrong lines and crosses off. |
| How to play         | 遊び方                   | ルール           | |
| Got it              | わかりました             |                  | Closes How to play. |
| New puzzle          | 新しい問題               |                  | Its dialog, on a board with something on it: 「新しい問題に移りますか？」 「この盤面に入力した数字とメモは失われます。」 The button there: 新しい問題へ. |
| Generate            | 問題を作る               | 生成             | The players' own form. Free play's has the two buttons below in its place. |
| Play, Make a new one | 遊ぶ, 新しく作る        | 問題を出す, 新規作成 | Free play's form, 「問題を選ぶ」 (Choose a puzzle): a puzzle that someone else has solved, or a new one (docs/design.md, 3.4). |
| Recommended         | おすすめ                 |                  | What the form offers first: a beginner, an intermediate and an advanced puzzle, by the names of the daily tiers. |
| Choose size and difficulty | サイズや難易度を自分で選ぶ | 詳しく選ぶ, カスタム | The button under them. |
| Size, Difficulty    | サイズ, 難易度           |                  | |
| Any (difficulty)    | 指定なし                 | おまかせ         | The puzzle can turn out to have any of them. |
| Seed                | シード                   |                  | |
| Completed!          | クリア！                 | 完成！           | |
| Close, Cancel       | 閉じる, キャンセル       |                  | |
| Hide Check and Hint | チェックとヒントを隠す   |                  | The switch in docs/design.md, 6.5. |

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
| streak                      | 連続日数                           |                  | Shown as 「3日連続」, or as 「連続日数 3日」 in the records. Not 連続記録, which reads too close to 記録 below. |
| longest streak              | 最長                               | 自己最長         | In the records, beside the streak: 「最長 12日」. |
| Records (`/me`)             | 記録                               |                  | |
| Solved (how many puzzles)   | 解いた問題                         | クリアした問題   | In the records, counted in 問: 「94問」. |
| Free (puzzles solved in free play) | フリー                      | フリープレイ     | A column of the records, beside 初級, 中級 and 上級, with no room for the whole word. |
| Day by day                  | 日ごとの記録                       | 最近の記録       | The plays in the records. |
| Log in, Log out             | ログイン, ログアウト               |                  | |
| Settings                    | 設定                               |                  | `/settings` (docs/design.md, section 3) |
| Language                    | 言語                               |                  | Each language is listed by its own name: English, 日本語. |
| Appearance                  | 外観モード                         | 表示モード, テーマ | Light or dark pages, by the name the iPhone's settings use. テーマ is kept for sets of colors, which may come later (docs/design.md, 3.3). |
| System, Light, Dark         | 端末に合わせる, ライト, ダーク     | システム, 自動   | What Appearance offers. |
| Account                     | アカウント                         |                  | |
| How others see you          | ほかの人からの見え方               | 名前の公開, 公開設定 | The setting in docs/design.md, 6.7. Its two choices are the player's own icon and name, and 匿名. |
| How should others see you?  | ほかの人にどう見せますか？         | 名前とアイコンを公開しますか？ | The same choice, as a ranked result asks it once. |
| Others see you as …         | ほかの人には「…」と表示されます    |                  | Below a leaderboard, from then on. |
| icon                        | アイコン                           | プロフィール画像 | A player's picture on Bluesky, by the word people use there. |
| Anonymous                   | 匿名                               | 名無し, ゲスト   | What others see in place of a hidden name, and for players who haven't logged in. ゲスト would say the player hasn't logged in, which isn't always so. |
| a player's page             | 〜の記録                           | 成績ページ, プレイヤーページ | `/players/{id}` is `/me` as others see it, so it keeps 記録: 「@alice.bsky.socialの記録」. |
| your page, as others see it | ほかの人に見えるあなたの記録       | あなたのページ   | From `/me`, and on the page itself. |
| Bluesky profile             | Blueskyのプロフィール              |                  | |
| You (one's own entry)       | あなた                             | 自分             | A leaderboard marks the player's own entry. |
| leaderboard                 | ランキング                         |                  | |
| Everyone's times            | みんなのタイム                     | ランキング       | The heading of a puzzle's leaderboard (docs/design.md, 6.3). It lists everyone, so with a few players it shouldn't sound like a contest. |
| Your usual time             | いつものタイム                     | ふだんのタイム, 平均タイム | The player's own row among the others'. Not 平均, since it is a median. |
| You're the first!           | 一番乗り！                         | 1位！            | For the first player who solved the puzzle, whatever their rank. |
| rank                        | 順位                               |                  | |
| replay                      | リプレイ                           |                  | |
| Who can watch your replays  | リプレイの公開範囲                 | リプレイの公開, リプレイを見られる人 | The setting in docs/design.md, 6.7. |
| Who can watch your replays? | リプレイを誰に見せますか？         | リプレイを公開しますか？ | The same choice, as a play's result asks it once. |
| Everyone, Only me           | みんな, 自分だけ                   | 全員, 自分のみ   | Its two answers. みんな as in みんなのタイム. |
| Play, Pause, Play again (a replay) | 再生, 一時停止, もう一度再生 |                 | もう一度解く (above) is to play the puzzle again. |
| Previous move, Next move    | 1手戻る, 1手進む                   | 前の手, 次の手   | |
| Speed (of a replay)         | 再生速度                           | 速さ             | |
| help levels 0, 1 and 2      | 自力, チェックあり, ヒントあり     | なし, チェックのみ, ヒントあり | docs/design.md, 6.5. 自力 says the player solved it on their own. |
| on its day, after its day   | 当日, 後日                         |                  | Whether a play is official. |
| Share your result           | 結果をシェア                       | 結果を共有       | On a result, and on a day's page (docs/design.md, 6.3). シェア is what people call it on social media. The terms of use are more formal and say 共有. |
| Share all 3                 | 3問まとめてシェア                  | 3問の結果をシェア | A genre's whole day in one text. |
| Copy, Copied                | コピー, コピーしました             |                  | |
| Post on X                   | Xに投稿                            | Xでシェア, ポスト | The same for each site: 「Blueskyに投稿」. |
| Privacy policy              | プライバシーポリシー               |                  | `/privacy` (docs/design.md, 3.6). |
| Terms of use                | 利用規約                           |                  | `/terms`. |
| operator                    | 運営者                             |                  | Who runs the site, in both of these. |

## References

- ビルディングパズル, Japanese Wikipedia:
  https://ja.wikipedia.org/wiki/%E3%83%93%E3%83%AB%E3%83%87%E3%82%A3%E3%83%B3%E3%82%B0%E3%83%91%E3%82%BA%E3%83%AB
- Japanese names of sudoku techniques (双子法 and 予約, 対角線法 and 井桁理論,
  among others), in a paper from Osaka Institute of Technology:
  https://www.oit.ac.jp/labs/is/system/shinkai/Papers/1105_sudoku.pdf
