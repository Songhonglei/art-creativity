<div align="center">

# Art & Creativity

AI を活用して制作した、創作 Web ページ、ブラウザゲーム、インタラクティブな 3D 作品。

[简体中文](README.md) · [English](README.en.md) · [日本語](README.ja.md)

</div>

> **非商用目的では無料で利用できます。ライセンスの許可範囲外の商用利用には、別途書面による許諾が必要です。** [ライセンスと連絡先](LICENSING.md)

## 作品ギャラリー

<table>
<tr>
<td width="50%" valign="top">
<a href="shanghai-ranger/"><img src="docs/images/shanghai-ranger.png" alt="主人公とオレンジ色の猫が歩く Shanghai Ranger の夜景" width="100%"></a>
<h3>Shanghai Ranger · 沪上游侠</h3>
<p>上海をモチーフにした街を巡る三人称視点のゲーム。手がかりを調べ、標的を制圧し、3 匹のペットを育てます。</p>
<p><a href="shanghai-ranger/">ソースと説明</a></p>
</td>
<td width="50%" valign="top">
<a href="niuma-week-game/"><img src="docs/images/niuma-week-game.png" alt="Office Survival のタイトルとゲーム開始ボタン" width="100%"></a>
<h3>Office Survival · 牛马求生记</h3>
<p>架空の会社で一週間を生き抜く選択型ゲーム。3 つの職位と 11 種類の人物像によって、物語と評価、結末が変わります。</p>
<p><a href="https://niuma-week-game.vercel.app/">ブラウザで遊ぶ</a> · <a href="niuma-week-game/">ソースと説明</a></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="macbook-pro-mechanical-study/"><img src="docs/images/mbp-mechanical-study.png" alt="MacBook Pro の部品を展開したインタラクティブな 3D モデル" width="100%"></a>
<h3>MBP—14 · 機械スタディ</h3>
<p>組立、分解、俯瞰のレイアウトを連続的に切り替え、20 個の部品を探索します。修理用 CAD ではなく、視覚的な研究作品です。</p>
<p><a href="https://3d-mac-book.ok.kimi.link/">オンラインで見る</a> · <a href="macbook-pro-mechanical-study/">ソースと説明</a></p>
</td>
<td width="50%" valign="top">
<a href="liquidtime/"><img src="docs/images/liquid-time.png" alt="紫色の流体を背景にした Liquid Time の時計" width="100%"></a>
<h3>Liquid Time · 流体时间</h3>
<p>ポインターで流体の背景を動かす時計。溶けるような数字、時間帯に応じた配色、5 都市の時計を表示します。</p>
<p><a href="#run-locally">ローカルで実行</a> · <a href="liquidtime/">ソースと説明</a></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="city-rider/"><img src="docs/images/city-rider.png" alt="City Rider のガレージ画面：9 都市の街並み、ライダーとロードバイクの選択" width="100%"></a>
<h3>City Rider · 城市骑行侠</h3>
<p>中国 9 都市の街並みを走るロードバイクのタイムトライアル。車列を避け、チェックポイントで時間を伸ばし、コインの連続取得で星を集め、完走すると表彰台のポスターを生成します。</p>
<p><a href="#run-locally">ローカルで実行</a> · <a href="city-rider/">ソースと説明</a></p>
</td>
<td width="50%" valign="top">
<a href="magic-book-gen/README.en.md"><img src="docs/images/magic-book-gen.jpg" alt="Magic Book Gen" width="100%"></a>
<h3>Magic Book Gen</h3>
<p>Markdown やテキストから、ブラウザと CLI でオフライン閲覧できる本を作成します。</p>
<p><a href="magic-book-gen/README.en.md">導入と使い方</a></p>
</td>
</tr>
</table>

画像は `main` ブランチをローカルで実行したものです。Shanghai Ranger v1.0.0 は [PR #2](https://github.com/Songhonglei/art-creativity/pull/2) で開発中で、`main` には未統合です。

<a id="run-locally"></a>

## ローカルで実行

Liquid Time、Office Survival、City Rider はフロントエンド依存パッケージのインストールが不要です。リポジトリを取得し、静的サーバーを起動します。

```bash
git clone https://github.com/Songhonglei/art-creativity.git
cd art-creativity
python3 -m http.server 8080 --bind 127.0.0.1
```

[Liquid Time](http://127.0.0.1:8080/liquidtime/)、[Office Survival](http://127.0.0.1:8080/niuma-week-game/)、または [City Rider](http://127.0.0.1:8080/city-rider/) を開きます。

MBP—14 と Shanghai Ranger には Node.js 22.16 以降が必要です。別のターミナルでリポジトリのルートに移動し、対象プロジェクトの依存パッケージをインストールして起動します。

```bash
cd macbook-pro-mechanical-study
npm ci
npm run dev
```

Shanghai Ranger を実行する場合は、代わりに `shanghai-ranger/` に移動して同じコマンドを実行します。ターミナルに表示されたローカル URL を開いてください。本番用のビルドは `npm run build` です。各プロジェクトの依存関係とセーブデータは独立しています。

Upcycle AI Tool も Node.js（>= 18）で動作しますが、サードパーティ依存がなく `npm ci` は不要です。`upcycle-ai-tool/app` に移動して `npm start` を実行し、<http://127.0.0.1:4173/> を開いてください。

## プロジェクト別の説明

| プロジェクト | 内容 | 技術構成 |
| --- | --- | --- |
| [Magic Book Gen](magic-book-gen/README.en.md) | Markdown やテキストから、ブラウザと CLI でオフライン閲覧できる本を作成します。 | Python + HTML / CSS / JavaScript |
| [Shanghai Ranger](shanghai-ranger/) | 都市の夜間巡回、戦闘、ペット育成 | Vite + React + Three.js |
| [Office Survival](niuma-week-game/) | 職場での選択と周回をまたぐ記録 | HTML / CSS / JavaScript |
| [City Rider](city-rider/) | 9 都市のサイクリング、アイテムと表彰台ポスター | HTML / CSS / Canvas / WebAudio |
| [MBP—14](macbook-pro-mechanical-study/) | 3D 機械レイアウトと部品の探索 | Vite + Three.js |
| [Liquid Time](liquidtime/) | 流体時計と世界のタイムゾーン | HTML / CSS / WebGL |
| [Upcycle AI Tool](upcycle-ai-tool/) | 使わない物の写真から3つの改造案とシェアカードを生成 | HTML / CSS / JavaScript / Node.js |

言語リンクはリポジトリの説明文を切り替えます。アプリの画面は主に中国語です。

## ライセンス

権利者が保有するコードと、ソフトウェアに含まれるオリジナルコンテンツには [PolyForm Noncommercial License 1.0.0](LICENSE) が適用されます。ソースは公開されていますが、非商用制限があるため、OSI の定義によるオープンソースではありません。第三者の依存パッケージ、フォント、素材は各自のライセンスに従います。過去のバージョンで既に付与された権利は遡って撤回されません。適用範囲と商用許諾については [LICENSING.md](LICENSING.md) を参照してください。

Magic Book Gen には[完成した書籍の販売・配布に関する追加許諾](magic-book-gen/OUTPUT-LICENSE.md)があります。
