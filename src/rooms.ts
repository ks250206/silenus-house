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
];
export const art = (id: string) =>
  import.meta.env.BASE_URL + "worlds/" + id + ".webp";
