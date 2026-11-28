<p align="center">
  <a href="README.md">简体中文</a> · <a href="README.en.md">English</a> · <strong>日本語</strong>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web-antd/public/juai-logo-dark.png" />
    <img src="apps/web-antd/public/juai-logo.png" alt="JUAI" width="184" />
  </picture>
</p>

<h1 align="center">JUAI · 募集要項を読み解き、自分に合う研究へ。</h1>

<p align="center">
  <strong>Japan University Admission-Inspector</strong> × <strong>Japan University AI</strong><br />
  日本の大学院（修士・博士課程）出願に向けたモダンなオールインワン研究・受験ワークスペース。<br />
  公式要項の出典確認、志望研究室の整理、教員との書信・出願書類・日程管理を一つの画面でつなぎます。
</p>

<p align="center">
  <a href="https://gotojuai.online"><strong>オンライン版を開く (gotojuai.online)</strong></a> ·
  <a href="https://github.com/Aka1H1gash1/JUAI-Japanese-University-Admission-Inspector/releases"><strong>ローカル版をダウンロード</strong></a> ·
  <a href="#インターフェース紹介">画面紹介</a> ·
  <a href="#利用スタイル">利用方法</a> ·
  <a href="#ソースコードから実行">開発環境</a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181b?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Frontend-Vue_3_·_TypeScript-2563eb?style=flat-square" alt="Vue 3 / TypeScript" />
  <img src="https://img.shields.io/badge/Storage-MySQL_8.4_·_SQLite-0284c7?style=flat-square" alt="MySQL 8.4 & SQLite" />
  <img src="https://img.shields.io/badge/Catalog-819_Universities-3f3f46?style=flat-square" alt="819 Japanese Universities" />
  <img src="https://img.shields.io/badge/AI-Bring_Your_Own_API-1d4ed8?style=flat-square" alt="Bring Your Own Model API" />
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/juai-readme-hero-dark.svg" />
    <img src="docs/assets/juai-readme-hero-light.svg" alt="JUAI — Japan University Admission-Inspector & Japan University AI" width="100%" />
  </picture>
</p>

---

## 一つの名前に、二つの意味

- **Japan University Admission-Inspector**：大学公式サイト、募集要項PDF、過去問、教員とのメールに分散した出願情報を、**常に出典と紐づけて検証できる状態**に保ちます。
- **Japan University AI**：公式情報源の探索、日本語・英語資料の読解、試験科目や日程の構造化抽出、連絡メールの下書きをAIが補助し、**最終的な確認と判断を人が担います**。

最初に気になった大学から、具体的な研究科・専攻・研究室・指導教員・各入試日程まで、**819大学カタログ、7段階の出願ワークフロー、教員連絡ワークベンチ、PDF閲覧・注釈、カレンダー管理**を洗練された **Optical Workspace** に統合しています。

---

## インターフェース紹介

新しい **Optical Workspace** では、煩雑な枠の積み重ねを排し、開閉可能なモダン左サイドバー（`[` ショートカット・モバイルドロワー対応）、下部フローティング・ガラスドック、ライト／ダーク両対応テーマを採用しています（GitHubの表示テーマに応じてスクリーンショットが自動で切り替わります）：

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/showcase-overview-dark.jpg" />
    <img src="docs/assets/showcase-overview-light.jpg" alt="JUAI 出願概要と全体トラジェクトリ" width="100%" />
  </picture>
  <br />
  <sub><strong>出願総覧トラジェクトリ</strong> · 二重同心円SVG進捗リング、Horizon日程ルーラー、7段階の志望先パイプライン</sub>
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/showcase-universities-dark.jpg" />
        <img src="docs/assets/showcase-universities-light.jpg" alt="JUAI 大学一覧と初年度費用スペクトラム" width="100%" />
      </picture>
      <p align="center"><sub><strong>大学・初年度費用スペクトラム</strong> · 日本の819大学カタログと校章、入学金・授業料・生活費の内訳比較</sub></p>
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/showcase-workbench-dark.jpg" />
        <img src="docs/assets/showcase-workbench-light.jpg" alt="JUAI 7段階出願ワークベンチと教員メール管理" width="100%" />
      </picture>
      <p align="center"><sub><strong>7段階出願・書信ワークベンチ</strong> · 段階別記録、出願書類チェック＆ZIP出力、往復メールと未送信下書き</sub></p>
    </td>
  </tr>
</table>

---

## Human-in-the-Loop：人が主導し、AIが支える

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/juai-workflow-dark.svg" />
    <img src="docs/assets/juai-workflow-light.svg" alt="JUAI Human-in-the-Loop ワークフロー" width="100%" />
  </picture>
</p>

