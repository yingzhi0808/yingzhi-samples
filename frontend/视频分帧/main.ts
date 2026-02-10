import {
  BlobReader,
  BlobWriter,
  ZipWriter,
} from "@zip.js/zip.js";

// ==================== 类型定义 ====================
interface FrameTask {
  time: number;
  index: number;
}

interface Processor {
  video: HTMLVideoElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  busy: boolean;
}

// ==================== 状态管理 ====================
const state = {
  videoFile: null as File | null,
  fps: 5,
  resolution: "original",
  isProcessing: false,
  videoObjectUrl: null as string | null,
  outputWidth: 0,
  outputHeight: 0,
};

// ==================== 并行处理器 ====================
class ParallelFrameExtractor {
  private processors: Processor[] = [];
  private zipWriter: ZipWriter<Blob> | null = null;
  private completedFrames = 0;
  private totalFrames = 0;
  private onProgress: ((current: number, total: number) => void) | null = null;
  private onComplete: (() => void) | null = null;

  constructor(
    private concurrency: number,
    private videoUrl: string,
    private width: number,
    private height: number,
    private quality: number = 0.85
  ) {
    this.initProcessors();
  }

  // 初始化处理器
  private initProcessors() {
    for (let i = 0; i < this.concurrency; i++) {
      const video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.crossOrigin = "anonymous";
      video.preload = "auto";
      video.src = this.videoUrl;

      const canvas = document.createElement("canvas");
      canvas.width = this.width;
      canvas.height = this.height;
      const ctx = canvas.getContext("2d")!;

      this.processors.push({ video, canvas, ctx, busy: false });
    }
  }

  // 等待视频加载
  async waitForVideosReady(): Promise<void> {
    await Promise.all(
      this.processors.map(
        (p) =>
          new Promise<void>((resolve, reject) => {
            if (p.video.readyState >= 2) {
              resolve();
            } else {
              p.video.onloadeddata = () => resolve();
              p.video.onerror = () => reject(new Error("视频加载失败"));
            }
          })
      )
    );
  }

  // 处理单个帧
  private async processFrame(task: FrameTask): Promise<void> {
    // 获取空闲处理器
    const processor = await this.waitForIdleProcessor();

    try {
      // 跳转到指定时间
      processor.video.currentTime = task.time;

      // 等待跳转完成
      await new Promise<void>((resolve) => {
        const onSeeked = () => {
          processor.video.removeEventListener("seeked", onSeeked);
          resolve();
        };
        processor.video.addEventListener("seeked", onSeeked);
      });

      // 绘制到 canvas
      processor.ctx.clearRect(0, 0, this.width, this.height);
      processor.ctx.drawImage(processor.video, 0, 0, this.width, this.height);

      // 转换为 blob
      const blob = await new Promise<Blob | null>((resolve) => {
        processor.canvas.toBlob(
          (b: Blob | null) => resolve(b),
          "image/jpeg",
          this.quality
        );
      });

      if (blob && this.zipWriter) {
        const frameName = `frame_${String(task.index + 1).padStart(4, "0")}.jpg`;
        await this.zipWriter.add(frameName, new BlobReader(blob));
      }

      // 更新进度
      this.completedFrames++;
      if (this.onProgress) {
        this.onProgress(this.completedFrames, this.totalFrames);
      }
    } finally {
      processor.busy = false;
    }
  }

