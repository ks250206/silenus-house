export const rooms = [
  {
    world: "Renaissance Vector",
    room: "大食堂",
    en: "Grand Dining Hall",
    id: "vector",
    description:
      "青銅色の空の下、火山の裾野に緑青の塔が連なる。大食堂の門の向こうでは、別の星の波が砕けている。",
    color: "#c69a66",
  },
  {
    world: "Nevermore",
    room: "応接間",
    en: "Formal Living Room",
    id: "nevermore",
    description:
      "白い絨毯の先に、プロスペロー岬の尖塔が浮かぶ。エドガー・アラン海の波を望む、詩人の応接間。",
    color: "#8bb3b2",
  },
  {
    world: "Nordholm",
    room: "図書室",
    en: "Glacier Library",
    id: "nordholm",
    description:
      "緑の空の下を氷河が流れる。書架の間を抜け、短い階段を下りた先の門から塔の書斎へ。",
    color: "#9fcbbf",
  },
  {
    world: "Kushpat Karakoram",
    room: "塔の書斎",
    en: "Tower Study",
    id: "kushpat",
    description:
      "偏光ガラスの向こうに、人里から遠く離れた山脈が広がる。書斎の出口はルーサスの地下深くに通じている。",
    color: "#bec9e7",
  },
  {
    world: "Lusus",
    room: "運動室",
    en: "Exercise Room",
    id: "lusus",
    description:
      "巣都の最深層で、鉄の梁と遠い窓明かりが幾重にも交差する。詩人が身体を鍛えた地下の一室。",
    color: "#bd9469",
  },
  {
    world: "Mare Infinitus",
    room: "客用浴室",
    en: "Guest Bath",
    id: "mare",
    description:
      "壁も天井もない筏に、浴室だけが浮かぶ。紫の海と空の境目まで、さざ波が続いている。",
    color: "#b3a3c6",
  },
  {
    world: "God’s Grove",
    room: "世界樹の寝室",
    en: "Worldtree Bedchamber",
    id: "grove",
    description:
      "サイリーナスとヘレンダが眠る部屋は、三百メートルの世界樹の枝の上。梢の向こうに、ヘブロンの塩原へ続く門がある。",
    color: "#aec998",
  },
  {
    world: "Hebron",
    room: "塩原のサンルーム",
    en: "Saltflat Solarium",
    id: "hebron",
    description:
      "白い塩の大地に一室だけが立つ。ガラスの屋根から落ちる陽光の中で振り返れば、門の内側には濃い樹陰がある。",
    color: "#edc78d",
  },
  {
    world: "Maui-Covenant",
    room: "海図室（創作）",
    en: "Chart Room",
    id: "maui",
    description:
      "海図机には動く島々の輪郭が描き重ねられ、帆布の日除けの下に測量具が並ぶ。門の向こうは夜の首都。",
    color: "#85c9bd",
  },
  {
    world: "Tau Ceti Center",
    room: "河畔の音楽室（創作）",
    en: "Riverside Music Salon",
    id: "tau",
    description:
      "グランドピアノの向こうでテティス河に首都の灯が映る。海図室へ通じる門からは昼の海がのぞく。",
    color: "#b6a4d2",
  },
  {
    world: "T’ien Shan",
    room: "岩峰の茶室（創作）",
    en: "Pinnacle Tea Room",
    id: "tienshan",
    description:
      "岩峰に掛かる木造の茶室。格子窓の下には毒の雲海が広がり、遠い峰に山上の集落が見える。",
    color: "#d5c59a",
  },
  {
    world: "Pacem",
    room: "回廊の写字室（創作）",
    en: "Cloister Scriptorium",
    id: "pacem",
    color: "#bcacb9",
    description:
      "長机に開いた写本とインク壺。石の回廊の向こうに、新ヴァチカンの広場と夕暮れの円蓋が見える。",
  },
  {
    world: "Barnard’s World",
    room: "田園の談話室（創作）",
    en: "Crawford Common Room",
    id: "barnard",
    color: "#c49576",
    description:
      "クロフォードの町は平らな畑の向こう。窓辺の本を閉じても、赤い恒星はまだ地平線にかかっている。",
  },
  {
    world: "Renaissance Vector",
    room: "谷の版画工房（創作）",
    en: "Valley Print Studio",
    id: "atelier",
    color: "#b29c7d",
    description:
      "銅版と手回しの印刷機を置いた谷の工房。大食堂と同じ惑星で、緑青の屋根越しに火山を見上げる。",
  },
  {
    world: "Sol Draconi Septem",
    room: "氷下の観測室（創作）",
    en: "Subglacial Observatory",
    id: "septem",
    color: "#90c9e3",
    description:
      "氷床の下を流れるテティス河。青い反射光のそばで、採取した氷の柱が観測台に並ぶ。",
  },
];
export const art = (id: string) =>
  import.meta.env.BASE_URL + "worlds/" + id + ".webp";
