import * as T from "three";

// Ink contours of three motile isles and the soundings between them.
export function seaChart() {
  const page = document.createElement("canvas");
  page.width = 1024;
  page.height = 640;
  const ink = page.getContext("2d")!;
  ink.fillStyle = "#dbcda7";
  ink.fillRect(0, 0, page.width, page.height);
  ink.strokeStyle = "#a9a78a";
  ink.lineWidth = 1;
  for (let x = 32; x < 1024; x += 64) {
    ink.beginPath();
    ink.moveTo(x, 20);
    ink.lineTo(x, 620);
    ink.stroke();
  }
  for (let y = 32; y < 640; y += 64) {
    ink.beginPath();
    ink.moveTo(20, y);
    ink.lineTo(1004, y);
    ink.stroke();
  }
  for (const [cx, cy, rx, ry] of [
    [215, 220, 105, 47],
    [600, 310, 132, 64],
    [805, 130, 51, 32],
  ]) {
    for (let ring = 4; ring >= 0; ring--) {
      ink.beginPath();
      for (let i = 0; i <= 96; i++) {
        const a = (i * Math.PI) / 48;
        const radius = 1 + 0.12 * Math.cos(3 * a) + 0.07 * Math.sin(5 * a + cx);
        const x = cx + (rx + ring * 14) * radius * Math.cos(a),
          y = cy + (ry + ring * 11) * radius * Math.sin(a);
        if (i === 0) ink.moveTo(x, y);
        else ink.lineTo(x, y);
      }
      ink.closePath();
      ink.strokeStyle = ring ? "#789799" : "#566951";
      if (!ring) {
        ink.fillStyle = "#8b9a74";
        ink.fill();
      }
      ink.stroke();
    }
  }
  ink.strokeStyle = "#8b4c35";
  ink.lineWidth = 3;
  ink.setLineDash([8, 6]);
  ink.beginPath();
  ink.moveTo(72, 413);
  ink.bezierCurveTo(430, 590, 475, 128, 943, 230);
  ink.stroke();
  ink.setLineDash([]);
  ink.strokeStyle = "#645e46";
  ink.strokeRect(14, 14, 996, 612);
  ink.fillStyle = "#534c36";
  ink.font = "27px Georgia";
  ink.fillText("Maui-Covenant", 46, 563);
  ink.font = "15px monospace";
  ink.fillText("MOTILE ISLE SOUNDINGS", 47, 588);
  const tex = new T.CanvasTexture(page);
  tex.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map: tex, roughness: 0.92 });
}