**システム全体を動かす中心は常に利用者自身です。** 目標設定、解析タスクの開始、原本との照合、内容の修正、採用の確定、そして次の行動の決定までを人がコントロールします：

> [!IMPORTANT] **AIは整理と出典提示を行い、確定と送信はあなたが行います。**
>
> - **公式原本を最優先**：出願資格、提出書類、試験科目、締切日は出典とともに保持し、必ず大学最新の公式募集要項で最終確認してください。未確認の学生構成や日程は「未確認」のまま明示し、推測やゼロ埋めは行いません。
> - **非破壊インポート（`create_only`）**：再解析を行っても、すでに確認・確定した既存レコードを無断で上書きすることはありません。
> - **メール自動送信なし**：AIが補助した教員向けメール案はすべて「未送信の下書き」として保存され、利用者自身が確認・編集した上で送信します。

---

## 主な機能

| 受験・研究フェーズ | JUAIでできること |
| :-- | :-- |
| **819大学カタログと5階層管理** | 日本の819大学の公開カタログとローカル校章を内蔵（個人データとは分離）。**大学 → 研究科 → 専攻 → 研究室 → 教員** の階層で整理し、最大4校の並列比較や初年度費用・生活費の試算に対応。 |
| **7段階の出願進行＆書信管理** | 志望研究室ごとに **資料準備 → 教員連絡 → 面談 → 内諾確認 → 出願提出 → 筆記・面接 → 結果・入学手続** の7段階を一元管理。書類の完了管理とZIP一括出力、メール履歴と未送信下書きを統合。 |
| **公式サイト・募集要項の解析** | URLやファイルから解析を開始し、DeepSeekネイティブOCR・Files・公式Web検索に対応。出願期間、試験科目、免除条件、必要書類を構造化抽出し、項目ごとに確認して反映可能。 |
| **内蔵PDFリーダーと過去問整理** | 大学・研究科・専攻・年度・種別ごとに募集要項、過去問、解答、論文をアーカイブ。ワークスペース内でPDF検索・拡大・注釈・ノート記録ができ、引用付きの文書AI質問応答にも対応。 |
| **先輩の受験体験記アーカイブ** | 大学ごとの体験記ビューで複数研究科・専攻の合格体験や記録を横断表示。年度・出典・要約をカードで比較し、絞り込みや手動追加、検索候補の確認登録が可能。 |
| **カレンダー連携と段階別出力** | 出願総覧、受験ロードマップ、7列月間カレンダー、タイムラインが同じ目標データと連動。`⌘K` / `Ctrl+K` クイックジャンプや12/24/48件ページネーションに加え、**Excel** およびブラウザ内生成の日中フォント埋め込み **A4 PDF**（概要版／段階別／詳細版）出力に対応。 |

---

## 利用スタイル

用途やデータの保管ポリシーに合わせて、**オンライン版**と**ポータブルローカル版**の2通りから選べます：

| 比較項目 | オンライン版 (`gotojuai.online`) | ポータブルローカル版 (`GitHub Releases`) |
| :-- | :-- | :-- |
| **向いている用途** | PC・スマートフォンなど複数端末から継続して確認・整理したい場合 | すべての書類とデータベースを自分のPC内だけに保持したい場合 |
| **データ保存先** | サーバー上の独立した個人領域（MySQL 8.4）。個人エクスポートからローカルSQLiteへ変換可能 | PC内の独立フォルダ `~/Documents/JapanGradWorkspace`（SQLite） |
| **複数端末利用** | PC・スマホのブラウザからログインして利用 | PC起動中、必要に応じて同一Wi-Fi内のLANアクセスを一時開放可能 |
| **AI・ページ取得** | 自分のAPIキーを設定（BYOK）。公開ページはサーバー取得、ログイン必須ページはChromeコネクター対応 | 自分のAPIキーに加え、ローカル環境のCodex／Agent連携に対応 |
| **導入方法** | ブラウザでアカウント登録・メール認証後すぐ利用可能 | ZIPを展開して **JUAI** をダブルクリック（Node.jsやDBの別途導入不要） |

