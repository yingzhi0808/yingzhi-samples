<template>
  <input type="file" @change="handleFileChange" />
  <button @click="uploadFile" :disabled="!file">
    {{ uploading ? "暂停" : error ? "重试" : "上传" }}
  </button>
</template>

<script>
import SparkMD5 from "spark-md5";

function splitFile(file) {
  const partSize = 1024 * 1024;

  const blobs = [];
  for (let i = 0; i < file.size; i += partSize) {
    blobs.push(file.slice(i, i + partSize));
  }
  return blobs;
}

async function calculateHash(fileChunks) {
  const spark = new SparkMD5.ArrayBuffer();
  for await (const arrayBuffer of fileChunks.map((chunk) =>
    new Response(chunk).arrayBuffer()
  )) {
    spark.append(arrayBuffer);
  }
  return spark.end();
}

export default {
  data() {
    return {
      uploadedFileChunkNames: [],
      file: null,
      uploading: false,
      error: false,
      abortController: null,
      fileHash: "",
      fileChunks: [],
    };
  },
  methods: {
    async handleFileChange(e) {
      const file = e.target.files[0];
      this.file = file;
      const fileBlobs = splitFile(this.file);
      this.fileHash = await calculateHash(fileBlobs);
      this.fileChunks = fileBlobs.map((blob, i) => ({
        blob,
        name: `${this.fileHash}-${i}`,
      }));
      this.uploadedFileChunkNames = [];
    },
    async uploadFile() {
      this.error = false;

      if (this.uploading) {
        this.abortController.abort();
      } else {
        this.abortController = new AbortController();
        const uploadPromises = this.fileChunks
          .filter((chunk) => !this.uploadedFileChunkNames.includes(chunk.name))
          .map((chunk) => this.uploadFileChunk(chunk));

        this.uploading = true;
        try {
          await Promise.all(uploadPromises);
          console.log("上传成功");
          // 上传成功调用开始合成接片的接口
        } catch (error) {
          console.error(error);

          if (error.name === "AbortError") {
            console.log("上传中断");
          } else {
            console.log("上传失败");
            this.error = true;
          }
        } finally {
          this.uploading = false;
        }
      }
    },
    async uploadFileChunk(chunk) {
      const formData = new FormData();
      formData.append("chunk", chunk.blob);
      formData.append("chunkName", chunk.name);

      const res = await fetch("http://localhost:3000/upload", {
        method: "POST",
        body: formData,
        signal: this.abortController.signal,
      });
      if (res.ok) {
        this.uploadedFileChunkNames.push(chunk.name);
      }
    },
  },
};
</script>