  // 等待空闲处理器
  private async waitForIdleProcessor(): Promise<Processor> {
    // 简单的轮询等待
    while (true) {
      const idle = this.processors.find((p) => !p.busy);
      if (idle) {
        idle.busy = true;
        return idle;
      }
      // 使用微任务避免阻塞
      // eslint-disable-next-line @typescript-eslint/no-empty-function
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  // 开始提取所有帧
  async extractFrames(tasks: FrameTask[]): Promise<void> {
    this.totalFrames = tasks.length;
    this.completedFrames = 0;
    this.zipWriter = new ZipWriter(new BlobWriter("application/zip"));

    // 并行处理所有任务
    await Promise.all(tasks.map((task) => this.processFrame(task)));
  }

  // 完成并下载
  async finish(): Promise<void> {
    if (!this.zipWriter) return;

    const blob = await this.zipWriter.close();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `frames_${Date.now()}.zip`;
    a.click();
    URL.revokeObjectURL(a.href);

    if (this.onComplete) {
      this.onComplete();
    }
  }

  // 清理资源
  cleanup(): void {
    this.processors.forEach((p) => {
      p.video.src = "";
    });
    this.processors = [];
    this.zipWriter = null;
  }

  // 设置回调
  setProgress(callback: (current: number, total: number) => void): void {
    this.onProgress = callback;
  }

  setComplete(callback: () => void): void {
    this.onComplete = callback;
  }

}

// ==================== DOM 元素引用 ====================
const videoInput = document.getElementById("videoInput") as HTMLInputElement;
const fpsInput = document.getElementById("fps") as HTMLInputElement;
const fpsValue = document.getElementById("fpsValue") as HTMLSpanElement;
const resolutionSelect = document.getElementById("resolution") as HTMLSelectElement;
const startBtn = document.getElementById("startBtn") as HTMLButtonElement;
const progressText = document.getElementById("progressText") as HTMLSpanElement;
const progressBar = document.getElementById("progressBar") as HTMLProgressElement;

// ==================== 辅助函数 ====================

// 获取 CPU 核心数，默认为 4，最少 2，最多 8
function getOptimalConcurrency(): number {
  const cores = navigator.hardwareConcurrency || 4;
  return Math.max(2, Math.min(8, cores));
}

// 计算输出分辨率
function calculateOutputSize(
  videoWidth: number,
  videoHeight: number
): { width: number; height: number } {
  const aspectRatio = videoWidth / videoHeight;

  switch (state.resolution) {
    case "720":
      return {
        width: Math.round(720 * aspectRatio),
        height: 720,
      };
    case "480":
      return {
        width: Math.round(480 * aspectRatio),
        height: 480,
      };
    case "360":
      return {
        width: Math.round(360 * aspectRatio),
        height: 360,
      };
    default:
      return { width: videoWidth, height: videoHeight };
  }
}

// 计算时间点
function calculateTimePoints(duration: number): number[] {
  const points: number[] = [];
  const interval = 1 / state.fps;
  let currentTime = interval;

  while (currentTime < duration) {
    points.push(currentTime);
    currentTime += interval;
  }

  return points;
}

// 更新进度
function updateProgress(current: number, total: number) {
  const percentage = (current / total) * 100;
  progressBar.value = percentage;
  progressText.textContent = `处理中: ${current}/${total} 帧 (${percentage.toFixed(1)}%)`;
}

// ==================== 主提取函数 ====================

async function extractFrames() {
  if (!state.videoFile || state.isProcessing) return;

  state.isProcessing = true;
  startBtn.disabled = true;
  startBtn.textContent = "处理中...";

  // 清理之前的 object URL
  if (state.videoObjectUrl) {
    URL.revokeObjectURL(state.videoObjectUrl);
  }
  state.videoObjectUrl = URL.createObjectURL(state.videoFile);

  let extractor: ParallelFrameExtractor | null = null;

  try {
    // 创建临时视频获取元数据
    const tempVideo = document.createElement("video");
    tempVideo.muted = true;
    tempVideo.preload = "metadata";
    tempVideo.src = state.videoObjectUrl;

    await new Promise<void>((resolve, reject) => {
      tempVideo.onloadedmetadata = () => resolve();
      tempVideo.onerror = () => reject(new Error("无法加载视频"));
    });

    // 计算输出尺寸和时间点
    const outputSize = calculateOutputSize(tempVideo.videoWidth, tempVideo.videoHeight);
    state.outputWidth = outputSize.width;
    state.outputHeight = outputSize.height;

    const timePoints = calculateTimePoints(tempVideo.duration);
    const tasks: FrameTask[] = timePoints.map((time, index) => ({ time, index }));

    progressText.textContent = `准备处理 ${tasks.length} 帧...`;

    // 创建并行提取器
    const concurrency = getOptimalConcurrency();
    extractor = new ParallelFrameExtractor(
      concurrency,
      state.videoObjectUrl,
      outputSize.width,
      outputSize.height,
      0.85
    );

    // 等待视频加载
    progressText.textContent = `正在加载视频 (${concurrency} 路并行)...`;
    await extractor.waitForVideosReady();

    // 设置回调
    extractor.setProgress(updateProgress);
    extractor.setComplete(() => {
      progressText.textContent = `完成! 共提取 ${tasks.length} 帧`;
      state.isProcessing = false;
      startBtn.disabled = false;
      startBtn.textContent = "开始分帧";
    });

    // 开始提取
    progressText.textContent = `正在提取 ${tasks.length} 帧...`;
    await extractor.extractFrames(tasks);

    // 下载
    progressText.textContent = "正在打包下载...";
    await extractor.finish();

  } catch (error) {
    console.error(error);
    progressText.textContent = `错误: ${error instanceof Error ? error.message : "未知错误"}`;
    state.isProcessing = false;
    startBtn.disabled = false;
    startBtn.textContent = "开始分帧";
  } finally {
    if (extractor) {
      extractor.cleanup();
    }
  }
}

// ==================== 事件监听器 ====================

videoInput.addEventListener("change", (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) {
    state.videoFile = file;
    progressText.textContent = `已选择: ${file.name}`;
    startBtn.disabled = false;
  }
});

fpsInput.addEventListener("input", (e) => {
  const value = parseInt((e.target as HTMLInputElement).value);
  if (value >= 1 && value <= 60) {
    state.fps = value;
    fpsValue.textContent = value.toString();
  }
});

resolutionSelect.addEventListener("change", (e) => {
  state.resolution = (e.target as HTMLSelectElement).value;
});

startBtn.addEventListener("click", extractFrames);
