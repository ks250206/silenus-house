# silenus-house
ダン・シモンズ『ハイペリオン』に登場するマーティン・サイリーナスの邸宅を歩く、非公式の一人称ブラウザ作品。

**[ブラウザでサイリーナス邸を歩く（GitHub Pages）](https://ks250206.github.io/silenus-house/)**

## 歩ける四つの部屋

ルネサンス・ベクターの大食堂から、ネヴァーモアの応接間、ルーサスの運動室、マーレ・インフィニトゥスの客用浴室へと歩けます。門をくぐるときは、そのまま同じ方向へ進んでください。振り返れば元の部屋に戻れます。

青銅の空と塔を望む食堂、白い絨毯と岩礁の応接間は[原作の該当箇所を引用した読書記録](https://joshuapnudell.com/2015/12/21/hyperion-dan-simmons/)を、地下巣都の運動室と紫の海の筏は[トゥルク大学の研究論文（p. 50）](https://www.utupub.fi/bitstream/handle/10024/94048/gradu2013auramo.pdf#page=50)を参照しました。邸宅全体からこの四室を選び、巡回順、門の意匠、調度品、風景の細部は本作の解釈で設計しています。

## 起動と操作

Node.js 24 と npm を使用します。

```sh
npm ci
npm run dev
```

「散策をはじめる」で入室。WASD または矢印キーで移動し、マウスで見回します。Shift で走り、Esc で一時停止。タッチ端末では移動スティックとドラッグを使えます。部屋一覧から散策の開始地点を選べます。

## 描画

[参考プロジェクト](https://github.com/ks250206/campus-walking-sim)に合わせて TypeScript、React、Vite、WebGL 2 を採用。3D 描画は Three.js を使用します。各部屋は独立した空間です。門面には視点を移したカメラのレンダーターゲットを投影し、移動中の視差を維持します。全室の画像・ジオメトリ・シェーダーを散策前に準備し、境界通過時は座標だけを変換します。各室の二つの門を同じ壁面に置き、入室時の視界がその部屋の奥に向くようにしています。

惑星の遠景、扉絵、門枠のアカンサス装飾には本作用の生成画像を使用。筏を囲む海は、複数の波を重ねて水面の形と反射を時間とともに変化させています。大理石と木材には Poly Haven の [Marble 01](https://polyhaven.com/a/marble_01) と [Brown Planks 03](https://polyhaven.com/a/brown_planks_03) の CC0 素材を使用しています。胸像、椅子、花器、戸棚、時計、鉢植え、鯨の像にも [Poly Haven の CC0 モデル](https://polyhaven.com/models)を用い、テクスチャを圧縮して同梱しました。各モデルのファイル名は素材 ID に対応します。

## 検証

```sh
npm test
npm run build
npx playwright install chromium
npm run test:walk
```

PR の CI では四室の門を双方向に通る座標テストと、散策開始後にネットワークを切断して大食堂の門を実際に往復するブラウザテストを実行します。
