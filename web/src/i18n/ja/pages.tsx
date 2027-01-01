import type { Dictionary } from "../en";
import type { Translation } from "../translation";
import { difficulties } from "./difficulties";
import { privacy, terms } from "./policies";
import { tiers } from "./tiers";

/** The texts of the site's own pages in Japanese. */
export const pages: Translation<Dictionary> = {
  common: {
    sentenceGap: "",
    todaysPuzzles: "今日の問題",
    pastPuzzles: "過去の問題",
    freePlay: "フリープレイ",
    records: "記録",
    settings: "設定",
    language: "言語",
    logIn: "ログイン",
    loggedIn: "ログイン中",
    howToPlay: "遊び方",
    notReady:
      "今日の問題はまだ準備中です。しばらくしてから、もう一度開いてください。",
    loadingPuzzles: "問題を読み込んでいます…",
    puzzlesError: (message) =>
      `問題を読み込めませんでした（${message}）。ページを読み込み直してください。`,
    resultsError: (message) =>
      `あなたの記録を読み込めませんでした（${message}）。`,
  },

  genres: {
    skyscrapers: "Skyscrapers",
    "zebra-loop": "Zebra Loop",
    "guchopa-2": "Guchopa 2",
    "guchopa-3": "Guchopa 3",
  },
  tiers,
  difficulties,

  titles: {
    today: (genre) => `今日の${genre}`,
    day: (genre, date) => `${genre}（${date}）`,
    daily: (genre, date, tier) => `${genre}（${date} ${tier}）`,
    archive: (genre) => `${genre}の過去の問題`,
    freePlay: (genre) => `${genre}のフリープレイ`,
    player: (name) => `${name}の記録`,
    replay: (puzzle) => `${puzzle}のリプレイ`,
  },

  countdown: {
    underAMinute: "1分未満",
    minutes: (minutes) => `${minutes}分`,
    hours: (hours, minutes) =>
      `${hours}時間${String(minutes).padStart(2, "0")}分`,
  },

  streak: {
    start: "今日の問題を1つ解くと、連続日数が始まります。",
    short: (days) => (days === 1 ? "連続1日目です。" : `${days}日連続です。`),
    long: (days) => `連続日数は${days}日です。`,
    keepTomorrow: "明日も解くと、さらに伸びます。",
    keepToday: "今日の問題を1つ解くと、途切れずに続きます。",
  },

  home: {
    intro: (
      <>
        毎日新しい問題が出て、みんなが同じ問題を解きます。どの問題も答えは1つだけ。勘に頼らなくても、順に考えれば必ず解けます。この「理詰め」が、Rizumeという名前の由来です。
      </>
    ),
    play: "今日の問題を解く",
    solvedBoards:
      "解き終えた3つの盤面。数字の入ったSkyscrapers、グーとパーの入ったGuchopa、1本の輪がマスをめぐるZebra Loop",
    freePlay: (size) => `フリープレイ（${size}まで）`,
    skyscrapers: (
      <>
        どの行と列にも、高さ1から<i>N</i>
        までのビルが1つずつ入るように、マスを埋めます。盤面の外の数字は、そこから見えるビルの数です。高いビルの後ろにある低いビルは、隠れて見えません。
      </>
    ),
    sightLine: (heights, visible) =>
      `左から見た「${heights.join(" ")}」の行。ビルが${visible}つ見えます`,
    sightLineCaption:
      "左から見ると、2と4のビルが見えます。1と3は高いビルに隠れるので、外の数字は2です。",
    guchopa2:
      "マスをグーとパーで埋めます。どの行と列にも、グーとパーが同じ数ずつ入ります。同じ手が3つ以上続くことはありません。マスの間の記号は、両どなりが同じ手（=）か、違う手（×）かを表します。",
    guchopaRow:
      "4×4のGuchopaの問題。2行目にグーが2つあり、残りの2マスにパーが入っています",
    guchopaRowCaption:
      "2行目にはもうグーが2つあるので、残りの2マスはパーです。",
    guchopa3:
      "マスをグー、チョキ、パーで埋めます。どの行と列にも、3つの手が同じ数ずつ入ります。同じ手が3つ以上続くことはありません。マスの間の記号は、両どなりが同じ手（=）か、どちらが勝つかを表します。開いているほうが、勝つ手です。",
    guchopaSign:
      "グー、チョキ、パーを使う6×6のGuchopaの問題。4行目の記号がパーのほうに開いていて、その反対側のマスにグーが入っています",
    guchopaSignCaption:
      "4行目の記号は、勝つほうのパーに向かって開いています。パーに負けるのはグーなので、となりのマスはグーです。",
    zebraLoop:
      "黒マス以外のすべてのマスを1回ずつ通る、1本の輪を描きます。線は上下左右に進みます。黒マスには入れず、壁は越えられません。盤面の外の数字は、その位置の格子線を、端から端までの間に輪が横切る回数です。",
    zebraLoopExample:
      "5×5のZebra Loopの解答。黒マスと壁が1つずつあり、2行目の下の格子線に数字の4がついています",
    zebraLoopCaption:
      "輪が2行目の下の格子線を4か所で横切っているので、数字は4です。",
    features: "Rizumeの特徴",
    daily: "毎日、新しい問題",
    dailyText: (time) =>
      `お手元の時計で毎日${time}に、手軽な4×4から手ごわい9×9まで、新しい問題が出ます。みんなが同じ問題を解きます。`,
    logic: "勘ではなく、理詰めで",
    logicText:
      "どの問題も答えは1つだけで、考えるだけで必ず解けます。行き詰まったら、ヒントが次の一手を説明します。",
    records: "連続日数を伸ばそう",
    recordsText:
      "アカウントがなくても遊べます。GoogleかBlueskyでログインすると、どの端末でも同じ記録が見られます。",
    compare: "みんなのタイム",
    compareText:
      "問題を解くと、ほかの人のタイムが見られます。公開されているリプレイで、解き方も見比べられます。",
  },

  today: {
    newPuzzles: (countdown) => `次の問題まであと${countdown}`,
    play: "解く",
    error: (message) =>
      `今日の問題を読み込めませんでした（${message}）。ページを読み込み直してください。`,
  },

  day: {
    today: (date) => `今日（${date}）`,
    none: "この日の問題はありません。",
    newPuzzles: (countdown) => `次の問題まであと${countdown}です。`,
    past: "これは過去の問題です。",
    notOut: "この日の問題はまだ出ていません。",
    notFound: "このアドレスに問題はありません。",
    otherDays: "ほかの日",
    more: (freePlay) => (
      <>
        もっと解きたくなったら、{freePlay}
        へ。好きなサイズの問題をいつでも作れます。
      </>
    ),
  },

  archive: {
    none: "この期間の問題はありません。",
    older: "もっと前の問題",
    latest: "最新の問題",
  },

  daily: {
    loading: "問題を読み込んでいます…",
    error: (message) =>
      `問題を読み込めませんでした（${message}）。ページを読み込み直してください。`,
    noTier: (tier, date) => `${date}に${tier}の問題はありません。`,
    thisDay: "この日の問題",
    notOut: "この問題はまだ出ていません。",
    notFound: "このアドレスに問題はありません。",
    puzzle: (tier, size) => `${tier} ${size}`,
    solvedBefore: (time) =>
      `この問題は${time}でクリア済みです。もう一度解いても、タイムは変わりません。`,
    timer:
      "ボタンを押すとタイマーが動き出します。ページを離れている間は止まります。",
    start: "スタート",
    playAgain: "もう一度解く",
    paused: "一時停止中",
    pausedText:
      "ページを離れている間、タイマーは止まります。ページをクリックすると再開します。",
    time: "タイム",
    timePaused: "タイム（一時停止中）",

    solvedTitle: "クリア！",
    seeBoard: "盤面を見る",
    close: "閉じる",
    notSaved: (message) => `タイムを保存できませんでした（${message}）。`,
    solved: (time) => `${time}でクリア。`,
    saving: "タイムを保存しています…",
    solvedUnsaved: (time) => `${time}でクリアしましたが、`,
    unsaved: (message) => `タイムを保存できませんでした（${message}）。`,
    tryAgain: "もう一度試す",
    solvedStored: (time) => `${time}でクリア！`,
    streak: (days) =>
      days === 1 ? "今日が連続1日目です。" : `今日で${days}日連続です。`,
    late: "この問題の日は過ぎているので、連続日数には入りません。",
    earlier: (time) =>
      `この問題は前に${time}でクリアしているので、そのタイムが記録に残ります。`,
    next: (tier, genre) =>
      genre === null ? `次の問題：${tier}` : `次の問題：${genre} ${tier}`,
    allToday: "今日の問題はこれで全部です。",
    allThisDay: "この日の問題はこれで全部です。",
  },

  share: {
    result: "結果をシェア",
    results: "結果をシェア",
    all: (puzzles) => `${puzzles}問まとめてシェア`,

    copy: "コピー",
    copied: "コピーしました",
    copyFailed:
      "コピーできませんでした。上の文章を選んで、コピーしてください。",
    post: (site) => `${site}に投稿`,

    help: (notes) => `（${notes.join("、")}）`,
    streak: (days) => `${days}日連続`,
  },

  leaderboard: {
    solved: (n, more) => `これまでに${n}人${more ? "以上" : ""}が解きました。`,
    none: "まだ誰も解いていません。一番乗りのチャンスです！",

    heading: "みんなのタイム",
    first: "一番乗り！ほかの人が解くと、ここに並びます。",
    youAndOthers: (n, more) =>
      `あなたのほかに${n}人${more ? "以上" : ""}が解きました。`,
    you: "あなた",
    usual: "いつものタイム",
    others: "ヒントやチェックを使った人と、後日に解いた人",
    showMore: "もっと見る",
    error: (message) => `みんなのタイムを読み込めませんでした（${message}）。`,
  },

  names: {
    anonymous: "匿名",
    ask: "ほかの人にどう見せますか？",
    askNote:
      "どのランキングでも同じように表示されます。名前を出すと、あなたの記録のページへのリンクになります。あとから設定で変えられます。",
    seenAs: (name) => <>ほかの人には「{name}」と表示されます。</>,
    change: "変更",
    logIn: (logIn) => (
      <>
        ほかの人には「匿名」と表示されます。Blueskyで{logIn}
        すると、名前とアイコンを出せます。
      </>
    ),
    saveFailed: "選択を保存できませんでした。もう一度試してください。",
  },

  replays: {
    heading: "リプレイ",
    watch: (name) => `${name}のリプレイを見る`,
    watchYours: "あなたのリプレイを見る",
    loading: "リプレイを読み込んでいます…",
    error: (message) =>
      `リプレイを読み込めませんでした（${message}）。ページを読み込み直してください。`,
    broken: "このリプレイは再生できません。",
    locked:
      "このリプレイは、あなたも問題を解いたあとか、この問題の日が終わったあとに見られます。",
    toPuzzle: "問題を開く",
    notFound: "このアドレスにリプレイはありません。",
    notFoundNote:
      "プレイヤーがリプレイを公開していないか、アドレスが間違っているのかもしれません。",
    unsolved: (solveItFirst) => (
      <>
        この問題はまだ解いていません。リプレイを見ると、答えがわかってしまいます。
        {solveItFirst}
      </>
    ),
    solveItFirst: "先に解く",

    board: "盤面",
    play: "再生",
    pause: "一時停止",
    playAgain: "もう一度再生",
    previous: "1手戻る",
    next: "1手進む",
    position: "再生位置",
    time: (at, end) => `${end}中の${at}`,
    speed: "再生速度",
    hint: "ヒント",
    check: "チェック",
    waits: "手が止まっていた時間は、早送りで再生します。",
    truncated:
      "操作が多く、最後まで記録しきれなかったため、リプレイは途中で終わります。",

    ask: "リプレイを誰に見せますか？",
    everyone: "みんな",
    onlyMe: "自分だけ",
    about:
      "リプレイでは、あなたの解き方がそのまま再生されます。ほかの人が見られるのは、その人も問題を解いたあとか、その問題の日が終わったあとです。",
    askNote:
      "これまでに解いた問題のリプレイも同じです。あとから設定で変えられます。",
    whoCan: (everyone) =>
      everyone
        ? "あなたのリプレイは、みんなが見られます。"
        : "あなたのリプレイは、あなただけが見られます。",
  },

  records: {
    heading: "あなたの記録",
    kept: "このブラウザの記録です。ログインすると、アカウントの記録になります。",
    shown: (yourPage) => <>ほかの人も{yourPage}で見られます。</>,
    yourPage: "あなたのページ",
    loading: "記録を読み込んでいます…",
    error: (message) =>
      `記録を読み込めませんでした（${message}）。ページを読み込み直してください。`,
    none: "毎日の問題は、まだ1つも解いていません。",
    solved: "解いた問題",
    streak: "連続日数",
    longest: "最長",
    puzzles: (large) => <>{large}問</>,
    days: (_days, large) => <>{large}日</>,
    byDay: "日ごとの記録",
    missed: "解きそびれた日の問題も、まだ解けます：",
    hints: (n) => `ヒント${n}回`,
    checks: (n) => `チェック${n}回`,
    late: "後日",
    latest: (days) => `最近の${days}日分を表示しています。`,
  },

  player: {
    heading: "プレイヤーの記録",
    loading: "プレイヤーの記録を読み込んでいます…",
    error: (message) =>
      `プレイヤーの記録を読み込めませんでした（${message}）。ページを読み込み直してください。`,
    profile: "Blueskyのプロフィール",
    yours: "ほかの人に見えるあなたの記録です。",
    none: "毎日の問題は、まだ1つも解いていません。",
    notFound: "プレイヤーが見つかりません",
    notFoundNote:
      "プレイヤーが名前を出すのをやめたか、アドレスが間違っているのかもしれません。",
  },

  settings: {
    languageNote:
      "ブラウザの言語に合わせて決まります。選んだ言語は、このブラウザに保存されます。",
    appearance: "外観モード",
    appearances: {
      system: "端末に合わせる",
      light: "ライト",
      dark: "ダーク",
    },
    appearanceNote: "選んだ外観は、このブラウザに保存されます。",
    seenAs: "ほかの人からの見え方",
    seenAsNote:
      "過去のものも含めて、どのランキングでも同じように表示されます。名前とアイコンはBlueskyのもので、あなたの記録のページへのリンクになります。",
    loggedInOnly:
      "Blueskyの設定で、ログインしていない人にはプロフィールを見せないようにしているため、ここにはアイコンが出ません。",
    noHandle:
      "いまはBlueskyでハンドルを確認できないため、出せる名前がありません。",
    noName: (addBluesky) => (
      <>名前とアイコンを出したいときは、{addBluesky}してください。</>
    ),
    addBluesky: "Blueskyのアカウントを追加",
    replays: "リプレイの公開範囲",
    replaysNote: "これまでに解いた問題のリプレイも、同じ範囲になります。",
    account: "アカウント",
    loggedIn: (bluesky, google) => {
      if (bluesky === null) return "Googleでログインしています。";
      return google
        ? `Googleでも、Blueskyの「${bluesky}」でもログインできます。`
        : `Blueskyの「${bluesky}」でログインしています。`;
    },
    loggedOut:
      "ログインすると、どの端末でも同じ記録が見られます。Blueskyなら、ランキングに名前を出すこともできます。",
    addGoogleNote:
      "Googleのアカウントを追加すると、どちらでもログインできるようになります。",
    addBlueskyNote:
      "Blueskyのアカウントを追加すると、ほかの人に名前とアイコンを見せられます。ログインは、どちらでもできるようになります。",
    logOut: "ログアウト",
    logOutFailed: "ログアウトできませんでした。もう一度試してください。",
  },

  login: {
    intro:
      "ログインすると、どの端末でも同じ記録が見られます。前にログインしたことがあれば、同じアカウントを使ってください。",
    errors: {
      handle:
        "そのハンドルのBlueskyアカウントは見つかりませんでした。つづりを確かめるか、空欄のままbsky.socialでログインしてください。",
      cancelled: "ログインはキャンセルされました。",
      taken:
        "そのアカウントには別の記録があるため、追加できません。その記録を見るには、ログアウトしてから、そのアカウントでログインしてください。",
      failed: "ログインできませんでした。もう一度試してください。",
    },
    google: "Googleでログイン",
    googleNote:
      "Rizumeは、Googleから名前やメールアドレスを受け取りません。ほかの人には「匿名」と表示されます。",
    or: "または",
    handle: "Blueskyのハンドル",
    handleHint: "空欄にすると、bsky.socialでログインします。",
    bluesky: "Blueskyでログイン",
    blueskyNote: "ほかの人に、Blueskyの名前とアイコンを見せることもできます。",
    agree: (terms, privacy) => (
      <>
        ログインすると、{terms}
        に同意したことになります。保存する情報については、{privacy}
        をご覧ください。
      </>
    ),
    terms: "利用規約",
    privacy: "プライバシーポリシー",
    optional: "ログインしなくても、すべての問題を遊べます。",
    back: "戻る",
  },

  policies: {
    updated: (date) => `最終更新日：${date}`,
    privacy,
    terms,
  },

  admin: {
    heading: "利用状況",
    note: (time) =>
      `大きい数字は、毎日の問題を解いた人の数です。1日は${time}に始まります。`,
    since: (date) => `来た人と始めた人は、${date}から数えています。`,
    loading: "数字を読み込んでいます…",
    error: (message) =>
      `数字を読み込めませんでした（${message}）。ページを読み込み直してください。`,
    today: "今日",
    week: "7日間",
    month: "30日間",
    people: (n) => `${n}人`,
    peopleUnit: () => "人",
    visitors: "来た人",
    starters: "始めた人",
    solved: "解いた数",
    first: "はじめて",
    yesterday: "昨日",
    weekBefore: "前の7日",
    loggedIn: "ログイン",
    solversByDay: "解いた人",
    newPlayers: "はじめての人",
    returning: "前にも解いた人",
    visitorsByDay: "来た人",
    started: "始めた人",
    notStarted: "始めなかった人",
    table: "表で見る",
    day: "日付",
    everyone: "合計",
    howOften: "30日間に解いた日数",
    days: (from, to) => {
      if (to === null) return `${from}日以上`;
      return from === to ? `${from}日` : `${from}〜${to}日`;
    },
    sites: "どこから来たか（7日間）",
    noSite: "直接・不明",
    solvers: "解いた人",
    noVisitors: "まだ記録がありません。",
    sitesLimit: (n) => `来た人の多い${n}サイトです。`,
    byPuzzle: "7日間に解かれた問題",
    solves: "回数",
    finished: "最後まで",
    median: "時間の中央値",
    helped: "ヒントやチェック",
  },

  notFound: {
    heading: "ページが見つかりません",
    home: "トップページへ",
  },
};