> [!NOTE]
>
> - **自動同期なし**：オンライン版とローカル版は独立した利用形態であり、両者間の自動クラウド同期はありません。
> - **Chromeコネクターについて**：公開Webページはそのまま取得可能です。普段のChromeログイン状態が必要なページの取得には「デバイス」画面からデスクトップ用コネクターをペアリングします（現在 **macOS Apple Silicon + Chrome 144以降** で検証済み。未公証のad-hoc署名のため初回起動時は「システム設定 → プライバシーとセキュリティ」で手動許可が必要な場合があります。Windows／Intel Mac向けは提供検証未完了です）。
> - **ローカル版の起動とバックアップ**：[GitHub Releases](https://github.com/Aka1H1gash1/JUAI-Japanese-University-Admission-Inspector/releases) から Windows x64 / macOS Apple Silicon / macOS Intel 用ZIPを取得できます。バックアップ・復元手順は[利用ガイド（中国語）](local-server/USER_GUIDE.md)および[ローカル版リリースノート（中国語）](browser/RELEASE_NOTES.md)をご参照ください。

---

## AIと情報源の取り扱い境界

- **一貫した根拠チェーン**：公式検索、ページ取得、PDF読解、草稿確認を連続したフローとして扱い、検索スニペット単体を確定データの根拠にはしません。
- **スキャンPDFの注意点**：スキャン資料はOCR／画像認識を用いるため誤認識が生じる場合があります。科目別表、スコア有効期限、免除条件は必ず原本PDFと照合してください。
- **モデルの検証状況**：DeepSeekの公式Web検索・OCR・ファイルAPIは実呼び出しで検証済みです。OpenAIネイティブ検索は契約テストを備えています（実際の利用可否は契約プランやモデル対応に依存します）。
- **公開環境とローカル権限の分離**：ローカルのCodexやSTDIO MCPなどの実行機能はローカル版限定であり、公開サーバー上で任意コマンド実行口として公開されることはありません。

---

## ソースコードから実行

**Node.js 24** とプロジェクト指定バージョンの **pnpm** が必要です：

```sh
git clone https://github.com/Aka1H1gash1/JUAI-Japanese-University-Admission-Inspector.git
cd JUAI-Japanese-University-Admission-Inspector
pnpm install
pnpm setup:japangrad-server
```

2つのターミナルで開発サーバーを起動します：

```sh
# ターミナル 1：ローカルデータ・解析サービス
pnpm dev:japangrad

# ターミナル 2：フロントエンド開発サーバー
pnpm --filter @vben/web-antd dev --host 127.0.0.1 --port 5666
```

ブラウザで `http://127.0.0.1:5666/japan-grad/overview` を開きます。

ローカルブラウザー版をビルドして起動する場合：

```sh
pnpm build:japangrad
pnpm start:browser
```

> この公開リポジトリはローカル製品全体および共通業務コアを管理しています。オンライン版のマルチテナント認証・管理画面・本番デプロイ構成は独立したプライベートサーバーリポジトリで管理されています。

<details>
<summary><strong>ディレクトリ構成と関連ドキュメント</strong></summary>

```text
apps/web-antd/       Vue 3 フロントエンド、Optical Workspace 各画面、大学カタログ素材
browser/            ポータブルブラウザー版ランチャー、パッケージング、リリース検証
local-server/       Node.js ローカルAPI、SQLite永続化、ファイル管理、AI解析サービス
packages/           共通UIコンポーネント、アイコン、テーマ設定、ユーティリティ
internal/           ビルド設定、TypeScript設定、コード品質ツール
docs/               設計ガイドライン、開発記録、README用ビジュアル素材 (docs/assets/)
design/             UIデザインの変遷とプレビュー記録
LICENSES/           サードパーティーのオープンソースライセンス表記
```

関連ドキュメント（中国語）：

- [利用・バックアップガイド](local-server/USER_GUIDE.md)
- [業務モジュール・データ設計メモ](apps/web-antd/src/views/japan-grad/README.md)
- [ローカルブラウザー版リリースノート](browser/RELEASE_NOTES.md)
- [初期要件定義アーカイブ](docs/japangrad/PRD.md)
- [UIリデザイン記録](design/REDESIGN.md)

</details>

---

## 技術スタックとオープンソース

- **技術スタック**：Vue 3 · TypeScript · Ant Design Vue · Vite · Node.js 24 · SQLite（ローカル版）／ MySQL 8.4（オンライン基盤）。
- **ライセンス**：[Vue Vben Admin](https://github.com/vbenjs/vue-vben-admin) を基盤として開発し、[MIT License](LICENSE) のもとで公開しています。フレームワーク基盤に関する第三者ライセンス表記は [LICENSES/Vue-Vben-Admin.txt](LICENSES/Vue-Vben-Admin.txt) をご覧ください。
- **フォント表記**：ブラウザ内PDF出力機能では、[Google Fonts Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) の可変フォントから生成したウェイト400の静的TrueTypeフォント（[SIL Open Font License 1.1](apps/web-antd/public/fonts/OFL.txt)）をオンデマンドで読み込み、閲覧環境間の互換性のためサブセット化せず埋め込みます（出力PDFは約6 MB〜となります）。

<p align="center">
  <br />
  <strong>JUAI · Japan University Admission-Inspector</strong><br />
  <sub>一つひとつの出願を、本当に取り組みたい研究へ近づける。</sub>
</p>
