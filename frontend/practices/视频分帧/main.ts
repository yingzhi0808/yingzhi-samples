import {
  BlobReader,
  BlobWriter,
  type EntryMetaData,
  ZipWriter,
} from "@zip.js/zip.js";

const zipWriter = new ZipWriter(new BlobWriter("application/zip"));
const promises: Promise<EntryMetaData>[] = [];

async function downloadZipFile() {
  await Promise.all(promises);
  const blob = await zipWriter.close();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "frames.zip";
  a.click();
  URL.revokeObjectURL(a.href);
}

let id = 0;

function loadVideo() {
  const video = document.createElement("video");
  video.src = "./video.mp4";
  video.width = 192;
  video.height = 108;
  video.muted = true;
  return video;
}

function drawFrame(currentTime: number) {
  const video = loadVideo();
  video.currentTime = currentTime;

  video.oncanplay = () => {
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.style.width = `${video.width}px`;
    canvas.style.height = `${video.height}px`;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        promises.push(zipWriter.add(id + ".jpg", new BlobReader(blob!)));
        if (promises.length >= timePoints.length) {
          downloadZipFile();
        }
        id++;
      },
      "image/jpeg",
      1
    );
  };
}

const timePoints: number[] = [];
const fps = 5;
const video = loadVideo();
video.onloadedmetadata = () => {
  timePoints.push(1 / fps);
  while (true) {
    timePoints.push(timePoints[timePoints.length - 1] + 1 / fps);
    if (timePoints[timePoints.length - 1] >= video.duration) break;
  }

  timePoints.forEach((i) => {
    drawFrame(i);
  });
};
